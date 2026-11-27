# MarketSphere one-command setup (Windows)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "==> Checking Docker" -ForegroundColor Cyan
try {
  docker info | Out-Null
} catch {
  Write-Host "Docker not running. Starting Docker Desktop..." -ForegroundColor Yellow
  Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe" -ErrorAction SilentlyContinue
  $deadline = (Get-Date).AddMinutes(3)
  do {
    Start-Sleep -Seconds 5
    try { docker info | Out-Null; $ok = $true } catch { $ok = $false }
  } while (-not $ok -and (Get-Date) -lt $deadline)
  if (-not $ok) { throw "Docker did not start. Open Docker Desktop manually, then re-run." }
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