$ErrorActionPreference = "Stop"

$RepoUrl = "https://github.com/amrunamv/AMVGateway.git"
$InstallDir = if ($env:AMV_GATEWAY_DIR) { $env:AMV_GATEWAY_DIR } else { "AMVGateway" }

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  AMVGateway Server Installer (Windows)" -ForegroundColor Cyan
Write-Host "  https://ai.amvsd.id" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Error: git diperlukan. Install dari https://git-scm.com/download/win" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Rust/Cargo diperlukan. Install dari https://rustup.rs" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js & npm (v22+) diperlukan. Install dari https://nodejs.org/" -ForegroundColor Red
    exit 1
}

if (Test-Path $InstallDir) {
    Write-Host "Direktori '$InstallDir' sudah ada. Menarik update terbaru..."
    git -C $InstallDir pull --ff-only
} else {
    Write-Host "Cloning AMVGateway ke '$InstallDir'..."
    git clone $RepoUrl $InstallDir
}

Push-Location $InstallDir
try {
    if (-not (Test-Path ".env")) {
        Copy-Item ".env.example" ".env"
    }

    Write-Host "Menginstall dependency frontend & build aset..."
    npm install
    npm run build

    Write-Host "Mengompilasi server Rust & menjalankan migrasi..."
    cargo build
    & ".\target\debug\AMVGateway.exe" migrate --no-interaction

    Write-Host ""
    Write-Host "[OK] AMVGateway Server siap!" -ForegroundColor Green
    Write-Host "Jalankan server dengan:"
    Write-Host "  cd $InstallDir; .\target\debug\AMVGateway.exe serve --port 8090"
} finally {
    Pop-Location
}
