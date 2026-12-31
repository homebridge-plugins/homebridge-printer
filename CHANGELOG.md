# Change Log

All notable changes to `@homebridge-plugins/homebridge-printer` will be documented in this file.

## v1.1.0 (Pending Release)

### Changed

- docs: remove the dark corners around the app icon in the logo
- chore(github): let Dependabot check for updates once a month, with small updates together
- feat(ui): use the shared settings page, and take over the settings of the older printer plugin
- fix(ui): give the settings page the same look as in the other plugins
- chore(github): use the default code scanning of github, without a workflow file
- chore(lint): turn off three old rules for vue files
- chore(deps): dependency updates

## v1.0.5 (2026-12-31)

### Changed

- chore(deps): update the antfu eslint config to v11
- fix(schema): show all settings of a printer, and add no empty printers on save
- chore(deps): dependency updates

## v1.0.4 (2026-12-29)

### Changed

- fix(matter): keep the homekit accessories until the matter ones are really published
- docs: add the certified by homebridge badge to the readme
- fix(matter): keep the homekit accessories until the matter bridge is online and in apple home
- chore(deps): dependency updates

## v1.0.3 (2026-12-27)

### Changed

- chore(deps): dependency updates

## v1.0.2 (2026-11-16)

### Changed

- chore(deps): dependency updates

## v1.0.1 (2026-11-14)

### Changed

- ci: note in the release workflow that a new package's first version is published by hand
- ci: publish releases with node.js v26, the current lts
- chore(deps): dependency updates

## v1.0.0 (2026-11-09)

### Added

- First release, from @Wazza151's rewrite of SeydX's homebridge-printer, which works on Homebridge 2
- A Printing switch, an Online switch, and a printing sensor with fault status
- One tile per ink or toner cartridge, with a low-ink alert, and Eve print history
- Estimated watts and kWh over Matter, or everything over Matter only
- A live dashboard on the settings page and at port 8587, and a search for printers on the network
