# MarketSphere one-command setup (Windows)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "==> Checking Docker" -ForegroundColor Cyan
$dockerOk = $false
try {
  $info = docker info 2>&1
  if ($info -match "Server Version") { $dockerOk = $true }
} catch { $dockerOk = $false }

if (-not $dockerOk) {
  # try launching Docker Desktop from known location
  $dd = "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe"
  if (Test-Path $dd) {
    Write-Host "Docker not running. Starting Docker Desktop..." -ForegroundColor Yellow
    Start-Process $dd
    $deadline = (Get-Date).AddMinutes(3)
    do {
      Start-Sleep -Seconds 5
      try {
        $info = docker info 2>&1
        if ($info -match "Running: 1|Server Version") { $dockerOk = $true }
      } catch { $dockerOk = $false }
    } while (-not $dockerOk -and (Get-Date) -lt $deadline)
  }
}

if (-not $dockerOk) {
  Write-Host ""
  Write-Host "Docker Desktop is not available/broken on this machine." -ForegroundColor Red
  Write-Host "Use a cloud Postgres instead (no Docker needed):" -ForegroundColor Yellow
  Write-Host "  1. Create a free DB at https://neon.tech" -ForegroundColor Yellow
  Write-Host "  2. Set DATABASE_URL in apps\api\.env" -ForegroundColor Yellow
  Write-Host "  3. cd apps\api && npx prisma migrate deploy && npx prisma db seed" -ForegroundColor Yellow
  Write-Host "  4. pnpm dev" -ForegroundColor Yellow
  exit 1
}

Write-Host "==> Starting Postgres + Redis" -ForegroundColor Cyan
docker compose up -d
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

Write-Host "==> Waiting for Postgres to be healthy" -ForegroundColor Cyan
$deadline = (Get-Date).AddMinutes(2)
do {
  Start-Sleep -Seconds 3
  $status = (docker inspect -f '{{.State.Health.Status}}' ms-postgres 2>$null)
  Write-Host "   postgres: $status"
} while ($status -ne "healthy" -and (Get-Date) -lt $deadline)
if ($status -ne "healthy") { throw "Postgres not healthy. Check: docker logs ms-postgres" }

Write-Host "==> Running migrations" -ForegroundColor Cyan
Set-Location "$root\apps\api"
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { throw "migrate deploy failed" }

Write-Host "==> Seeding database" -ForegroundColor Cyan
npx prisma db seed
if ($LASTEXITCODE -ne 0) { throw "seed failed" }

Set-Location $root
Write-Host ""
Write-Host "==> Setup complete!" -ForegroundColor Green
Write-Host "Start API:     cd apps\api && pnpm dev" -ForegroundColor Green
Write-Host "Start pricing: cd apps\pricing && python -m uvicorn app.main:app --port 8000" -ForegroundColor Green
Write-Host "Start web:     cd apps\web && pnpm dev" -ForegroundColor Green