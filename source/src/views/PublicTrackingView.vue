<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/api/http'
const route = useRoute()
const query = ref(''), busy = ref(false), error = ref(''), result = ref(null)
const expanded = ref(false), copied = ref(false), copyError = ref(''), helpOpen = ref(false)
const year = new Date().getFullYear()
const stages = [
  { status: 'pickup_pending', label: 'Pickup', icon: 'pi pi-box' },
  { status: 'in_transit', label: 'In transit', icon: 'pi pi-send' },
  { status: 'out_for_delivery', label: 'Out for delivery', icon: 'pi pi-truck' },
  { status: 'delivered', label: 'Delivered', icon: 'pi pi-check-circle' },
]
const labels = { pickup_pending: 'Pickup pending', in_transit: 'In transit', out_for_delivery: 'Out for delivery', delivered: 'Delivered', exception: 'Shipment exception', returned: 'Returned', cancelled: 'Cancelled', unknown: 'Shipment update', pending_awb: 'Awaiting shipment updates', awaiting_tracking: 'Awaiting shipment updates' }
const label = status => labels[status] || 'Shipment update'
const statusDescriptions = { pickup_pending: 'Your shipment is awaiting pickup.', in_transit: 'Your shipment is on its way to the destination.', out_for_delivery: 'Your shipment has reached the local delivery stage.', delivered: 'Your shipment has been delivered.', exception: 'Your shipment requires attention. Check the latest tracking activity.', returned: 'Your shipment has been marked as returned.', cancelled: 'This shipment has been cancelled.' }
const progress = computed(() => stages.findIndex(s => s.status === result.value?.status))
const events = computed(() => result.value?.events || [])
const visibleEvents = computed(() => expanded.value ? events.value : events.value.slice(0, 4))
const latestLocation = computed(() => events.value.find(e => e.location)?.location || result.value?.destination || 'Location not supplied')
const badge = computed(() => ({ delivered: 'Delivery completed', cancelled: 'Shipment cancelled', returned: 'Shipment returned', exception: 'Attention required', out_for_delivery: 'Delivery in progress', in_transit: 'Shipment in progress', pickup_pending: 'Awaiting pickup' })[result.value?.status] || 'Awaiting update')
const eventIcon = status => ({ delivered: 'pi pi-check-circle', out_for_delivery: 'pi pi-truck', in_transit: 'pi pi-send', pickup_pending: 'pi pi-box', exception: 'pi pi-exclamation-circle', cancelled: 'pi pi-times-circle', returned: 'pi pi-replay' })[status] || 'pi pi-map-marker'
function format(value, mode = 'full') {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not available yet'
  const d = new Date(value)
  if (mode === 'day') return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' }).format(d)
  if (mode === 'time') return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }).format(d).toUpperCase() + ' IST'
  return format(value, 'day') + ', ' + format(value, 'time')
}
async function search(refresh = false) {
  if (busy.value) return
  const reference = refresh ? result.value?.shipment_id : query.value.trim().replace(/^#/, '')
  if (!reference) { error.value = 'Enter your shipment ID or tracking number.'; return }
  error.value = ''; copyError.value = ''; copied.value = false
  if (!refresh) { result.value = null; expanded.value = false }
  busy.value = true
  try {
    const response = await api.post('/public/track', { reference, refresh: true })
    result.value = response.data.data
  } catch (err) {
    const routeMissing = err.response?.status === 404 && /route .* could not be found/i.test(err.response?.data?.message || '')
    error.value = routeMissing ? 'Tracking service is temporarily unavailable. Please try again later.' : err.response?.status === 429 ? 'Too many requests. Please wait a minute and try again.' : err.response?.status === 404 ? 'Shipment not found. Please check your shipment ID or tracking number.' : 'Unable to load tracking right now. Please try again shortly.'
  } finally { busy.value = false }
}
async function copyId() {
  try { await navigator.clipboard.writeText(result.value.shipment_id); copied.value = true; copyError.value = ''; setTimeout(() => copied.value = false, 2500) }
  catch { copyError.value = 'Copy is unavailable. Select the shipment ID to copy it.' }
}
onMounted(() => {
  const initial = route.query.trackingid || route.query.trackingId || route.query.reference
  if (typeof initial === 'string') { query.value = initial; search() }
})
</script>
<template>
  <header class="topbar"><div class="topbar-inner">
    <a href="/" class="brand" aria-label="FGX tracking home"><img src="https://fgxlogistics.com/images/logo_dark.svg" alt="FGX Logistics" /></a>
    <nav aria-label="Tracking navigation"><span class="portal-label">Tracking portal</span><button class="button button-outline help-button" type="button" :aria-expanded="helpOpen" aria-controls="tracking-help" @click="helpOpen = !helpOpen"><i class="pi pi-question-circle" aria-hidden="true" /> Tracking help</button></nav>
  </div></header>
  <main class="shell">
    <section v-if="helpOpen" id="tracking-help" class="help-panel card"><h2>Tracking help</h2><p>Enter the FGX shipment ID or tracking number provided with your booking. Shared tracking links load automatically. If tracking is unavailable, check the reference or contact the team that booked your shipment.</p></section>
    <header class="page-heading"><div><h1>Track your shipment</h1><p>Find the latest status and follow your shipment's journey.</p></div><span class="portal-mark"><i class="pi pi-shield" aria-hidden="true" /> FGX Tracking Portal</span></header>
    <form class="search-form card" @submit.prevent="search()">
      <label for="reference">Shipment ID or tracking number</label>
      <div class="input-row"><div class="input-wrap"><i class="pi pi-search" aria-hidden="true" /><input id="reference" v-model="query" maxlength="150" placeholder="e.g. FGX23000002" autocomplete="off" required /></div><button class="button button-primary" type="submit" :disabled="busy"><i :class="busy ? 'pi pi-spinner pi-spin' : 'pi pi-search'" aria-hidden="true" />{{ busy ? 'Loading...' : 'Track shipment' }}</button></div>
      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>
    <div v-if="result" class="tracking-results" :aria-busy="busy">
      <header class="section-heading overview-heading"><h2>Shipment overview</h2><div class="update-tools"><span class="updated"><i class="pi pi-clock" aria-hidden="true" /> Last successful update: {{ format(result.last_success_at) }}</span><button class="button button-outline refresh-button" type="button" :disabled="busy || !result.can_refresh" @click="search(true)"><i :class="busy ? 'pi pi-spinner pi-spin' : 'pi pi-refresh'" aria-hidden="true" />Refresh</button></div></header>
      <p v-if="result.message" class="notice" role="status">{{ result.message }}</p>
      <div class="overview-grid">
        <section class="status-card" :class="{ 'status-attention': ['exception', 'cancelled', 'returned'].includes(result.status) }" aria-labelledby="status-heading">
          <div class="status-content"><span class="status-symbol"><i :class="eventIcon(result.status)" aria-hidden="true" /></span><div><p class="status-eyebrow">Last confirmed status</p><h2 id="status-heading">{{ label(result.status) }}</h2></div></div>
          <p class="status-description">{{ statusDescriptions[result.status] || 'Tracking updates will appear here when available.' }}</p>
          <div class="status-footer"><span><i class="pi pi-map-marker" aria-hidden="true" />{{ latestLocation }}</span><span class="status-badge"><span class="status-dot" />{{ badge }}</span></div>
        </section>
        <section class="details-card card" aria-labelledby="details-heading"><header class="section-heading"><h2 id="details-heading">Shipment details</h2><i class="pi pi-box muted" aria-hidden="true" /></header>
          <div class="reference-box"><div><span>Shipment ID</span><strong>{{ result.shipment_id }}</strong></div><button class="copy-button" :aria-label="copied ? 'Shipment ID copied' : 'Copy shipment ID'" type="button" @click="copyId"><i :class="copied ? 'pi pi-check' : 'pi pi-copy'" aria-hidden="true" /></button></div>
          <p v-if="copyError" role="alert" class="error-text">{{ copyError }}</p><span v-if="copied" class="sr-only" role="status">Shipment ID copied</span>
          <dl class="shipment-facts"><div><dt>Receiver name</dt><dd>{{ result.receiver_name || 'Not supplied' }}</dd></div><div><dt>Destination</dt><dd><i class="pi pi-map-marker" aria-hidden="true" />{{ result.destination || 'Not supplied' }}</dd></div></dl>
        </section>
      </div>
      <section class="journey-card card" aria-labelledby="journey-heading"><header class="section-heading"><h2 id="journey-heading">Shipment journey</h2><span class="muted small">{{ progress < 0 ? 'Awaiting stage update' : `${progress + 1} of 4 stages` }}</span></header>
        <ol class="milestones" aria-label="Delivery progress"><li v-for="(stage, index) in stages" :key="stage.status" :class="{ completed: progress > index || result.status === 'delivered', current: progress === index && result.status !== 'delivered' }" :aria-current="progress === index ? 'step' : undefined"><span class="stage-line" aria-hidden="true" /><span class="stage-icon"><i :class="stage.icon" aria-hidden="true" /></span><strong>{{ stage.label }}</strong><small>{{ progress > index || result.status === 'delivered' ? 'Completed' : progress === index ? 'Current stage' : 'Awaiting update' }}</small></li></ol>
      </section>
      <section class="activity-card card" aria-labelledby="activity-heading"><header class="section-heading"><h2 id="activity-heading">Tracking activity</h2><span class="muted small">Times shown in IST</span></header>
        <ol v-if="events.length" id="tracking-activity" class="activity-list"><li v-for="(event, index) in visibleEvents" :key="index" :class="{ latest: index === 0 }"><span class="activity-icon"><i :class="eventIcon(event.status)" aria-hidden="true" /></span><div class="activity-description"><div class="activity-label"><h3>{{ label(event.status) }}</h3><span v-if="index === 0" class="latest-badge">Latest update</span></div><p v-if="event.location"><i class="pi pi-map-marker" aria-hidden="true" />{{ event.location }}</p></div><time :datetime="event.occurred_at || undefined"><span>{{ event.occurred_at ? format(event.occurred_at, 'day') : 'Scan time not supplied' }}</span><small v-if="event.occurred_at">{{ format(event.occurred_at, 'time') }}</small></time></li></ol>
        <p v-else class="empty">No tracking scans yet. Updates will appear here when available.</p>
        <footer v-if="events.length" class="activity-footer"><span class="muted small">Showing {{ visibleEvents.length }} of {{ events.length }} events</span><button v-if="events.length > 4" class="text-button" type="button" :aria-expanded="expanded" aria-controls="tracking-activity" @click="expanded = !expanded">{{ expanded ? 'Show less activity' : 'View all activity' }}<i :class="expanded ? 'pi pi-angle-up' : 'pi pi-angle-down'" aria-hidden="true" /></button></footer>
      </section>
    </div>
    <footer class="page-footer"><span>&copy; {{ year }} FGX Logistics</span><span><i class="pi pi-clock" aria-hidden="true" /> Tracking updates shown in IST</span></footer>
  </main>
</template>
