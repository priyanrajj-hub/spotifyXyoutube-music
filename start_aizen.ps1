Write-Host "Starting AIZEN / LoRa Player (FastAPI Backend + Vite Frontend)..." -ForegroundColor Cyan
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root'; npm run dev -- --port 5173 --host localhost"
Write-Host "Open http://localhost:5173 in your browser." -ForegroundColor Green
