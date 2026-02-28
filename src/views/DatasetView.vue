<template>
  <div class="dataset-view">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">评估数据集管理</span>
          <el-button type="primary" @click="handleCreate">
            <el-icon><Plus /></el-icon>
            新建数据集
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索数据集名称或描述"
          clearable
          style="width: 300px"
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 数据集表格 -->
      <el-table
        :data="filteredDatasets"
        v-loading="loading"
        stripe
        style="width: 100%"
        :empty-text="'暂无数据'"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="数据集名称" min-width="200" />
        <el-table-column prop="description" label="描述" min-width="250" show-overflow-tooltip />
        <el-table-column prop="dataCount" label="数据量" width="120" align="center">
          <template #default="{ row }">
            <el-tag>{{ row.dataCount }} 条</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" />
        <el-table-column prop="updatedAt" label="更新时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button link type="primary" size="small" @click="handleView(row)">
              查看
            </el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">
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

    <!-- 创建/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="数据集名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入数据集名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="4"
            placeholder="请输入数据集描述"
          />
        </el-form-item>
        <el-form-item label="数据文件" prop="file">
          <el-upload
            v-model:file-list="fileList"
            :auto-upload="false"
            :limit="1"
            accept=".json,.csv"
            drag
          >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
              将文件拖到此处，或<em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持 JSON 或 CSV 格式文件
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, UploadFilled } from '@element-plus/icons-vue'

const router = useRouter()

const loading = ref(false)
const searchKeyword = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref(null)
const fileList = ref([])

const datasets = ref([
  {
    id: 1,
    name: '通用对话评估数据集',
    description: '包含多种场景的对话评估数据，用于测试Agent的对话能力',
    dataCount: 1250,
    createdAt: '2024-01-15 10:30:00',
    updatedAt: '2024-01-20 14:20:00'
  },
  {
    id: 2,
    name: '代码生成评估数据集',
    description: '涵盖Python、JavaScript等多种编程语言的代码生成任务',
    dataCount: 850,
    createdAt: '2024-01-18 09:15:00',
    updatedAt: '2024-01-22 16:45:00'
  },
  {
    id: 3,
    name: '知识问答评估数据集',
    description: '包含科学、历史、文学等多个领域的问答数据',
    dataCount: 2100,
    createdAt: '2024-01-20 11:00:00',
    updatedAt: '2024-01-25 10:30:00'
  }
])

const formData = ref({
  id: null,
  name: '',
  description: '',
  file: null
})


const formRules = {
  name: [
    { required: true, message: '请输入数据集名称', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入数据集描述', trigger: 'blur' }
  ]
}

const filteredDatasets = computed(() => {
  if (!searchKeyword.value) {
    total.value = datasets.value.length
    return datasets.value.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value)
  }
  const filtered = datasets.value.filter(item =>
    item.name.toLowerCase().includes(searchKeyword.value.toLowerCase()) ||
    item.description.toLowerCase().includes(searchKeyword.value.toLowerCase())
  )
  total.value = filtered.length
  return filtered.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value)
})

const dialogTitle = computed(() => isEdit.value ? '编辑数据集' : '新建数据集')

const handleSearch = () => {
  currentPage.value = 1
}

const handleCreate = () => {
  isEdit.value = false
  formData.value = {
    id: null,
    name: '',
    description: '',
    file: null
  }
  fileList.value = []
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  formData.value = {
    id: row.id,
    name: row.name,
    description: row.description,
    file: null
  }
  fileList.value = []
  dialogVisible.value = true
}

const handleView = (row) => {
  router.push(`/datasets/${row.id}`)
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除数据集"${row.name}"吗？此操作不可恢复。`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    const index = datasets.value.findIndex(item => item.id === row.id)
    if (index > -1) {
      datasets.value.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

const handleSubmit = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      if (isEdit.value) {
        const index = datasets.value.findIndex(item => item.id === formData.value.id)
        if (index > -1) {
          datasets.value[index] = {
            ...datasets.value[index],
            name: formData.value.name,
            description: formData.value.description,
            updatedAt: new Date().toLocaleString('zh-CN')
          }
          ElMessage.success('更新成功')
        }
      } else {
        const newId = datasets.value.length > 0 ? Math.max(...datasets.value.map(d => d.id)) + 1 : 1
        datasets.value.push({
          id: newId,
          name: formData.value.name,
          description: formData.value.description,
          dataCount: 0,
          createdAt: new Date().toLocaleString('zh-CN'),
          updatedAt: new Date().toLocaleString('zh-CN')
        })
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
    }
  })
}

const handleDialogClose = () => {
  formRef.value?.resetFields()
  fileList.value = []
}

const handleSizeChange = () => {
  currentPage.value = 1
}

const handlePageChange = () => {
  // 分页变化处理
}

onMounted(() => {
  total.value = datasets.value.length
})
</script>

<style scoped>
.dataset-view {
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

.search-bar {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
