# Electronics

The breakout-module build: what each part does, how it is wired and powered, and which pins and buses it uses. Servos: [servos.md](servos.md). Bench tests: [testing.md](../testing.md#bench-tests).

## Overview

Canonical hardware reference for the Tiny Engineer robot.

Firmware pin constants live in [`include/pins.h`](../../include/pins.h). The robot is wired from breakout modules ([Wiring](#wiring) + drawio).

Source of truth: firmware `include/pins.h`, then this `docs/hardware/` set. Wiring topology: `docs/wiring/`.

| Audience | Use this set for |
| --- | --- |
| Human | Assembly, wiring, power, bring-up, debugging |
| Firmware agent | Pin map, buses, voltages, servo PWM conventions, test sequence |

### Purpose

Small desktop robot with:

- 5 analog micro servos (head, neck, hands, body — [servos.md → Robot layout and movement](servos.md#robot-layout-and-movement))
- I2C OLED status display
- I2S speaker for tones and WAV playback
- ESP32-C3 Wi-Fi for HTTP control and AI hooks

Firmware (`src/main.cpp`) is the robot application: Wi-Fi, settings, hardware tests, animations, and the JSON API.

### Hardware architecture

One ESP32-C3 module owns all logic. Servo PWM is offloaded to a PCA9685 so pulse generation does not depend on ESP32 timing. Audio is I2S into a class-D amp. Display and servo driver share one I2C bus. Each of those chips is a separate breakout module.

```mermaid
flowchart TB
  USB["USB 5V / GND<br/>as drawn"]

  subgraph p5["5 V power domain"]
    ESP5["ESP32 5V"]
    PCA5["PCA9685 5V"]
    PCAVplus["PCA9685 V+"]
    MAXVIN["MAX98357A Vin"]
    SERVOS["Servo 5V"]
  end

  subgraph p33["3.3 V logic domain"]
    ESP["ESP32-C3-Zero"]
    PCA["PCA9685 VCC"]
    OLED["OLED VCC"]
  end

  USB -->|"5V"| ESP5
  USB -->|"5V"| PCA5
  USB -->|"5V"| MAXVIN
  PCA5 --> PCAVplus
  PCAVplus --> SERVOS
  ESP5 --> ESP
  ESP -->|"3V3"| PCA
  ESP -->|"3V3"| OLED
  ESP -->|"GP0 SDA / GP1 SCL"| PCA
  ESP -->|"GP0 SDA / GP1 SCL"| OLED
  ESP -->|"GP2 BCLK / GP3 LRC / GP4 DIN"| MAXVIN
  PCA -->|"PWM"| SERVOS
```

Speaker **SPK+/SPK-**: the wiring PNG omits them — [Not on the drawing](#not-on-the-drawing).

| Domain | Voltage | What lives there |
| --- | --- | --- |
| Power rail | **+5V** | USB **5V** → ESP32 **5V**, PCA9685 **5V**, MAX98357A **Vin**; PCA9685 **V+** → servo **5V** |
| Logic | **3V3** | ESP32 GPIO, PCA9685 **VCC**, OLED **VCC**, I2C, I2S |
| Ground | **GND** | Every module — common ground is mandatory |

> [!WARNING]
> Never power the servos from the ESP32 3.3 V regulator.

> [!WARNING]
> MAX98357A SPK- is not ground. Speaker connects between SPK+ and SPK- only.

### Major components

| Role | Part | Qty |
| --- | --- | --- |
| Controller | Waveshare ESP32-C3-Zero | 1 |
| Servo PWM | Adafruit PCA9685 breakout | 1 |
| Actuators | Analog micro servos — **Tower Pro SG90** | 5 |
| Audio amp | MAX98357A breakout | 1 |
| Speaker | [Adafruit Mini Oval Speaker - 8 Ohm 1 Watt](https://www.adafruit.com/product/3923) | 1 |
| Display | [Waveshare 0.91inch OLED Module](https://www.waveshare.com/0.91inch-oled-module.htm) (SSD1306, 128×32, I2C) | 1 |
| Robot USB | Adafruit 5993 USB-C breakout | 1 |

Carts: [getting-started.md → Shopping list](../getting-started.md#shopping-list). Spec detail: [Components](#components). Connect: [Wiring](#wiring).

### Communication buses

| Bus | ESP32 pins | Devices |
| --- | --- | --- |
| I2C | GP0/SDA, GP1/SCL (Waveshare OLED **SCL**) | PCA9685 `0x40`, SSD1306 `0x3C` |
| I2S | GP2/BCLK, GP3/LRC, GP4/DIN | MAX98357A |
| Servo PWM | *(none on ESP32)* | PCA9685 channels 0–4 @ 50 Hz |
| USB | Adafruit 5993 USB-C (VBUS/GND + D+/D− → GP19/GP18) — [USB connector (5993)](#usb-connector-5993) | Power, flash, serial CDC |

Details: [Interfaces](#interfaces), [Pinout](#pinout).

### Power architecture

Single nominal **+5V** supply via the Adafruit 5993 USB-C breakout ([USB connector (5993)](#usb-connector-5993)). ESP32 onboard LDO makes **3V3** for logic only. PCA9685 **V+** (servos) is electrically separate from PCA9685 **VCC** (logic).

Prefer a **5 V / ≥2 A** source with margin. Details: [Power](#power).

### Documentation map

| Section | Contents |
| --- | --- |
| [getting-started.md → Shopping list](../getting-started.md#shopping-list) | Cart |
| [Components](#components) | Inventory, voltages, limits |
| [Pinout](#pinout) | GPIO map + allocation rules |
| [Wiring](#wiring) | Breakout harness |
| [Power](#power) | Budget, brownout symptoms, single-USB policy |
| [servos.md](servos.md) | PWM, test limits, safe ranges |
| [Interfaces](#interfaces) | I2C / I2S / PWM / USB |
| [testing.md](../testing.md#bench-tests) | Bring-up sequence, failures, what to check |

Wiring schematic sketch: [`docs/wiring/Tiny Engineer.drawio`](../wiring/Tiny%20Engineer.drawio) / [PNG](../wiring/Tiny%20Engineer.drawio.png).

### Source-of-truth order

1. Repository firmware / `include/pins.h`
2. This `docs/hardware/` set; nets also in `docs/wiring/`
3. Component datasheets

## Components

Buyers: start at [getting-started.md → Shopping list](../getting-started.md#shopping-list). This section is the electrical spec for every module: ESP32, PCA9685, MAX98357A, USB-C breakout, servos, OLED, and speaker. Harness: [Wiring](#wiring).

Selected hardware only. Substituting a part means updating this section, [Pinout](#pinout), and [Wiring](#wiring). Servo *model* may be any preset in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json) if the printed parts match — [parametric design](../3d/cad.md#servo-sizes-and-the-fusion-add-in).

Constants cited below match [`include/pins.h`](../../include/pins.h).

### Product links

| Part | Link |
| --- | --- |
| Waveshare ESP32-C3-Zero | https://docs.waveshare.com/ESP32-C3-Zero |
| Adafruit PCA9685 breakout | https://www.adafruit.com/product/815 |
| Tower Pro SG90 (or equivalent) | Widely available hobby servo — no single canonical SKU |
| MAX98357A breakout | https://www.aliexpress.us/item/3256805196806369.html |
| [Adafruit Mini Oval Speaker - 8 Ohm 1 Watt](https://www.adafruit.com/product/3923) | https://www.adafruit.com/product/3923 |
| Waveshare 0.91inch OLED Module | https://www.waveshare.com/0.91inch-oled-module.htm |
| Adafruit 5993 USB-C breakout | https://www.adafruit.com/product/5993 |

### Waveshare ESP32-C3-Zero

| Field | Value |
| --- | --- |
| Exact model | Waveshare ESP32-C3-Zero (ESP32-C3FH4) |
| Quantity | 1 |
| Purpose | Main controller: I2C, I2S, USB CDC, Wi-Fi, onboard RGB |
| Operating voltage | GPIO **3.3 V**. External power on the **5V** pad: 3.7–6 V (robot uses the +5V rail) |
| Logic | **3.3 V only** — do not drive 5 V into GPIO |
| Radio | Wi-Fi 2.4 GHz (product use). BLE present on silicon but **out of scope** |
| USB | Native USB on GPIO18/19 — reached via the Adafruit 5993 USB-C breakout (onboard USB-C unused when assembled) — [USB connector (5993)](#usb-connector-5993) |
| Flash | 4 MB stacked flash on GPIO12–GPIO17 (those GPIOs are **not exposed**) |
| Onboard RGB | WS2812 on **GPIO10** |
| Firmware notes | Boot: dim green status. Animations: white (typing/reading/thinking/talking/waiting/welcome/ring/wakeup), pulsing red (attention/error/dead), solid red (abort), off (idle/sleep). 1 s fade between non-pulse states. Fatal init errors: hang and blink red (1 = PCA9685, 2 = I2S). See [blink codes](../testing.md#boot-failure-blink-codes) and [`docs/api.md`](../api.md#rgb-led) |
| BOOT | Button / strapping on **GPIO9** |
| RESET | Separate RESET button (CHIP_EN), not a GPIO |
| UART0 silkscreen | TX = GPIO21, RX = GPIO20 |
| USB D− / D+ | GPIO18 / GPIO19 (native USB) |
| 3V3 regulator | Onboard LDO (Waveshare: ME6217C33M5G). For **logic loads only** |
| Important pins | See [Pinout](#pinout) |
| Limits | Do not power servos from **3V3**. Do not cover the ceramic antenna with metal, PCB, or plastic. |
| Firmware note | PlatformIO `board = esp32-c3-devkitm-1` is a **build target**, not the physical module. Physical board is C3-Zero. |

### Adafruit PCA9685 16-channel PWM servo driver

| Field | Value |
| --- | --- |
| Exact model | Adafruit 16-Channel 12-bit PWM/Servo Driver breakout |
| Quantity | 1 |
| Purpose | Independent 50 Hz servo PWM so ESP32 timing is not the PWM source |
| Operating voltage | **VCC** (logic): 3.3 V from ESP32 **3V3**. **V+** (servos): +5V rail |
| Interface | I2C |
| Address | `0x40` (`PCA9685_ADDRESS` in firmware). A0–A5 pads can change this |
| PWM | 12-bit, firmware `setPWMFreq(50)` |
| Important pins | As drawn: **5V** (servo-rail in), **V+** (to servo 5V), **VCC** (3V3 logic), **GND**, **SDA**, **SCL**, **PWM**, **OE** (GP5, active LOW) |
| Channels used | 0–4 (five servos). 5–15 unused |
| Limits | **V+** and **VCC** must stay separate. Do not jumper servo power onto logic VCC on this robot |
| Firmware note | Detection at `0x40` is a **hard fail** in the bring-up test |

### Analog micro servos (qty 5)

Five analog micro servos drive the joints (Head / Neck / L hand / R hand / Body — [servos.md → Robot layout and movement](servos.md#robot-layout-and-movement)). Buy **five of one model**. Print the matching `parts/{servo_id}/3mf/` folder. Which size to pick: [parametric design](../3d/cad.md#servo-sizes-and-the-fusion-add-in).

Shared for every preset:

| Field | Value |
| --- | --- |
| Quantity | 5 (one model) |
| Operating voltage | Robot: **+5V** via PCA9685 **V+** |
| Interface | Analog PWM, ~50 Hz. Signal is 3.3 V from PCA9685 — acceptable for this servo class |
| Pulse | Neutral ~1500 µs. Firmware window **800–2200 µs** (`SERVO_MIN_US` / `SERVO_MAX_US`) |
| Important pins | SIG, +5V, GND (JR-style 3-wire) |

> [!WARNING]
> Never power the servos from the ESP32 3.3 V regulator.

Firmware uses **per-servo safe ranges** in [`include/servos.h`](../../include/servos.h) (`SERVO_SPECS`). Tune after assembly if needed. Do not command full 0–180° / 800–2200 µs on the assembled robot. See [servos.md](servos.md).

#### Tower Pro SG90

Easiest to buy. Larger body → larger printed robot (~**13 × 15 × 12 cm** H×W×D assembled); electronics are easier to fit in the desk.

| Field | Value |
| --- | --- |
| Exact model | Tower Pro SG90 analog micro (or equivalent 9 g class) |
| `servo_id` | `sg90` |
| Assembled robot (approx.) | ~13 × 15 × 12 cm (**H×W×D** = height × width × depth) |
| Size | See [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json) |

Print [`3d_models/parts/sg90/3mf/`](../../3d_models/parts/sg90/3mf/).

### MAX98357A I2S class-D mono amplifier

| Field | Value |
| --- | --- |
| Exact model | MAX98357A breakout module (I2S in, speaker out) |
| Quantity | 1 |
| Purpose | Digital audio → mono speaker. ESP32 never drives the speaker as GPIO PWM |
| Operating voltage | **Vin** 2.5–5.5 V. Drawing: USB **5V** → **Vin** |
| I2S logic | 3.3 V from ESP32 (compatible) |
| Interface | I2S: **BCLK**, **WS/LRC**, **DIN**. No MCLK |
| Sample rates | Chip: 8–96 kHz. Firmware: **22050 Hz**, 16-bit, stereo slot mode |
| Output power (typical) | ~1.8 W into 8 Ω @ 5 V / 10% THD (datasheet-class figure) |
| Important pins | **Vin**, **GND**, **BCLK**, **LRC**, **DIN**, **SPK+**, **SPK-**. **GAIN** / **SD** left unwired (GAIN floating ≈ 9 dB, SD pulled up ≈ left channel) — [Wiring](#wiring) |
| Limits | Output is **BTL**. Do not connect SPK- to GND. Do not feed SPK+/SPK- into another amplifier. Do not drive the speaker from ESP32 GPIO |

> [!WARNING]
> MAX98357A SPK- is not ground.

### Speaker

| Field | Value |
| --- | --- |
| Exact model | [Adafruit Mini Oval Speaker - 8 Ohm 1 Watt](https://www.adafruit.com/product/3923) (8 Ω, 1 W mono) |
| Quantity | 1 |
| Purpose | Acoustic output |
| Operating voltage | Not a voltage-rail device — driven by MAX98357A BTL |
| Interface | Two terminals → **SPK+** and **SPK-** |
| Limits | 1 W rated. Amp can theoretically exceed 1 W into 8 Ω at 5 V; keep firmware volume moderate. Never connect either terminal to **GND** |

Speaker wiring is **not** drawn on `docs/wiring/Tiny Engineer.drawio`. Electrical rule is still: speaker ↔ SPK+/SPK- only.

### Waveshare 0.91inch OLED Module (SSD1306, I2C)

| Field | Value |
| --- | --- |
| Exact model | [Waveshare 0.91inch OLED Module](https://www.waveshare.com/0.91inch-oled-module.htm) (SKU 14657). Driver SSD1306, 128×32, I2C |
| Quantity | 1 |
| Purpose | Status / test UI |
| Operating voltage | Module accepts **3.3 V / 5 V**. Robot **VCC** from ESP32 **3V3** (confirmed in [`docs/wiring`](../wiring/Tiny%20Engineer.drawio.png)) |
| Interface | I2C on the shared bus. Pads **VCC**, **GND**, **SDA**, **SCL** |
| Address | **`0x3C`** (`OLED_ADDRESS` in firmware). Alternate 0x3D exists on some modules if the ADDR jumper is changed — not used here |
| Resolution | 128×32 (`OLED_WIDTH` / `OLED_HEIGHT`) |
| Important pins | **VCC**, **GND**, **SDA**, **SCL**. Clock pad on this board is **SCL**. The wiring PNG may still label that net **SCK** (generic clone silkscreen) — same I2C clock, ESP32 **GP1** |
| Firmware notes | `SSD1306_SWITCHCAPVCC`; rotation from `oled_rotate_180` (`setRotation(0)` or `2`). Missing OLED is **non-fatal** in the bring-up test |
| Limits | Robot wiring is **3V3**. Do not hang this module on the servo +5V rail |

### USB-C

Adafruit 5993 USB-C breakout — [USB connector (5993)](#usb-connector-5993), [Power](#power).

### Mechanical / RF notes for firmware and CAD

- Keep metal and dense plastic **off** the ESP32 ceramic antenna area.
- Servo horns and end stops: start from `SERVO_SPECS` in [`include/servos.h`](../../include/servos.h); tune after installation if needed. Assembled motion stays inside the saved min/max.
- GPIO18/19 are native USB via the Adafruit 5993. Leave them assigned while using USB CDC for flash/serial.

## Wiring

The robot is built from breakout modules wired together: a PCA9685 servo driver, a MAX98357A amplifier, and an Adafruit 5993 USB-C breakout, plus the ESP32-C3-Zero, OLED, servos, and speaker.

Build the harness **on the desk** ([getting-started](../getting-started.md) — after print, before flash). Seat it in the desk with [assembly §12–§13](../3d/assembly.md#12-electronics-inside-the-desk).

**Why these nets exist:**

- Two voltage rails: **5 V** for servos and the amp; **3.3 V** for ESP32 GPIO, PCA9685 **VCC**, and OLED. Never jumper those together.
- PCA9685 **VCC** is logic; **V+** is servo power. Same chip, two jobs.
- OLED and PCA9685 share one I2C bus (SDA/SCL).
- Audio is I2S into the MAX98357A; the speaker is **BTL** — **SPK− is not ground**.
- Every module shares **GND**.

**Connect in this order (power last):**

1. Common **GND** to every module.
2. Signal wires: I2C (SDA/SCL), I2S (BCLK/LRC/DIN), USB D+/D−, PCA9685 OE (GP5 → OE).
3. Logic **3V3**: ESP32 **3V3** → PCA9685 **VCC** and OLED **VCC**.
4. **5 V** last: USB VBUS → ESP32 **5V**, PCA9685 **5V**, MAX98357A **Vin**. Leave servo leads unplugged until centering.

Source of truth for *what is connected to what*: [`docs/wiring/Tiny Engineer.drawio.png`](../wiring/Tiny%20Engineer.drawio.png) ([`.drawio`](../wiring/Tiny%20Engineer.drawio)).

Firmware GPIO numbers: [`include/pins.h`](../../include/pins.h) / [Pinout](#pinout). Diagram labels pads **GP0**…**GP21**; those are the same pins as GPIO0…GPIO21.

Diagram colour: **red** = 5 V, **blue** = GND, thin wires = signals.

### Pin names as drawn

| Diagram label | Same net / meaning |
| --- | --- |
| USB **5V** | +5V rail (Adafruit 5993 **VBUS**) |
| USB **GND** | Common **GND** |
| USB **D−** / **D+** | 5993 data → ESP32 **GP18** / **GP19** (may be omitted on PNG) |
| ESP32 **GP0** | GPIO0, I2C **SDA** |
| ESP32 **GP1** | GPIO1, I2C **SCL** |
| ESP32 **GP2** | GPIO2, I2S **BCLK** |
| ESP32 **GP3** | GPIO3, I2S **WS/LRC** |
| ESP32 **GP4** | GPIO4, I2S **DIN** |
| PCA9685 **5V** | Servo-power *input* from USB 5V |
| PCA9685 **V+** | Servo-power *output* to servo 5V |
| PCA9685 **VCC** | Logic **3V3** |
| OLED **SCL** | I2C **SCL** (Waveshare silkscreen; PNG may say **SCK**) |
| MAX98357A **Vin** | Amp **+5V** (**VIN**) |
| MAX98357A **LRC** | **WS/LRC** |

On Adafruit PCA9685, header/terminal **V+** is normally the same servo rail as the diagram’s PCA9685 **5V** pad. Do **not** treat PCA9685 **5V** as **VCC**.

### Connection table (as drawn)

| From | Pin | To | Pin | Purpose |
| --- | --- | --- | --- | --- |
| USB (5993) | 5V / VBUS | ESP32-C3-Zero | 5V | Board 5 V in |
| USB (5993) | 5V / VBUS | PCA9685 | 5V | Servo-rail in |
| USB (5993) | 5V / VBUS | MAX98357A | Vin | Amp power |
| USB (5993) | GND | ESP32-C3-Zero | GND | Common ground |
| USB (5993) | GND | PCA9685 | GND (logic/header side) | Common ground |
| USB (5993) | GND | OLED | GND | Common ground |
| USB (5993) | GND | MAX98357A | GND | Common ground |
| USB (5993) | D− | ESP32-C3-Zero | GP18 | Native USB D− (flash / CDC) |
| USB (5993) | D+ | ESP32-C3-Zero | GP19 | Native USB D+ (flash / CDC) |
| ESP32-C3-Zero | 3V3 | PCA9685 | VCC | PCA9685 logic |
| ESP32-C3-Zero | 3V3 | OLED | VCC | OLED power |
| ESP32-C3-Zero | GP0 | PCA9685 | SDA | I2C data |
| ESP32-C3-Zero | GP0 | OLED | SDA | I2C data (shared) |
| ESP32-C3-Zero | GP1 | PCA9685 | SCL | I2C clock |
| ESP32-C3-Zero | GP1 | OLED | SCL | I2C clock (shared; Waveshare silkscreen **SCL**; PNG may say **SCK**) |
| ESP32-C3-Zero | GP2 | MAX98357A | BCLK | I2S bit clock |
| ESP32-C3-Zero | GP3 | MAX98357A | LRC | I2S word select |
| ESP32-C3-Zero | GP4 | MAX98357A | DIN | I2S data |
| PCA9685 | PWM | Servo | SIG | Servo PWM |
| PCA9685 | V+ | Servo | 5V | Servo power |
| PCA9685 | GND (servo side) | Servo | GND | Servo ground |

**All modules must share a common ground.** USB GND is the star in the drawing (ESP32, PCA9685 header, OLED, MAX98357A). Servo GND returns through PCA9685 servo-side GND, which is the same ground net.

> [!WARNING]
> Never power the servos from the ESP32 3.3 V regulator. Diagram: servo **5V** ← PCA9685 **V+**; PCA9685 **VCC** ← ESP32 **3V3** only.

### Power (as drawn)

```
USB 5V
  → ESP32 5V
  → PCA9685 5V
  → MAX98357A Vin

PCA9685 V+
  → Servo 5V
```

```
ESP32 3V3
  → PCA9685 VCC
  → OLED VCC
```

```
USB GND
  → ESP32 GND
  → PCA9685 GND (header)
  → OLED GND
  → MAX98357A GND

PCA9685 GND (servo header)
  → Servo GND
```

USB block in the drawing is the Adafruit **5993** — robot **power** (VBUS/GND) and, when wired, **programming** (D+/D− → GP19/GP18). The PNG may show only 5V/GND; data wires are required for the single-USB design. See [Interfaces](#interfaces).

### I2C (as drawn)

Shared bus:

- ESP32 **GP0** → PCA9685 **SDA** and OLED **SDA**
- ESP32 **GP1** → PCA9685 **SCL** and OLED **SCL**

Addresses (firmware, not on the drawing): PCA9685 `0x40`, OLED `0x3C`. See [Interfaces](#interfaces).

### I2S (as drawn)

- ESP32 **GP2** → MAX98357A **BCLK**
- ESP32 **GP3** → MAX98357A **LRC**
- ESP32 **GP4** → MAX98357A **DIN**
- USB **5V** → MAX98357A **Vin**
- USB **GND** → MAX98357A **GND**

Drawn MAX98357A pads: **Vin**, **GND**, **BCLK**, **LRC**, **DIN** only.

### PCA9685 → servo (as drawn)

One generic **Servo** block:

| Servo | PCA9685 |
| --- | --- |
| SIG | PWM |
| 5V | V+ |
| GND | GND |

Firmware drives **channels 0–4** (`SERVO_SPECS` / `SERVO_HEAD`…`SERVO_BODY`). The drawing does not number the PWM header. Channel → joint: [servos.md → Robot layout and movement](servos.md#robot-layout-and-movement) / [`include/servos.h`](../../include/servos.h).

### Pads drawn with no wires

ESP32-C3-Zero, unused in the PNG:

**GP6, GP7, GP8, GP9, GP10, GP20, GP21**

Wire **GP5** → PCA9685 **OE** (`PCA9685_OE_PIN`; active LOW). The base PNG may omit that wire — add it on the breadboard and on the Adafruit breakout OE pin. GP9 = BOOT, GP10 = onboard WS2812. GP18/GP19 = native USB — wire from 5993 D−/D+ even if the base PNG omits them. See [Pinout](#pinout).

MAX98357A **GAIN** / **SD** not wired (breakout defaults). **SPK+** / **SPK-** not drawn.

### Not on the drawing

Still part of the selected hardware; do not invent extra ESP32 GPIO for them.

| Item | Rule |
| --- | --- |
| Speaker | Terminals → MAX98357A **SPK+** and **SPK-** only |
| 4 extra analog micro servos | Same 3-wire pattern as the drawn servo, on PCA9685 PWM 0–4 |
| Adafruit 5993 D+/D− | Wire to ESP32 **GP19** / **GP18** for flash and CDC (single-USB design) |
| PCA9685 OE | Wire ESP32 **GP5** → PCA9685 **OE** (active LOW) |
| MAX98357A GAIN / SD | Not wired; leave breakout defaults |

> [!WARNING]
> MAX98357A output is BTL. **SPK- is not ground.** Never tie SPK- or SPK+ to GND. Never drive the speaker from ESP32 GPIO.

### USB connector (5993)

The robot uses **one** USB-C connector: the Adafruit 5993.

| Net | 5993 | ESP32 |
| --- | --- | --- |
| +5V | **VBUS** | **5V** pad (and the shared +5V rail) |
| GND | **GND** | **GND** |
| USB D− | **D−** | **GPIO18** (native USB D−) |
| USB D+ | **D+** | **GPIO19** (native USB D+) |

| Connector | Role |
| --- | --- |
| Adafruit **5993** | Only robot USB-C: **VBUS/GND** (power) + **D+/D−** → GP19/GP18 (flash / serial CDC) |
| ESP32-C3-Zero onboard USB-C | Leave **unused** when 5993 data is wired (avoids dual 5 V feed) |

That one cable supplies robot power and programming / serial CDC (`ARDUINO_USB_MODE=1`, `ARDUINO_USB_CDC_ON_BOOT=1`, monitor 115200). For early bare-module flashing before 5993 data is wired, the onboard port is fine.

Adafruit 5993 is a USB Type-C vertical breakout (downstream). Two 5.1 kΩ CC resistors ask the upstream port for **5 V / up to ~1.5 A**. Whether 1.5 A actually arrives depends on the charger/port. Five SG90 servos at stall plus the rest of the robot can exceed a 1.5 A USB source.

- **5 V / ≥ 2 A**, with extra margin if several servos can move **while audio plays**.
- The 5993 does not raise the current ceiling above what the source and CC advertisement allow.
- The 5993 is **not** USB-PD voltage conversion. Feed it 5 V USB, or bypass it with a dedicated 5 V / ≥2 A PSU on the +5V and GND rails.

The drawing may show USB **5V** / **GND** only; also wire **D+/D−**.

See [Interfaces](#interfaces), [Power](#power).

### Assembly checks

1. Every **GND** in the PNG is one net (USB, ESP32, PCA9685 both sides, OLED, MAX98357A, servo).
2. PCA9685 **VCC** ≈ 3.3 V, PCA9685 **5V** / **V+** ≈ 5 V, those two nets **not** shorted.
3. OLED clock wire lands on Waveshare **SCL** (PNG may still say **SCK**).
4. I2S is GP2/GP3/GP4 → BCLK/LRC/DIN, not swapped with I2C.
5. Speaker (if fitted) is only SPK+/SPK-, which are **not** in the PNG.

## Power

### Architecture

USB-C brings in a **nominal 5 V** through the Adafruit 5993 breakout. One shared **+5V** rail feeds the ESP32, the servos, and the amp ([Wiring](#wiring)).

| Net | Source | Loads |
| --- | --- | --- |
| **+5V** | Adafruit 5993 **VBUS** | ESP32 **5V**, PCA9685 **5V** / **V+** (servos), MAX98357A **Vin** |
| **3V3** | ESP32 onboard LDO, from the 5 V input | ESP32 core/GPIO, PCA9685 **VCC**, OLED **VCC** |
| **GND** | 5993 GND + ESP32 GND | Everything |

ESP32 internally runs at 3.3 V logic. Servo power **does not** pass through the ESP32 3.3 V regulator. PCA9685 **V+** carries servo 5 V; PCA9685 **VCC** is 3.3 V logic.

> [!WARNING]
> Never power the servos from the ESP32 3.3 V regulator.

> [!WARNING]
> The breakout harness has **no fuse and no current limit** on the +5V rail. A servo stall or a short draws whatever the supply gives. Use a supply that limits its own output (a normal USB charger does), and check the wiring before first power.

Waveshare documents the C3-Zero LDO as ME6217C33M5G (hundreds of mA class). That is enough for logic + OLED + PCA9685 digital. It is **not** a servo supply.

### Servo current (worst case)

Five **Tower Pro SG90** servos stalling or starting together are the largest load. Use a **5 V / ≥ 2 A** supply; give more margin if several servos move while audio plays.

This **excludes**:

- ESP32 (Wi-Fi TX peaks)
- OLED
- PCA9685 logic
- MAX98357A + speaker peaks
- USB host current shared with programming when flashing over the same cable

### USB supply

Power and data enter on the **Adafruit 5993 USB-C** (one cable). Nets: VBUS → **+5V**, GND, D− → GPIO18, D+ → GPIO19. Details: [USB connector (5993)](#usb-connector-5993), [Interfaces](#interfaces).

Two 5.1 kΩ CC resistors on the 5993 ask the upstream port for **5 V / up to ~1.5 A**. The charger decides how much current arrives. Use a **5 V / ≥ 2 A** source, with extra margin if several servos move **while audio plays**. The connector is **not** USB-PD voltage conversion. Feed it 5 V USB.

Leave the ESP32-C3-Zero **onboard USB-C unused** when the robot is assembled so two 5 V sources cannot fight on the same rail. That one cable supplies robot power and programming / serial CDC (`ARDUINO_USB_MODE=1`, `ARDUINO_USB_CDC_ON_BOOT=1`, monitor 115200).

### Insufficient-power symptoms

If the rail sags under servo or audio load:

- ESP32 resets / brownouts
- Servo jitter or weak motion
- OLED glitches or blanking
- Audio noise / dropouts
- Unstable I2C (NACKs, PCA9685 or OLED “not found” after motion starts)
- Resets **specifically when multiple servos start moving**

Bring-up test turns all five servos together — that is a power-stress moment.

Related: [Wiring](#wiring), [Components](#components), [Interfaces](#interfaces).

## Pinout

Source of truth: [`include/pins.h`](../../include/pins.h). This section must match that header.

### Assigned ESP32-C3-Zero GPIO

| Function | ESP32-C3-Zero GPIO | Constant | Goes to |
| --- | --- | --- | --- |
| I2C SDA | **GPIO0** (diagram **GP0**) | `I2C_SDA` | PCA9685 SDA, OLED SDA |
| I2C SCL | **GPIO1** (diagram **GP1**) | `I2C_SCL` | PCA9685 SCL, Waveshare OLED **SCL** |
| I2S BCLK | **GPIO2** (diagram **GP2**) | `I2S_BCLK` | MAX98357A BCLK |
| I2S LRCLK / WS | **GPIO3** (diagram **GP3**) | `I2S_LRC` | MAX98357A **LRC** |
| I2S DATA OUT | **GPIO4** (diagram **GP4**) | `I2S_DIN` | MAX98357A DIN |
| PCA9685 OE | **GPIO5** (diagram **GP5**) | `PCA9685_OE_PIN` | PCA9685 **OE** (active LOW; `PCA9685_OE_WIRED`) |
| Built-in WS2812 RGB | **GPIO10** | `RGB_LED_PIN` | onboard LED only |

Logic level: **3.3 V**.

### Reserved / unavailable

| GPIO | Status | Reason |
| --- | --- | --- |
| GPIO9 | **Reserved** | BOOT / strapping — do not pull low at reset (download mode). Do not pick casually for peripherals |
| GPIO10 | **Occupied** | Onboard WS2812 |
| GPIO12–GPIO17 | **Unavailable** | Stacked flash, not brought out |
| GPIO18 | **Reserved** | Native USB D− ([5993](#usb-connector-5993)) |
| GPIO19 | **Reserved** | Native USB D+ ([5993](#usb-connector-5993)) |

### Free / default-function pads

| GPIO | Status | Notes |
| --- | --- | --- |
| GPIO6 | Free | |
| GPIO7 | Free | |
| GPIO8 | Free | Strapping — do not pull low at reset |
| GPIO20 | Default UART0 RX / push-button default | Silkscreen RX. Free for other use only if USB CDC remains the console (`ARDUINO_USB_CDC_ON_BOOT=1`). Default `push_button_pin` (also allowlist GP6/GP7/GP21). When the `push_button` extension is on for that GPIO: active-low input with internal pull-up; other contact to GND |
| GPIO21 | Default UART0 TX | Silkscreen TX. Same caveat as GPIO20 |

Power pads (not GPIO): **5V**, **GND**, **3V3**.

### PCA9685 channels (not ESP32 GPIO)

| PCA9685 channel | Firmware | Mechanism |
| --- | --- | --- |
| 0 | `SERVO_HEAD` | Head pitch — [servos.md → Robot layout and movement](servos.md#robot-layout-and-movement) |
| 1 | `SERVO_NECK` | Neck yaw |
| 2 | `SERVO_HAND_LEFT` | Left hand |
| 3 | `SERVO_HAND_RIGHT` | Right hand |
| 4 | `SERVO_BODY` | Body / torso |
| 5–15 | unused | available |

### Other constants in `pins.h` (not pins)

| Constant | Value | Meaning |
| --- | --- | --- |
| `SAMPLE_RATE` | 22050 | I2S sample rate |
| `PCA9685_ADDRESS` | `0x40` | I2C |
| `OLED_ADDRESS` | `0x3C` | I2C |
| `OLED_WIDTH` / `OLED_HEIGHT` | 128 / 32 | Display |
| `SERVO_MIN_US` / `SERVO_MAX_US` | 800 / 2200 | Electrical PWM span |
| `SERVO_BOOT_SPEED_DEG_S` | 35 | Boot centering / sleep-pose rate (deg/s) |
| `PCA9685_OE_WIRED` | `true` | GP5 drives PCA9685 OE (active LOW). Set `false` only if OE is hard-tied off-chip |

### Pin allocation rules

New hardware **must not** pick pins ad-hoc.

1. Choose a pad from the **Free** table above, or a documented unused PCA9685 channel.
2. Do not use **Reserved** or **Unavailable** pins.
3. Update **both**:
   - [`include/pins.h`](../../include/pins.h)
   - this `pinout.md`
4. Update [Interfaces](#interfaces) and, when the harness changes, [Wiring](#wiring) in the same change.
5. Stay in the **3.3 V** GPIO domain. Level-shift if a new device is 5 V-only.
6. I2C devices need a unique address on the shared GPIO0/GPIO1 bus.
7. After the edit, grep the repo for old GPIO numbers so comments and tests stay consistent.

Related: [Wiring](#wiring), [Interfaces](#interfaces).

## Interfaces

Pin numbers match [`include/pins.h`](../../include/pins.h) and [Pinout](#pinout).

### I2C

Shared bus.

| Signal | ESP32 GPIO | Diagram pad |
| --- | --- | --- |
| SDA | GPIO0 | GP0 → PCA9685 SDA, OLED SDA |
| SCL | GPIO1 | GP1 → PCA9685 SCL, Waveshare OLED **SCL** |

| Device | Address | Firmware behaviour if missing at boot |
| --- | --- | --- |
| PCA9685 | **`0x40`** | Hard fail: hang, 1 red blink (see [blink codes](../testing.md#boot-failure-blink-codes)) |
| SSD1306 OLED | **`0x3C`** | Soft fail: tests continue without display |

That table is the boot check. After boot the firmware keeps watching both devices (`src/hardware/i2c_health.cpp`):

- **Check:** every 500 ms the OLED must answer, and the PCA9685 must answer, be awake on its internal clock with auto-increment on, and still hold its output mode (`MODE2 = 0x04`) and prescale. Two failed checks in a row are a fault. Each chip is tracked separately, so one that stays down does not stop the checks on the other. A healthy PCA9685 check is two register reads: `MODE1` and `MODE2` together, then the prescale.
- **Failed servo write:** a fault on its own. The first one takes the PCA9685 down at once and switches its outputs off, even inside a blocking move that never reaches the check. So does a boot setup that does not read back correctly.
- **While down:** writes to the faulted chip are skipped, so failed transfers do not stall audio and HTTP. At a PCA9685 fault the servo outputs are switched off (OE), so a corrupted setup cannot keep driving them. That needs OE driven by the firmware, the default; with `PCA9685_OE_WIRED = false` a fault cannot switch the outputs off ([PCA9685 output enable](#pca9685-output-enable)).
- **PCA9685 recovery:** if the chip does not answer, restart `Wire` and clock out a device left holding SDA first. A chip that kept its setup only lost a write or a read. A chip that lost its setup lost power or was corrupted: set it up again, and set the OLED up again too afterwards, since both share a supply. Either way, the outputs come back on with every servo channel off, and then every channel is written and read back. The PCA9685 applies channel values at the end of a LOW cycle, so each servo starts on a whole pulse; turning OE on mid-pulse would cut one short. Servos jump to where the firmware thinks they are. Outputs stay disabled unless the setup and every channel read back correctly.
- **OLED recovery:** send the panel its setup and the last frame, so a static screen survives too. Every transfer is checked, since the SSD1306 driver ignores failed writes and a half-configured panel still answers its address. The current rotation is kept. Never restarts the bus, so an OLED fault alone does not disturb the servos.
- **Audio:** a recovery runs in steps, one per loop pass, and a pass services at most one chip. Transfers time out after 20 ms (Wire's default is 50 ms), so a pass costs about one timeout at worst, well inside the speaker's DMA buffer of about 65 ms.
- **Retry:** a failed attempt is retried after 1 s, doubling up to 30 s.
- **Report:** `[i2c]` lines on the serial log (with SDA / SCL levels and, for a PCA9685 that answered, its registers) and the `i2c` object in [`GET /health`](../api.md#get-health).

The OLED check is an address ACK only. A panel that loses its setup but still answers is not detected by itself; it is set up again whenever the PCA9685 recovers from a lost setup.

The PCA9685 keeps its registers across an ESP32 reset; only its own power cycle clears them. That is why setup writes `MODE2` explicitly instead of trusting the power-on default.

Bus start: the lines are cleared the same way, then `Wire.begin(I2C_SDA, I2C_SCL)` with no explicit frequency → Arduino-ESP32 default (typically **100 kHz**). Not set in this repo.

PCA9685 **VCC** = **3V3**. OLED **VCC** = **3V3**. Pull-ups are on the Adafruit PCA9685 breakout and on a typical OLED. No extra pull-ups.

### I2S

Device: **MAX98357A** (mono class-D). No MCLK wire.

| Signal | ESP32 GPIO | Amp pin (as drawn) |
| --- | --- | --- |
| BCLK | GPIO2 / GP2 | BCLK |
| WS / LRC | GPIO3 / GP3 | LRC |
| DATA | GPIO4 / GP4 | DIN |

Bring-up configuration in [`src/main.cpp`](../../src/main.cpp):

| Parameter | Value |
| --- | --- |
| Mode | `I2S_MODE_STD` |
| Sample rate | **22050** (`SAMPLE_RATE`) |
| Width | `I2S_DATA_BIT_WIDTH_16BIT` |
| Slots | `I2S_SLOT_MODE_STEREO` |

Firmware writes identical samples to both stereo slots. MAX98357A is mono. **GAIN** and **SD** stay unwired (GAIN floating ≈ 9 dB, SD pulled up ≈ left channel) — [Wiring](#wiring).

Amp **Vin** is the shared USB **5V** rail — [Wiring](#wiring), [Power](#power). I2S wires are 3.3 V logic. Speaker connects to **SPK+** / **SPK−** only.

> [!WARNING]
> MAX98357A SPK- is not ground.

### Servo PWM

Generated by **PCA9685**, not by ESP32 LEDC/MCPWM.

- I2C command from ESP32
- 12-bit PWM, **50 Hz**
- Channels 0–4
- Pulse mapping: [servos.md](servos.md)

ESP32 GPIO is not wired to servo SIG lines.

#### PCA9685 output enable

| Signal | ESP32 GPIO | Notes |
| --- | --- | --- |
| OE | GPIO5 / GP5 | **Active LOW** — outputs enabled. Firmware drives **HIGH** during PCA9685 init, then **LOW** after neutral PWM is written |

Default on (`PCA9685_OE_WIRED = true` in [`include/pins.h`](../../include/pins.h)). Blocks invalid PWM during boot and flash resets. Set `PCA9685_OE_WIRED` to `false` only if OE is hard-tied off-chip (e.g. permanently to GND) so firmware must not drive GP5.

### USB

Single USB-C on the robot: the **Adafruit 5993** breakout — [USB connector (5993)](#usb-connector-5993).

| Net | 5993 | ESP32 / loads |
| --- | --- | --- |
| VBUS | **+5V** | ESP32 **5V** pad, PCA9685 **5V** / **V+** (servos), MAX98357A **Vin** |
| GND | common GND | **GND** |
| D− | data | **GPIO18** |
| D+ | data | **GPIO19** |

One cable for robot power, flash, and serial CDC (`ARDUINO_USB_MODE=1`, `ARDUINO_USB_CDC_ON_BOOT=1`, monitor 115200). Leave the C3-Zero onboard USB-C unused when the 5993 supplies power and data — [Power](#power).

C3-Zero has **no** USB–UART bridge. If CDC does not enumerate, hold **BOOT (GPIO9)** then attach USB (Waveshare flashing note).

### Not used

| Interface | Pads | Notes |
| --- | --- | --- |
| UART0 | GPIO21 TX / GPIO20 RX | Silkscreen; console is USB CDC |
| BLE | antenna | Hardware may be present; **out of scope** — product uses Wi-Fi only |
| ESP32 onboard USB-C | — | Unused when the board USB-C supplies power + data |
