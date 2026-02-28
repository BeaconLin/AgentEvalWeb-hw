<template>
  <div class="report-view">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <div>
            <el-button link @click="goBack">
              <el-icon><ArrowLeft /></el-icon>
              返回任务列表
            </el-button>
            <span class="card-title">评估报告 - {{ taskName }}</span>
          </div>
          <el-button type="primary" @click="handleExport">
            <el-icon><Download /></el-icon>
            导出报告
          </el-button>
        </div>
      </template>

      <div v-loading="loading">
        <!-- 任务概览 -->
        <el-card class="section-card" shadow="never">
          <template #header>
            <span class="section-title">任务概览</span>
          </template>
          <el-descriptions :column="3" border>
            <el-descriptions-item label="任务ID">{{ reportData.taskId }}</el-descriptions-item>
            <el-descriptions-item label="任务名称">{{ reportData.taskName }}</el-descriptions-item>
            <el-descriptions-item label="数据集">{{ reportData.datasetName }}</el-descriptions-item>
            <el-descriptions-item label="Agent名称">{{ reportData.agentName }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ reportData.completedAt }}</el-descriptions-item>
            <el-descriptions-item label="总耗时">{{ reportData.duration }}</el-descriptions-item>
          </el-descriptions>
        </el-card>

        <!-- 评估指标 -->
        <el-card class="section-card" shadow="never">
          <template #header>
            <span class="section-title">评估指标</span>
          </template>
          <div class="metrics-grid">
            <div class="metric-item" v-for="metric in reportData.metrics" :key="metric.name">
              <div class="metric-label">{{ metric.label }}</div>
              <div class="metric-value">{{ metric.value }}</div>
              <div class="metric-trend" v-if="metric.trend">
                <el-icon :class="metric.trend > 0 ? 'trend-up' : 'trend-down'">
                  <ArrowUp v-if="metric.trend > 0" />
                  <ArrowDown v-else />
                </el-icon>
                <span>{{ Math.abs(metric.trend) }}%</span>
              </div>
            </div>
          </div>
        </el-card>

        <!-- 详细统计 -->
        <el-card class="section-card" shadow="never">
          <template #header>
            <span class="section-title">详细统计</span>
          </template>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="stat-chart">
                <h4>准确率分布</h4>
                <div class="chart-placeholder">
                  <el-progress
                    type="dashboard"
                    :percentage="reportData.accuracy"
                    :color="getProgressColor(reportData.accuracy)"
                  />
                  <p>平均准确率: {{ reportData.accuracy }}%</p>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="stat-chart">
                <h4>响应时间分布</h4>
                <div class="chart-placeholder">
                  <el-statistic title="平均响应时间" :value="reportData.avgResponseTime">
                    <template #suffix>
                      <span>秒</span>
                    </template>
                  </el-statistic>
                  <el-statistic title="最快响应" :value="reportData.minResponseTime" style="margin-top: 16px">
                    <template #suffix>
                      <span>秒</span>
                    </template>
                  </el-statistic>
                  <el-statistic title="最慢响应" :value="reportData.maxResponseTime" style="margin-top: 16px">
                    <template #suffix>
                      <span>秒</span>
                    </template>
                  </el-statistic>
                </div>
              </div>
            </el-col>
          </el-row>
        </el-card>

        <!-- 评估结果详情 -->
        <el-card class="section-card" shadow="never">
          <template #header>
            <span class="section-title">评估结果详情</span>
          </template>
          <el-table
            :data="reportData.details"
            stripe
            style="width: 100%"
            max-height="500"
            :span-method="objectSpanMethod"
            border
          >
            <el-table-column prop="id" label="序号" width="80" align="center" />
            <el-table-column prop="s1Scene" label="S1场景" min-width="180" show-overflow-tooltip />
            <el-table-column prop="s2Scene" label="S2场景" min-width="180" show-overflow-tooltip />
            <el-table-column prop="level" label="分级" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="getLevelType(row.level)">
                  {{ row.level }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="score" label="分数" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="getScoreType(row.score)">
                  {{ row.score }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="b029Score" label="B029场景分" width="140" align="center">
              <template #default="{ row }">
                <span :class="getScoreClass(row.b029Score)">{{ row.b029Score }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="summary" label="一句话总结" min-width="250" show-overflow-tooltip />
          </el-table>
        </el-card>

        <!-- 错误分析 -->
        <el-card class="section-card" shadow="never" v-if="reportData.errors && reportData.errors.length > 0">
          <template #header>
            <span class="section-title">错误分析</span>
          </template>
          <el-table
            :data="reportData.errors"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="type" label="错误类型" width="150" />
            <el-table-column prop="count" label="数量" width="100" align="center" />
            <el-table-column prop="percentage" label="占比" width="120" align="center">
              <template #default="{ row }">
                {{ row.percentage }}%
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" />
          </el-table>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Download, ArrowUp, ArrowDown } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const taskName = ref('GPT-4对话能力评估')

const reportData = ref({
  taskId: 1,
  taskName: 'GPT-4对话能力评估',
  datasetName: '通用对话评估数据集',
  agentName: 'GPT-4',
  completedAt: '2024-01-20 15:30:00',
  duration: '5小时30分钟',
  accuracy: 87.5,
  avgResponseTime: 2.3,
  minResponseTime: 0.8,
  maxResponseTime: 5.2,
  metrics: [
    { name: 'accuracy', label: '准确率', value: '87.5%', trend: 2.3 },
    { name: 'response_time', label: '平均响应时间', value: '2.3秒', trend: -5.2 },
    { name: 'cost', label: '总成本', value: '$12.50', trend: -10.1 },
    { name: 'quality', label: '质量评分', value: '8.9/10', trend: 1.5 }
  ],
  details: [
    // S1场景1: 对话理解场景
    {
      id: 1,
      s1Scene: '对话理解场景',
      s2Scene: '多轮对话交互',
      level: 'L1',
      score: 92.5,
      b029Score: 88.3,
      summary: 'Agent能够准确理解用户意图，在多轮对话中保持上下文连贯性，整体表现优秀'
    },
    {
      id: 2,
      s1Scene: '对话理解场景',
      s2Scene: '多轮对话交互',
      level: 'L2',
      score: 87.2,
      b029Score: 84.5,
      summary: 'Agent能够准确理解用户意图，在多轮对话中保持上下文连贯性，整体表现优秀'
    },
    {
      id: 3,
      s1Scene: '对话理解场景',
      s2Scene: '意图识别',
      level: 'L1',
      score: 90.8,
      b029Score: 87.9,
      summary: '能够准确识别用户主要意图，理解能力强，但在处理复杂和模糊表达时存在一定偏差'
    },
    {
      id: 4,
      s1Scene: '对话理解场景',
      s2Scene: '意图识别',
      level: 'L2',
      score: 88.7,
      b029Score: 85.9,
      summary: '能够准确识别用户主要意图，理解能力强，但在处理复杂和模糊表达时存在一定偏差'
    },
    {
      id: 5,
      s1Scene: '对话理解场景',
      s2Scene: '意图识别',
      level: 'L3',
      score: 75.3,
      b029Score: 72.1,
      summary: '能够准确识别用户主要意图，理解能力强，但在处理复杂和模糊表达时存在一定偏差'
    },
    // S1场景2: 代码生成场景
    {
      id: 6,
      s1Scene: '代码生成场景',
      s2Scene: 'Python代码编写',
      level: 'L1',
      score: 89.5,
      b029Score: 86.2,
      summary: '生成的Python代码逻辑正确，质量较高，但在错误处理和代码注释方面还有改进空间'
    },
    {
      id: 7,
      s1Scene: '代码生成场景',
      s2Scene: 'Python代码编写',
      level: 'L2',
      score: 85.0,
      b029Score: 82.1,
      summary: '生成的Python代码逻辑正确，质量较高，但在错误处理和代码注释方面还有改进空间'
    },
    {
      id: 8,
      s1Scene: '代码生成场景',
      s2Scene: 'JavaScript函数实现',
      level: 'L1',
      score: 91.2,
      b029Score: 88.5,
      summary: 'JavaScript代码功能实现正确，但在代码风格、最佳实践应用和代码质量方面存在差异'
    },
    {
      id: 9,
      s1Scene: '代码生成场景',
      s2Scene: 'JavaScript函数实现',
      level: 'L2',
      score: 82.3,
      b029Score: 79.6,
      summary: 'JavaScript代码功能实现正确，但在代码风格、最佳实践应用和代码质量方面存在差异'
    },
    {
      id: 10,
      s1Scene: '代码生成场景',
      s2Scene: 'JavaScript函数实现',
      level: 'L3',
      score: 76.8,
      b029Score: 73.4,
      summary: 'JavaScript代码功能实现正确，但在代码风格、最佳实践应用和代码质量方面存在差异'
    },
    // S1场景3: 知识问答场景
    {
      id: 11,
      s1Scene: '知识问答场景',
      s2Scene: '科学知识查询',
      level: 'L1',
      score: 95.2,
      b029Score: 91.5,
      summary: '能够准确回答科学问题，提供详细的科学解释和相关背景知识，但在专业深度上存在差异'
    },
    {
      id: 12,
      s1Scene: '知识问答场景',
      s2Scene: '科学知识查询',
      level: 'L2',
      score: 88.6,
      b029Score: 85.3,
      summary: '能够准确回答科学问题，提供详细的科学解释和相关背景知识，但在专业深度上存在差异'
    },
    {
      id: 13,
      s1Scene: '知识问答场景',
      s2Scene: '历史知识查询',
      level: 'L1',
      score: 93.8,
      b029Score: 90.2,
      summary: '历史知识回答准确，能够提供详细的历史背景和时间线，但在细节准确性上需要改进'
    },
    {
      id: 14,
      s1Scene: '知识问答场景',
      s2Scene: '历史知识查询',
      level: 'L2',
      score: 86.4,
      b029Score: 83.1,
      summary: '历史知识回答准确，能够提供详细的历史背景和时间线，但在细节准确性上需要改进'
    }
  ],
  errors: [
    { type: '语法错误', count: 15, percentage: 1.2, description: '回答中存在语法错误' },
    { type: '信息不准确', count: 8, percentage: 0.6, description: '提供的信息不够准确' },
    { type: '回答不完整', count: 5, percentage: 0.4, description: '回答内容不完整' }
  ]
})

const getProgressColor = (percentage) => {
  if (percentage >= 80) return '#67c23a'
  if (percentage >= 60) return '#e6a23c'
  return '#f56c6c'
}

const getLevelType = (level) => {
  const typeMap = {
    'L1': 'success',
    'L2': 'warning',
    'L3': 'danger'
  }
  return typeMap[level] || 'info'
}

const getScoreType = (score) => {
  if (score >= 90) return 'success'
  if (score >= 80) return 'warning'
  return 'danger'
}

const getScoreClass = (score) => {
  if (score >= 90) return 'score-high'
  if (score >= 80) return 'score-medium'
  return 'score-low'
}

// 计算单元格合并
const objectSpanMethod = ({ row, column, rowIndex, columnIndex }) => {
  const data = reportData.value.details
  
  // S1场景列（索引1）合并
  if (columnIndex === 1) {
    const s1Scene = row.s1Scene
    let rowspan = 0
    let startIndex = rowIndex
    
    // 找到当前S1场景的起始位置
    for (let i = rowIndex; i >= 0; i--) {
      if (data[i].s1Scene === s1Scene) {
        startIndex = i
      } else {
        break
      }
    }
    
    // 如果是起始行，计算该S1场景的总行数
    if (startIndex === rowIndex) {
      for (let i = rowIndex; i < data.length; i++) {
        if (data[i].s1Scene === s1Scene) {
          rowspan++
        } else {
          break
        }
      }
      return {
        rowspan: rowspan,
        colspan: 1
      }
    } else {
      return {
        rowspan: 0,
        colspan: 0
      }
    }
  }
  
  // S2场景列（索引2）合并
  if (columnIndex === 2) {
    const s1Scene = row.s1Scene
    const s2Scene = row.s2Scene
    let rowspan = 0
    let startIndex = rowIndex
    
    // 找到当前S2场景的起始位置（在同一S1场景内）
    for (let i = rowIndex; i >= 0; i--) {
      if (data[i].s1Scene === s1Scene && data[i].s2Scene === s2Scene) {
        startIndex = i
      } else {
        break
      }
    }
    
    // 如果是起始行，计算该S2场景的总行数（在同一S1场景内）
    if (startIndex === rowIndex) {
      for (let i = rowIndex; i < data.length; i++) {
        if (data[i].s1Scene === s1Scene && data[i].s2Scene === s2Scene) {
          rowspan++
        } else {
          break
        }
      }
      return {
        rowspan: rowspan,
        colspan: 1
      }
    } else {
      return {
        rowspan: 0,
        colspan: 0
      }
    }
  }
  
  // 一句话总结列（索引6）合并 - 与S2场景相同的合并规则
  if (columnIndex === 6) {
    const s1Scene = row.s1Scene
    const s2Scene = row.s2Scene
    let rowspan = 0
    let startIndex = rowIndex
    
    // 找到当前S2场景的起始位置（在同一S1场景内）
    for (let i = rowIndex; i >= 0; i--) {
      if (data[i].s1Scene === s1Scene && data[i].s2Scene === s2Scene) {
        startIndex = i
      } else {
        break
      }
    }
    
    // 如果是起始行，计算该S2场景的总行数（在同一S1场景内）
    if (startIndex === rowIndex) {
      for (let i = rowIndex; i < data.length; i++) {
        if (data[i].s1Scene === s1Scene && data[i].s2Scene === s2Scene) {
          rowspan++
        } else {
          break
        }
      }
      return {
        rowspan: rowspan,
        colspan: 1
      }
    } else {
      return {
        rowspan: 0,
        colspan: 0
      }
    }
  }
}

const goBack = () => {
  router.push('/tasks')
}

const handleExport = () => {
  ElMessage.success('报告导出功能开发中...')
}

onMounted(() => {
  const taskId = route.params.id
  // 这里可以根据taskId加载实际的报告数据
  loading.value = false
})
</script>

<style scoped>
.report-view {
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
  margin-left: 16px;
}

.section-card {
  margin-bottom: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-top: 16px;
}

.metric-item {
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
  text-align: center;
}

.metric-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 8px;
}

.metric-trend {
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.trend-up {
  color: #67c23a;
}

.trend-down {
  color: #f56c6c;
}

.stat-chart {
  padding: 20px;
}

.stat-chart h4 {
  margin: 0 0 20px 0;
  font-size: 16px;
  color: #1f2937;
}

.chart-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
}

.chart-placeholder p {
  margin-top: 16px;
  color: #606266;
}

.score-high {
  color: #67c23a;
  font-weight: 600;
}

.score-medium {
  color: #e6a23c;
  font-weight: 600;
}

.score-low {
  color: #f56c6c;
  font-weight: 600;
}
</style>
