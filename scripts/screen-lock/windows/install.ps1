# Screen lock -> robot `sleep`, unlock -> `wakeup` (Windows).
# Registers two Task Scheduler tasks for the current user that run
# `tiny-engineer anim`, which uses the transport (Wi-Fi or USB serial) saved by
# `tiny-engineer setup`. Run from the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts\screen-lock\windows\install.ps1
# Remove with uninstall.ps1 in this folder. Docs: docs/screen-lock.md
param(
    # Command that runs the CLI. Use e.g. "tiny-engineer" if it is installed globally.
    [string]$Command = "npx -y tiny-engineer"
)
$ErrorActionPreference = "Stop"

$user = "$env:USERDOMAIN\$env:USERNAME"
$triggerClass = Get-CimClass -Namespace Root/Microsoft/Windows/TaskScheduler `
    -ClassName MSFT_TaskSessionStateChangeTrigger
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 2) -MultipleInstances Queue

# TASK_SESSION_STATE_CHANGE_TYPE: 7 = session lock, 8 = session unlock.
$tasks = @(
    @{ Name = "Tiny Engineer - sleep on lock"; State = 7; Anim = "sleep" },
    @{ Name = "Tiny Engineer - wake on unlock"; State = 8; Anim = "wakeup" }
)

foreach ($t in $tasks) {
    $trigger = New-CimInstance -CimClass $triggerClass -ClientOnly
    $trigger.StateChange = $t.State
    $trigger.UserId = $user
    $action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c $Command anim $($t.Anim)"
    Register-ScheduledTask -TaskName $t.Name -Trigger $trigger -Action $action `
        -Settings $settings -User $user -Force | Out-Null
    Write-Host "Registered: $($t.Name) -> $Command anim $($t.Anim)"
}
