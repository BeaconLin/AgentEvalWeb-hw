<template>
  <div class="task-view">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">评估任务管理</span>
          <el-button type="primary" @click="handleCreate">
            <el-icon><Plus /></el-icon>
            创建任务
          </el-button>
        </div>
      </template>

      <!-- 筛选栏 -->
      <div class="filter-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索任务名称"
          clearable
          style="width: 300px; margin-right: 16px"
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="statusFilter"
          placeholder="任务状态"
          clearable
          style="width: 150px"
          @change="handleFilter"
        >
          <el-option label="全部" value="" />
          <el-option label="待启动" value="pending" />
          <el-option label="运行中" value="running" />
          <el-option label="已完成" value="completed" />
          <el-option label="已停止" value="stopped" />
          <el-option label="失败" value="failed" />
        </el-select>
      </div>

      <!-- 任务表格 -->
      <el-table
        :data="filteredTasks"
        v-loading="loading"
        stripe
        style="width: 100%"
        :empty-text="'暂无数据'"
      >
        <el-table-column prop="id" label="任务ID" width="100" />
        <el-table-column prop="name" label="任务名称" min-width="200" />
        <el-table-column prop="datasetName" label="数据集" min-width="180" />
        <el-table-column prop="agentName" label="Agent名称" min-width="150" />
        <el-table-column prop="status" label="状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="progress" label="进度" width="150" align="center">
          <template #default="{ row }">
            <el-progress
              :percentage="row.progress"
              :status="row.status === 'failed' ? 'exception' : undefined"
            />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" />
        <el-table-column prop="updatedAt" label="更新时间" width="180" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'pending' || row.status === 'stopped'"
              link
              type="success"
              size="small"
              @click="handleStart(row)"
            >
              启动
            </el-button>
            <el-button
              v-if="row.status === 'running'"
              link
              type="warning"
              size="small"
              @click="handleStop(row)"
            >
              停止
            </el-button>
            <el-button
              v-if="row.status === 'completed'"
              link
              type="primary"
              size="small"
              @click="handleViewReport(row)"
            >
              查看报告
            </el-button>
            <el-button
              link
              type="primary"
              size="small"
              @click="handleView(row)"
            >
              详情
            </el-button>
            <el-button
              link
              type="danger"
              size="small"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 创建任务对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="创建评估任务"
      width="700px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
      >
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入任务名称" />
        </el-form-item>
        <el-form-item label="选择数据集" prop="dataset">
          <el-select
            v-model="formData.dataset"
            placeholder="请选择数据集"
            style="width: 100%"
          >
            <el-option
              v-for="dataset in datasets"
              :key="dataset.id"
              :label="dataset.name"
              :value="dataset.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="Agent名称" prop="agentName">
          <el-input v-model="formData.agentName" placeholder="请输入Agent名称" />
        </el-form-item>
        <el-form-item label="Agent配置" prop="agentConfig">
          <el-input
            v-model="formData.agentConfig"
            type="textarea"
            :rows="6"
            placeholder="请输入Agent配置（JSON格式）"
          />
        </el-form-item>
        <el-form-item label="评估指标" prop="metrics">
          <el-checkbox-group v-model="formData.metrics">
            <el-checkbox label="accuracy">准确率</el-checkbox>
            <el-checkbox label="response_time">响应时间</el-checkbox>
            <el-checkbox label="cost">成本</el-checkbox>
            <el-checkbox label="quality">质量评分</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">创建</el-button>
      </template>
    </el-dialog>

    <!-- 任务详情对话框 -->
    <el-dialog
      v-model="viewDialogVisible"
      title="任务详情"
      width="800px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="任务ID">{{ viewData.id }}</el-descriptions-item>
        <el-descriptions-item label="任务名称">{{ viewData.name }}</el-descriptions-item>
        <el-descriptions-item label="数据集">{{ viewData.datasetName }}</el-descriptions-item>
        <el-descriptions-item label="Agent名称">{{ viewData.agentName }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(viewData.status)">
            {{ getStatusText(viewData.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="进度">{{ viewData.progress }}%</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ viewData.createdAt }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ viewData.updatedAt }}</el-descriptions-item>
        <el-descriptions-item label="评估指标" :span="2">
          <el-tag
            v-for="metric in viewData.metrics"
            :key="metric"
            style="margin-right: 8px"
          >
            {{ metric }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button type="primary" @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'

const router = useRouter()
const loading = ref(false)
const searchKeyword = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const formRef = ref(null)

const datasets = ref([
  { id: 1, name: '通用对话评估数据集' },
  { id: 2, name: '代码生成评估数据集' },
  { id: 3, name: '知识问答评估数据集' }
])

const tasks = ref([
  {
    id: 1,
    name: 'GPT-4对话能力评估',
    datasetName: '通用对话评估数据集',
    agentName: 'GPT-4',
    status: 'completed',
    progress: 100,
    createdAt: '2024-01-20 10:00:00',
    updatedAt: '2024-01-20 15:30:00',
    metrics: ['accuracy', 'response_time', 'quality']
  },
  {
    id: 2,
    name: 'Claude代码生成评估',
    datasetName: '代码生成评估数据集',
    agentName: 'Claude-3',
    status: 'running',
    progress: 65,
    createdAt: '2024-01-22 09:15:00',
    updatedAt: '2024-01-22 14:20:00',
    metrics: ['accuracy', 'response_time', 'cost']
  },
  {
    id: 3,
    name: '知识问答能力测试',
    datasetName: '知识问答评估数据集',
    agentName: 'Custom Agent',
    status: 'pending',
    progress: 0,
    createdAt: '2024-01-23 11:30:00',
    updatedAt: '2024-01-23 11:30:00',
    metrics: ['accuracy', 'quality']
  }
])

const formData = ref({
  name: '',
  dataset: null,
  agentName: '',
  agentConfig: '',
  metrics: []
})

const viewData = ref({})

const formRules = {
  name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' }
  ],
  dataset: [
    { required: true, message: '请选择数据集', trigger: 'change' }
  ],
  agentName: [
    { required: true, message: '请输入Agent名称', trigger: 'blur' }
  ],
  metrics: [
    { required: true, message: '请至少选择一个评估指标', trigger: 'change' }
  ]
}

const filteredTasks = computed(() => {
  let filtered = tasks.value

  if (searchKeyword.value) {
    filtered = filtered.filter(item =>
      item.name.toLowerCase().includes(searchKeyword.value.toLowerCase())
    )
  }

  if (statusFilter.value) {
    filtered = filtered.filter(item => item.status === statusFilter.value)
  }

  total.value = filtered.length
  return filtered.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value)
})

