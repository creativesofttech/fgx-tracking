<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/api/http'
const route = useRoute()
const query = ref(''), busy = ref(false), error = ref(''), result = ref(null)
const steps = ['pickup_pending', 'in_transit', 'out_for_delivery', 'delivered']
const labels = { pickup_pending: 'Pickup Pending', in_transit: 'In Transit', out_for_delivery: 'Out For Delivery', delivered: 'Delivered', exception: 'Shipment Exception', returned: 'Returned', cancelled: 'Cancelled', unknown: 'Shipment Update', pending_awb: 'Awaiting Shipment Updates', awaiting_tracking: 'Awaiting Shipment Updates' }
const label = status => labels[status] || 'Shipment Update'
const progress = computed(() => steps.indexOf(result.value?.status))
const date = value => {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not available yet'
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).formatToParts(new Date(value))
  const part = type => parts.find(p => p.type === type)?.value || ''
  return `${part('day')} ${part('month')} ${part('year')}, ${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()} (IST)`
}
async function search(refresh = false) {
  if (busy.value) return
  const reference = refresh ? result.value?.shipment_id : query.value.trim().replace(/^#/, '')
  if (!reference) { error.value = 'Enter your shipment ID or tracking number.'; return }
  error.value = ''
  if (!refresh) result.value = null
  busy.value = true
  try {
    const response = await api.post('/public/track', { reference, refresh: true })
    result.value = response.data.data
  } catch (err) {
    const routeMissing = err.response?.status === 404 && /route .* could not be found/i.test(err.response?.data?.message || '')
    error.value = routeMissing ? 'Tracking service is temporarily unavailable. Please try again later.' : err.response?.status === 429 ? 'Too many requests. Please wait a minute and try again.' : err.response?.status === 404 ? 'Shipment not found. Please check your shipment ID or tracking number.' : 'Unable to load tracking right now. Please try again shortly.'
  } finally { busy.value = false }
}
onMounted(() => {
  const initial = route.query.trackingid || route.query.trackingId || route.query.reference
  if (typeof initial === 'string') { query.value = initial; search() }
})
</script>
<template>
  <section aria-labelledby="tracking-title">
    <h1 id="tracking-title">Track your shipment</h1>
    <form class="search-form" @submit.prevent="search()">
      <label for="reference">Shipment ID or tracking number</label>
      <div class="input-row">
        <input id="reference" v-model="query" maxlength="150" placeholder="e.g. FGX23000002" autocomplete="off" required />
        <button type="submit" :disabled="busy">{{ busy ? 'Loading…' : 'Track shipment' }}</button>
      </div>
    </form>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    <section v-if="result" class="journey" aria-labelledby="journey-title" :aria-busy="busy">
      <header class="journey-heading">
        <h2 id="journey-title">Shipment journey</h2>
        <button class="refresh-btn" type="button" :disabled="busy || !result.can_refresh" @click="search(true)"><i class="pi pi-refresh" aria-hidden="true" /> {{ busy ? 'Refreshing…' : 'Refresh' }}</button>
      </header>
      <p class="shipment-id">Shipment ID: <strong>#{{ result.shipment_id }}</strong></p>
      <p class="muted update">Last successful update: {{ date(result.last_success_at) }}</p>
      <dl class="shipment-facts">
        <div><dt>Shipper</dt><dd>{{ result.shipper_name || 'Not supplied' }}</dd></div>
        <div><dt>Destination</dt><dd>{{ result.destination || 'Not supplied' }}</dd></div>
      </dl>
      <p v-if="result.message" class="notice" role="status">{{ result.message }}</p>
      <ol class="milestones" aria-label="Delivery progress">
        <li v-for="(step, index) in steps" :key="step" :class="{ reached: progress >= index }" :aria-current="result.status === step ? 'step' : undefined"><i :class="progress >= index ? 'pi pi-check-circle' : 'pi pi-circle'" aria-hidden="true" /><span>{{ label(step) }}</span></li>
      </ol>
      <p v-if="['exception', 'returned', 'cancelled'].includes(result.status)" class="notice">{{ label(result.status) }}</p>
      <ol v-if="result.events?.length" class="timeline" aria-label="Shipment history">
        <li v-for="(event, index) in result.events" :key="index">
          <span class="timeline-dot" aria-hidden="true" />
          <time :datetime="event.occurred_at || undefined">{{ event.occurred_at ? date(event.occurred_at) : 'Scan time not supplied' }}</time>
          <h3>{{ label(event.status) }}</h3>
          <p v-if="event.location" class="location"><i class="pi pi-map-marker" aria-hidden="true" /> {{ event.location }}</p>
        </li>
      </ol>
      <p v-else class="empty">No tracking scans yet. Updates will appear here when available.</p>
    </section>
  </section>
</template>
