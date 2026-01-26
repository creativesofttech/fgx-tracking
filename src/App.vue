<template>
  <div class="shell">
    <header class="brand">
      <img src="https://fgxlogistics.com/images/logo_dark.svg" alt="FGX logo" />
    </header>

    <div class="panel glassy">
      <PublicTrackingView />
    </div>
  </div>
</template>

<script setup>
import PublicTrackingView from './views/PublicTrackingView.vue'
</script>
