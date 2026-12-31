import { flushPromises, openPage } from '@bwp91/plugin-ui-kit/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ui from './main.js'
import sample, { printerStatus } from './sample.js'

type Page = Awaited<ReturnType<typeof openPage>>['page']
let openPages: Page[] = []

afterEach(() => {
  openPages.forEach(page => page.unmount())
  openPages = []
  vi.useRealTimers()
  document.body.innerHTML = ''
})

async function open(data: Record<string, any> = {}) {
  const opened = await openPage(ui, {
    ...sample,
    ...data,
    requests: {
      ...sample.requests,
      ...data.requests,
    },
  }, 'Printer')
  openPages.push(opened.page)
  return opened
}

describe('the settings page', () => {
  it('opens on the printers, and keeps all settings as they were when a user looks around and saves', async () => {
    const { click, host, text } = await open()
    expect(host.isFormShown).toBe(false)
    expect(text()).toContain('Estimated supply levels')
    for (const { label } of [...ui.tabs, ui.tabs[0]]) {
      await click(label)
    }
    expect(host.isFormShown).toBe(true)
    expect(host.save()).toEqual([
      { platform: 'Printer', ...sample.config },
    ])
  })

  it('gives a new user an empty printer to fill in', async () => {
    const { click, host, text } = await open({ config: undefined })
    await click('Continue →')
    expect(host.isFormShown).toBe(true)
    expect(text()).toContain('enter its IP address or .local name in the form below')
    expect(host.save()).toEqual([
      {
        platform: 'Printer',
        name: 'Printer',
        dashboard: { enabled: true, port: 8587 },
        printers: [
          { address: '' },
        ],
      },
    ])
  })

  it('opens the settings when there is no printer yet', async () => {
    const config = {
      name: 'Printer',
      printers: [
        { address: ' ' },
      ],
    }
    const { host } = await open({ config })
    expect(host.isFormShown).toBe(true)
    expect(host.save()).toEqual([
      { platform: 'Printer', ...config },
    ])
  })
})

describe('the settings of homebridge-printer by SeydX', () => {
  it('get a list that the settings form can show', async () => {
    const { host } = await open({
      config: {
        name: 'Old',
        printer: [
          { name: 'Hall', address: '192.168.1.50', polling: 9 },
          { name: 'Shed', address: '192.168.1.51', switchType: 'NONE' },
        ],
      },
    })
    expect(host.save()[0].printers).toEqual([
      { name: 'Hall', address: '192.168.1.50', polling: 9 },
      {
        name: 'Shed',
        address: '192.168.1.51',
        onlineSwitch: false,
        printingSwitch: false,
        switchType: 'NONE',
      },
    ])
  })

  it('are not used when there is a new list', async () => {
    const config = {
      ...sample.config,
      printer: [
        { address: '192.168.1.50' },
      ],
    }
    const { host } = await open({ config })
    expect(host.save()).toEqual([
      { platform: 'Printer', ...config },
    ])
  })
})

describe('my printers', () => {
  it('shows the ink of the printers in the settings', async () => {
    const status = vi.fn(sample.requests['/status'])
    const { page, text } = await open({
      requests: { '/status': status },
    })
    expect(status).toHaveBeenCalledWith({ dashboard: sample.config.dashboard, printers: sample.config.printers })
    expect(page.findAll('.hp-pct').map(level => level.text())).toEqual(['60%', '8%'])
    expect(text()).toContain('Black Cartridge is running low')
  })

  it('asks again every 6 seconds, keeps the last answer when one fails, and stops in another tab', async () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval'],
    })
    const status = vi.fn(sample.requests['/status'])
    const { click, text } = await open({
      requests: { '/status': status },
    })
    status.mockReturnValueOnce({
      printers: [
        {
          ...printerStatus,
          printing: true,
          queuedJobs: 1,
          status: 'processing',
        },
      ],
    })
    vi.advanceTimersByTime(6000)
    await flushPromises()
    expect(text()).toContain('Printing…')
    status.mockImplementationOnce(() => {
      throw new Error('no server')
    })
    vi.advanceTimersByTime(6000)
    await flushPromises()
    expect(text()).toContain('Printing…')

    await click('Settings')
    vi.advanceTimersByTime(30000)
    await flushPromises()
    expect(status).toHaveBeenCalledTimes(3)
  })

  it('links to the web page of the plugin, unless that is turned off', async () => {
    const withPort = (dashboard?: object) => open({
      config: { ...sample.config, dashboard },
    })
    expect((await withPort({ port: 9000 })).page.find('a.btn').attributes('href')).toBe('http://localhost:9000/')
    expect((await withPort()).page.find('a.btn').attributes('href')).toBe('http://localhost:8587/')
    expect((await withPort({ enabled: false })).page.find('a.btn').exists()).toBe(false)
  })
})

describe('find printers', () => {
  async function search(data = {}) {
    const opened = await open(data)
    await opened.click('Settings')
    await opened.click('Search')
    return opened
  }

  it('adds printers that are not in the settings yet, and keeps the others as they are', async () => {
    const { click, host, page, text } = await search()
    expect(text()).toContain('Office PrinterHP DeskJet 2800e · 192.168.1.20Added')
    await click('Add')
    await click('Add')
    expect(page.findAll('.badge').map(badge => badge.text())).toEqual(['Added', 'Added', 'Added'])
    expect(host.save()).toEqual([
      {
        platform: 'Printer',
        ...sample.config,
        printers: [
          ...sample.config.printers,
          { address: '192.168.1.21' },
          { address: 'ipps://192.168.1.22/ipp/print' },
        ],
      },
    ])
  })

  it('fills in an empty printer first', async () => {
    const { click, host } = await search({
      config: {
        name: 'Printer',
        printers: [
          { address: '', polling: 9 },
        ],
      },
    })
    await click('Add')
    expect(host.save()[0].printers).toEqual([
      { address: '192.168.1.20', polling: 9 },
    ])
  })

  it('says so when no printer answers, and when the search fails', async () => {
    const none = await search({
      requests: {
        '/discover': () => ({ printers: [] }),
      },
    })
    expect(none.text()).toContain('No printer answered')
    const failed = await search({
      requests: {
        '/discover': () => {
          throw new Error('no network')
        },
      },
    })
    expect(failed.text()).toContain('Search failed: no network')
  })
})

describe('test connection', () => {
  it('shows what the printer says', async () => {
    const answer = vi.fn(sample.requests['/test'])
    const { click, text } = await open({
      requests: { '/test': answer },
    })
    await click('Settings')
    await click('Test connection to Office')
    expect(answer).toHaveBeenCalledWith({ address: '192.168.1.20' })
    expect(text()).toContain('✓ Connected – HP DeskJet 2800e series – Black Cartridge 8% · Color ?')

    answer.mockReturnValueOnce({ message: 'timed out', ok: false })
    await click('Test connection to Office')
    expect(text()).toContain('✕ timed out')
    expect(text()).not.toContain('Connected')
  })

  it('follows what the user types in the form', async () => {
    const { click, host, text } = await open()
    await click('Settings')
    host.typeInForm(config => config.printers.push({ name: 'Study', address: '192.168.1.21' }))
    await flushPromises()
    expect(text()).toContain('Study192.168.1.21')
  })
})
