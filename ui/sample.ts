/** Made-up data for the preview and the tests. */

export const printerStatus = {
  id: 'one',
  name: 'Office',
  address: '192.168.1.20',
  lastSeen: '2026-12-30T10:00:00.000Z',
  markers: [
    {
      name: 'Tri-color Cartridge',
      colors: ['#00FFFF', '#FF00FF', '#FFFF00'],
      level: 60,
      low: 10,
    },
    {
      name: 'Black Cartridge',
      colors: ['#000000'],
      level: 8,
      low: 10,
    },
  ],
  model: 'HP DeskJet 2800e series',
  online: true,
  queuedJobs: 0,
  reasons: [],
  status: 'idle',
}

export default {
  config: {
    name: 'Printer',
    dashboard: { enabled: true, port: 8587 },
    printers: [
      { name: 'Office', address: '192.168.1.20', lowInkThreshold: 15 },
    ],
  },
  requests: {
    '/discover': (): any => ({
      printers: [
        {
          name: 'Office Printer [A1B2C3]',
          address: 'ipp://192.168.1.20/ipp/print',
          host: '192.168.1.20',
          hostname: 'office.local',
          model: 'HP DeskJet 2800e',
          port: 631,
          secure: false,
        },
        {
          name: 'Study',
          address: 'ipp://192.168.1.21/ipp/print',
          host: '192.168.1.21',
          hostname: 'study.local',
          model: 'Canon TS5000',
          port: 631,
          secure: false,
        },
        {
          name: 'Hall',
          address: 'ipps://192.168.1.22/ipp/print',
          host: '192.168.1.22',
          hostname: 'hall.local',
          model: null,
          port: 631,
          secure: true,
        },
      ],
    }),
    '/status': (): any => ({
      printers: [printerStatus],
    }),
    '/test': (): any => ({
      markers: [
        { name: 'Black Cartridge', level: 8 },
        { name: 'Color', level: null },
      ],
      model: 'HP DeskJet 2800e series',
      ok: true,
    }),
  },
}
