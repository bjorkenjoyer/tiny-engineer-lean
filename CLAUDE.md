# CLAUDE.md

Tool-agnostic brief for coding agents working **on this repository**.

Driving the robot from an IDE or script is a separate concern — use [docs/integration.md](docs/integration.md) and [docs/api.md](docs/api.md) (`POST /anim`). This file is about changing firmware, packages, docs, and CAD.

## Project

Tiny Engineer is an open-source ESP32-C3 Wi-Fi desk robot: 3D-printed mechanics, REST-controlled animations, and Node packages that map agent hooks to poses.

| Path | Role |
| --- | --- |
| `src/`, `include/`, `lib/`, `data/` | Firmware (PlatformIO) |
| `ui/` | Web control panel (Vite, TypeScript, Preact); `pio run` builds it into one minified page and embeds it gzipped in the firmware |
| `packages/` | HTTP / hook CLI (Claude Code; more agents later) — scope `integrations` |
| `skills/` | Claude Code agent skills — scope `integrations` |
| `3d_models/` | CAD and printables (CERN-OHL-S) |
| `mods/` | Optional mods; models under `mods/<name>/3d_models/` (CERN-OHL-S) |
| `docs/` | Human docs; depth lives here |

Physical module: **Waveshare ESP32-C3-Zero**. PlatformIO `board = esp32-c3-devkitm-1` is the build target name.

## Commands

From the repo root (Node 18+ for packages, Node 20.19+ on 20.x or 22.12+ for `ui/` and therefore `pio run`). Host only — CI never flashes.

```bash
pio run
pio run -e expression-demo
pio test -e native
node scripts/expressions/generate.js --check
node scripts/expressions/test-assets.js
npm test --prefix packages/tiny-engineer-cli
npm run lint --prefix ui
npm test --prefix ui
```

`pio test -e native` is not `pio run -e native`. Details: [docs/testing.md](docs/testing.md).

Do **not** flash (`pio run -t upload`, `-t uploadfs`, `pio run -e ota -t upload`, `-t ota`, or `-t otafs`) unless the user asks.

## After significant changes

Significant: logic, types, APIs, headers, firmware under `src/` / `include/` / `lib/`, or `platformio.ini`.

- Run `pio run` and fix failures before considering the work done.
- Skip compile for comments-only, docs-only, or tiny formatting.

## HTTP API sync

When adding, removing, or changing method, path, or query params of any HTTP route, update in the **same** change:

