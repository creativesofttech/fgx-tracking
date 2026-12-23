import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import PublicTrackingView from './views/PublicTrackingView.vue'
import './style.css'

const routes = [
  { path: '/', component: PublicTrackingView },
  { path: '/shipment-tracking', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

const app = createApp(App)
app.use(router)
// The tracking view reads query parameters on mount; wait for initial navigation.
router.isReady().then(() => app.mount('#app'))
