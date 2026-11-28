# Servos

## Hardware

| Item | Value |
| --- | --- |
| Model | Analog micro servo — **Tower Pro SG90 recommended** ([presets](../3d/cad.md#servo-sizes-and-the-fusion-add-in)) |
| Count | 5 |
| Driver | Adafruit PCA9685, I2C `0x40` |
| Servo supply | PCA9685 **V+** ← drawing: USB **5V** → PCA9685 **5V** (same servo rail as **V+**; not **VCC**) |
| PWM frequency | **50 Hz** (`pwm.setPWMFreq(50)`) |
| Channels | 0, 1, 2, 3, 4 (`SERVO_HEAD`…`SERVO_BODY` in `SERVO_SPECS`) |

> [!WARNING]
> Never power the servos from the ESP32 3.3 V regulator.

## Electrical PWM range

Manufacturer pulse window used in firmware:

| Constant | Value |
| --- | --- |
| `SERVO_MIN_US` | **800** µs |
| `SERVO_MAX_US` | **2200** µs |
| Neutral (typical) | ~1500 µs (90° in the firmware 0–180 map) |

`angleToPulse()` in [`src/hardware/servo_wrapper.cpp`](../../src/hardware/servo_wrapper.cpp) maps firmware angle **0–180°** linearly onto 800–2200 µs, then onto PCA9685 12-bit counts assuming a **20 000 µs** period (rounded to nearest count):

`counts = round(pulse_us * 4096 / 20000)`

Effective angular spacing is **~0.63° per count** (~288 distinct positions over 180°). `writeAngle()` skips redundant I2C writes when the rounded count is unchanged. The PCA9685 keeps emitting that last pulse until a later write — skipping I2C does **not** turn the servo off.

Datasheet travel over 800–2200 µs is **approximately 130°**, while many sellers list 0–180°. Firmware still uses a 0–180 mathematical scale. That scale is **not** a promise of mechanical 180° in the robot.

## Current firmware test limits

Verified in [`include/pins.h`](../../include/pins.h) and [`include/servos.h`](../../include/servos.h):

| Constant | Value | Role |
| --- | --- | --- |
| `SERVO_STEP_MS` | 10 | Live update / interpolation step (ms) |
| `SERVO_ANGLE_DEADBAND_DEG` | **0.32** | Stop threshold (~half PWM count) |
| `SERVO_PWM_RELEASE_DELAY_MS` | **2000** | After idle/sleep park, hold PWM this long then full-off |
| `SERVO_MAX_SPEED_DEG_S` | **140.0** | Smooth rate for `POST /test/servo` |
| `SERVO_BOOT_SPEED_DEG_S` | **35.0** | Boot centering and sleep-pose moves |

## Boot safety

On every boot (and after each flash reset):

1. **OE** — GP5 drives PCA9685 **OE** (active LOW). Firmware holds OE **HIGH** (outputs off) from early `setup`, then **LOW** after PWM is written (`PCA9685_OE_WIRED = true` in [`include/pins.h`](../../include/pins.h)).
2. **Early init** — PCA9685 is probed and configured immediately after `Wire.begin`, before OLED, settings, or Wi-Fi.
3. **Last-pose restore** — NVS key `spose` (namespace `te`) holds the last commanded angles (5× degrees). While OE is still HIGH, firmware writes those pulses (calibrated mid fallback if missing), then OE goes LOW. That cuts the common flash snap when the robot was already near the saved pose.
4. **Smooth boot moves** — `centerAllServos()` and sleep-inertia pose use `servoMoveAllSmoothTo()` at `SERVO_BOOT_SPEED_DEG_S` (35°/s), not instant snaps.

### Flash-safe park

Rapid flash/upload can still yank joints if the body drooped after PWM limp (software pose ≠ physical). Mitigations:

| Tool | Role |
| --- | --- |
| `POST /servos/park` / serial `servos_park` | Smooth mid, flush `spose`, keep PWM until reboot |
| PlatformIO `pre:upload` | [`scripts/park_servos_before_upload.py`](../../scripts/park_servos_before_upload.py) shells `tiny-engineer park --transport serial`; warns and continues if the robot is offline |
| `welcome=0` | Quieter post-boot motion while iterating (optional) |
| Unplug servo **5 V / V+** | Absolute safety when pose is unknown |

## Idle and sleep PWM release

Analog servos hunt while a 50 Hz pulse is present. Firmware does **not** use OE for this: after animation `none` parks (awake rest or device-sleep chin-down) and every joint is still for `SERVO_PWM_RELEASE_DELAY_MS` (**2000** ms), it writes PCA9685 full-off (`setPWM(channel, 0, 4096)`) on channels 0–4. SIG stays low; the servo goes **limp** (no holding torque). Head pitch can droop; hands-down usually rests on the desk.

Skipped when `POST /servos/park` armed a until-reboot hold, or in setup AP.

The next animation, `/test/servo`, or `/setup/servo` rewrite the last commanded pulse before moving. Leaving `none` restores all five channels at their last angles first.

**Setup AP** (`wifiProvisioningMode`) never releases PWM, so “Move all to 90°” / horn install still holds.

## Motion modes

Firmware uses two complementary control paths:

| Mode | API | Use |
| --- | --- | --- |
| **Choreographed** | `setNormPosition()` + time easing (`anim::easedLerp`, `anim::EasedMove`) | Welcome raise/wiggle, thinking head/neck — pose in −1..1, mapped to saved min/max each frame |
| **Discrete** | `setNormTarget()` + `update()` slew | Typing, reading, ring, transitions — rate-limited chase to a mapped pose |

Helpers live in [`src/animation/util.cpp`](../../src/animation/util.cpp). Blocking test moves (`moveTo`) also use cubic easing.

`SERVO_MAX_SPEED_DEG_S` (140°/s) caps slew speed well below the servo's unloaded max — smoother under load while staying responsive for hand taps.

Bring-up motion (`runServoTest`): each joint uses its **saved** min/max (`n` in −1..1):

1. All channels → mid (`n = 0`)
2. Smooth mid → +0.5 (75% of span)
3. Smooth +0.5 → −0.5 (25% of span)
4. Smooth −0.5 → mid

This is a wiring/power test, not a pose library.

## Three ranges (do not collapse them)

| # | Range | Meaning | Current status |
| --- | --- | --- | --- |
| 1 | Electrical PWM | Pulse widths the servo electronics accept (~800–2200 µs @ 50 Hz) | In firmware |
| 2 | Nominal manufacturer angle | Marketing / datasheet travel (0–180° **or** ~130° over full pulse — sources disagree) | Do not trust for installed mechanics |
| 3 | Mechanical safe range | Per-joint min/max after horns and linkages | Stock defaults in `SERVO_SPECS` ([`include/servos.h`](../../include/servos.h)); saved to NVS in the setup AP wizard. See [Robot layout and movement](#robot-layout-and-movement) |

Animations author poses in **−1..1** (min / mid / max of range 3) and map through `servoNormToDeg`. `POST /test/servo` still takes electrical degrees and clamps to range 3. Setup AP `POST /setup/servo` uses range 1 (0–180°) to find limits.

Blind 0–180° on the assembled robot can stall gears, tear horns, or brown out the 5 V rail. Stay inside the saved min/max (stock `SERVO_SPECS` until you calibrate in setup AP).

## Channel-to-mechanism mapping

See [Robot layout and movement](#robot-layout-and-movement) for layout, axis directions, and per-servo safe angles (`include/servos.h`).

Related: [electronics.md → Wiring](electronics.md#wiring), [electronics.md → Power](electronics.md#power), [testing.md](../testing.md#bench-tests).

## Robot layout and movement

The robot sits in a chair beside a desk. A miniature laptop and a service bell sit on the desk in front of it. Five micro servos drive the pose; limits and channel IDs are in [`include/servos.h`](../../include/servos.h).

| Index | Servo | Motion | At `min` | At `max` | Safe range (°) |
|------:|-------|--------|----------|----------|----------------|
| 0 | **Head** | Face up / down (pitch) | down | up | 80 – 100 (stock) |
| 1 | **Neck** | Head left / right (yaw) | right | left | 80 – 100 (stock) |
| 2 | **Left hand** | Hand up / down | up | down | 80 – 100 (stock) |
| 3 | **Right hand** | Hand up / down (inverted scale) | down | up | 80 – 100 (stock) |
| 4 | **Body** | Whole torso left / right | right | left | 80 – 100 (stock) |

Stock defaults match `SERVO_SPECS` in [`include/servos.h`](../../include/servos.h): **80°–100°** on every joint when NVS is empty (mid 90°). After setup AP guided calibration the wider per-build limits are stored in NVS. Factory reset keeps the saved ranges. Retune them from the setup wizard servos hub (**Calibrate servos**) when AP mode is open, or **Skip** to keep the current values.

Animations author poses in **−1..1** relative to each joint’s saved min/max (`−1` = min, `0` = mid, `+1` = max). Horn offset after assembly is absorbed by calibration; firmware maps those poses with `servoNormToDeg`. Right-hand rest is still electrical min (`−1`); left-hand rest is electrical max (`+1`).

**Head** tilts the face toward or away from the laptop. **Neck** pans the head side to side. **Hands** lift and lower over the keyboard; the forearms have no elbow servo — the arm linkage is fixed, so only the hand joint moves. **Left** and **right** hand servos use opposite scales: on the left, higher angle is down; on the right, higher angle is up (rest pose for typing is left at `max`, right at `min` — both over the keyboard). Setup AP guided calibration sets those keyboard bounds first, then the upper bounds. **Body** rotates the whole upper body in the chair while the base stays put.

### Face me

Each desk is different, so the robot does not know where the user sits. The optional **face me** pose stores the head, neck and body pose that looks at the user, in the same −1..1 units as the animations. Set it on the web UI **Servo** page (section **Face me**), as the last step of guided servo calibration in the setup wizard, or with `POST /settings` `{"face_pose":[head, neck, body]}` ([api.md](../api.md#post-settings)). Skipping servo calibration in the wizard also skips face me. Send `[]` to clear it.

When it is set, `talking` rests on that pose and nods, drifts and sways around it, and `attention` uses it as the rest pose for prep, audio cues and the waiting loop (same relative glances and nods, clamped to −1..1). When it is not set, `talking` rests at head `1/7`, neck `0`, body `0`, and `attention` keeps head `6/35`, neck `0`, body `0`, as before. Other animations do not use it yet. The pose is relative to the saved servo min/max, so check it again after a servo calibration. Factory reset keeps it.

### Bench checks

Command a single joint for bench checks:

```bash
curl -X POST "http://tiny-engineer.local/test/servo" -H "Content-Type: application/json" -d '{"index":0,"angle":90}'
```

Use angles inside the saved safe range on the assembled robot. During setup AP, `POST /setup/servo` can command the full 0–180° electrical range so you can find those limits.

Related: [servos.md](servos.md) (PWM and electrical limits), [api.md](../api.md) (`/test/servo`, `/anim`).