1. **Web UI API page** — [`ui/src/views/ApiReference.tsx`](ui/src/views/ApiReference.tsx): endpoint table and param lists for `/anim`, `/settings`, `/test/servo`
2. **API reference** — [`docs/api.md`](docs/api.md)
3. **Summaries** — if the endpoint list, params, or boot URLs changed: [`README.md`](README.md) and [`docs/testing.md` → Bench tests](docs/testing.md#bench-tests)
4. **Route table** — add the route to `kRoutes` in [`src/http/routes.cpp`](src/http/routes.cpp) with its access rule. 404 and 405 answers come from that table

Web UI API page: one-line route descriptions only (except supported-parameter lists). Param values must match `docs/api.md` exactly.

## Commits

Format: `type(scope): summary` (imperative, lowercase type, no trailing period; PR title same).

Scopes: `firmware`, `http`, `settings`, `anim`, `servos`, `wifi`, `integrations`, `cad`, `mods`, `docs`, `scripts`, `ci`.  
`integrations` = anything under `packages/` or `skills/`. Do not add a new scope per package.  
`mods` = anything under `mods/`. Name the mod in the summary. Do not add a new scope per mod.


| Type | SemVer |
| --- | --- |
| `feat` | MINOR |
| `fix` | PATCH |
| `feat!:` / `fix!:` or footer `BREAKING CHANGE:` | MAJOR |
| `docs`, `style`, `test`, `chore`, `ci`, `refactor` (unless breaking) | no bump |

**Breaking** here means: removed or renamed HTTP route or query param; NVS key rename that drops existing settings; pinout change; default servo range change that invalidates calibration; hook CLI flag or event rename. Mark it with `!` on the type and a `BREAKING CHANGE:` footer. CAD-only `feat(cad)` / `fix(cad)` version the hardware design; promoting a mod into stock `cad/` and `parts/` is `feat(cad)`.

```
feat(anim): add dead pose
fix(cad): add screw hole to desk pad
feat(http)!: drop query alias on /anim

BREAKING CHANGE: POST /anim no longer accepts the old `n` alias; use `name`.
```

## By change type (short)

- **Firmware** — `pio run`; also `pio test -e native` when touching settings validation. Pin changes update `include/pins.h` **and** `docs/hardware/` together.
- **Settings** — layer checklist in [docs/settings.md](docs/settings.md). Never log raw `access_token`.
- **HTTP routes** — add the route to `kRoutes` in `src/http/routes.cpp` with its `Access` level; `Refusal::check` enforces it. Routes with fields read a JSON body through `readJsonBody`; only `POST /anim` (`name`) and `/play` take other input, because the agent packages depend on them.
- **Web UI** — Preact + TypeScript in `ui/src`, plain `preact` / `preact/hooks` imports (no compat). One component per file; shared components in `ui/src/components`, helpers in `ui/src/lib`. `npm run lint --prefix ui` runs `tsc` and type-checked ESLint, which forbids `.then` / `.catch` chains (use try/catch). Keep markup and class names when refactoring: the CSS styles them by class and id.
- **Integrations** — add/extend package tests; prefer short timeouts and ignore network errors so a missing robot does not stall the agent.
- **CAD** — edit `.f3d` **and** export affected `3mf`. Save the `.f3d` at the SG90 preset. CERN-OHL-S. Do not swap `AiEmblem.3mf` as branding. New parts: [docs/3d/cad.md → Adding parts to the CAD](docs/3d/cad.md#adding-parts-to-the-cad).
- **Mods** — optional add-ons under `mods/<mod_name>/`. Models live in `3d_models/{cad,parts}/`. Commit `type(mods)` and name the mod in the summary. `feat(mods)` / `fix(mods)` do not version stock CAD. See [mods/README.md](mods/README.md).
- **Motion** — poses −1..1 mapped to saved min/max; see [docs/hardware/servos.md → Robot layout and movement](docs/hardware/servos.md#robot-layout-and-movement). Do not widen NVS servo clamps without testing on a real robot. Setup AP `POST /setup/servo` may use 0–180° to find limits; assembled motion must not.
- **OLED eye styles** — add/register under `src/display/eyes/styles/` ([docs/firmware.md](docs/firmware.md#oled-eye-styles)). Keep `draw` cheap so I2S audio does not underrun (slow/gappy speech, clipped welcome); see **Keep audio fed** in that README.
- **Secrets** — no `.env`, tokens, or Wi-Fi passwords in logs or screenshots.

## Bench safety

- Supply **5 V / ≥ 2 A**. Never power servos from the ESP32 3.3 V LDO.
- PCA9685 **VCC** = 3.3 V logic; **V+** = 5 V servo rail. Do not short them.
- Leave the C3-Zero ceramic antenna clear of metal and dense plastic.

## Read next

| Topic | Doc |
| --- | --- |
| HTTP API | [docs/api.md](docs/api.md) |
| Drive robot from any IDE | [docs/integration.md](docs/integration.md) |
| Settings layers | [docs/settings.md](docs/settings.md) |
| Servo axes / ranges | [docs/hardware/servos.md → Robot layout and movement](docs/hardware/servos.md#robot-layout-and-movement) |
| Firmware internals: extensions, eye styles, audio underrun | [docs/firmware.md](docs/firmware.md#keep-audio-fed-i2s-underrun) |
| Tests | [docs/testing.md](docs/testing.md) |
| Licences and trademark | [LICENSES/README.md](LICENSES/README.md) |
| Docs index | [README.md → Documentation](README.md#documentation) |
