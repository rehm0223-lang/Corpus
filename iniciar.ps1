# Arranca la demo completa en http://localhost:8000
# Uso:  powershell -ExecutionPolicy Bypass -File .\iniciar.ps1   (añade -Compilar para recompilar la web)
param([switch]$Compilar)

$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
$back = Join-Path $raiz 'backend'
$front = Join-Path $raiz 'frontend'
$py = Join-Path $back '.venv\Scripts\python.exe'

if (Get-Command node -ErrorAction SilentlyContinue) {
    node (Join-Path $raiz 'scripts\instalar_hooks.mjs') | Out-Null
    node (Join-Path $raiz 'scripts\actualizar_readme.mjs') | Out-Null
}

if (-not (Test-Path $py)) {
    Write-Host 'Creando entorno de Python...' -ForegroundColor Cyan
    $base = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
    if (-not (Test-Path $base)) { $base = 'python' }
    & $base -m venv (Join-Path $back '.venv')
    & $py -m pip install -q -r (Join-Path $back 'requirements.txt')
}

if ($Compilar -or -not (Test-Path (Join-Path $front 'dist\index.html'))) {
    Write-Host 'Compilando la web...' -ForegroundColor Cyan
    Push-Location $front
    if (-not (Test-Path 'node_modules')) { npm install }
    npm run build
    Pop-Location
}

Write-Host 'Organismo en marcha: http://localhost:8000' -ForegroundColor Green
Start-Process 'http://localhost:8000'
& $py -m uvicorn main:app --app-dir $back --port 8000
