# LCD cabinet

Desk cabinet that shows how much of an AI plan budget is left. After a completed Cursor turn the display reads `CURSOR BUDGET`. After a completed Claude Code turn it reads `CLAUDE BUDGET`. Line 2 is the remaining percent (`NN.NN%`). The dollar badge on the lid matches that readout. Any agent that can call the Tiny Engineer CLI can write those lines.

The cabinet holds a [Waveshare LCD1602 RGB Module](https://www.waveshare.com/lcd1602-rgb-module.htm). It plugs into the robot’s I2C extension port. Turn the LCD1602 extension on (assembly step 5) before the CLI can write the budget line.

![LCD cabinet](lcd_cabinet_preview.jpg)

Fusion source: [`3d_models/cad/TinyEngineerLcdCabinet.f3d`](3d_models/cad/TinyEngineerLcdCabinet.f3d). Printables: [`3d_models/parts/all/`](3d_models/parts/all/).

| Part | Role |
| --- | --- |
| `DisplayCase` | LCD housing |
| `DisplayCover` | Bezel over the module |
| `CabinetBody` | Main shell |
| `CabinetBottom` | Base |
| `CabinetTop` | Lid |
| `CabinetTopPad` | Top deck |
| `Header` | Trim above the display |
| `CabinetEmblem` | Dollar badge |
| `Binder` | Front file prop |
| `Papers` | Front paper stack |
| `Bin` | Front drawer prop |

`lcd_cabinet_receipt.pdf` is the slip for the paper slot.

## Shopping list

| Item | Qty | Notes |
| --- | --- | --- |
| [Waveshare LCD1602 RGB Module](https://www.waveshare.com/lcd1602-rgb-module.htm) | 1 | I2C, RGB backlight. The supplied lead is a goldpin cable; see below |

## Assembly

1. Print every part under [`3d_models/parts/all/`](3d_models/parts/all/) (`3mf` or `stl`).
2. Fit the printed parts together. Open [`TinyEngineerLcdCabinet.f3d`](3d_models/cad/TinyEngineerLcdCabinet.f3d) and use it as the reference for how the pieces stack. Seat the LCD module in `DisplayCase` and close it with `DisplayCover`.
3. Connect the LCD to the shared I2C bus, the same nets as the OLED ([pinout](../../docs/hardware/pinout.md), [wiring](../../docs/hardware/wiring.md)). Match the signal names, not the wire colors:

   | Waveshare pin | ESP32-C3-Zero |
   | --- | --- |
   | GND | **GND** |
   | VCC | **3V3** |
   | SDA | **GP0** (I2C SDA) |
   | SCL | **GP1** (I2C SCL) |

   The bus is 3.3 V logic; use **3V3**, not the 5 V rail.
4. Open the Tiny Engineer web UI, go to **Extensions**, turn **LCD 1602** on, and save. The extension talks to this module at LCD address `0x3E`.

## CLI

Any agent can write the two lines. Enable the extension, then set the text:

```bash
npx -y tiny-engineer settings set --lcd1602=true
npx -y tiny-engineer ext lcd1602 text set --line1="CURSOR BUDGET" --line2=85.67% --align2=right
```

Call that `text set` at the end of a turn so the cabinet tracks the remaining budget. Clear the screen with `tiny-engineer ext lcd1602 text clear`.

CAD under `3d_models/` is [CERN-OHL-S-2.0](../../3d_models/LICENSE). This file is [MIT](../../LICENSE).
