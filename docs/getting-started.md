# Getting started

Canonical build checklist for Tiny Engineer. Each step: open the linked doc, finish the exit criterion, return here. Mechanical joins live in [assembly.md](3d/assembly.md); this page owns overall order.

Robot already on Wi-Fi? Jump to [step 8](#8-agent-hooks).

## Safety

Read this before you power anything. Optional primer, not a gate: [From Code to Circuits](hardware-for-software-engineers/README.md).

- Supply **5 V / ≥2 A** on the Adafruit 5993 USB-C. The breakout harness has no fuse — check the wiring before first power ([electronics.md → Power](hardware/electronics.md#power)).
- Speaker: connector **or** solder pads, never both. **SPK− is not ground.**
- Leave the C3-Zero ceramic antenna clear of metal and dense plastic.

## Timeline

Shop → print → connect → flash → assemble (one run) → setup wizard → prove → agent hooks.

The robot is wired from breakout modules (PCA9685, MAX98357A, Adafruit 5993 USB-C) plus the ESP32, OLED, servos, and speaker. Harness: [electronics.md → Wiring](hardware/electronics.md#wiring).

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

## Shopping list

Buy this before you print or connect. Electrical spec (voltages, limits, pin notes): [hardware/electronics.md → Components](hardware/electronics.md#components). Screw lengths in assembly steps: [3d_models/README.md → Screws](../3d_models/README.md#screws). Build order: [getting-started.md](getting-started.md).

### Servo size (pick first)

> **First build:** buy **five Tower Pro SG90** (or equivalent 9 g analog micros). Print [`3d_models/parts/sg90/`](../3d_models/parts/sg90/3mf/). Do **not** open Fusion.

Servo size sets the size of the **whole robot**. Buy five of **one** model, then print (or order) the matching `parts/{servo_id}/` folder.

Assembled outer size is **height × width × depth** (H×W×D), not L×W×H.

| Choice | Robot size (approx. H×W×D) | When | Print folder |
| --- | --- | --- | --- |
| **Tower Pro SG90** | ~13 × 15 × 12 cm | Easy to find. Bigger desk — electronics are easier to fit. Best first build. Official: [Tower Pro HK](https://torqpro.com/product/sg90-analog/) | [`parts/sg90/`](../3d_models/parts/sg90/3mf/) |

Non-preset servo: measure it, add a preset, export parts — [parametric design](3d/cad.md#servo-sizes-and-the-fusion-add-in).

### Electronics

The robot is wired from breakout modules: a PCA9685 servo driver, a MAX98357A amplifier, and an Adafruit 5993 USB-C breakout, plus the ESP32, OLED, five servos, and the speaker. Wiring: [hardware/electronics.md → Wiring](hardware/electronics.md#wiring). Desk mounting: [assembly §12–§13](3d/assembly.md#12-electronics-inside-the-desk).

#### Cart

| Part | Qty | Link / notes |
| --- | --- | --- |
| Waveshare ESP32-C3-Zero | 1 | https://docs.waveshare.com/ESP32-C3-Zero. Needs two 1×9 2.54 mm male pin headers soldered on (often in the box), or buy the ESP32-C3-Zero-M with them fitted |
| Adafruit PCA9685 16-channel PWM servo driver | 1 | https://www.adafruit.com/product/815 |
| MAX98357A I2S class-D mono amplifier | 1 | https://www.aliexpress.us/item/3256805196806369.html |
| Adafruit 5993 USB-C breakout | 1 | https://www.adafruit.com/product/5993 |
| Tower Pro SG90 (or equivalent 9 g analog micro) | 5 | Official [Tower Pro HK SG90](https://torqpro.com/product/sg90-analog/) — buy ×5 |
| [Adafruit Mini Oval Speaker - 8 Ohm 1 Watt](https://www.adafruit.com/product/3923) | 1 | https://www.adafruit.com/product/3923 |
| [Waveshare 0.91inch OLED Module](https://www.waveshare.com/0.91inch-oled-module.htm) (SSD1306, 128×32, I2C) | 1 | https://www.waveshare.com/0.91inch-oled-module.htm |

#### Fasteners

One buy: M2 screws (**pan-head or button-head**) plus M2 nuts. Per-step placement stays in [3d_models/README.md → Screws](../3d_models/README.md#screws).

| Item | Qty |
| --- | --- |
| [M2 fasteners (screws + nuts)](https://www.amazon.com/1080PCS-Screw-Assortment-M2x4-25mm/dp/B0GKMVNG4D) | 8× M2×4, 27× M2×8, 15× M2×16, 6× M2 nuts — [Amazon 1080-pc M2×4–25 mm kit](https://www.amazon.com/1080PCS-Screw-Assortment-M2x4-25mm/dp/B0GKMVNG4D) |

The six `BottomCover` screws are included in the M2×8 total. Their heads must be at most **4.0 mm diameter × 2.0 mm high** to fit the recessed pockets. Servo mounting screws come in the servo bags — no separate buy.

An M2 assortment covering **M2×4–M2×16** is the easy path. Nearby lengths often work; test-fit if you substitute.

#### Power and cables

| Item | Qty | Notes |
| --- | --- | --- |
| **5 V / ≥2 A** USB supply **+** USB-C **data** cable | 1 each | Need both: ≥2 A for stalled servos (1 A phone charger browns out); charge-only cables fail flash and serial. |
| [Male–female jumper wires, **~7–12 cm**](https://www.adafruit.com/product/1953) | 1 pack (≥10 wires) | Any M–F pack in that range works. [Adafruit 1953](https://www.adafruit.com/product/1953) is 3″ (~7.5 cm) — fine. Extend OLED and servo leads when the stock cables are short — see [assembly §15](3d/assembly.md#15-connect-servos-and-oled) |

#### Printed parts

Home printer: **PLA** or **PETG**, testers first — [3d_models/README.md](../3d_models/README.md).

## Checklist

### 1. Shop

- **Open:** [Shopping list](#shopping-list).
- **Until:** cart in hand — ESP32, PCA9685, MAX98357A, Adafruit 5993, servos, OLED, speaker, M2 screws/nuts, ~7–12 cm male–female jumpers (OLED/servo extensions), **5 V / ≥2 A** supply + **data** USB-C cable, and filament for your 3D printer. Default servos: **Tower Pro SG90**.
- **Return** here.

### 2. Print

- **Open:** [3d_models/README.md](../3d_models/README.md) (testers first).
- **Until:** printed set for your servo model ready.
- **Return** here.

### 3. Connect

- **Open:** [hardware/electronics.md → Wiring](hardware/electronics.md#wiring).
- **Until:** harness wired and soldered; the [assembly checks](hardware/electronics.md#assembly-checks) pass (one GND net, PCA9685 **VCC** and **V+** not shorted, speaker on **SPK+/SPK−** only). Electronics stay on the desk; they are mounted in [assembly §12–§13](3d/assembly.md#12-electronics-inside-the-desk).
- **Return** here.

### 4. Flash

- **Open:** [flash.md](flash.md): `pio run -t upload` from this repo (USB-C **data** cable into the **Adafruit 5993**, not the module). A bare module alone will not open the setup AP.
- **Until:** firmware + audio on the module; setup AP **Assembly support** → **Move all to 90°** (or one servo moves). Do not finish the Wi-Fi wizard yet.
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

- **Open:** [integration.md](integration.md) — `tiny-engineer setup` (default) or REST for custom agents.
- **Until:** optional — an agent event triggers an animation.
- Done.

## Stuck?

| Symptom | What to try |
| --- | --- |
| What to buy? | [Shopping list](#shopping-list) |
| How to wire the modules? | [hardware/electronics.md → Wiring](hardware/electronics.md#wiring) |
| What to print? | [3d_models/README.md](../3d_models/README.md) |
| How to assemble printed parts? | [3d/assembly.md](3d/assembly.md) |
| Flash / install stuck | [flash.md](flash.md) |
| `.local` slow or fails | OLED IP; `curl -4 http://…` |
| OLED shows join AP / `192.168.4.1` | Wi-Fi not saved or STA failed — finish [assembly §20](3d/assembly.md#20-setup-wizard-and-first-boot-on-wi-fi) |
| Welcome / ring silent (servos move) | Upload LittleFS once: `pio run -t uploadfs` ([flash.md](flash.md)) |
| Hooks never move the robot | Node 18+, CLI linked (`npm link`), `tiny-engineer doctor` — see [integration.md](integration.md) |
| Servos twitch / ESP32 resets on motion | Power budget — [hardware/electronics.md → Power](hardware/electronics.md#power) |
| Other boot / I2C / audio failures | [testing.md → Bench tests](testing.md#bench-tests) |
