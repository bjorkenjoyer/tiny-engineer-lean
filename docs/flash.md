# Flash firmware

Flash **after connect, before assembly**. Overview order: [getting-started.md](getting-started.md). Centering (Move all to 90°) happens on the desk with the wired harness; do not finish the Wi-Fi wizard until [assembly.md §20](3d/assembly.md#20-setup-wizard-and-first-boot-on-wi-fi).

Physical module is a **Waveshare ESP32-C3-Zero**.

## PlatformIO

Firmware is Arduino on [PlatformIO](https://platformio.org/) ([pioarduino](https://github.com/pioarduino/platform-espressif32) / Arduino-ESP32 3.x). Board and baud live in `platformio.ini`. PlatformIO `board = esp32-c3-devkitm-1` is a **build target name**, not a different board.

### Install and connect

1. Install [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation.html) (or the PlatformIO IDE extension).
   Also install [Node.js](https://nodejs.org/) 20.19+ on 20.x, or 22.12+: `pio run` builds the web UI in [`ui/`](../ui/) with npm and embeds it in the firmware.
2. Use a USB-C **data** cable. Charge-only cables fail upload and serial.
3. Plug the data cable into the **Adafruit 5993** USB-C once its D+/D− are wired, or the C3-Zero onboard USB-C before that — [hardware/electronics.md → Wiring](hardware/electronics.md#wiring).

### Build, upload, serial

From the project root:

```bash
pio run                 # build
pio run -t upload       # flash firmware + LittleFS
pio device monitor      # serial (115200)
```

Before upload, a pre-script tries **`tiny-engineer park --transport serial`** ([`scripts/park_servos_before_upload.py`](../scripts/park_servos_before_upload.py)) so joints sit at mid with PWM held — fewer snaps into the printed parts. If the board is cold, CDC is busy, or the CLI is missing, the script warns and upload continues. For absolute safety, unplug servo **5 V / V+** first. Details: [hardware/servos.md](hardware/servos.md#flash-safe-park).

After firmware upload, a post-script also uploads **LittleFS** ([`scripts/upload_fs_after_upload.py`](../scripts/upload_fs_after_upload.py)) so WAV assets (`welcome`, `bell`, and friends) land on the board. If animations move but stay silent, run `pio run -t uploadfs` once. That same post-step then runs **`tiny-engineer daemon start`** ([`scripts/resume_daemon_after_upload.py`](../scripts/resume_daemon_after_upload.py)) to clear the upload yield and re-arm serial event reactions (even if LittleFS upload failed). If the CLI is missing or start fails, run `tiny-engineer daemon start` yourself.

Several serial ports:

```bash
pio device list
pio run -t upload --upload-port <PORT>
pio device monitor --port <PORT>
```

`<PORT>` is the name `pio device list` prints for the board, and it is
platform-specific: `COM4` on Windows, `/dev/cu.usbmodemXXXX` or
`/dev/cu.usbserial-XXXX` on macOS, `/dev/ttyACM0` or `/dev/ttyUSB0` on Linux.
Pick the entry whose hardware ID shows Espressif's `VID:PID=303A:1001` (the
ESP32-C3's native USB) or your board's USB-serial bridge — `pio device list`
also lists Bluetooth serial ports, which are not the board.

### Done when

Flash with the ESP32-C3-Zero **wired to the harness** (PCA9685 present). A bare module alone is not enough for these checks.

- Onboard RGB is **dim green** during init (not a repeating red blink).
- Setup AP `TinyEngineer-XXXX` appears; open `http://192.168.4.1/config`, choose **Assembly support**, press **Move all to 90°** (servos move).
- With `pio device monitor`: a normal boot (`TINY ENGINEER` … `PCA9685 found` … no hang). Preferences / empty NVS messages are not a flash failure.

Fatal init hangs and blinks the RGB **red**. Count flashes before the long gap:

| Blinks | Meaning |
| --- | --- |
| 1 | PCA9685 not found on I2C `0x40` — PCA9685 not wired, or wiring / address |
| 2 | MAX98357A / I2S init failed |

Details: [testing.md — boot-failure blink codes](testing.md#boot-failure-blink-codes).

### If something looks wrong

- **Bare ESP32-C3-Zero only:** the upload can still succeed. Firmware then halts looking for the PCA9685 (1 blink, ~3 s gap). No `TinyEngineer-XXXX` Wi‑Fi until the module is wired to the PCA9685. That is expected, not a bad flash.
- **Serial monitor:** older builds may print Preferences `NOT_FOUND` on first boot (empty settings). That is not a failed flash. With `serial_log` off (default), most boot lines stay quiet. A fatal halt always prints `HALT: …` and `LED blinks: N` — see [boot-failure blink codes](testing.md#boot-failure-blink-codes).

**Stop here.** Do not complete the setup wizard (home Wi-Fi, ranges, OLED, LED, speaker) until the robot is assembled — [assembly.md §20](3d/assembly.md#20-setup-wizard-and-first-boot-on-wi-fi). Then return to [getting-started](getting-started.md) and assemble.

### Firmware version

Robot builds bake `git describe --tags --always --dirty` into `FW_VERSION` via [`scripts/firmware_version.py`](../scripts/firmware_version.py) (env `esp32-c3-devkitm-1` only). The string appears on the serial banner (when `serial_log` is on), in `GET /health` as `version`, and in the web UI.

- Tagged release, clean tree: exact tag (`v0.1.0`)
- Dev build: `v0.1.0-<n>-g<sha>` (optional `-dirty`)
- No git metadata: `unknown`

### Audio mods

Leave `custom_audio_mod` empty in [`platformio.ini`](../platformio.ini) for the stock clips in [`assets/`](firmware.md#audio-clips-and-logo). Set it to a mod folder name to overlay that mod's WAVs, then flash firmware and the filesystem together:

```ini
custom_audio_mod = <mod_name>   ; folder under mods/ with an assets/ directory
```

```bash
pio run -t upload
```

The pack step copies `assets/*.wav`, then overwrites any matching file in `mods/<name>/assets/`. A clip the mod does not ship stays the stock file. `welcome`, `attention`, `error`, `abort`, and `dead` replacements need a sibling `.cue` (`key=ms` phrase marks). `bell` does not. Details: [`mods/README.md`](../mods/README.md).

The `spiffs` partition starts at `0x220000` and is about 1.81 MB, so a longer replacement set can fit. NVS stays at `0x9000`, so saved settings stay. An image flashed at the old `0x270000` offset will not mount. Use `pio run -t upload` (app + filesystem), not a firmware-only flash, after pulling this layout.

### Over-the-air updates (optional)

The `ota` build environment adds Wi-Fi updates. Compared with the default build it trades:

- the coredump partition, for a second firmware slot ([`partitions_ota.csv`](../partitions_ota.csv))
- LittleFS shrinks from about 1.81 MB to 960 KB, so there is less room for longer mod clips

Switching layouts needs one USB flash of firmware and filesystem together:

```bash
pio run -e ota -t upload
```

After that, with the robot on your home Wi-Fi:

```bash
export TINY_ENGINEER_URL=http://192.168.x.x   # default: tiny-engineer.local
export TINY_ENGINEER_TOKEN=...                # only if access_token is set
pio run -e ota -t ota       # firmware
pio run -e ota -t otafs     # LittleFS (WAV assets)
```

These are the same variables the agent integrations read ([integration.md](integration.md)). OTA listens on UDP/TCP port 3232 and only runs while connected to home Wi-Fi, not in setup AP mode. When `access_token` is set it is also the OTA password; changing it applies to OTA without a reboot.

An update is written to the inactive slot and booted once; it becomes permanent only after it connects to Wi-Fi and starts its OTA listener. Firmware that never gets that far is rolled back to the previous slot on the next reset or power cycle. A firmware that hangs needs that power cycle to recover.

A filesystem update that fails midway reboots the robot; re-run `pio run -e ota -t otafs` or fall back to `pio run -e ota -t uploadfs` over USB.

Partition changes, including a switch back to the default build, cannot be applied over the air. Flash those with `pio run -t upload` over USB.
