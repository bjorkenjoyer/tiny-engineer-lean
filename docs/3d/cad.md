# CAD

Changing the Fusion design: servo presets, the add-in that exports parts, and rules for new parts. Printing and the parts list: [3d_models/README.md](../../3d_models/README.md). Assembly: [assembly.md](assembly.md).

## Servo sizes and the Fusion add-in

[`3d_models/cad/TinyEngineer.f3d`](../../3d_models/cad/TinyEngineer.f3d) is the parametric Fusion source for the robot. Printed pockets, mounting tabs, shaft clearance, and M2 screw pilots are driven by Fusion **user parameters**. Change those values and the assembly rebuilds for a different micro servo or a tighter/looser screw fit.

Presets live in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json). **TinyEngineer Tools** writes them into the `.f3d`, then exports print meshes under `parts/{servo_id}/3mf/` (and matching `stl/`) plus STEP CAD under `parts/{servo_id}/step/`.

```mermaid
flowchart LR
  json["servos.json presets"]
  cfg["Servo Configurator"]
  f3d["TinyEngineer.f3d user params"]
  parts["parts/servo_id meshes"]
  json --> cfg --> f3d --> parts
```

### Which servo

Servo size sets the size of the **whole robot**. Desk, chair, body, and pockets all scale with the preset. Pick the servo first, then print the matching `parts/{servo_id}/3mf/` folder.

Built-in presets in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json):

Assembled outer size is **height × width × depth** (H×W×D), not L×W×H.

| Model | `servo_id` | Assembled size (approx. H×W×D) | When to use |
| --- | --- | --- | --- |
| **Tower Pro SG90** | `sg90` | ~13 × 15 × 12 cm | Easy to find. Bigger desk — electronics are easier to fit and assemble. |

