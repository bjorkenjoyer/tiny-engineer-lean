# Integrating Tiny Engineer

Tiny Engineer is a desk robot controlled over **Wi‑Fi HTTP** and/or **USB serial**. Prefer the **`tiny-engineer` CLI** for Claude Code hooks. For other agents, IDEs, or scripts, call the **REST API** or the serial protocol.

HTTP: robot on the same network; base URL `http://tiny-engineer.local` (or OLED IP). Full HTTP reference: [`api.md`](api.md). USB serial (corporate Wi‑Fi bans, USB-only mode): [`serial.md`](serial.md).

| Path | Best for | How |
|---|---|---|
| **`tiny-engineer` CLI** (default) | Claude Code hooks | `tiny-engineer setup` → `hook <ide>` → anim over HTTP or serial |
| **REST API** (advanced) | Custom agents, other IDEs, CI | `POST /anim?name=…` ([`api.md`](api.md)) |
| **USB serial** | No Wi‑Fi / USB-only device | `--transport serial` ([`serial.md`](serial.md)) |

```mermaid
flowchart TB
  subgraph preferred [Preferred]
    Setup["tiny-engineer setup"]
    Setup --> Hooks[IDE hook config]
    Hooks --> Cli["tiny-engineer hook ide"]
    Cli --> Anim["POST /anim"]
  end
  subgraph advanced [Advanced / custom]
    Script[Any script or IDE] --> Rest["POST /anim REST"]
  end
  Anim --> Robot[Tiny Engineer on Wi-Fi]
  Rest --> Robot
```

Prerequisites: flash firmware, join 2.4 GHz Wi-Fi, confirm `http://tiny-engineer.local/health` (or the OLED IP) responds.

---

## 1. Unified CLI (default)

Package: [`packages/tiny-engineer-cli`](../packages/tiny-engineer-cli/). Bin name: **`tiny-engineer`**.

Supported IDE: **Claude Code** (`tiny-engineer setup` / `hook claude-code`). The integration registry is kept open for more agents later; a new one starts from [`src/integrations/_template/`](../packages/tiny-engineer-cli/src/integrations/_template/README.md).

Maps IDE hook events to poses and POSTs `/anim`. Also installs/uninstalls hook entries, checks wiring (`doctor`), and can `anim` / `play` without writing your own HTTP client.

### Install / run

This fork runs the CLI from its own checkout, not from npm (the `tiny-engineer` package on npm is the upstream release). Link it once per machine, Linux or Windows:

```bash
cd packages/tiny-engineer-cli
npm ci      # installs serialport and ws
npm link    # puts `tiny-engineer` on PATH, pointing at this folder
```

`npm link` makes a global `tiny-engineer` that points at the checkout, so edits apply at once. With Node from mise, run `mise reshim` if the command is not found; after switching Node versions, run `npm link` again. Do not use `npx -y tiny-engineer`: it downloads the upstream package instead.

```bash
tiny-engineer --help
tiny-engineer setup
tiny-engineer setup claude-code --yes --global
tiny-engineer doctor
```

- `setup` writes hook **`timeout` ≥ 30** and the command `tiny-engineer hook claude-code`.
- Connection prefs (transport, URL, port, token) live in **user config** (`~/.config/tiny-engineer/env` on macOS/Linux, `%APPDATA%\tiny-engineer\env` on Windows; override with `TINY_ENGINEER_CONFIG_DIR`). Setup never edits project `.env`.
- Load order: flag → process env → project `.env` (override) → user `env` → defaults. Setup and `doctor` warn when project `.env` overrides user config.
- Optional: `--url http://192.168.x.x` (default `TINY_ENGINEER_URL`, else `http://tiny-engineer.local`).
- Host transport: `--transport http|serial` or `TINY_ENGINEER_TRANSPORT` (setup writes this into user config). Default `http`. Distinct from the device AP **Connection** step (`link_mode`).
- Auth (HTTP only): if the device has an `access_token`, set `TINY_ENGINEER_TOKEN` (process env, user config, or project `.env` override). The CLI sends `Authorization: Bearer …`. A user/process token is not sent when the URL came only from project `.env` (request continues without Bearer; stderr warns). Serial skips Bearer.

