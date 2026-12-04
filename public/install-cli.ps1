$ErrorActionPreference = "Stop"

$CliUrl = "https://ai.amvsd.id/amv"
$BinDir = Join-Path $env:USERPROFILE ".local\bin"
New-Item -ItemType Directory -Force -Path $BinDir | Out-Null

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  AMVGateway CLI Installer (Windows)" -ForegroundColor Cyan
Write-Host "  https://ai.amvsd.id" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$PythonCmd = $null
if (Get-Command python -ErrorAction SilentlyContinue) {
    $PythonCmd = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $PythonCmd = "py -3"
} else {
    Write-Host "Error: Python 3 diperlukan. Install dari https://www.python.org/downloads/ atau 'winget install Python.Python.3.12'" -ForegroundColor Red
    exit 1
}

$PyPath = Join-Path $BinDir "amv.py"
$CmdPath = Join-Path $BinDir "amv.cmd"

Invoke-WebRequest -Uri $CliUrl -OutFile $PyPath -UseBasicParsing

$CmdContent = "@echo off`r`n$PythonCmd `"%~dp0amv.py`" %*`r`n"
Set-Content -Path $CmdPath -Value $CmdContent -Encoding ASCII

$UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not ($UserPath -split ";" | Where-Object { $_ -eq $BinDir })) {
    [Environment]::SetEnvironmentVariable("Path", "$UserPath;$BinDir", "User")
    $env:Path = "$env:Path;$BinDir"
    Write-Host "[OK] Ditambahkan ke User PATH: $BinDir" -ForegroundColor Green
}

Write-Host "[OK] AMVGateway CLI terinstall di $CmdPath" -ForegroundColor Green
Write-Host ""
Write-Host "Buka PowerShell/CMD baru lalu jalankan:"
Write-Host "  amv                  (mode interaktif)"
Write-Host "  amv --tui            (mode full-screen TUI)"
Write-Host "  amv `"pertanyaan`"     (mode cepat)"
