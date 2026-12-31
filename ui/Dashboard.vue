<script setup lang="ts">
/** The dashboard of the web page that the plugin serves, with the same code. */
import { readConfig, request, useConfig } from '@bwp91/plugin-ui-kit'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { withAddress } from './printers.js'

import '../lib/dashboard-page/dashboard.css'
import '../lib/dashboard-page/dashboard.js'

const REFRESH_MS = 6000

const config = useConfig()
const place = ref<HTMLElement>()
let timer: ReturnType<typeof setInterval> | undefined

/** The address of the web page, or nothing when it is turned off. */
const webPage = computed(() => {
  const { enabled, port } = config.value?.dashboard ?? {}
  return config.value && enabled !== false
    ? `http://${location.hostname}:${Number(port) || 8587}/`
    : ''
})

async function load(): Promise<unknown> {
  const newConfig = await readConfig()
  const printers = withAddress(newConfig)
  return printers.length
    ? await request('/status', { dashboard: newConfig?.dashboard ?? {}, printers })
    : { printers: [] }
}

onMounted(() => {
  ;(window as any).HPDashboard.mount(place.value, {
    load,
    subscribe(draw: (data: unknown) => void) {
      // When one answer is missing, the last one stays on the page
      timer = setInterval(() => load().then(draw, () => {}), REFRESH_MS)
    },
  })
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div>
    <div ref="place" class="printers mb-3" />
    <div v-if="webPage" class="text-center">
      <a :href="webPage" class="btn btn-primary" target="_blank" rel="noreferrer noopener">Open full-screen dashboard</a>
    </div>
  </div>
</template>

<style>
/* The web page has more room than this one */
.printers .hp-card {
  padding: 22px 26px;
}

.printers .hp-name {
  font-size: clamp(28px, 5vw, 44px);
}

.printers .hp-model {
  font-size: clamp(15px, 2vw, 21px);
  margin-bottom: 16px;
}

.printers .hp-printer-svg {
  max-width: 460px;
}
</style>
