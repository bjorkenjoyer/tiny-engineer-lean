# Optional: sleep / wake on screen lock (Linux and Windows)

Lock the screen → robot plays `sleep`. Unlock → `wakeup`. Not required to use Tiny Engineer.

Both helpers run `tiny-engineer anim sleep` / `tiny-engineer anim wakeup`. The CLI uses the connection saved by `tiny-engineer setup` (Wi-Fi HTTP or USB serial — [integration.md](integration.md)), so the helpers work over either. Check that first:

```bash
npx -y tiny-engineer anim sleep
npx -y tiny-engineer anim wakeup
```

If those move the robot, the helpers will too. Needs Node.js 18+ on the host.

## Linux (GNOME, KDE)

[`scripts/screen-lock/linux/tiny-engineer-screen-lock`](../scripts/screen-lock/linux/tiny-engineer-screen-lock) listens on the session D-Bus for `ActiveChanged` from `org.gnome.ScreenSaver` (GNOME) or `org.freedesktop.ScreenSaver` (KDE and others) with `dbus-monitor`. A systemd **user** service ([`tiny-engineer-screen-lock.service`](../scripts/screen-lock/linux/tiny-engineer-screen-lock.service)) starts it with the graphical session.

Install from the repo root:

```bash
install -Dm755 scripts/screen-lock/linux/tiny-engineer-screen-lock ~/.local/bin/tiny-engineer-screen-lock
install -Dm644 scripts/screen-lock/linux/tiny-engineer-screen-lock.service ~/.config/systemd/user/tiny-engineer-screen-lock.service
systemctl --user daemon-reload
systemctl --user enable --now tiny-engineer-screen-lock.service
```

The service does not read `~/.bashrc`, so the unit sets `PATH` itself. It points at the [mise](https://mise.jdx.dev/) shims (`~/.local/share/mise/shims`). If Node comes from somewhere else, edit `Environment=PATH=` in the installed unit, then `systemctl --user daemon-reload`. To call the CLI another way (for example a global `tiny-engineer`), add `Environment=TE_CMD=tiny-engineer`.

Check it: lock the screen, unlock, then

```bash
journalctl --user -u tiny-engineer-screen-lock -n 20
```

Each change logs `tiny-engineer anim sleep` / `wakeup`, or `… failed` when the robot did not answer.

Remove:

```bash
systemctl --user disable --now tiny-engineer-screen-lock.service
rm ~/.config/systemd/user/tiny-engineer-screen-lock.service ~/.local/bin/tiny-engineer-screen-lock
systemctl --user daemon-reload
```

## Windows

[`scripts/screen-lock/windows/install.ps1`](../scripts/screen-lock/windows/install.ps1) registers two Task Scheduler tasks for your user, with the built-in **On workstation lock** and **On workstation unlock** triggers:

| Task | Runs |
| --- | --- |
| `Tiny Engineer - sleep on lock` | `npx -y tiny-engineer anim sleep` |
| `Tiny Engineer - wake on unlock` | `npx -y tiny-engineer anim wakeup` |

Install from the repo root in PowerShell (no admin needed):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\screen-lock\windows\install.ps1
```

Pass `-Command tiny-engineer` if the CLI is installed globally (`npm i -g tiny-engineer`); it starts faster than `npx`.

Check it: lock with **Win+L**, unlock. In **Task Scheduler → Task Scheduler Library**, both tasks show **Last Run Result** `0x0` when the robot answered.

On unlock a console window flashes for a moment while the command runs.

Remove:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\screen-lock\windows\uninstall.ps1
```

## Notes

- The robot must be on and reachable. A failed call is skipped; the next lock or unlock tries again.
- `npx -y` downloads the CLI on its first run, so the first call after install can take several seconds.
- Anything else can drive the same animations: `POST /anim?name=sleep` / `wakeup` ([api.md](api.md)).
