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

createApp(App).use(router).mount('#app')