const getStatusType = (status) => {
  const typeMap = {
    pending: 'info',
    running: 'warning',
    completed: 'success',
    stopped: 'info',
    failed: 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status) => {
  const textMap = {
    pending: '待启动',
    running: '运行中',
    completed: '已完成',
    stopped: '已停止',
    failed: '失败'
  }
  return textMap[status] || status
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleFilter = () => {
  currentPage.value = 1
}

const handleCreate = () => {
  formData.value = {
    name: '',
    dataset: null,
    agentName: '',
    agentConfig: '',
    metrics: []
  }
  dialogVisible.value = true
}

const handleStart = (row) => {
  ElMessageBox.confirm(
    `确定要启动任务"${row.name}"吗？`,
    '确认启动',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    }
  ).then(() => {
    row.status = 'running'
    row.progress = 0
    row.updatedAt = new Date().toLocaleString('zh-CN')
    ElMessage.success('任务已启动')
  }).catch(() => {})
}

const handleStop = (row) => {
  ElMessageBox.confirm(
    `确定要停止任务"${row.name}"吗？`,
    '确认停止',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    row.status = 'stopped'
    row.updatedAt = new Date().toLocaleString('zh-CN')
    ElMessage.success('任务已停止')
  }).catch(() => {})
}

const handleViewReport = (row) => {
  router.push(`/tasks/${row.id}/report`)
}

const handleView = (row) => {
  viewData.value = { ...row }
  viewDialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除任务"${row.name}"吗？此操作不可恢复。`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    const index = tasks.value.findIndex(item => item.id === row.id)
    if (index > -1) {
      tasks.value.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

const handleSubmit = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      const dataset = datasets.value.find(d => d.id === formData.value.dataset)
      const newId = tasks.value.length > 0 ? Math.max(...tasks.value.map(t => t.id)) + 1 : 1
      tasks.value.push({
        id: newId,
        name: formData.value.name,
        datasetName: dataset?.name || '',
        agentName: formData.value.agentName,
        status: 'pending',
        progress: 0,
        createdAt: new Date().toLocaleString('zh-CN'),
        updatedAt: new Date().toLocaleString('zh-CN'),
        metrics: formData.value.metrics
      })
      ElMessage.success('任务创建成功')
      dialogVisible.value = false
    }
  })
}

const handleDialogClose = () => {
  formRef.value?.resetFields()
}

const handleSizeChange = () => {
  currentPage.value = 1
}

const handlePageChange = () => {
  // 分页变化处理
}

onMounted(() => {
  total.value = tasks.value.length
})
</script>

<style scoped>
.task-view {
  height: 100%;
}

.page-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.filter-bar {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
