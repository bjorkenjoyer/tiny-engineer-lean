# Firmware internals

How the firmware source is organised, for changing it. Build and flash: [flash.md](flash.md). Tests: [testing.md](testing.md).

## Extensions

Folder: [`src/extensions/`](#extensions)

Optional hardware add-ons. Keep a clear split from stock robot firmware.

### Layout

| Path | Role |
| --- | --- |
| `src/extensions/<id>/` | Code that exists only for one extension (apply/poll, drivers, that extension’s HTTP handlers) |
| `src/extensions/` root | Shared infra only (`pin_claims*`, HTTP route registry) |
| `src/display/` | Stock OLED / eyes — **not** optional extension displays |

Examples: `push_button/`, `lcd1602/`.

NVS and `GET`/`POST /settings` field plumbing stay in `src/settings/` (project checklist). `main.cpp` only calls each extension’s apply/poll entry points. SPA page: `ui` Extensions view.

## OLED eye styles

Folder: [`src/display/eyes/styles/`](#oled-eye-styles)

Extensible eye renderers selected by Config / `POST /settings` `{"eyes_style":"…"}`.

| Id | Meaning |
| --- | --- |
| `classic` | Procedural rounded eyes (default) |
| `kaomoji` | Animated faces from TinyEngineerExpressions |
| `cover` | Full-half bars for mods with a mask with eye holes; height changes via top and/or bottom black margins |
| `dots` | 12×12 filled circles; diameter tracks pose height, center tracks pose |
| `kawaii` | Round eyes with big moving pupils, a talking mouth, and blush. Each animation has its own mood (with occasional accents while idle, typing, reading, or thinking), the mouth says the stock voice clips in sync, and the bell gets a celebration ([`kawaii/`](#kawaii-eye-style)) |
| `evil` | Solid white scowling silhouettes (pointed high outers, rounded low inners, concave brow notch, convex bottoms; no pupils). Always menacing; pose and blink track classic |

### Add a style

1. Implement an `EyeStyleRenderer` in a new `styles/*.cpp` (export `const EyeStyleRenderer kFooEyeStyle`).
2. Register it in [`registry.cpp`](../src/display/eyes/styles/registry.cpp).
3. Add the string id to [`eye_style_ids.cpp`](../src/display/eyes/styles/eye_style_ids.cpp) (keeps native validate in sync).
4. Add a Config `<select>` option and document `eyes_style` in `docs/api.md` / HTML param table.

The animation registry stays unchanged; styles map `EyeMode` (and sleep phase / `AnimationId::Sleep`) to pixels.

### Keep audio fed (I2S underrun)

Welcome / attention / error / abort / dead pump LittleFS WAV audio **in the same main-loop tick** as the OLED redraw (`updateAnimation` → `updateEyes` → `style->draw`). The I2S DMA buffer is only tens of milliseconds deep.

A slow `draw` (for example thousands of `drawPixel` calls with per-pixel float math every ~33 ms) starves `wavStreamUpdate`: speech sounds **slow or gappy**, and wall-clock cue timers (`WELCOME_AUDIO_END_MS`, …) **cut the clip early**.

**Do:**

- Prefer `fillRect` / `drawFastVLine` / `drawFastHLine` / small bitmasks (see `classic`, `cover`, `dots`, `evil`)
- Bound work to the eye boxes; avoid full-frame nested loops
- On device, play `welcome` (or another stock clip) with the new style and listen for normal speed and a full ending

**Do not** rely on host-only preview timing; the robot tick is what matters.

## Kawaii eye style

Folder: [`src/display/eyes/styles/kawaii/`](#kawaii-eye-style)

Round eyes with big moving pupils, a small talking mouth, and dithered blush, selected with `eyes_style=kawaii`. User-facing behavior (which mood each animation shows) is documented in [docs/api.md#kawaii-eyes](api.md#kawaii-eyes).

Everything in `styles/kawaii/` is plain C++ with no Arduino dependencies. It builds in the `native` environment and is tested in [`test/test_kawaii`](../test/test_kawaii/test_kawaii.cpp). The firmware glue is [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp).

### Layers

Each frame flows top to bottom:

| File | Owns |
| --- | --- |
| [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp) | Firmware glue: maps `EyeMode` to a mood (or an activity, the bell, a spoken clip), reads `/play` speech, tracks how long work has gone well, steps the animator, blits the frame to the SSD1306 |
| [`director.h`](../src/display/eyes/styles/kawaii/director.h) | `MoodDirector`: each activity's personality, a base mood with occasional accents (idle: smiles with grins, winks, excitement, hearts; typing: focused with pleased smiles, grins, winks; reading: pleased reads and "ooh"; thinking: "aha!"). Accents come more often while work goes well. `BellCelebration`: the ring's deep breath, yell, pupil shake (keyed to the stock `bell.wav` loudness), and afterglow |
| [`burst.h`](../src/display/eyes/styles/kawaii/burst.h) | `addStarBurst`: stars flying out of the eyes on the bell's ding, with trails that fade with the ring |
| [`tracker.h`](../src/display/eyes/styles/kawaii/tracker.h) | `CodeReader`: the typing gaze (reads a few lines, darts to another spot, repeats) |
| [`lines.h`](../src/display/eyes/styles/kawaii/lines.h) | Scripted lines keyed to the stock clips (`Line`: welcome, attention, error, abort, dead): the mouth says the actual words in sync. Which clips the face mouths: the `SpokenClip` table in [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp) |
| [`speech.h`](../src/display/eyes/styles/kawaii/speech.h) | `Babbler` and `applyVoice`: syllables and vowel mouth shapes for `talking`, from audio or invented |
| [`expression.h`](../src/display/eyes/styles/kawaii/expression.h) | `Mood` enum, `expressionFor` (one preset `Expression` per mood), and `blend` between two expressions |
| [`animator.h`](../src/display/eyes/styles/kawaii/animator.h) | `Animator`: springs and exponential easing toward the target expression; blink-through for shape swaps; the pupil shake's phase |
| [`compose.h`](../src/display/eyes/styles/kawaii/compose.h) | `composeFace`: merges the classic pose (position, height, blinks) with the eased expression, plus hop, breath rise, pupil shake, and twinkle stars |
| [`face.h`](../src/display/eyes/styles/kawaii/face.h) | `render`: draws a `Face` into a 128×32 1-bit buffer. Pure, no state between calls |
| [`util.h`](../src/display/eyes/styles/kawaii/util.h) | Shared helpers: `clamp01`, `lerp`, wrap-safe `reached`, `RandRange` |

The pose comes from the shared classic eye modes, so glances, scans, blinks, and the `dead` flicker work with no kawaii-specific code. Two exceptions lead the eyes themselves: typing (its `followGlance` is 0 and `CodeReader` sets the gaze) and the ring (the bell keeps full eye height).

### Tuning

Every tuning value is a named constant at the top of the file that uses it:

- **Look of a mood**: the preset in `expressionFor` ([`expression.cpp`](../src/display/eyes/styles/kawaii/expression.cpp)).
- **Shape geometry** (pupil and catch-light, happy carve, lid, blush, stars, line shapes): [`face.cpp`](../src/display/eyes/styles/kawaii/face.cpp).
- **Where the pupils look**: the glance ranges in [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp) (choreography), plus each mood's `gazeX` / `gazeY` and `pupil` size in [`expression.cpp`](../src/display/eyes/styles/kawaii/expression.cpp).
- **Motion feel** (spring frequency and damping, easing time constants, swap blink): [`animator.cpp`](../src/display/eyes/styles/kawaii/animator.cpp).
- **Accent timing and odds per activity**: the `kPersonalities` table in [`director.cpp`](../src/display/eyes/styles/kawaii/director.cpp); how long work must go well to reach the most frequent accents: `kFlowRampMs` in [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp).
- **Typing gaze** (line length, word timing, lines per spot, dart range): [`tracker.cpp`](../src/display/eyes/styles/kawaii/tracker.cpp).
- **Lip sync**: each line's keyframes, its stock cue times (`kScripts`), and `kLeadMs` in [`lines.cpp`](../src/display/eyes/styles/kawaii/lines.cpp). Re-key a track if its stock clip changes; to mouth another clip, add a `Line`, its track and `kScripts` entry there, and a `SpokenClip` entry in [`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp).
- **The bell celebration**: breath and yell timing, the pupil shake strength and speed, and `kBellRing` (the stock `bell.wav` loudness the shake follows; re-measure it if the clip changes) in [`director.cpp`](../src/display/eyes/styles/kawaii/director.cpp); the breath, yell, and bliss faces in [`expression.cpp`](../src/display/eyes/styles/kawaii/expression.cpp); star paths, speed, and trail length in [`burst.cpp`](../src/display/eyes/styles/kawaii/burst.cpp).
- **Talking rhythm and vowel shapes**: the `kVowels` table and babble constants in [`speech.cpp`](../src/display/eyes/styles/kawaii/speech.cpp).
- **Hop, twinkle, and mouth placement**: [`compose.cpp`](../src/display/eyes/styles/kawaii/compose.cpp) and `kEyeRadius` / `kMouthDrop` in [`compose.h`](../src/display/eyes/styles/kawaii/compose.h).

### Frame budget

Audio clips run through the same `loop()` as the eyes. Each pass feeds one 512-sample WAV chunk (23 ms at 22 050 Hz), then draws a frame every 33 ms. `display.display()` alone holds the I²C bus for about 12 ms. If a pass takes longer than the chunk it delivered, the I2S buffer runs dry and the audio clips, which hits the largest faces first.

The ESP32-C3 has no FPU, so every float operation is a library call. Keep every frame (ease, compose, render) under about **600 k instructions**, since any face can be on screen while audio plays (an idle face during a `/play` stream with `pose=none`, for example). Measured on an emulated C3: the busiest frame is the bell's yell with its star burst at its peak (about 550 k); heart eyes are about 475 k and Excited at the welcome pose about 420 k.

- Test geometry in float only at the edges of a row, then write whole runs (`runAround`, `LidCut::trim`); for shapes like the heart, start each row's edge search from the previous row's edges (`heartRow`).
- Precompute per-row and per-column terms instead of recomputing them per pixel.
- Center discs on whole pixels so their rows can be precomputed (`PixelDisc`); that also keeps a moving pupil the same shape.
- Never draw a shape twice per frame.

### Adding a mood

1. Add it to `Mood` in [`expression.h`](../src/display/eyes/styles/kawaii/expression.h). Idle-family moods go before `Love`, because `isIdleMood` relies on that order.
2. Add its name to `kMoodNames` and its preset to `expressionFor`. A `static_assert` and `-Wswitch` catch a missing name or case.
3. Map an `EyeMode` to it in `modeMood` ([`../kawaii.cpp`](../src/display/eyes/styles/kawaii.cpp)), or add it as an accent in the `kPersonalities` table in [`director.cpp`](../src/display/eyes/styles/kawaii/director.cpp).
4. Add a row to the kawaii table in [docs/api.md](api.md#kawaii-eyes).

A new eye shape (`EyeKind`) needs a draw function and a `case` in `drawEye` ([`face.cpp`](../src/display/eyes/styles/kawaii/face.cpp)). The animator swaps shapes behind a blink on its own.

## Expressions library

Folder: [`lib/TinyEngineerExpressions/`](#expressions-library)

Sixteen animated, kaomoji-inspired faces for a **128 × 32 monochrome OLED**. The C++ library renders a frame into caller-owned memory; the application decides when and where to show it.

This is an optional display library used by the robot when Config `eyes_style=kaomoji`. It does not replace Tiny Engineer's classic eye modes by itself. The application decides which style is active and when to show a frame. It does not access I²C, initialize a display, change its rotation, or issue servo commands.

### Faces

The display numbers below are one-based; the enum values are zero-based and follow this order.

| No. | `Expression` | Face |
| --- | --- | --- |
| 1 | `Idle` | Relaxed idle |
| 2 | `Happy` | Happy |
| 3 | `Laugh` | Laughing |
| 4 | `Wink` | Wink |
| 5 | `Curious` | Curious |
| 6 | `Thinking` | Thinking |
| 7 | `Surprise` | Surprised |
| 8 | `Smug` | Smug |
| 9 | `Sleepy` | Sleepy |
| 10 | `Sleep` | Sleeping |
| 11 | `Sad` | Sad |
| 12 | `Cry` | Crying |
| 13 | `Angry` | Angry |
| 14 | `Panic` | Panicked |
| 15 | `Shy` | Shy |
| 16 | `Love` | Heart eyes |

Each face has 30 frames, spaced 100 ms apart, for a repeating 3-second animation. Faces are original pixel drawings made from geometric primitives, with no external font or image dependency. Source and generated assets use the repository's [MIT license](../LICENSE).

### Use from C++

```cpp
#include <TinyEngineerExpressions.h>

namespace faces = tiny_engineer::expressions;
uint8_t frame[faces::kFrameBytes]; // 512 bytes, owned by the caller

bool ready = faces::render(faces::Expression::Happy, elapsedMs,
                          frame, sizeof(frame));
```

`render()` uses `elapsedMs` since the expression was selected. Start at zero for the first frame; elapsed time wraps within the animation every `kLoopDurationMs` (3000 ms). The function has no clock or playback state and does not delay. The caller controls updates, expression selection, and stopping. For Arduino, unsigned `millis() - startedAt` subtraction handles a timer rollover; reset or advance the start timestamp during long-running playback, as the example does.

`render()` returns `false` for an invalid expression, a null buffer, or a buffer smaller than `kFrameBytes`, leaving the supplied buffer unchanged. `name()` returns a stable lowercase identifier for a valid expression and `nullptr` for an invalid one. There is no dynamic allocation in the renderer.

The result is **row-major, MSB-first**, 16 bytes per row: pixel `(0, 0)` is bit 7 of byte 0. It is compatible with Adafruit GFX `drawBitmap()`. It is **not** the vertical-page layout returned by SSD1306 `getBuffer()`; do not copy it directly there.

For an already initialized Adafruit display:

```cpp
if (faces::render(selectedExpression, elapsedMs, frame, sizeof(frame))) {
    display.clearDisplay();
    display.drawBitmap(0, 0, frame, faces::kWidth, faces::kHeight,
                       SSD1306_WHITE);
    display.display();
}
```

The application still owns display initialization, clearing, brightness, orientation, and sleep behavior. On the robot firmware, choose this look with Config / `eyes_style=kaomoji` (default remains `classic`). Avoid two style renderers updating the same display concurrently.

### Standalone OLED demo

[`examples/expression-demo/main.cpp`](../examples/expression-demo/main.cpp) cycles through all 16 faces, showing each for three seconds. It schedules frames without `delay()` and uses a static 512-byte decode buffer. Adafruit SSD1306 additionally owns its normal display framebuffer.

The example targets the Waveshare ESP32-C3-Zero with SDA = GPIO 0, SCL = GPIO 1, and OLED address `0x3C`. Rotation defaults to 0; add `-D EXPRESSION_DEMO_ROTATION=2` to the example environment's `build_flags` for a display mounted upside down. This affects only the example, not the robot's saved settings.

Build only:

```bash
pio run -e expression-demo
```

For an intentional bench test, keep the **separate servo V+ rail switched off**, connect the OLED and ESP32 via their normal logic wiring, and power the ESP32 through USB. This example does not send PCA9685 commands, so it does not disable outputs that a powered controller might retain. Uploading the demo replaces the application currently on the ESP32; retain your previous firmware if you want to restore it.

```bash
pio run -e expression-demo -t upload
pio device monitor -e expression-demo
```

Observe all 16 expressions, a complete 48-second cycle, the screen orientation, and smooth frame updates. Hardware behavior must be checked on the target display before calling the library bench-tested.

### Assets and checks

The deterministic generator packs the pixels, deduplicates identical frames, and applies lossless byte-run encoding. The 480 frame references share 87 unique frames; the encoded payload and lookup tables occupy about 18.2 KiB. Decoding requires the caller's 512-byte output buffer rather than a table of uncompressed animation frames.

From the repository root:

```bash
node scripts/expressions/generate.js --check
node scripts/expressions/test-assets.js
pio test -e native
pio run
pio run -e expression-demo
```

After editing the drawing source, regenerate assets with `node scripts/expressions/generate.js` and review the resulting pixel changes. The checks cover generated-file consistency, frame data, and the C++ renderer. Compilation and host checks do not establish I²C reliability, OLED orientation, or on-device animation quality; record those results separately in a PR.

## Audio clips and logo

Folder: [`assets/`](#audio-clips-and-logo)

Source files for Tiny Engineer branding and speaker clips. Firmware does not read `assets/` at runtime.

### Audio

WAV clips played by animations and the setup wizard. Format: **44100 Hz, mono, 16-bit PCM**. The build downsamples them to 22050 Hz, the firmware's playback rate, when it packs LittleFS.

`pio run` copies these files into `data/` via [`scripts/copy_assets.py`](../scripts/copy_assets.py). The next filesystem image overwrites `data/`, so edit the files here. Flash them with `pio run -t upload` or `pio run -t uploadfs`.

`custom_audio_mod` in [`platformio.ini`](../platformio.ini) is empty by default, so `assets/` is the whole image. Set it to a mod name to overlay `mods/<name>/assets/*.wav` on top of these files. Clips the mod omits stay the files below. See [docs/flash.md](flash.md).

| File | Duration | Transcript |
| --- | --- | --- |
| [`abort.wav`](../assets/abort.wav) | 2.5 s | Fine! I didn't want to finish that anyway! |
| [`attention.wav`](../assets/attention.wav) | 3.0 s | Psst, Human! I might want to take a look. |
| [`bell.wav`](../assets/bell.wav) | 2.0 s | Bell sound, no voiceover. |
| [`click.wav`](../assets/click.wav) | 0.05 s | Short click SFX for push-button event sounds. |
| [`dead.wav`](../assets/dead.wav) | 3.4 s | Insufficient resources, shutting dooooowwwwwnnnn.... |
| [`error.wav`](../assets/error.wav) | 2.2 s | O-oh, human! We have a problem! |
| [`welcome.wav`](../assets/welcome.wav) | 2.7 s | Hello human! What are we building today? |

Animation timing is synced to these clips. After replacing a file, check the matching pose in `src/animation/`. Playback details: [docs/api.md](api.md).

### Logo

[`logo/tiny_engineer_logo.svg`](../assets/logo/tiny_engineer_logo.svg) — wordmark (Inkscape, 180×80 mm). Branding only; not copied to LittleFS.

## Vendored nanocobs

Folder: [`lib/nanocobs/`](#vendored-nanocobs)

Vendored from [charlesnicholson/nanocobs](https://github.com/charlesnicholson/nanocobs) for Tiny Engineer USB serial framing.

License: Unlicense OR 0BSD — see [`lib/nanocobs/LICENSE`](../lib/nanocobs/LICENSE).

Do not edit `src/cobs.c` / `src/cobs.h` except for version-stamp substitution on update. Prefer pulling a tagged release when bumping.
