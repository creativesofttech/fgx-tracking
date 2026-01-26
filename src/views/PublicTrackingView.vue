<template>
  <div>
    <div>
        <h2 class="hero-title">Shipment Tracking</h2>
      </div>
    <div class="card-header">
      <p class="label">Tracking input</p>
      <span class="muted small">Enter reference</span>
    </div>
    <div class="input-row">
      <input
        v-model="query"
        class="text-input"
        type="text"
        placeholder="Enter tracking / booking reference / forward number"
      />
      <button class="pill-btn" :disabled="submitting" @click="handleSubmit" type="button">
        {{ submitting ? 'Searching...' : 'Submit' }}
      </button>
      <button class="icon-btn" title="Reset" @click="handleReset" type="button">
        <i class="pi pi-refresh"></i>
      </button>
    </div>
    <p v-if="formError" class="error-text">{{ formError }}</p>
    <p v-if="requestError" class="error-text">{{ requestError }}</p>

    <div v-if="hasResult" class="result-card panel">
      <div class="result-header">
        <div>
          <p class="eyebrow">Tracking Result</p>
          <h3 class="hero-title">
            {{ trackingData?.Status || 'Tracking details' }}
            <span v-if="trackingData?.AWBNo" class="badge">AWB {{ trackingData.AWBNo }}</span>
            <span v-if="trackingData?.CourierName" class="badge muted-badge">{{ trackingData.CourierName }}</span>
          </h3>
          <p class="muted" v-if="bookingMeta?.service_provider">
            Provider: {{ bookingMeta.service_provider }} | Booking type: {{ bookingMeta.booking_type || 'N/A' }}
          </p>
        </div>
        <div class="meta-block">
          <p class="label">Forward Number</p>
          <p class="value">{{ bookingMeta?.forward_number || query }}</p>
          <p class="muted small" v-if="bookingMeta?.booking_reference">Ref: {{ bookingMeta.booking_reference }}</p>
        </div>
      </div>

      <div class="summary-grid" v-if="trackingData">
        <div class="summary-card">
          <p class="label">Origin</p>
          <p class="value">{{ trackingData.Origin || '-' }}</p>
          <p class="muted small">{{ trackingData.Origin_Country || 'Origin country not set' }}</p>
        </div>
        <div class="summary-card">
          <p class="label">Destination</p>
          <p class="value">{{ trackingData.Destination || '-' }}</p>
          <p class="muted small">{{ trackingData.Destination_Country || 'Destination country not set' }}</p>
        </div>
        <div class="summary-card">
          <p class="label">Vendor</p>
          <p class="value">{{ trackingData.VendorName || trackingData.VendorName2 || trackingData.CourierName || 'N/A' }}</p>
          <p class="muted small">{{ trackingData.ServiceName || 'Service not provided' }}</p>
        </div>
        <div class="summary-card">
          <p class="label">Booked On</p>
          <p class="value">{{ trackingData.BookingDate1 || trackingData.BookingDate || '-' }}</p>
          <p class="muted small">Time: {{ trackingData.BookTime || '—' }}</p>
        </div>
        <div class="summary-card">
          <p class="label">Delivery</p>
          <p class="value">{{ trackingData.DeliveryDate1 || trackingData.DeliveryDate || trackingData.DeliveredDateTime || 'Pending' }}</p>
          <p class="muted small">Time: {{ trackingData.DeliveryTime1 || trackingData.DeliveryTime || '—' }}</p>
        </div>
        <div class="summary-card">
          <p class="label">Weight</p>
          <p class="value">{{ trackingData.Weight || '-' }}</p>
          <p class="muted small">Reference: {{ trackingData.RefNo || '—' }}</p>
        </div>
      </div>

      <div class="timeline" v-if="events.length">
        <div class="timeline-head">
          <p class="label">Events</p>
          <span class="muted small">Most recent first</span>
        </div>
        <div class="timeline-list">
          <div v-for="(event, idx) in events" :key="idx" class="timeline-item">
            <div class="bullet"></div>
            <div class="timeline-content">
              <div class="event-top">
                <p class="value">{{ event.Status || 'Status update' }}</p>
                <span class="muted small">{{ event.EventDate1 || event.EventDate }} {{ event.EventTime1 || event.EventTime }}</span>
              </div>
              <p class="muted">{{ event.Location || 'Location not specified' }}</p>
              <p v-if="event.Remark" class="muted small">{{ event.Remark }}</p>
            </div>
          </div>
        </div>
      </div>

      <p v-else class="muted">No events returned for this tracking number.</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/api/http'

const route = useRoute()
const query = ref('')
const submitting = ref(false)
const formError = ref('')
const requestError = ref('')
const trackingData = ref(null)
const events = ref([])
const bookingMeta = ref(null)

const hasResult = computed(() => !!trackingData.value || events.value.length > 0)

const parseStamp = (event) => {
  const [day, month, year] = (event.EventDate || '').split('/').map((v) => parseInt(v, 10))
  const time = event.EventTime || ''
  const hours = parseInt(time.slice(0, 2) || '0', 10)
  const minutes = parseInt(time.slice(2) || '0', 10)
  return new Date(year || 0, (month || 1) - 1, day || 1, hours, minutes).getTime()
}

const normalizeEvents = (list) => {
  const safeList = Array.isArray(list) ? list : []
  return safeList.slice().sort((a, b) => parseStamp(b) - parseStamp(a))
}

const handleSubmit = async () => {
  formError.value = ''
  requestError.value = ''
  trackingData.value = null
  events.value = []
  bookingMeta.value = null

  if (!query.value.trim()) {
    formError.value = 'Enter a forward number to search.'
    return
  }

  submitting.value = true
  try {
    const { data } = await api.post('/public/track', {
      forward_number: query.value.trim(),
    })
    trackingData.value = data?.data?.tracking || null
    events.value = normalizeEvents(data?.data?.events || [])
    bookingMeta.value = data?.data?.booking || null
  } catch (err) {
    requestError.value = err.response?.data?.message || 'Unable to fetch tracking details.'
  } finally {
    submitting.value = false
  }
}

const handleReset = () => {
  query.value = ''
  formError.value = ''
  requestError.value = ''
  trackingData.value = null
  events.value = []
  bookingMeta.value = null
}

const getInitialTracking = () => {
  const qs = route.query || {}
  const direct =
    qs.trackingid ||
    qs.trackingId ||
    new URLSearchParams(window.location.search).get('trackingid') ||
    new URLSearchParams(window.location.search).get('trackingId')
  return direct ? String(direct) : ''
}

onMounted(() => {
  const initial = getInitialTracking()
  if (initial) {
    query.value = initial
    handleSubmit()
  }
})
</script>