Without `npm link`, `node packages/tiny-engineer-cli/bin/tiny-engineer.js …` runs the same code. That checkout is the `dev` channel. A registry install is the `npm` channel. See [Serial host daemon](#serial-host-daemon).

### Serial host daemon

Serial commands (`anim`, `play`, `watch`, `monitor`, settings, doctor, hooks, and the rest) auto-start `tiny-engineer daemon` and talk to it on a local socket, unless the daemon is disabled or the port is yielded. HTTP commands do not start it. Closing the terminal does not stop it. A live process is assured only after `tiny-engineer daemon install`.

`tiny-engineer daemon status` prints whether `daemon install` is on, whether the login wrapper is up, the host serial ports, which port the daemon has open, plus the channel and package root. Registry installs (`npx -y tiny-engineer`, or a global install) are `npm`. `node packages/tiny-engineer-cli/bin/tiny-engineer.js` from this repo is `dev`. A dev checkout replaces a running npm daemon. An npm command leaves a dev daemon running. `daemon restart` from the tree you want replaces a different checkout.

`tiny-engineer daemon release` frees the USB port and leaves the process running. It suspends serial reaction auto-open until `daemon start`, `daemon restart`, or a serial command. HTTP reactions stay connected. `tiny-engineer daemon disable` exits and stays down until `tiny-engineer daemon start`. `tiny-engineer daemon release --yield` keeps the process, refuses auto-start for 180 seconds, and does not reopen the port when that window ends (PlatformIO `pio run -t upload` clears that yield afterward via `daemon start`). `daemon stop` / `stop --yield` are deprecated aliases of `release` / `release --yield`. When serial reactions are armed (`rules.json` has a rule and the user transport is `serial`), `daemon start` and `daemon restart` open the USB port. Otherwise they leave it closed. `tiny-engineer daemon install` registers a per-user login wrapper (not a system-boot service) that restarts the process after a crash. `start --port` and `restart --port` are ignored while that wrapper is installed. The next open uses the command port, the cache, or autodetect. HTTP `anim` and hooks do not go through the daemon. Details: [`serial.md`](serial.md).

### Event rules

`tiny-engineer rules` maps a robot event to a host program. The file is `rules.json` beside the user env file. `rules add` does not run `daemon install`.

The default build does not emit events. Some extensions and mods may. The `button.click` example needs a producer such as the push-button extension (off until enabled; see [`api.md`](api.md#outbound-events)). The [bell button](../mods/bell_button/README.md) mod uses that extension.

```bash
tiny-engineer rules add button.click -- /usr/bin/open -a Music
tiny-engineer rules list
tiny-engineer rules remove 1
```

`add` stores the program as an absolute path. A relative path is resolved from the current directory. A bare name is resolved from `PATH` at that moment. An absolute path is stored as given. The daemon does not search PATH. `sh -c` scripts still see the login agent's PATH (`/usr/bin:/bin` on macOS and Linux), so those scripts must call programs by absolute path too. The reaction link follows the user-config transport, not a one-off `--transport` flag.

### Setup wizard

```bash
tiny-engineer setup                  # interactive: pick IDEs
tiny-engineer setup claude-code --yes            # project hooks
tiny-engineer setup claude-code --yes --global   # user hooks, every project
tiny-engineer setup --all --yes --url http://192.168.1.10
tiny-engineer doctor
tiny-engineer uninstall claude-code --yes # remove only Tiny Engineer hook entries
tiny-engineer uninstall claude-code --yes --global
```

`setup` merges hook commands into the project (`.claude/settings.json`) using `tiny-engineer hook <ide>`, and writes connection prefs into **user config** (labeled as global vs project in the wizard). It does not delete foreign hooks and does not edit project `.env`. Uninstall removes hooks only (no `--purge-env`).

Interactive `setup` (no `--yes`) asks which IDE, then hook scope: `global` or `project`, default `global`. `--global` skips the scope question. `--global`, or answering `global`, writes hooks to `~/.claude/settings.json` instead of the project file, so they run in every local project. `uninstall --global` removes Tiny Engineer entries from that user file only. Without `--global`, hooks stay project-local. Claude Code runs user and project hooks together, so Tiny Engineer entries in both files (or `setup --global` plus the plugin) fire each event twice. `TINY_ENGINEER_AI_USAGE_LCD=1` posts remaining plan budget to an enabled LCD1602 after a finished Claude Code turn. `setup` asks for that flag and prints the sign-in steps: Claude Code needs `/login` (not an API key).

This repo ships no project hooks, so `setup --global` does not fire twice here.

### Claude Code plugin (all projects)

Instead of `setup` per project, Claude Code can install the hooks once for every project as a plugin. This repo is a Claude Code plugin marketplace ([`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json)). The `tiny-engineer` plugin brings the same 13 hook events as `setup claude-code` plus the [`tiny-engineer-play`](#speaking-through-the-robot-skill) skill. Add it from your local checkout, so nothing is downloaded. Run in a terminal, from the repo root:

```bash
# first: npm ci && npm link in packages/tiny-engineer-cli (see Install / run)
claude plugin marketplace add "$PWD"
claude plugin install tiny-engineer@tiny-engineer
```

On Windows (PowerShell) use `claude plugin marketplace add "$PWD"` too, or the full path of the checkout. Restart Claude Code afterwards. Turn the plugin off or on with `/plugin`. After you pull changes to `.claude-plugin/` or `skills/`, run `claude plugin marketplace update tiny-engineer` and restart Claude Code.

- Pick one: the plugin **or** `setup --global`. Both together fire each event twice. To switch to the plugin, first run `tiny-engineer uninstall claude-code --yes --global`.

- The hooks run `tiny-engineer hook claude-code`, so the CLI must be on `PATH` (the `npm link` from [Install / run](#install--run)). Without it the hooks exit quietly and the robot stays still. They never fall back to `npx`. Connection prefs (URL, token, transport) come from the user config file described above, or from process env.
- A project whose `.claude/settings.json` or `.claude/settings.local.json` already has Tiny Engineer hooks (from `setup`) keeps those, and the plugin stays quiet there, so events never fire twice.
- The skill is `/tiny-engineer:tiny-engineer-play` (plugin skills are namespaced). Claude also uses it when you ask the robot to say something.

### Hook smoke test

```bash
echo '{"hook_event_name":"Stop"}' | tiny-engineer hook claude-code
```

### Manual anim / play

```bash
tiny-engineer anim ring
tiny-engineer play /tmp/clip.wav
tiny-engineer play /tmp/clip.wav --name thinking
```

WAV for `/play`: 16-bit mono PCM at 22050 Hz. Details: [`api.md#post-play`](api.md#post-play).

### Speaking through the robot (skill)

Install the shared [`tiny-engineer-play`](../skills/tiny-engineer-play/SKILL.md) skill (`curl` + `POST /play`). It needs a text-to-speech tool (`espeak-ng` on Linux, `say` on macOS) and `ffmpeg`.

The skill's script reads the robot address and token only from the environment (`TINY_ENGINEER_URL`, default `http://tiny-engineer.local`, and `TINY_ENGINEER_TOKEN`). It does not read the user config that `tiny-engineer setup` writes. If your robot uses another address or an `access_token`, export both before you start the agent:

```bash
export TINY_ENGINEER_URL=http://192.168.x.x
export TINY_ENGINEER_TOKEN=your-access-token
claude
```

**Claude Code:** the [Claude Code plugin](#claude-code-plugin-all-projects) includes this skill.

**From a checkout.** A symlink follows whatever branch the checkout is on; copy the folder instead for a fixed version:

```bash
mkdir -p ~/.claude/skills && ln -s "$PWD/skills/tiny-engineer-play" ~/.claude/skills/
```

---

## 2. REST API (advanced / custom)

Call the board directly when you are not using the supported IDE hooks, or when you need full control of mapping and timing. Works with any AI IDE, CI, shell hooks, or plugin that can `POST` over HTTP.

### Main call

```bash
curl -X POST "http://tiny-engineer.local/anim?name=typing"
```

| `name` | Typical use |
|---|---|
| `typing` | Agent writing / editing / running tools |
| `reading` | Agent reading files / context |
| `thinking` | Agent reasoning / waiting on a long step |
| `ring` | Turn finished (attention ping) |
| `welcome` | Session start / greeting |
| `wakeup` | Sleep-inertia wake (eyes/head) |
| `sleep` | Force sleep (eye close + OLED off) |
| `waiting` | Turn finished and the user has not answered for a while (quiet, before `attention`) |
| `attention` | Needs user input |
| `error` / `abort` | Failure / cancel |
| `dead` | Out of power (`dead.wav`, then X X hold) |
| `none` | Idle / clear pose |

Firmware holds each pose ≥1s and keeps only the **latest** pending switch — spam-safe. Auth is optional: if you set an access token on the device, send `Authorization: Bearer <token>` (check `GET /auth` for `required`). Prefer short timeouts (e.g. 2s) and ignore network errors so the agent never stalls if the robot is offline.

### Minimal examples

**Shell**

```bash
curl -4 -sS -m 2 -X POST "http://tiny-engineer.local/anim?name=reading" >/dev/null || true
```

**JavaScript (Node 18+)**

```js
await fetch("http://tiny-engineer.local/anim?name=thinking", {
  method: "POST",
  signal: AbortSignal.timeout(2000),
}).catch(() => {});
```

**Python**

```python
import urllib.request
urllib.request.urlopen(
    urllib.request.Request(
        "http://tiny-engineer.local/anim?name=typing",
        method="POST",
    ),
    timeout=2,
)
```

Wire these into your IDE’s hook / plugin / lifecycle events (prompt submitted → `reading`, tool use → `typing`, turn end → `ring`, etc.). Mapping is yours; the robot only cares about `name`.

Health check (no motion):

```bash
curl http://tiny-engineer.local/health
```

Full route list (tests, servo, web UI, `/play`): [`api.md`](api.md).

---

## Which to choose?

- **Claude Code** → CLI (`tiny-engineer setup`) or the plugin.
- **Other agents (Codex, Mistral Vibe, …), CI, or no Node** → REST (`POST /anim`) until the CLI gets an integration for them.
- Both paths hit the same firmware API; the CLI is a thin client.

---

## Optional extras

Sleep / wake with your screen: on Linux and Windows a small host helper runs `tiny-engineer anim sleep` when the screen locks and `wakeup` when it unlocks: [`screen-lock.md`](screen-lock.md). The robot does not need it.
