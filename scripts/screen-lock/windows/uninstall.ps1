# Removes the two tasks registered by install.ps1. Run from the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts\screen-lock\windows\uninstall.ps1
$names = @("Tiny Engineer - sleep on lock", "Tiny Engineer - wake on unlock")
foreach ($name in $names) {
    if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $name -Confirm:$false
        Write-Host "Removed: $name"
    }
}
