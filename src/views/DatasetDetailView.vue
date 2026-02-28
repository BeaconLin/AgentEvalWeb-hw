<template>
  <div class="dataset-detail-view">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <el-button link @click="goBack">
            <el-icon><ArrowLeft /></el-icon>
            返回数据集列表
          </el-button>
          <span class="card-title">数据集详情 - {{ datasetData.name }}</span>
        </div>
      </template>

      <div v-loading="loading">
        <!-- 基本信息 -->
        <el-card class="info-card" shadow="never">
          <template #header>
            <span class="section-title">基本信息</span>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="ID">{{ datasetData.id }}</el-descriptions-item>
            <el-descriptions-item label="数据集名称">{{ datasetData.name }}</el-descriptions-item>
            <el-descriptions-item label="描述" :span="2">{{ datasetData.description }}</el-descriptions-item>
            <el-descriptions-item label="数据量">{{ datasetData.dataCount }} 条</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ datasetData.createdAt }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ datasetData.updatedAt }}</el-descriptions-item>
          </el-descriptions>
        </el-card>

        <!-- 用例数据表格 -->
        <el-card class="data-card" shadow="never">
          <template #header>
            <div class="data-header">
              <span class="section-title">用例数据</span>
              <div class="data-actions">
                <el-input
                  v-model="caseSearchKeyword"
                  placeholder="搜索用例数据"
                  clearable
                  style="width: 250px; margin-right: 12px"
                  @input="handleCaseSearch"
                >
                  <template #prefix>
                    <el-icon><Search /></el-icon>
                  </template>
                </el-input>
                <el-button type="primary" @click="handleExportCases">
                  <el-icon><Download /></el-icon>
                  导出数据
                </el-button>
              </div>
            </div>
          </template>
          <el-table
            :data="filteredCaseData"
            v-loading="caseLoading"
            stripe
            border
            style="width: 100%"
            max-height="600"
            :empty-text="'暂无用例数据'"
          >
            <el-table-column
              v-for="column in caseColumns"
              :key="column.prop"
              :prop="column.prop"
              :label="column.label"
              :min-width="column.minWidth || 150"
              :width="column.width"
              :show-overflow-tooltip="true"
            >
              <template #default="{ row }">
                <span v-if="typeof row[column.prop] === 'object'">
                  {{ JSON.stringify(row[column.prop]) }}
                </span>
                <span v-else>{{ row[column.prop] }}</span>
              </template>
            </el-table-column>
          </el-table>
          <div class="case-pagination" v-if="caseTotal > 0">
            <el-pagination
              v-model:current-page="caseCurrentPage"
              v-model:page-size="casePageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="caseTotal"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleCaseSizeChange"
              @current-change="handleCasePageChange"
            />
          </div>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Search, Download } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const caseLoading = ref(false)
const caseSearchKeyword = ref('')
const caseCurrentPage = ref(1)
const casePageSize = ref(20)
const caseColumns = ref([])

const datasetData = ref({
  id: null,
  name: '',
  description: '',
  dataCount: 0,
  createdAt: '',
  updatedAt: ''
})

const caseData = ref([])

// 计算过滤后的用例数据
const filteredCaseData = computed(() => {
  let filtered = caseData.value
  
  // 搜索过滤
  if (caseSearchKeyword.value) {
    const keyword = caseSearchKeyword.value.toLowerCase()
    filtered = caseData.value.filter(item => {
      return Object.values(item).some(value => {
        if (typeof value === 'string') {
          return value.toLowerCase().includes(keyword)
        }
        if (Array.isArray(value)) {
          return value.some(v => String(v).toLowerCase().includes(keyword))
        }
        return String(value).toLowerCase().includes(keyword)
      })
    })
  }
  
  // 分页
  const start = (caseCurrentPage.value - 1) * casePageSize.value
  const end = start + casePageSize.value
  return filtered.slice(start, end)
})

// 计算总数
const caseTotal = computed(() => {
  if (!caseSearchKeyword.value) {
    return caseData.value.length
  }
  const keyword = caseSearchKeyword.value.toLowerCase()
  return caseData.value.filter(item => {
    return Object.values(item).some(value => {
      if (typeof value === 'string') {
        return value.toLowerCase().includes(keyword)
      }
      if (Array.isArray(value)) {
        return value.some(v => String(v).toLowerCase().includes(keyword))
      }
      return String(value).toLowerCase().includes(keyword)
    })
  }).length
})

