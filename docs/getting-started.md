# Getting started

Canonical build checklist for Tiny Engineer. Each step: open the linked doc, finish the exit criterion, return here. Mechanical joins live in [assembly.md](3d/assembly.md); this page owns overall order.

Robot already on Wi-Fi? Jump to [step 8](#8-agent-hooks).

## Safety

Read this before you power anything. Optional primer, not a gate: [From Code to Circuits](hardware-for-software-engineers/README.md).

- Supply **5 V / ≥2 A** on the Adafruit 5993 USB-C. The breakout harness has no fuse — check the wiring before first power ([power.md](hardware/power.md)).
- Speaker: connector **or** solder pads, never both. **SPK− is not ground.**
- Leave the C3-Zero ceramic antenna clear of metal and dense plastic.

## Timeline

Shop → print → connect → flash → assemble (one run) → setup wizard → prove → agent hooks.

The robot is wired from breakout modules (PCA9685, MAX98357A, Adafruit 5993 USB-C) plus the ESP32, OLED, servos, and speaker. Harness: [wiring.md](hardware/wiring.md).

```mermaid
flowchart LR
  shop[Shop]
  print[Print]
  connect[Connect]
  flash[Flash]
  mech[Assemble]
  wiz[Wizard]
  prove[Prove]
  agent[Agent]

  shop --> print --> connect --> flash --> mech --> wiz --> prove --> agent
```

## Checklist

### 1. Shop

- **Open:** [shopping.md](shopping.md).
- **Until:** cart in hand — ESP32, PCA9685, MAX98357A, Adafruit 5993, servos, OLED, speaker, M2 screws/nuts, ~7–12 cm male–female jumpers (OLED/servo extensions), **5 V / ≥2 A** supply + **data** USB-C cable, and a print path (filament or a service order). Default servos: **Tower Pro SG90**.
- **Return** here.

### 2. Print or order

- **Open:** [3d_models/README.md](../3d_models/README.md) (home print; testers first) or [3d/order-parts.md](3d/order-parts.md) (no printer).
- **Until:** printed set for your servo model ready.
- **Return** here.

### 3. Connect

- **Open:** [hardware/wiring.md](hardware/wiring.md).
- **Until:** harness wired and soldered; the [assembly checks](hardware/wiring.md#assembly-checks) pass (one GND net, PCA9685 **VCC** and **V+** not shorted, speaker on **SPK+/SPK−** only). Electronics stay on the desk; they are mounted in [assembly §12–§13](3d/assembly.md#12-electronics-inside-the-desk).
- **Return** here.

### 4. Flash

- **Open:** **[Web flash](https://jamro.github.io/tiny-engineer/flash/)** (Chrome or Edge; USB-C **data** cable). Its visual prep shows the main control board — ignore it: plug USB into the **Adafruit 5993**, not the module. A bare module alone will not open the setup AP. Pick the latest release → Connect & install. No PlatformIO or repo clone needed for stock firmware. More detail / stuck / advanced: [flash.md](flash.md).
- **Until:** stock firmware + audio on the module; setup AP **Assembly support** → **Move all to 90°** (or one servo moves). Do not finish the Wi-Fi wizard yet.
- **Return** here. Keep electronics on the desk — do not seat them in the chest yet.

### 5. Assemble

- **Open:** [3d/assembly.md](3d/assembly.md) from §1 through §19 (Head/Hat, centering, joins, channels, arms, lamp).
- **Until:** all joins done; servo and OLED headers plugged per the guide.
- **Return** here.

### 6. Setup wizard

- **Open:** [3d/assembly.md §20](3d/assembly.md#20-setup-wizard-and-first-boot-on-wi-fi).
- **Until:** wizard finished, power-cycled, robot on home **2.4 GHz** Wi-Fi.
- **Return** here.

### 7. Prove it

Open `http://tiny-engineer.local/` (or the IP on the OLED) for the web UI.

```bash
curl http://tiny-engineer.local/health
curl -X POST "http://tiny-engineer.local/anim?name=ring"
```

- **Until:** `/health` OK and `ring` runs (motion; sound if LittleFS uploaded). If `.local` is slow, use the OLED IP or `curl -4`.
- **Return** here. Full API: [api.md](api.md).

### 8. Agent hooks

- **Open:** [integration.md](integration.md) — `tiny-engineer setup` (default) or REST for custom agents. Cursor details: [hooks.md](hooks.md).
- **Until:** optional — an agent event triggers an animation.
- Done.

## Stuck?

| Symptom | What to try |
| --- | --- |
| What to buy? | [shopping.md](shopping.md) |
| How to wire the modules? | [hardware/wiring.md](hardware/wiring.md) |
| What to print? | [3d_models/README.md](../3d_models/README.md) |
| How to assemble printed parts? | [3d/assembly.md](3d/assembly.md) |
| Flash / install stuck | [Web flash](https://jamro.github.io/tiny-engineer/flash/) · [flash.md](flash.md) |
| `.local` slow or fails | OLED IP; `curl -4 http://…` |
| OLED shows join AP / `192.168.4.1` | Wi-Fi not saved or STA failed — finish [assembly §20](3d/assembly.md#20-setup-wizard-and-first-boot-on-wi-fi) |
| Welcome / ring silent (servos move) | Re-install the same release from [Web flash](https://jamro.github.io/tiny-engineer/flash/) (stock image includes audio). Advanced: [flash.md](flash.md) |
| Hooks never move the robot | Node 18+, `npx -y tiny-engineer doctor`, hook `timeout` ≥ 30 for cold `npx` — see [integration.md](integration.md) / [hooks.md](hooks.md) |
| Servos twitch / ESP32 resets on motion | Power budget — [hardware/power.md](hardware/power.md) |
| Other boot / I2C / audio failures | [hardware/testing.md](hardware/testing.md) |