A non-standard servo is fine: measure it, add a preset, run the configurator ([Add a new servo](#add-a-new-servo)). Print parts that match that `servo_id`.

Print matching `parts/{servo_id}/3mf/`: [`sg90`](../../3d_models/parts/sg90/3mf/).

### Servo parameters

Each preset in `servos.json` is a map of Fusion user-parameter names to expressions such as `"20 mm"`. The configurator ([`servo.py`](../../3d_models/fusion/TinyEngineerTools/servo.py)) writes those into the open design. It refuses names that are not already user parameters in the `.f3d` — do not invent keys.

![Servo body dimensions used as Fusion user parameters](servo_params.png)

#### Body and tabs

| Parameter | Meaning |
| --- | --- |
| `servo_body_width` | Body length between the two mounting tabs (tabs not included). |
| `servo_body_height` | Body height, from the mounting-tab plane to the opposite face. |
| `servo_body_depth` | Body thickness (front to back). |
| `servo_mount_width` | How far each mounting tab sticks out from the body. |
| `servo_mount_thickness` | Tab thickness. |

#### Gearbox and shaft stack

| Parameter | Meaning |
| --- | --- |
| `servo_gearbox_height` | Gearbox step sitting on the body. |
| `servo_shaft_housing_height` | Boss around the output shaft, above the gearbox. |
| `servo_gearbox_padding` | How far the gearbox / shaft stack is inset from the body edge (the asymmetric “fat” side of typical micro servos). |

#### Shaft

| Parameter | Meaning |
| --- | --- |
| `servo_shaft_position` | Distance from the body end to the shaft axis. |
| `servo_shaft_length` | How far the spline shaft sticks out. |
| `servo_shaft_radius` | Shaft radius (not diameter). |

#### Mount holes

`servo_mount_hole_radius` is in `servos.json` but not drawn on the diagram.

| Parameter | Meaning |
| --- | --- |
| `servo_mount_hole_depth_offset` | Hole shift along body depth from the tab centerline. |
| `servo_mount_hole_width_offset` | Hole shift along the tab (toward or away from the body). |
| `servo_mount_hole_radius` | Screw-hole radius in the tabs. |

#### Not a dimension

| Parameter | Meaning |
| --- | --- |
| `servo_id` | Short lowercase folder id (e.g. `sg90`). The configurator writes it; the exporter uses it. |

### M2 screw holes

Assembly uses **M2 screws** that thread directly into the printed PLA/PETG (no heat-set inserts). Pilot-hole size is a Fusion **user parameter**, not a servo preset:

| Parameter | Meaning |
| --- | --- |
| `screw_thread_diameter` | Modeled diameter of M2 screw pilot holes in the printed parts. |

Related (usually leave alone): `screw_head_diameter`, `screw_head_height` — countersink / head clearance for the same fasteners.

`screw_thread_diameter` is **not** in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json). Change it in Fusion (**Modify → Change Parameters**), then run **Tiny Engineer Parts Exporter** again.

#### Why dial it in

Print tolerances vary by printer, material, and slicer. FDM holes often print smaller than modeled, so the CAD default is slightly oversized relative to an M2 major diameter (~2.0 mm). On some printers the hole still comes out large enough that the screw **slides through** instead of cutting a thread — mounting gets loose.

#### Use `ScrewSizingTest` first

1. Print [`ScrewSizingTest.3mf`](../../3d_models/README.md#print-first) from your `parts/{servo_id}/3mf/` folder (quick, small).
2. Each hole is labeled with its diameter (about **2.00–2.40 mm** in **0.05 mm** steps).
3. Drive an M2 screw into each hole. Prefer the **tightest** hole that still lets the screw cut a clean thread (firm bite, not free-spinning, not so tight you strip the plastic).
4. Set `screw_thread_diameter` to that labeled value and re-export before printing the full set.

Print [`ServoSizingTester`](../../3d_models/README.md#print-first) in the same “print first” pass for servo pocket fit.

#### Recommended / tested values

| Value | When |
| --- | --- |
| **2.1 mm** | CAD default and shipped `parts/*/3mf/` exports. Tested path on a **Creality Ender 3 V3 SE**, PLA, ~0.16 mm layer height ([printing notes](../hardware-for-software-engineers/06-3d-printing-and-mechanical-build.md)). |
| Smaller (e.g. 2.05–2.15 mm) | Pilot too tight to start a thread without cracking — pick from `ScrewSizingTest`. |
| Larger (e.g. 2.25–2.35 mm) | Screws feel loose / slide through on your printer — pick from `ScrewSizingTest`. |

Always trust **your** `ScrewSizingTest` result over the table if they disagree.

### TinyEngineer Tools add-in

**TinyEngineer Tools** is a Fusion add-in for [`cad/TinyEngineer.f3d`](../../3d_models/cad/TinyEngineer.f3d). It writes servo dimensions from [`TinyEngineerTools/servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json) into Fusion user parameters, and exports selected `PRINT_LAYOUT` children as `.3mf` / binary `.stl` / `.step` (PRINT_LAYOUT with one child visible, so captured print pose stays). STL/3MF use Save as Mesh; STEP uses File → Export.

Fusion must know about the add-in folder. Folder name, `TinyEngineerTools.py`, and `TinyEngineerTools.manifest` must stay the same.

Official Autodesk steps: [How to install an add-in or script](https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/How-to-install-an-ADD-IN-and-Script-in-Fusion-360.html).

#### Point Fusion at this repo

Fusion remembers the path. Code stays in git. Reload after edits (see below).

1. Open Fusion.
2. Open **Utilities → Add-Ins → Scripts and Add-Ins**. Shortcut: **Shift+S**.
3. Open the **Add-Ins** tab.
4. Click the green **+** next to **Script of add-in from device**.
5. Browse to `3d_models/fusion/TinyEngineerTools/` in this repo and select the folder.
6. Select **TinyEngineerTools** in the list and click **Run**.
7. Optional: enable **Run on Startup** so Fusion starts it every launch.

#### Use the commands

Open [`cad/TinyEngineer.f3d`](../../3d_models/cad/TinyEngineer.f3d) and stay in the **Design** workspace. Both commands live under **Utilities → Add-ins**.

##### TinyEngineer Servo Configurator

Select a servo model and apply dimensions, including `servo_id` (short lowercase id such as `sg90`).

The command reads [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json), previews the values, and writes them into the design’s user parameters. Use this to preview a preset in the open design; Parts Exporter can also apply selected servos during export.

##### Tiny Engineer Parts Exporter

A command dialog asks what to export (all checkboxes **on** by default):

* **Servos** — each preset in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json)
* **Parts** — each direct `PRINT_LAYOUT` child in a scrollable table, with **Select all** / **Deselect all**
* **Formats** — `3MF`, `STL`, `STEP`

Then choose an export folder.

For each selected servo the add-in applies that preset’s parameters, then exports each selected part separately. For each part it temporarily hides the others, keeps that child visible in its saved print orientation, and writes the checked formats under that servo’s folder:

* `{servo_id}/3mf/{name}.3mf` (if 3MF selected)
* `{servo_id}/stl/{name}.stl` binary STL (if STL selected)
* `{servo_id}/step/{name}.step` STEP CAD via File → Export (if STEP selected)

After the run, visibility and the design’s previous servo parameters are restored. A progress dialog stays up so Fusion can paint; Cancel stops after the current part.

### Add a new servo

1. Measure a real unit (prefer calipers over datasheet marketing sizes).
2. Copy an existing object in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json); keep the same keys; set a unique `servo_id`.
3. Reload the add-in, run Servo Configurator, confirm Fusion parameters update.
4. Print [`ServoSizingTester`](../../3d_models/README.md#print-first) and [`ScrewSizingTest`](../../3d_models/README.md#print-first) first (servo pocket + M2 pilot), then export.

The configurator refuses unknown Fusion parameter names. Do not invent keys that are not already user parameters in the `.f3d`.

## Adding parts to the CAD

Contributor workflow for new printable geometry in [`3d_models/cad/TinyEngineer.f3d`](../../3d_models/cad/TinyEngineer.f3d). For servo presets and add-in install, see [parametric design](#servo-sizes-and-the-fusion-add-in). For builders printing existing parts, see [`3d_models/README.md`](../../3d_models/README.md).

```mermaid
flowchart TD
  design["Design parametric part"]
  test["Servo Configurator: all presets"]
  layout["Copy into PRINT_LAYOUT"]
  export["Parts Exporter: all servos"]
  design --> test --> layout --> export
```

### Design rules

#### Source of truth

Edit [`cad/TinyEngineer.f3d`](../../3d_models/cad/TinyEngineer.f3d) only. Never hand-edit `.3mf`, `.stl`, or `.step` exports — those are the release binaries. Change the Fusion source, then re-export.

#### Parametric, multi-servo

Drive dimensions from Fusion **user parameters** (servo presets in [`servos.json`](../../3d_models/fusion/TinyEngineerTools/servos.json), or other shared params). Prefer referencing existing geometry (edges, faces, projected sketches) over hard-coded lengths that only fit one servo.

The design must rebuild cleanly for **every** predefined servo. Do not ship a part that only works for SG90.

Do not invent new keys in `servos.json`. Parameter names must already exist as Fusion user parameters in the `.f3d`. Details: [Add a new servo](#add-a-new-servo).

#### Naming

Keep one name end to end:

- Fusion component name
- Direct child under `PRINT_LAYOUT` (what the exporter lists)
- Export basename (`Head.3mf`, …)
- Row in the [`3d_models/README.md`](../../3d_models/README.md) parts table

#### Print without supports

Orient and feature the part so FDM can print it **without supports** (no large overhangs past what your bridging/chamfers already handle). The print-ready copy under `PRINT_LAYOUT` must sit on a flat face on the horizontal origin.

#### `min_wall_thickness`

Use the Fusion user parameter **`min_wall_thickness`** as the floor for:

- Walls
- Thin horizontal layers / floors

That keeps parts printable at third-party services and on typical 0.4 mm-nozzle FDM setups. Do not go thinner than this parameter.

#### M2 / fasteners

Assembly uses **M2** screws that thread directly into printed PLA/PETG. New screw pilots use `screw_thread_diameter` (related: `screw_head_diameter`, `screw_head_height`). Details: [M2 screw holes](#m2-screw-holes).

- No heat-set inserts unless an intentional, documented exception.
- Prefer existing lengths **M2×4 / M2×8 / M2×16**.
- If a new length is required, update the screw BOM in [`3d_models/README.md`](../../3d_models/README.md) and the cart in [`docs/getting-started.md` → Shopping list](../getting-started.md#shopping-list).

#### Clearance / fit

Design so parts and hardware fit **without sanding** as the happy path. Leave real clearance for servo bodies, horns, and moving links so joints do not bind.

### Timeline discipline

Keep the Fusion timeline readable for other contributors.

1. **One component, one block** — Create the part as a **separate component**. Keep all features that belong to that component (sketches, extrudes, fillets, holes, …) **next to** its creation on the timeline. Do not scatter edits to the same component across distant timeline positions.
2. **Components first, joints later** — Create (or finish) components first. Add joints that lock assembly positions in a **later** timeline section, after component creation.
3. **Same rule under `PRINT_LAYOUT`** — Inside `PRINT_LAYOUT`, define/copy components first; add assembly joints afterward.

### Assembly vs print layout

#### Functional assembly

Joint the new component into the main robot assembly so it sits correctly relative to neighbors for all servo presets.

#### Print-ready copy (`PRINT_LAYOUT`)

1. **Copy & paste** (not **Paste New**) a ready-to-print instance under the **`PRINT_LAYOUT`** component. Paste keeps the link to the source component so parametric updates stay in sync.
2. Orient it so it lies on the **horizontal origin**, print face down, **no supports**.
3. Lock it to the origin with a **joint** so the export pose stays fixed.
The `.f3d` still holds the `PartsSetA` / `PartsSetB` aggregates under `PRINT_LAYOUT` (same-color groups for print-service orders). This fork does not ship them: untick both in Parts Exporter so they are not exported again.

### Validate every servo preset

Before you call the part done:

1. Open **Utilities → Add-Ins → TinyEngineer Servo Configurator**.
2. Switch through **all** predefined servos.
3. Confirm the **new part** and the **whole design** update without compute **errors** or **warnings** for any preset.

Fix failures for every preset, not only the one you design against.

### Export

Use **Utilities → Add-Ins → Tiny Engineer Parts Exporter** to export the new part(s) from `PRINT_LAYOUT` into the supported formats for **all** supported servos. Output lands under `3d_models/parts/{servo_id}/` (`3mf/`, `stl/`, `step/`). Details: [parametric design — Parts Exporter](#tiny-engineer-parts-exporter).

Commit both the updated `.f3d` and the exported meshes/STEP for the affected servos.

### Docs, trademark, and license

After the CAD and exports land:

- **Docs sync** — new stock part → parts table in [`3d_models/README.md`](../../3d_models/README.md); join-order change → [assembly.md](assembly.md).
- **Trademark** — do not replace or repurpose `AiEmblem` as branding. See [trademark policy](../../LICENSES/README.md#trademarks).
- **License** — stock `cad/` and `parts/`, and mod geometry under `mods/<mod_name>/3d_models/{cad,parts}/`, are [CERN-OHL-S-2.0](../../LICENSES/CERN-OHL-S-2.0.txt). When distributing Products based on these designs, keep Source Location accurate per [`3d_models/NOTICE`](../../3d_models/NOTICE). For a mod, the Source Location is that mod’s `3d_models` tree.

### Optional mods

Optional elements and community mods live under [`mods/`](../../mods/README.md). Promote one into stock `cad/` and `parts/` only when it becomes core.

Place them under:

```text
mods/<mod_name>/
  3d_models/
    cad/        # Fusion source for the mod
    parts/      # Exported meshes, same layout idea as 3d_models/parts/
  ...           # anything that is not a model
```

Mirror stock `3d_models` inside the mod (`cad` + `parts`). Keep CERN-OHL-S licensing consistent with [CERN-OHL-S-2.0](../../LICENSES/CERN-OHL-S-2.0.txt) when you distribute Products based on these designs. Each mod may include a short `README.md` describing what it fits and which `parts/{servo_id}/` folders were exported.

Commit and PR title: `type(mods): summary` — name the mod in the summary. `feat(mods)` / `fix(mods)` do not version the stock CAD revision. Promoting a mod into stock `cad/` and `parts/` is `feat(cad)`. See [CONTRIBUTING.md](../../CONTRIBUTING.md).

### Checklist

- [ ] Source of truth: `.f3d` edited; exports re-generated (no hand-edited meshes)
- [ ] Naming: component = `PRINT_LAYOUT` child = export basename = README parts table
- [ ] Parametric (user params / referenced geometry); works for all presets
- [ ] No invented `servos.json` keys (Fusion user params first)
- [ ] Printable without supports; walls/floors ≥ `min_wall_thickness`
- [ ] M2 pilots use `screw_thread_diameter`; BOM/shopping updated if a new length is needed
- [ ] Clearance for servos, horns, and moving links (fit without sanding)
- [ ] Separate component; features grouped on the timeline
- [ ] Timeline: components → joints (including under `PRINT_LAYOUT`)
- [ ] Servo Configurator: no errors/warnings for any predefined servo
- [ ] Copy (not Paste New) under `PRINT_LAYOUT`, origin joint, print orientation
- [ ] Parts Exporter export for all servos; `.f3d` + exports committed
- [ ] Docs synced (README parts table / assembly as needed)
- [ ] `AiEmblem` not repurposed as branding
- [ ] CERN-OHL-S respected; NOTICE Source Location accurate if distributing Products
- [ ] Optional/mod work under `mods/<mod_name>/3d_models/{cad,parts}/` (+ mod README)

### Related

| Topic | Doc |
| --- | --- |
| Servo params, add-in install, new servo preset | [Servo sizes and the Fusion add-in](#servo-sizes-and-the-fusion-add-in) |
| Print / part inventory | [`3d_models/README.md`](../../3d_models/README.md) |
| Optional mods folder | [`mods/README.md`](../../mods/README.md) |
| Mechanical assembly | [assembly.md](assembly.md) |
| Trademark | [trademark policy](../../LICENSES/README.md#trademarks) |
| Contribute / licenses | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
