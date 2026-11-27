# Power

## Architecture

USB-C brings in a **nominal 5 V** through the Adafruit 5993 breakout. One shared **+5V** rail feeds the ESP32, the servos, and the amp ([wiring.md](wiring.md)).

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

## Servo current (worst case)

Five **Tower Pro SG90** servos stalling or starting together are the largest load. Use a **5 V / ≥ 2 A** supply; give more margin if several servos move while audio plays.

This **excludes**:

- ESP32 (Wi-Fi TX peaks)
- OLED
- PCA9685 logic
- MAX98357A + speaker peaks
- USB host current shared with programming when flashing over the same cable

## USB supply

Power and data enter on the **Adafruit 5993 USB-C** (one cable). Nets: VBUS → **+5V**, GND, D− → GPIO18, D+ → GPIO19. Details: [wiring.md](wiring.md#usb-connector-5993), [interfaces.md](interfaces.md).

Two 5.1 kΩ CC resistors on the 5993 ask the upstream port for **5 V / up to ~1.5 A**. The charger decides how much current arrives. Use a **5 V / ≥ 2 A** source, with extra margin if several servos move **while audio plays**. The connector is **not** USB-PD voltage conversion. Feed it 5 V USB.

Leave the ESP32-C3-Zero **onboard USB-C unused** when the robot is assembled so two 5 V sources cannot fight on the same rail. That one cable supplies robot power and programming / serial CDC (`ARDUINO_USB_MODE=1`, `ARDUINO_USB_CDC_ON_BOOT=1`, monitor 115200).

## Insufficient-power symptoms

If the rail sags under servo or audio load:

- ESP32 resets / brownouts
- Servo jitter or weak motion
- OLED glitches or blanking
- Audio noise / dropouts
- Unstable I2C (NACKs, PCA9685 or OLED “not found” after motion starts)
- Resets **specifically when multiple servos start moving**

Bring-up test turns all five servos together — that is a power-stress moment.

Related: [wiring.md](wiring.md), [components.md](components.md), [interfaces.md](interfaces.md).
