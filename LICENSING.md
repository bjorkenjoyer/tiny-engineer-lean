# Licensing

This repository contains both software and hardware design files. They are licensed separately.

## Software — MIT License

The following are licensed under the [MIT License](LICENSE):

| Path | Contents |
| --- | --- |
| `src/`, `include/`, `lib/`, `test/` | Firmware |
| `packages/`, `scripts/`, `package.json` | Integrations and tooling |
| `data/`, `assets/` | Firmware filesystem assets |
| `docs/` | Documentation (including wiring diagrams and hardware guides) |
| `.cursor/` | Cursor hook configuration |
| `platformio.ini`, `partitions.csv` | Build configuration |
| All other repository files | Unless explicitly listed under hardware below |

## Hardware designs — CERN-OHL-S-2.0

Mechanical CAD and printable manufacturing outputs are licensed under the [CERN Open Hardware Licence Version 2 — Strongly Reciprocal (CERN-OHL-S-2.0)](3d_models/LICENSE):

| Path | Contents |
| --- | --- |
| `3d_models/cad/` | Source CAD (`.f3d`) |
| `3d_models/parts/` | Printable part exports (`.3mf`) |
| `mods/*/3d_models/cad/`, `mods/*/3d_models/parts/` | Mod CAD and manufacturing exports |

Commercial use of these hardware designs is allowed. If you modify and distribute Products based on these designs, the reciprocal provisions of CERN-OHL-S-2.0 require that you make the corresponding Complete Source available under the same license. See [3d_models/LICENSE](3d_models/LICENSE) and [3d_models/NOTICE](3d_models/NOTICE) for copyright, warranty disclaimer, and Source Location details.

Documentation in `3d_models/README.md` and `mods/README.md` is software documentation and remains under the MIT License. Other files beside a mod’s `3d_models/` folder are MIT as well.

### Source Location

Canonical mechanical design source:

`https://github.com/jamro/tiny-engineer/tree/main/3d_models`

Optional mod CAD and exports use that mod’s `3d_models` tree (for example `https://github.com/jamro/tiny-engineer/tree/main/mods/halloween/3d_models`).

When distributing a specific revision, link to the corresponding tagged release or commit (for example, `https://github.com/jamro/tiny-engineer/tree/v0.1.0/3d_models`).

## Trademarks

The **Tiny Engineer** name and logo are **not** licensed under either MIT or CERN-OHL-S-2.0. See [TRADEMARK.md](TRADEMARK.md).

## Machine-readable license mapping

Per-path SPDX annotations are in [REUSE.toml](REUSE.toml).
