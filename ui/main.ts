import { definePluginUi, NO_CHANGE, settingsTab, supportTab } from '@bwp91/plugin-ui-kit'

import logo from '../branding/Homebridge_x_Printer.svg'
import Dashboard from './Dashboard.vue'
import FindPrinters from './FindPrinters.vue'
import { withAddress } from './printers.js'

export default definePluginUi({
  name: 'homebridge-printer',
  logo: { src: logo, width: '60%' },
  firstConfig: {
    name: 'Printer',
    dashboard: { enabled: true, port: 8587 },
    printers: [
      { address: '' },
    ],
  },
  opens: config => withAddress(config).length
    ? 'printers'
    : 'settings',
  // The settings of SeydX's homebridge-printer have a list `printer`, and a `switchType` where these two words mean "no switch".
  // The settings form knows neither, so without this it would show no printer
  prepare: (config) => {
    if (Array.isArray(config.printers) || !Array.isArray(config.printer) || !config.printer.length) {
      return NO_CHANGE
    }
    config.printers = config.printer.map((printer: any) => /^(?:characteristic|none)$/i.test(printer?.switchType)
      ? { onlineSwitch: false, printingSwitch: false, ...printer }
      : printer)
  },
  tabs: [
    settingsTab({ component: FindPrinters }),
    { id: 'printers', component: Dashboard, label: 'My Printers' },
    supportTab(),
  ],
})
