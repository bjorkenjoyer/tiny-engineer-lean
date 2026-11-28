# Tiny Engineer

> Give your AI coding agent a body.

![Tiny Engineer demo](docs/tiny-engineer-preview.gif)

**[Watch the demo](https://youtu.be/RX_QRxdXMjg)** · [Build your own](#build-your-own) · [Community builds](#community-builds) · [How it works](#how-it-works)

A small robot on your desk. It moves, changes its face, and rings a bell as your coding AI agent works.

| Your agent… | The robot… |
| --- | --- |
| Reads files | Looks around |
| Writes code | Types |
| Thinks or waits | Looks up |
| Finishes the task | Rings the bell |

Open source. Print the body, wire the ESP32, servos, OLED, and speaker to three breakout modules ([wiring](docs/hardware/electronics.md#wiring)), flash it, and it joins your Wi-Fi.

**Works with** Claude Code — via [`tiny-engineer setup`](docs/integration.md) — or any agent or script that can POST ([integration guide](docs/integration.md) · [HTTP API](docs/api.md)), including speech through [`POST /play`](docs/api.md#post-play).

## Build your own

| | |
| --- | --- |
| **Parts (electronics + 5× SG90 Servos)** | [shopping list](docs/getting-started.md#shopping-list): PCA9685, MAX98357A, and USB-C breakouts plus ESP32, servos, OLED, and speaker |
| **Also needed** | 3D printer + filament; M2 screws; **5 V / ≥2 A** USB supply |
| **Tools** | Soldering iron and wires for the breakout harness — [wiring](docs/hardware/electronics.md#wiring) |
| **Difficulty** | **Medium** - fair first hardware project for a software engineer, not a one-LED kit. Optional primer: [From Code to Circuits](docs/hardware-for-software-engineers/README.md) |

**Print → Connect → Flash → Assemble** - step-by-step: **[Getting started](docs/getting-started.md)**.

## Community builds

![Built Tiny Engineer](docs/tiny-engineer-preview.jpg)

Finished builds, mods, and desk setups live in **[Show and tell](https://github.com/jamro/tiny-engineer/discussions/categories/show-and-tell)** on GitHub Discussions - browse what others made and post photos of yours.

**Built one? [Share in Show and tell →](https://github.com/jamro/tiny-engineer/discussions/categories/show-and-tell)**

## Roadmap

What we are building toward:

- **More agent integrations** - one-command hooks for more IDEs and CLIs
- **Simplified build process** - easier assembly and setup for quicker builds
- **New characters / bodies** - alternate shells and mods
- **Multi-agent desk** - more than one tiny teammate

**[Star Tiny Engineer](https://github.com/jamro/tiny-engineer)** to follow the build.

## How it works

![How Tiny Engineer works](docs/how-it-works.jpg)

Your agent (or a hook script) sends poses over **Wi‑Fi HTTP** or **USB serial**. The **ESP32-C3** runs the firmware, optional Wi‑Fi/REST, USB CDC control, and drives the servos, face, and speaker.

**Clients**

- **Default** — [`tiny-engineer`](docs/integration.md#install--run) CLI from this checkout (`setup` / `hook`) for Claude Code (HTTP or `--transport serial`)
- **Advanced** — `POST /anim` ([HTTP API](docs/api.md)) or framed USB serial ([serial.md](docs/serial.md))

Details: [Integrations](docs/integration.md) · [HTTP API](docs/api.md) · [USB serial](docs/serial.md)

## Documentation

| You want to… | Start here |
| --- | --- |
| Build the robot (checklist, shopping list) | [Getting started](docs/getting-started.md) |
| Print the parts | [3D models](3d_models/README.md) |
| Wire the electronics | [Electronics](docs/hardware/electronics.md) |
| Servo ranges and axes | [Servos](docs/hardware/servos.md) |
| Assemble the prints | [Assembly](docs/3d/assembly.md) |
| Flash the board | [Flash](docs/flash.md) (`pio run -t upload`) |
| Bench and software tests | [Testing](docs/testing.md) |
| Hook up an agent (CLI, REST, adding a new agent) | [Integrations](docs/integration.md) |
| Call the HTTP API | [API](docs/api.md) · add a setting: [Settings](docs/settings.md) |
| USB serial transport | [Serial](docs/serial.md) |
| Sleep / wake on screen lock | [Screen lock](docs/screen-lock.md) |
| Change the firmware (extensions, eye styles, audio) | [Firmware internals](docs/firmware.md) |
| Change the CAD | [CAD](docs/3d/cad.md) |
| Optional mods | [Mods](mods/README.md) |
| Learn the electronics from scratch | [Hardware for software engineers](docs/hardware-for-software-engineers/README.md) |

**Source of truth:** pin constants in firmware (`include/pins.h`); electrical detail in [Electronics](docs/hardware/electronics.md); HTTP shapes in [API](docs/api.md).

## License

- **Software** (firmware, integrations, scripts, documentation) — [MIT](LICENSE)
- **Hardware designs** (CAD source and printables in [`3d_models/`](3d_models/) and under [`mods/*/3d_models/`](mods/)) — [CERN-OHL-S-2.0](LICENSES/CERN-OHL-S-2.0.txt)

See [LICENSES/README.md](LICENSES/README.md) for scope, Source Location and the trademark policy.
