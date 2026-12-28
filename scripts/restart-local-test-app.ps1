# Restarts the isolated test app on port 3456 and waits until Next reports ready.
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match 'start-local-test-app|port 3456' } |
  ForEach-Object { taskkill /F /T /PID $_.ProcessId 2>$null | Out-Null }
Get-NetTCPConnection -LocalPort 3456 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { taskkill /F /T /PID $_.OwningProcess 2>$null | Out-Null }
Start-Sleep 1
New-Item -ItemType Directory -Force .tmp-test | Out-Null
$log = '.tmp-test\app.log'
Start-Process node -ArgumentList 'scripts/start-local-test-app.mjs' -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
$started = Get-Date
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Milliseconds 1500
  if ((Get-Content $log -Raw -ErrorAction SilentlyContinue) -match 'Ready in') {
    "bereit nach $([int]((Get-Date) - $started).TotalSeconds)s"; exit 0
  }
}
"nicht bereit"; Get-Content $log -Tail 5; Get-Content "$log.err" -Tail 15; exit 1
