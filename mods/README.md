# Mods

Optional add-ons for Tiny Engineer. Stock robot parts live in [`3d_models/`](../3d_models/). Each mod is documented in a section of this file.

A mod can hold models and anything else (notes, images, firmware snippets). Printable geometry and Fusion source stay under that mod’s `3d_models/` folder.

## Layout

```text
mods/<mod_name>/
  3d_models/
    cad/                 # Fusion source, when the mod has one
    parts/{servo_id}/    # exports; same idea as 3d_models/parts/
  ...                    # anything that is not a model
```

`parts/{servo_id}/` mirrors stock: `3mf/`, `stl/`, and `step/`. Example: [`lcd_cabinet/`](#lcd-cabinet).

## Audio

Optional speaker replacements live in `mods/<mod_name>/assets/`. Format matches stock: **44100 Hz, mono, 16-bit PCM**; the build downsamples to 22050 Hz. Firmware still plays `/welcome.wav` and the other root names. The build overlay copies stock [`assets/`](../docs/firmware.md#audio-clips-and-logo) first, then overwrites any basename the mod ships. A missing file stays the stock clip.

Audio mods: set `custom_audio_mod = <mod_name>` in [`platformio.ini`](../platformio.ini), then `pio run -t upload`. Empty option keeps stock. Details: [docs/flash.md](../docs/flash.md#audio-mods).

Clips with phrase marks (`welcome`, `attention`, `error`, `abort`, `dead`) need a sibling `.cue` next to the replacement WAV. `bell` has no marks. A cue without its WAV is rejected. Lines are `key=ms` (`#` comments allowed). `end_ms` must be within 200 ms of the WAV duration, phases must increase, and a blink must sit inside its window. The pack step checks this before the image is built.

Firmware loads `/welcome.cue` (and the other clip names) from LittleFS at boot. A missing or invalid file keeps the stock marks compiled into the firmware. Editing a `.cue` and running `pio run -t uploadfs` changes timing without a gesture-code change.

| Clip | Keys, in phase order |
| --- | --- |
| `welcome` | `greeting_end_ms`, `pause_end_ms`, `question_end_ms`, `end_ms`. Blink: `blink_start_ms`, `blink_end_ms` inside greeting→pause. |
| `attention` | `pst_end_ms`, `human_end_ms`, `end_ms`. Blink inside pst→human. |
| `error` | `uhoh_end_ms`, `human_end_ms`, `problem_end_ms`, `end_ms` |
| `abort` | `fine_end_ms`, `didnt_want_end_ms`, `finish_end_ms`, `end_ms` |
| `dead` | `dense_ms`, `shutdown_ms`, `end_ms` |

## Workflow

Design, timeline, `PRINT_LAYOUT`, export, and checklist: [docs/3d/cad.md → Adding parts to the CAD](../docs/3d/cad.md#adding-parts-to-the-cad).

## Commits

`type(mods): summary`. Name the mod in the summary (`feat(mods): add desk clamp`). One scope for every mod. `feat(mods)` / `fix(mods)` do not version the stock CAD revision. Moving a mod into stock [`3d_models/cad/`](../3d_models/cad/) and [`3d_models/parts/`](../3d_models/parts/) is `feat(cad)`. Full rules: [CLAUDE.md → Commits](../CLAUDE.md#commits).

## Bell button

Standalone desk bell. The plunger closes a 6 mm momentary switch. Wire it to the push-button extension; the robot publishes button events. Suggested Actions: ring `bell.wav` and run **Wakeup** on `button.down`.

![Bell button](bell_button/bell_button_preview.jpg)

Assembly: [assembly guide](#bell-button-assembly).

Fusion source: [`3d_models/cad/TinyEngineerBellButton.f3d`](bell_button/3d_models/cad/TinyEngineerBellButton.f3d). Printables: [`3d_models/parts/all/`](bell_button/3d_models/parts/all/).

| Part | Role |
| --- | --- |
| `Base` | Housing and feet |
| `Bell` | Dome |
| `Button` | Plunger |
| `ButtonPocket` | Seat for the 6 mm switch |
| `Clamp` | Holds the switch |
| `CableTunnel` | Wire exit |
| `ActionEmblem` | Gear badge |

Screw holes use the stock M2 parameters (`screw_thread_diameter`, `screw_head_diameter`, `screw_head_height`).

### Hookup

Wire **GND** + one free ESP32 GPIO (default **GP20**), enable **Push button** in the web UI **Extensions** page, then on **Actions** add two rules for **`button.down`**:

| Event | Action | Detail |
| --- | --- | --- |
| `button.down` | Sound | Bell |
| `button.down` | Anim | Wakeup |

That rings `bell.wav` and runs the sleep-inertia wake as soon as you press. Full wiring, pin options, events, and a CLI `rules add` example: [assembly §7](#7-seat-button-and-wire-it-to-the-esp32).

### Bell button assembly

How to print, assemble, and wire the Bell button mod. Needs a working Tiny Engineer with one free ESP32 GPIO and a **GND** connection.

#### Bell button shopping list

Printables: [`3d_models/parts/all/`](bell_button/3d_models/parts/all/). Fusion source: [`3d_models/cad/TinyEngineerBellButton.f3d`](bell_button/3d_models/cad/TinyEngineerBellButton.f3d).

| Item | Qty | Notes |
| --- | --- | --- |
| `Base` | 1 | Print |
| `ButtonPocket` | 1 | Print |
| `Bell` | 1 | Print |
| `Button` | 1 | Print — plunger |
| `Clamp` | 4 | Print |
| `CableTunnel` | 1 | Print |
| `ActionEmblem` | 1 | Print — gear badge |
| 6×6 mm momentary tactile switch (4-pin) | 1 | Through-hole legs |
| Jumper wires, female DuPont end | 2 | Long enough to reach the Extension port; solder the free ends to the switch |
| M2×16 mm screws | 4 | `Clamp` posts |
| M2×8 mm screws (or nearby short) | 17 | 3× `CableTunnel` + 2× `ActionEmblem` + 12× decorative on `Bell` |

M2 threads into printed plastic — no nuts, no heat-set inserts. An M2 assortment covering **M2×8–M2×16** is enough if you already have the stock robot kit.



#### 1. Solder jumper wires to the micro switch

The plunger closes a **6×6 mm momentary tactile switch** (4 pins). Solder **two jumper wires** to it before seating the switch in the printed parts.

![Wired micro switch](bell_button/assembly_visuals/button_wire.jpg)

1. Take one 6×6 mm tactile switch and two jumper wires (female DuPont ends work for the Extension port later).
2. Solder one wire to a pin on **one side** of the body, and the other wire to a pin on the **opposite** side — match the photo.
3. Leave the other two pins empty. Do **not** solder both wires to the same side of the body.

##### Why four pins?

Electrically this switch is a **single contact** with only **two terminals**. The four legs are for PCB mounting stability.

- Pins on the **same side** of the plastic body are **always shorted** to each other inside the switch.
- Pins on the **opposite side** are the other terminal — also shorted to each other.
- Pressing the plunger connects the left pair to the right pair. Releasing opens that path again.

So you only need two wires: one on each side. Wiring both leads to the same side would leave the circuit permanently closed and the button would never open. The spare pair of legs can stay unsoldered; they are the same two nets.

Wire color does not matter yet. Later one lead goes to the selected Extension-port GPIO and the other to **GND** (active-low with the ESP32 internal pull-up).



#### 2. Seat the switch in `Base`

`Base` has a rectangular slot on top for the switch body and a cable tunnel on the underside.

![Switch in Base](bell_button/assembly_visuals/button_base.jpg)

1. Feed the jumper wires through the slot in `Base` from the **top**, solder joints first.
2. Push the switch into the slot until it sits flush — plunger facing **up**, centered in the opening.
3. Flip `Base` over. Lay the wires into the recessed tunnel on the bottom so they lie flat against the part.



#### 3. Mount `ButtonPocket` with four `Clamp`s

`ButtonPocket` sits on `Base` over the switch. Four `Clamp` posts lock the stack with **four M2×16 mm** screws.

![ButtonPocket and Clamps](bell_button/assembly_visuals/button_pocket.jpg)

1. Place `ButtonPocket` onto `Base` so it nests over the seated switch — center guide post pointing **up**.
2. Set one `Clamp` at each corner of `Base`.
3. Fasten each `Clamp` with **one M2×16 mm screw**, threading into the printed plastic. Do not overtighten.
4. Keep the jumper wires clear of the clamps as they exit the cable tunnel.



#### 4. Fasten `CableTunnel`

`CableTunnel` covers the underside channel and holds the jumper wires flat against `Base`.

![CableTunnel](bell_button/assembly_visuals/cable_tunnel.jpg)

1. Flip the assembly so the underside of `Base` faces up.
2. Confirm the wires still lie in the recessed tunnel, then place `CableTunnel` over them — exit opening toward the cable exit edge of `Base`.
3. Fasten with **three short M2 screws** (**M2×8 mm** works). Do not pinch or crush the wires.



#### 5. Mount `ActionEmblem`

The front face of `Base` has two mounting holes for the gear badge.

![ActionEmblem](bell_button/assembly_visuals/button_emblem.jpg)

1. Place `ActionEmblem` on the front of `Base`, aligned with the two holes — badge upright.
2. Fasten with **two short M2 screws** (**M2×8 mm** works).



#### 6. Fit `Bell`

The rim of `Bell` takes **twelve short M2 screws** for looks only. Then the dome seats on `ButtonPocket`.

![Bell cover](bell_button/assembly_visuals/bell_cover.jpg)

1. Drive **twelve short M2 screws** (**M2×8 mm** works) into the holes around the bottom rim of `Bell`. These are decorative — they do not fasten anything.
2. Lower `Bell` onto `ButtonPocket`. Align the pocket inside `Bell` with the raised key on `ButtonPocket` so the dome seats fully. The key stops `Bell` from rotating.
3. The plunger should pass through the center opening of `Bell`.



#### 7. Seat `Button` and wire it to the ESP32

Drop the printed plunger into the chimney, then connect the jumpers to the ESP32.

![Finished bell button](bell_button/assembly_visuals/top_button.jpg)

1. Place `Button` into the center opening (chimney) of `ButtonPocket` so it rests on the micro-switch plunger and sticks up through `Bell`.
2. Connect one jumper to an ESP32-C3-Zero **GND** pad and the other to a free GPIO ([pinout](../docs/hardware/electronics.md#free--default-function-pads)). Default firmware pin is **GP20** — use that unless you pick another allowed pin.
3. In the web UI open **Extensions**, turn **Push button** **on**, confirm the pin (default **GP20**; also allowed: GP6, GP7, GP21), and save. Without that toggle the switch does nothing. Change the pin there any time — move the signal wire to match.
4. Open **Actions** and add two rules for **`button.down`** (fire-all: both run on every press):

| Event | Action | Detail |
| --- | --- | --- |
| `button.down` | Sound | Bell |
| `button.down` | Anim | Wakeup |

That plays `bell.wav` and starts the sleep-inertia wake as soon as you press — desk-bell feel plus a wake if the robot was asleep. Save the list. Skip other events unless you want extra cues. Equivalent API:

```bash
curl -X PUT "http://tiny-engineer.local/settings/actions" \
  -H "Content-Type: application/json" \
  -d '{"actions":[
    {"on":"button.down","do":"sound","sound":"bell"},
    {"on":"button.down","do":"anim","anim":"wakeup"}
  ]}'
```

Active-low with the ESP32 internal pull-up. With the extension on, presses publish `button.down`, `button.up`, `button.click`, `button.double_click`, and `button.long_click` over WebSocket and serial. Map those events to a host program with the CLI, for example open Music on a click:

```bash
tiny-engineer rules add button.click -- /usr/bin/open -a Music
tiny-engineer rules list
```

More on rules and events: [docs/integration.md](../docs/integration.md#event-rules), [docs/api.md](../docs/api.md).

## LCD cabinet

Desk cabinet that shows how much of an AI plan budget is left. After a completed Claude Code turn the display reads `CLAUDE BUDGET`. Line 2 is the remaining percent (`NN.NN%`). The dollar badge on the lid matches that readout. Any agent that can call the Tiny Engineer CLI can write those lines.

The cabinet holds a [Waveshare LCD1602 RGB Module](https://www.waveshare.com/lcd1602-rgb-module.htm). It plugs into the robot’s I2C extension port. Turn the LCD1602 extension on (assembly step 5) before the CLI can write the budget line.

![LCD cabinet](lcd_cabinet/lcd_cabinet_preview.jpg)

Fusion source: [`3d_models/cad/TinyEngineerLcdCabinet.f3d`](lcd_cabinet/3d_models/cad/TinyEngineerLcdCabinet.f3d). Printables: [`3d_models/parts/all/`](lcd_cabinet/3d_models/parts/all/).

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

### LCD cabinet shopping list

| Item | Qty | Notes |
| --- | --- | --- |
| [Waveshare LCD1602 RGB Module](https://www.waveshare.com/lcd1602-rgb-module.htm) | 1 | I2C, RGB backlight. The supplied lead is a goldpin cable; see below |

### LCD cabinet assembly

1. Print every part under [`3d_models/parts/all/`](lcd_cabinet/3d_models/parts/all/) (`3mf` or `stl`).
2. Fit the printed parts together. Open [`TinyEngineerLcdCabinet.f3d`](lcd_cabinet/3d_models/cad/TinyEngineerLcdCabinet.f3d) and use it as the reference for how the pieces stack. Seat the LCD module in `DisplayCase` and close it with `DisplayCover`.
3. Connect the LCD to the shared I2C bus, the same nets as the OLED ([pinout](../docs/hardware/electronics.md#pinout), [wiring](../docs/hardware/electronics.md#wiring)). Match the signal names, not the wire colors:

   | Waveshare pin | ESP32-C3-Zero |
   | --- | --- |
   | GND | **GND** |
   | VCC | **3V3** |
   | SDA | **GP0** (I2C SDA) |
   | SCL | **GP1** (I2C SCL) |

   The bus is 3.3 V logic; use **3V3**, not the 5 V rail.
4. Open the Tiny Engineer web UI, go to **Extensions**, turn **LCD 1602** on, and save. The extension talks to this module at LCD address `0x3E`.

### CLI

Any agent can write the two lines. Enable the extension, then set the text:

```bash
tiny-engineer settings set --lcd1602=true
tiny-engineer ext lcd1602 text set --line1="CLAUDE BUDGET" --line2=85.67% --align2=right
```

Call that `text set` at the end of a turn so the cabinet tracks the remaining budget. Clear the screen with `tiny-engineer ext lcd1602 text clear`.

## License

CAD and manufacturing exports under `mods/<mod_name>/3d_models/{cad,parts}/` are [CERN-OHL-S-2.0](../LICENSES/CERN-OHL-S-2.0.txt). See [NOTICE](../3d_models/NOTICE) for warranty and product-notice requirements.

When you distribute a Product based on a mod, cite that licence and use the mod’s own `3d_models` tree as the Source Location (for example `https://github.com/jamro/tiny-engineer/tree/main/mods/lcd_cabinet/3d_models`).

This README and other files beside `3d_models/` are documentation under the [MIT License](../LICENSE).
