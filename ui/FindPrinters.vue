<script setup lang="ts">
/** Finds printers on the network, and tests the connection to the ones in the settings. */
import { ActionRow, changeConfig, errorText, getHost, NO_CHANGE, request, showError, useConfig } from '@bwp91/plugin-ui-kit'
import { computed, reactive, ref } from 'vue'

import { printersIn, withAddress } from './printers.js'

interface FoundPrinter {
  address: string
  host: string
  hostname: string
  model?: string | null
  name: string
  port: number
  secure: boolean
}

const config = useConfig()
const isSearching = ref(false)
const found = ref<FoundPrinter[]>()
const problem = ref('')
const tests = reactive<Record<string, { isGood?: boolean, text: string }>>({})

const printers = computed(() => withAddress(config.value))

const lower = (value: unknown) => String(value ?? '').trim().toLowerCase()

function isAdded(printer: FoundPrinter): boolean {
  return printers.value.map(({ address }) => lower(address)).some(address =>
    address === lower(printer.address) || address.includes(lower(printer.host)) || address.includes(lower(printer.hostname)))
}

async function search(): Promise<void> {
  isSearching.value = true
  found.value = undefined
  problem.value = ''
  try {
    found.value = (await request<{ printers: FoundPrinter[] }>('/discover', {})).printers
  } catch (error) {
    problem.value = `Search failed: ${errorText(error)}`
  }
  isSearching.value = false
}

async function add(printer: FoundPrinter): Promise<void> {
  // The normal port needs no full address
  const address = printer.port === 631 && !printer.secure
    ? printer.host
    : printer.address
  try {
    let isNew = true
    await changeConfig((newConfig) => {
      const list = printersIn(newConfig)
      isNew = !list.some(entry => lower(entry.address) === lower(address))
      if (!isNew) {
        return NO_CHANGE
      }
      const empty = list.find(entry => !lower(entry.address))
      if (empty) {
        empty.address = address
      } else {
        list.push({ address })
      }
      newConfig.printers = list
    })
    if (isNew) {
      getHost().toast.success(`Added ${address}. Click Save, then restart Homebridge.`)
    } else {
      getHost().toast.info('That printer is already in your settings.')
    }
  } catch (error) {
    showError(error)
  }
}

async function test(address: string): Promise<void> {
  tests[address] = { text: 'Contacting printer…' }
  try {
    const answer = await request('/test', { address })
    const inks = (answer.markers ?? []).map((marker: any) => `${marker.name} ${marker.level === null
      ? '?'
      : `${marker.level}%`}`).join(' · ')
    tests[address] = answer.ok
      ? { isGood: true, text: `✓ Connected – ${answer.model || 'printer'}${inks && ` – ${inks}`}` }
      : { isGood: false, text: `✕ ${answer.message || 'Could not reach the printer.'}` }
  } catch (error) {
    tests[address] = { isGood: false, text: `✕ ${errorText(error)}` }
  }
}
</script>

<template>
  <div class="mb-3">
    <button type="button" class="btn btn-primary mx-0" :disabled="isSearching" @click="search">
      {{ isSearching ? 'Searching for about 3 seconds…' : 'Find printers on my network' }}
    </button>
    <div aria-live="polite">
      <p v-if="problem" class="text-danger mt-2">
        {{ problem }}
      </p>
      <p v-if="found && !found.length" class="uk-muted mt-2">
        No printers answered. Make sure the printer is on and on the same network as Homebridge, or type its IP address in the form below.
      </p>
      <ul v-if="found?.length" class="list-group mt-2">
        <li v-for="printer in found" :key="printer.address" class="list-group-item d-flex justify-content-between align-items-center">
          <div class="pe-2">
            <!-- Without the end of the serial number, which many printers put behind their name -->
            <div>{{ printer.name.replace(/\s*\[[0-9a-f]{6}\]\s*$/i, '') }}</div>
            <div class="text-muted uk-small">
              {{ [printer.model, printer.host].filter(Boolean).join(' · ') }}
            </div>
          </div>
          <span v-if="isAdded(printer)" class="badge bg-secondary badge-secondary">Added</span>
          <button v-else type="button" class="btn btn-primary m-0 py-1" @click="add(printer)">
            Add
          </button>
        </li>
      </ul>
    </div>
    <ul v-if="printers.length" class="list-group mt-3">
      <ActionRow
        v-for="printer in printers"
        :key="printer.address"
        :title="printer.name?.trim() || 'Printer'"
        :text="printer.address"
        button-text="Test connection"
        :label="`Test connection to ${printer.name?.trim() || printer.address}`"
        @run="test(printer.address)"
      >
        <div
          v-if="tests[printer.address]"
          class="uk-small"
          :class="{ 'text-success': tests[printer.address].isGood, 'text-danger': tests[printer.address].isGood === false }"
          role="status"
        >
          {{ tests[printer.address].text }}
        </div>
      </ActionRow>
    </ul>
    <p v-if="config && !printers.length" class="uk-muted uk-small mt-2 mb-0">
      Enter your printer's IP address or .local name below, click <strong>Save</strong>, then restart Homebridge.
    </p>
  </div>
</template>
