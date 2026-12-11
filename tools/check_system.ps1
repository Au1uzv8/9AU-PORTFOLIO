# tools/check_system.ps1 — ตรวจสุขภาพระบบ PORTFOLIO_DB (v9.7.37)
# วิธีรัน:  powershell -ExecutionPolicy Bypass -File "D:\#DEV_BOT\DSH\9AU-PORTFOLIO\tools\check_system.ps1"
$ErrorActionPreference = 'Stop'

$tokFile = 'D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt'
$base    = 'https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec'

if (-not (Test-Path $tokFile)) { Write-Host "ไม่พบไฟล์ token: $tokFile" -ForegroundColor Red; exit 1 }

$t = (Get-Content $tokFile |
      Where-Object { $_.Trim() -ne '' -and -not $_.Trim().StartsWith('#') } |
      Select-Object -Last 1).Trim()
if ([string]::IsNullOrWhiteSpace($t)) { Write-Host 'token ว่าง' -ForegroundColor Red; exit 1 }

function Get-Api([string]$action, [string]$payload) {
  $u = $base + '?action=' + $action + '&token=' + [uri]::EscapeDataString($t)
  if ($payload) { $u += '&payload=' + [uri]::EscapeDataString($payload) }
  try {
    (Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 60).Content
  } catch {
    'ERROR: ' + $_.Exception.Message
  }
}

Write-Host ''
Write-Host '=== version ===' -ForegroundColor Cyan
Get-Api 'version' ''

Write-Host ''
Write-Host '=== cronStatus ===' -ForegroundColor Cyan
Get-Api 'cronStatus' ''

Write-Host ''
Write-Host '=== systemLog (8 รายการล่าสุด) ===' -ForegroundColor Cyan
Get-Api 'systemLog' '{"limit":8}'

Write-Host ''
Write-Host '=== ipoState (v9.7.39) ===' -ForegroundColor Cyan
Get-Api 'ipoState' ''

Write-Host ''
