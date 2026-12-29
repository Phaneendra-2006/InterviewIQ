$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path .env)) {
 function New-IQSecret {
  $bytes = New-Object byte[] 40
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $rng.Dispose()
  return [Convert]::ToBase64String($bytes)
 }
 @("POSTGRES_PASSWORD=$(New-IQSecret)", "JWT_SECRET=$(New-IQSecret)", "AI_API_KEY=") | Set-Content -Encoding ascii .env
}
docker compose up -d --build --wait
if ($LASTEXITCODE -ne 0) { throw "Check Docker Desktop and docker compose logs" }
Write-Host 'Open http://localhost:8090 (default port)'
