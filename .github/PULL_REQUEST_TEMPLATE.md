<!-- Title: type(scope): summary — see CONTRIBUTING.md (feat/fix → SemVer; ! or BREAKING CHANGE: → MAJOR). -->

## What

## Checks

- [ ] Title is `type(scope): summary`
- [ ] Breaking HTTP / pins / NVS / servo defaults / hook CLI called out as `type!:` plus a `BREAKING CHANGE:` footer
- [ ] Firmware: `pio run` and/or `pio test -e native` when that code changed
- [ ] Packages: `npm test --prefix packages/tiny-engineer-cli` when it changed
- [ ] HTTP: web UI API page (`ui/src/views/ApiReference.tsx`) + `docs/api.md` (and README / `docs/hardware/testing.md` if the route list changed)
- [ ] Settings: layers in `docs/settings.md`; no raw `access_token` in logs
- [ ] CAD: `.f3d` + exported `.3mf`; CERN-OHL-S; `AiEmblem.3mf` not used as a branding swap
- [ ] Pins: `include/pins.h` + `docs/hardware/` together
- [ ] Servo ranges not widened without a real robot
- [ ] Hardware tested: robot / bench / N/A
- [ ] No `.env`, tokens, or Wi-Fi passwords in logs or screenshots

