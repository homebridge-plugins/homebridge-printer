import type { PluginConfig } from '@bwp91/plugin-ui-kit'

export interface Printer {
  address?: string
  name?: string
}

export function printersIn(config: PluginConfig | undefined): Printer[] {
  return Array.isArray(config?.printers)
    ? config.printers.filter(Boolean)
    : []
}

export function withAddress(config: PluginConfig | undefined): (Printer & { address: string })[] {
  return printersIn(config).filter((printer): printer is Printer & { address: string } => !!String(printer.address ?? '').trim())
}
