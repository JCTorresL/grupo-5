import { createRouter, createWebHistory } from 'vue-router'
import { sessionIsActive } from '../features/auth/useAuth.ts'

import DashboardLayout from '../layouts/DashboardLayout.vue'
import LoginView from '../views/auth/LoginView.vue'
import DashboardView from '../views/dashboard/DashboardView.vue'
import ConversationView from '../views/dashboard/ConversationView.vue'
import OrderView from '../views/dashboard/OrderView.vue'
import ReportsView from '../views/dashboard/ReportsView.vue'
import LandingView from '../views/dashboard/LandingView.vue'
import ReportGeneral from '../components/reports/ReportGeneral.vue'
import ReportQueries from '../components/reports/ReportQueries.vue'
import ReportOrders from '../components/reports/ReportOrders.vue'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'landing',
      component: LandingView,
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: {
        guestOnly: true,
      },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardLayout,
      meta: {
        requiresAuth: true,
      },
      children: [
        {
          path: '',
          name: 'admin',
          component: DashboardView,
        },
        {
          path: '/conversation',
          name: 'conversation',
          component: ConversationView,
        },
        {
          path: '/order',
          name: 'order',
          component: OrderView,
        },
        {
          path: '/reports',
          name: 'reports',
          component: ReportsView,
          children: [
            {
              path: '/report-general',
              name: 'report-general',
              component: ReportGeneral,
            },
            {
              path: '/report-queries',
              name: 'report-queries',
              component: ReportQueries,
            },
            {
              path: '/report-orders',
              name: 'report-orders',
              component: ReportOrders,
            },
          ]
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'login' },
    },
  ],

  scrollBehavior: (to) => to.name === 'landing' && to.hash
    ? { el: to.hash }
    : { top: 0 },
})

router.beforeEach(async (to) => {

  const isAuthenticated = await sessionIsActive()

  if (to.meta.requiresAuth && !isAuthenticated) {
    return { name: 'login' }
  }

  if (to.meta.guestOnly && isAuthenticated) {
    return { name: 'dashboard' }
  }

  return true

})

export default router
