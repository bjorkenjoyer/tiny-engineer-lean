# 3D models

Printable parts and source CAD for the Tiny Engineer desk robot.

## Source CAD (edit / resize)

The full assembly — all components composed — lives in [`cad/TinyEngineer.f3d`](cad/TinyEngineer.f3d) (Autodesk Fusion). Open that file to adjust the model or adapt it to different hardware sizing (e.g. different servos). Parametric servo sizes and the Fusion add-in: [docs/3d/cad.md → Servo sizes and the Fusion add-in](../docs/3d/cad.md#servo-sizes-and-the-fusion-add-in).

**Adding a new part** (parametric rules, timeline, `PRINT_LAYOUT`, Servo Configurator, export, optional mods): [docs/3d/cad.md → Adding parts to the CAD](../docs/3d/cad.md#adding-parts-to-the-cad). Optional / community mods: [`mods/`](../mods/).

## Printables

Individual parts are exported under [`parts/{servo_id}/`](parts/). Match the folder to the servos you bought ([which servo](../docs/getting-started.md#shopping-list)). `stl/` next to `3mf/` is the same mesh in binary STL. `step/` next to those is CAD interchange (BRep STEP), not a printable mesh for a home slicer.

Print the **`.3mf` files in `parts/sg90/3mf/`**. They are ready to print in an orientation that does not need supports. **PLA** or **PETG**. Start with [Print first](#print-first).

### Print first

**Home printers only.** Print these two small testers from that folder **before** the rest of the set. Do not print the full robot until both fit. Skip this step when ordering from a service (testers alone are rarely worth the min fee + shipping).

1. **`ServoSizingTester.3mf`** — seat a real servo; do not force it. The body should slide, tabs sit, holes line up, and the shaft should have clearance. Tight or loose → sand/ream, or adjust servo CAD params ([parametric design](../docs/3d/cad.md#servo-sizes-and-the-fusion-add-in)).
2. **`ScrewSizingTest.3mf`** — M2 screw pilot-hole tolerance. Each hole is marked with its diameter. Drive an M2 screw into each hole and pick the tightest size that still cuts a thread (does not spin freely / slide through). Set Fusion user parameter `screw_thread_diameter` to that marked value, then re-export before printing structural parts. Details: [M2 screw holes](../docs/3d/cad.md#m2-screw-holes).

Assembly uses **M2 screws** that thread directly into the printed PLA/PETG — no glue, no heat-set inserts. Easy to dismount and modify later. Buyer cart (electronics + screw qty + supply): [docs/getting-started.md → Shopping list](../docs/getting-started.md#shopping-list). Overall build order: [docs/getting-started.md](../docs/getting-started.md). Mechanical procedure: [docs/3d/assembly.md](../docs/3d/assembly.md). Per-step lengths: [screw list](#screws) below.

### LampDiffuser (thin walls)

`LampDiffuser` is **intentionally thin** (~one extrusion width on a **0.4 mm** nozzle, ~0.38 mm) so light passes through. Print in **white or translucent** PLA (PETG is fine). Do **not** scale the model.

**Symptoms if the slicer skips it:** empty-layer errors, missing walls in preview, or a thin-wall warning.

UI labels move between versions — search the setting name rather than hunting menus.

| Slicer | Fix |
| --- | --- |
| **Orca / Bambu / Anycubic Next** (and other Orca-based forks) | Process settings → search **wall generator** → set **Arachne** (not Classic). Re-slice. A dotted single line in preview is correct: Arachne fitting one thin pass into the wall. |
| **PrusaSlicer** | Perimeter generator → **Arachne**. Older builds: enable **Detect thin walls**. |
| **Cura** (5+) | Enable **Print Thin Walls**. If the wall still vanishes, keep wall line width at or below the modeled thickness and do not force two walls on this geometry. |

### Screws

**Spec:** M2 screws, **pan-head or button-head** — heads normally sit on the plastic surface. `BottomCover` has recessed head pockets; use heads no larger than **4.0 mm diameter × 2.0 mm high** so the underside rests flat. CAD default pilot is **2.1 mm** (Fusion user parameter `screw_thread_diameter`); if your `ScrewSizingTest` winner differs, re-export at that diameter before printing structural parts. Details: [M2 screw holes](../docs/3d/cad.md#m2-screw-holes).

**BOM for the SG90 build** (`parts/sg90/`). Buy quantities: [docs/getting-started.md → Shopping list](../docs/getting-started.md#shopping-list). Pilots are cut as deep as practical so nearby lengths often work too; if you already have different M2 lengths, test-fit before buying a full set. Per-step placement: [assembly guide](../docs/3d/assembly.md).

**Per robot (qty is source of truth):**

| Item | Qty | Typical use |
| --- | --- | --- |
| M2×4 mm | 8 | Emblem, PCA9685, MAX98357A |
| M2×8 mm | 27 | Hat, Neck↔Head, Chest center (prefer two), Belly↔Chest, LampBase, laptop, mug, Chair↔Desk, elbows, BottomCover ×6 |
| M2×16 mm | 15 | Chest side servos, SeatLeft/Right, DeskTop stack, USB-C, Bell |
| M2 nuts | 6 | Neck captured ×1, USB-C ×4, Bell ×1 |
| Servo bag screws | 5 | Neck shaft, Neck↔Head (robot’s left), Belly shaft, both arms |

Prefer **two** M2×8 for the Neck servo in `Chest`; one at the back is enough if space is tight (buy 27 either way). An M2 assortment covering **M2×4–M2×16** is the easy path.


## Parts

Same filenames in each `parts/{servo_id}/3mf/` folder (and matching `stl/` / `step/`):

| File | Role |
| --- | --- |
| `Head.3mf` | Head (pitch) |
| `Neck.3mf` | Neck (yaw) |
| `ForearmLeft.3mf` | Left forearm / hand |
| `ForearmRight.3mf` | Right forearm / hand |
| `UpperArm.3mf` | Upper arm |
| `Chest.3mf` | Chest / torso |
| `Belly.3mf` | Belly |
| `BellyJoint.3mf` | Hex coupler on body servo shaft |
| `Chair.3mf` | Chair |
| `SeatLeft.3mf` | Left chair seat |
| `SeatRight.3mf` | Right chair seat |
| `Desk.3mf` | Desk structure |
| `BottomCover.3mf` | Underside cover; six M2×8 (four desk, two chair) |
| `DeskTop.3mf` | Desk top surface |
| `DeskPad.3mf` | Desk pad |
| `LaptopCase.3mf` | Miniature laptop body |
| `LaptopScreen.3mf` | Laptop screen — optional printed paper screens: [laptop screen inserts](#laptop-screen-inserts) |
| `Bell.3mf` | Service bell |
| `LampBase.3mf` | Desk lamp base |
| `LampCap.3mf` | Lamp cap |
| `LampDiffuser.3mf` | Lamp diffuser — thin walls; see [LampDiffuser (thin walls)](#lampdiffuser-thin-walls) |
| `LampButton.3mf` | Lamp button |
| `Mug.3mf` | Mug |
| `Coffee.3mf` | Coffee fill |
| `Hat.3mf` | Hat |
| `ServoSizingTester.3mf` | Servo pocket fit tester |
| `ScrewSizingTest.3mf` | M2 screw pilot-hole diameter tester |
| `AiEmblem.3mf` | AI emblem detail |

## Laptop screen inserts

A paper insert that turns the plain black `LaptopScreen` into a terminal showing `pio run` build output. No electronics: print, cut, slide into the lid. Inspired by a [community build](https://github.com/jamro/tiny-engineer/discussions/13#discussioncomment-18741594) that used a printed ELIZA screenshot behind clear PET.

**Print:** the PDF for the SG90 parts in [`parts/sg90/`](parts/sg90/):

| Preset | PDF |
| --- | --- |
| `sg90` | [`laptop-screens-sg90.pdf`](laptop_screens/laptop-screens-sg90.pdf) |

It is one A4 page with three inserts side by side, one per print style (left to right):

- **Printed background** — the design on its own dark background. Most ink.
- **No background, colour text** — only the text prints; each colour keeps its hue but is darkened so it reads on pale paper.
- **No background, black text** — only the text prints, in black and grey. Least ink.

Two questions pick the insert: does your printer do colour, and do you want the background printed?

| Printer | Printed background | No background |
| --- | --- | --- |
| Colour | Printed background | No background, colour text |
| Black only | Printed background (comes out in greys; heavy on toner) | No background, black text |

With no background the paper is the screen: green paper gives an old-LCD look, and any pale colour works. Ink is translucent, so printed colours mix with the paper (blue on yellow turns greenish). Printers cannot print white, so dark paper (black, navy) will not show the text.

### Print, cut, install

1. Print the PDF at **100% / Actual size**. Turn off "Fit to page" / "Shrink to printable area".
2. Check the scale: each insert must measure **45.6 × 34.4 mm** ([Sizes](#sizes)). If not, fix the print settings and reprint — a scaled insert will not fit the pocket.
3. Pick the insert for your printer and background (table above) and cut along its thin grey outline. Snip the four corners slightly: the pocket has rounded corners.
4. Cut a piece of clear PET (a drink bottle or blister pack works) to the same size.
5. Slide the paper insert, printed side towards you, into the pocket on the underside of `LaptopCase` with the PET in front of it, then slide `LaptopScreen` in behind them as usual ([assembly §14](../docs/3d/assembly.md#14-desk-props--laptop-mug-bell)). The top of the design goes to the top of the lid, away from the hinge.

The pocket has about **0.6 mm** of spare depth behind the lip. Plain 80 g/m² paper (~0.1 mm) plus thin bottle PET (~0.2–0.3 mm) fits. If it binds, leave out the PET or use thinner paper.

Only the top part of each insert shows through the bezel; the bottom ~6–8 mm hides behind the hinge. The designs keep their content in the visible window.

### Sizes

Measured from the exported meshes (`LaptopScreen.stl` for the insert, the lid pocket and lip in `LaptopCase.stl` for the window). Window offsets are from the left and top edge of the insert.

| Preset | Insert (W × H) | Visible window (W × H) | Window offset |
| --- | --- | --- | --- |
| `sg90` | 45.6 × 34.4 mm | 45.2 × 25.9 mm | 0.2 / 1.7 mm |

### Add or edit a screen

Designs are plain-text files in [`screens/`](laptop_screens/screens/), one per insert, drawn in a monospaced font scaled to fill the window. Files are laid out in name order.

```text
# title: Build output
# background: #0d1117
# foreground: #c9d1d9
# color ok: #3fb950
# align: top-left
# outline: none
# color dim: #6e7681
# paper-dim: dim
$ pio run
{ok}[SUCCESS]{/} Took 12.84 seconds
```

| Header | Meaning |
| --- | --- |
| `title` | Label printed under the insert |
| `background` | Fill for the whole insert, `#rrggbb` |
| `foreground` | Default text colour |
| `color <name>` | Named colour for `{name}…{/}` spans in the text |
| `align` | `top-left` (default) or `center` |
| `outline` | `window` draws a dashed line around the visible area (blank template) |
| `paper-dim` | Colour names the design treats as secondary: grey on the No background, black text page (other text is black), and darkened less on the No background, colour text page |

Text lines follow the headers. `{name}` switches to a named colour, `{/}` back to the foreground. Characters must be printable in the PDF base fonts (ASCII and Latin-1 are fine).

Every text colour needs at least **3:1** contrast against `background`, so the Printed background page still reads from a black-only printer. The script refuses a design that falls below it.

Then rebuild the PDF from the repo root (Python 3, standard library only):

```bash
python3 scripts/laptop_screens.py           # rewrite laptop-screens-<preset>.pdf
python3 scripts/laptop_screens.py --check   # CI: fail if the PDF is stale
```

The script re-measures every `parts/{servo_id}/stl/` folder that has a `LaptopScreen.stl`, so a new servo preset gets its own page after the Fusion export — no sizes to edit by hand.

## Fusion add-in

Add-in code lives in [`fusion/TinyEngineerTools/`](fusion/TinyEngineerTools/). Folder name, `TinyEngineerTools.py`, and `TinyEngineerTools.manifest` must stay the same.

Install, servo parameters, configurator, and export: [docs/3d/cad.md → Servo sizes and the Fusion add-in](../docs/3d/cad.md#servo-sizes-and-the-fusion-add-in).

## Next steps

Return to the build checklist: [docs/getting-started.md](../docs/getting-started.md) ([§2 Print](../docs/getting-started.md#2-print) done). Connect and flash **before** opening the mechanical guide.

1. Wire, then flash: [docs/hardware/electronics.md → Wiring](../docs/hardware/electronics.md#wiring), [docs/flash.md](../docs/flash.md)
2. Assemble in one run: [docs/3d/assembly.md](../docs/3d/assembly.md)
3. Servo axes and safe ranges: [docs/hardware/servos.md → Robot layout and movement](../docs/hardware/servos.md#robot-layout-and-movement)
4. Bring-up and failures: [docs/testing.md → Bench tests](../docs/testing.md#bench-tests)

## License

CAD source (`.f3d`) in [`cad/`](cad/) and printable parts (`.3mf`) in [`parts/`](parts/) are licensed under [CERN-OHL-S-2.0](../LICENSES/CERN-OHL-S-2.0.txt). See [NOTICE](NOTICE) for copyright, Source Location, and product notice requirements.

Commercial use is allowed. If you modify and distribute Products based on these designs, reciprocal provisions require sharing your Complete Source under the same license. This documentation file is software documentation and remains under the MIT License — see [LICENSES/README.md](../LICENSES/README.md).

The **Tiny Engineer** name and logo are not licensed — see [LICENSES/README.md](../LICENSES/README.md#trademarks).