// 生成示例用例数据
const generateSampleCaseData = (datasetId) => {
  const dataMap = {
    1: [
      {
        id: 1,
        input: '你好，我想了解一下人工智能的发展历史',
        expected_output: '人工智能（AI）的发展可以追溯到20世纪50年代...',
        context: '用户询问AI历史',
        category: '知识问答',
        difficulty: '中等',
        tags: ['AI', '历史']
      },
      {
        id: 2,
        input: '请帮我写一个Python函数来计算斐波那契数列',
        expected_output: 'def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)',
        context: '代码生成任务',
        category: '代码生成',
        difficulty: '简单',
        tags: ['Python', '算法']
      },
      {
        id: 3,
        input: '今天天气怎么样？',
        expected_output: '我无法获取实时天气信息，建议您查看天气预报应用或网站',
        context: '日常对话',
        category: '对话理解',
        difficulty: '简单',
        tags: ['天气', '对话']
      },
      {
        id: 4,
        input: '请解释一下量子计算的基本原理',
        expected_output: '量子计算利用量子力学现象如叠加和纠缠来进行计算...',
        context: '科学知识查询',
        category: '知识问答',
        difficulty: '困难',
        tags: ['量子计算', '物理']
      },
      {
        id: 5,
        input: '帮我分析一下这段代码的时间复杂度',
        expected_output: '这段代码的时间复杂度是O(n²)，因为包含嵌套循环...',
        context: '代码分析',
        category: '代码分析',
        difficulty: '中等',
        tags: ['算法', '复杂度']
      }
    ],
    2: [
      {
        id: 1,
        task: '实现一个快速排序算法',
        language: 'Python',
        expected_code: 'def quicksort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    middle = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quicksort(left) + middle + quicksort(right)',
        test_cases: ['[3, 6, 8, 10, 1, 2, 1]', '[5, 2, 8, 1, 9]'],
        difficulty: '中等',
        category: '排序算法'
      },
      {
        id: 2,
        task: '创建一个React组件来显示用户列表',
        language: 'JavaScript',
        expected_code: 'function UserList({ users }) {\n    return (\n        <div>\n            {users.map(user => (\n                <div key={user.id}>{user.name}</div>\n            ))}\n        </div>\n    );\n}',
        test_cases: ['[{id: 1, name: "Alice"}, {id: 2, name: "Bob"}]'],
        difficulty: '简单',
        category: '前端开发'
      },
      {
        id: 3,
        task: '实现一个HTTP请求拦截器',
        language: 'JavaScript',
        expected_code: 'axios.interceptors.request.use(\n    config => {\n        config.headers.Authorization = `Bearer ${token}`;\n        return config;\n    },\n    error => Promise.reject(error)\n);',
        test_cases: ['GET /api/users', 'POST /api/data'],
        difficulty: '中等',
        category: '网络请求'
      }
    ],
    3: [
      {
        id: 1,
        question: '什么是黑洞？',
        answer: '黑洞是时空中的一个区域，其引力场极强，以至于任何物质和辐射都无法逃逸...',
        category: '科学',
        subcategory: '物理学',
        difficulty: '中等',
        source: '天文学基础'
      },
      {
        id: 2,
        question: '第一次世界大战的起因是什么？',
        answer: '第一次世界大战的起因包括：帝国主义国家间的矛盾、军备竞赛、民族主义...',
        category: '历史',
        subcategory: '世界史',
        difficulty: '中等',
        source: '世界历史'
      },
      {
        id: 3,
        question: '《红楼梦》的作者是谁？',
        answer: '《红楼梦》的作者是曹雪芹，前80回由曹雪芹创作，后40回一般认为是高鹗续写...',
        category: '文学',
        subcategory: '中国古典文学',
        difficulty: '简单',
        source: '中国文学史'
      },
      {
        id: 4,
        question: 'DNA的双螺旋结构是由谁发现的？',
        answer: 'DNA的双螺旋结构是由詹姆斯·沃森和弗朗西斯·克里克在1953年发现的...',
        category: '科学',
        subcategory: '生物学',
        difficulty: '中等',
        source: '分子生物学'
      }
    ]
  }
  return dataMap[datasetId] || []
}

// 格式化列标签
const formatColumnLabel = (key) => {
  const labelMap = {
    id: 'ID',
    input: '输入',
    expected_output: '期望输出',
    expected_code: '期望代码',
    context: '上下文',
    category: '类别',
    difficulty: '难度',
    tags: '标签',
    task: '任务',
    language: '编程语言',
    test_cases: '测试用例',
    question: '问题',
    answer: '答案',
    subcategory: '子类别',
    source: '来源'
  }
  return labelMap[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

// 获取列宽度
const getColumnWidth = (key, value) => {
  if (key === 'id') return 80
  if (typeof value === 'string' && value.length > 100) return 300
  if (typeof value === 'object') return 250
  return 150
}

// 加载数据集数据
const loadDatasetData = (datasetId) => {
  loading.value = true
  // 模拟API调用，实际应该从后端获取
  setTimeout(() => {
    // 模拟数据集数据
    const datasets = [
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
    ]
    
    const dataset = datasets.find(d => d.id === parseInt(datasetId))
    if (dataset) {
      datasetData.value = { ...dataset }
      // 加载用例数据
      loadCaseData(parseInt(datasetId))
    } else {
      ElMessage.error('数据集不存在')
      router.push('/datasets')
    }
    loading.value = false
  }, 300)
}

// 加载用例数据
const loadCaseData = (datasetId) => {
  caseLoading.value = true
  setTimeout(() => {
    const sampleData = generateSampleCaseData(datasetId)
    caseData.value = sampleData
    // 动态生成列
    if (sampleData.length > 0) {
      const firstRow = sampleData[0]
      caseColumns.value = Object.keys(firstRow).map(key => ({
        prop: key,
        label: formatColumnLabel(key),
        minWidth: getColumnWidth(key, firstRow[key])
      }))
    }
    caseLoading.value = false
  }, 500)
}

// 搜索用例数据
const handleCaseSearch = () => {
  caseCurrentPage.value = 1
}

const handleCaseSizeChange = () => {
  caseCurrentPage.value = 1
}

const handleCasePageChange = () => {
  // 分页变化由computed自动处理
}

const handleExportCases = () => {
  ElMessage.success('数据导出功能开发中...')
}

const goBack = () => {
  router.push('/datasets')
}

onMounted(() => {
  const datasetId = route.params.id
  if (datasetId) {
    loadDatasetData(datasetId)
  } else {
    ElMessage.error('数据集ID不存在')
    router.push('/datasets')
  }
})
</script>

<style scoped>
.dataset-detail-view {
  height: 100%;
}

.page-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.dataset-detail-view .info-card {
  margin-bottom: 20px;
}

.data-card {
  margin-bottom: 0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.data-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.data-actions {
  display: flex;
  align-items: center;
}

.case-pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
