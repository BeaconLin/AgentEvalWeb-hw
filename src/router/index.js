import { createRouter, createWebHistory } from 'vue-router'

const DatasetView = () =>
    import ('../views/DatasetView.vue')
const DatasetDetailView = () =>
    import ('../views/DatasetDetailView.vue')
const TaskView = () =>
    import ('../views/TaskView.vue')
const TaskReportView = () =>
    import ('../views/TaskReportView.vue')

const router = createRouter({
    history: createWebHistory(
        import.meta.env.BASE_URL),
    routes: [{
            path: '/',
            redirect: '/datasets'
        },
        {
            path: '/datasets',
            name: 'datasets',
            component: DatasetView,
        },
        {
            path: '/datasets/:id',
            name: 'dataset-detail',
            component: DatasetDetailView,
        },
        {
            path: '/tasks',
            name: 'tasks',
            component: TaskView,
        },
        {
            path: '/tasks/:id/report',
            name: 'task-report',
            component: TaskReportView,
        },
    ],
})

export default router