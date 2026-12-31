<script setup lang="ts">
/** Finds printers on the network, and tests the connection to the ones in the settings. */
import { ActionRow, ButtonRow, changeConfig, EmptyText, errorText, getHost, NO_CHANGE, NoticeBox, request, showError, UiCard, useConfig } from '@bwp91/plugin-ui-kit'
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
  <div>
    <UiCard title="Find Printers" text="Searches your network for printers. To add one by hand, enter its IP address or .local name in the form below.">
      <ButtonRow>
        <button type="button" class="btn btn-primary" :disabled="isSearching" @click="search">
          {{ isSearching ? 'Searching…' : 'Search' }}
        </button>
      </ButtonRow>
      <div aria-live="polite">
        <EmptyText v-if="isSearching">
          This takes about 3 seconds.
        </EmptyText>
        <NoticeBox v-if="problem" kind="error">
          {{ problem }}
        </NoticeBox>
        <EmptyText v-if="found && !found.length">
          No printer answered. Make sure the printer is on and on the same network as Homebridge, or enter its IP address in the form below.
        </EmptyText>
        <ul v-if="found?.length" class="list-group">
          <!-- Without the end of the serial number, which many printers put behind their name -->
          <ActionRow
            v-for="printer in found"
            :key="printer.address"
            :title="printer.name.replace(/\s*\[[0-9a-f]{6}\]\s*$/i, '')"
            :text="[printer.model, printer.host].filter(Boolean).join(' · ')"
            button-text="Add"
            :label="`Add ${printer.name}`"
            :done="isAdded(printer) ? 'Added' : undefined"
            @run="add(printer)"
          />
        </ul>
      </div>
    </UiCard>
    <UiCard v-if="printers.length" title="Test Connection">
      <ul class="list-group">
        <ActionRow
          v-for="printer in printers"
          :key="printer.address"
          :title="printer.name?.trim() || 'Printer'"
          :text="printer.address"
          button-text="Test"
          :label="`Test connection to ${printer.name?.trim() || printer.address}`"
          @run="test(printer.address)"
        >
          <div
            v-if="tests[printer.address]"
            class="uk-hint"
            :class="{ 'text-success': tests[printer.address].isGood, 'text-danger': tests[printer.address].isGood === false }"
            role="status"
          >
            {{ tests[printer.address].text }}
          </div>
        </ActionRow>
      </ul>
    </UiCard>
  </div>
</template>
