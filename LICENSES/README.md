# Licensing

Licence texts in this folder: [MIT.txt](MIT.txt) (software; the root [LICENSE](../LICENSE) is the same licence with the copyright line) and [CERN-OHL-S-2.0.txt](CERN-OHL-S-2.0.txt) (hardware designs).

This repository contains both software and hardware design files. They are licensed separately.

## Software — MIT License

The following are licensed under the [MIT License](../LICENSE):

| Path | Contents |
| --- | --- |
| `src/`, `include/`, `lib/`, `test/` | Firmware |
| `packages/`, `scripts/`, `package.json` | Integrations and tooling |
| `data/`, `assets/` | Firmware filesystem assets |
| `docs/` | Documentation (including wiring diagrams and hardware guides) |
| `platformio.ini`, `partitions.csv` | Build configuration |
| All other repository files | Unless explicitly listed under hardware below |

## Hardware designs — CERN-OHL-S-2.0

Mechanical CAD and printable manufacturing outputs are licensed under the [CERN Open Hardware Licence Version 2 — Strongly Reciprocal (CERN-OHL-S-2.0)](CERN-OHL-S-2.0.txt):

| Path | Contents |
| --- | --- |
| `3d_models/cad/` | Source CAD (`.f3d`) |
| `3d_models/parts/` | Printable part exports (`.3mf`) |
| `mods/*/3d_models/cad/`, `mods/*/3d_models/parts/` | Mod CAD and manufacturing exports |

Commercial use of these hardware designs is allowed. If you modify and distribute Products based on these designs, the reciprocal provisions of CERN-OHL-S-2.0 require that you make the corresponding Complete Source available under the same license. See [CERN-OHL-S-2.0.txt](CERN-OHL-S-2.0.txt) and [3d_models/NOTICE](../3d_models/NOTICE) for copyright, warranty disclaimer, and Source Location details.

Documentation in `3d_models/README.md` and `mods/README.md` is software documentation and remains under the MIT License. Other files beside a mod’s `3d_models/` folder are MIT as well.

### Source Location

Canonical mechanical design source:

`https://github.com/jamro/tiny-engineer/tree/main/3d_models`

Optional mod CAD and exports use that mod’s `3d_models` tree (for example `https://github.com/jamro/tiny-engineer/tree/main/mods/lcd_cabinet/3d_models`).

When distributing a specific revision, link to the corresponding tagged release or commit (for example, `https://github.com/jamro/tiny-engineer/tree/v0.1.0/3d_models`). Keep [3d_models/NOTICE](../3d_models/NOTICE) Source Location accurate for the revision you ship.

## Trademarks

The **Tiny Engineer** name and logo are **not** licensed under either MIT or CERN-OHL-S-2.0. The policy below is the upstream author's.

### Reserved marks

The following are **not** licensed under the MIT License, CERN-OHL-S-2.0,
or any other open-source licence in this repository:

- The name **Tiny Engineer**
- The Tiny Engineer logo and visual identity
- The AI emblem geometry in [`3d_models/parts/sg90/3mf/AiEmblem.3mf`](../3d_models/parts/sg90/3mf/AiEmblem.3mf) (same part under other servo folders)
- Project images in `docs/` that depict the Tiny Engineer branding

Copyright in design files does not grant trademark rights. Licensing
hardware design files under CERN-OHL-S-2.0 allows you to make,
modify, and distribute physical parts, but it does not allow you to
use the Tiny Engineer name or logo in a way that suggests endorsement,
affiliation, or an official product.

### Permitted uses

You may make factual references that do not imply endorsement, for
example:

- "Based on the Tiny Engineer open hardware design"
- "Compatible with Tiny Engineer firmware"
- Attribution in documentation or README files

### Prohibited uses

Without prior written permission, do not:

- Use "Tiny Engineer" in a product name, company name, or domain name
  in a way that suggests an official product
- Use the logo, emblem, or project images to imply endorsement or
  sponsorship
- State or imply that your product is an official Tiny Engineer product

## Machine-readable license mapping

Per-path SPDX annotations are in [REUSE.toml](../REUSE.toml). New hardware paths need a matching `[[annotations]]` block there.
