# Genera la narración en WAV (una pista por escena) con la voz de Windows en español.
# Uso: powershell -ExecutionPolicy Bypass -File video\voz.ps1 [-NombreVoz Pablo|Laura]
param([string]$NombreVoz = 'Pablo')
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$salida = Join-Path $dir 'audio'
New-Item -ItemType Directory -Force $salida | Out-Null
$guion = Get-Content (Join-Path $dir 'guion.json') -Raw -Encoding utf8 | ConvertFrom-Json

# Voz neural/OneCore (Laura) si está disponible; si no, Helena (SAPI).
$usarWinRT = $false
try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media, ContentType = WindowsRuntime]
    $null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
    $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
    function Esperar($op, [Type]$tipo) { $t = $asTask.MakeGenericMethod($tipo).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
    $sint = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
    $voz = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -eq 'es-ES' -and $_.DisplayName -match $NombreVoz } | Select-Object -First 1
    if (-not $voz) { $voz = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'es-*' } | Select-Object -First 1 }
    if ($voz) { $sint.Voice = $voz; $sint.Options.SpeakingRate = 1.0; $usarWinRT = $true; Write-Host "Voz: $($voz.DisplayName)" }
} catch { Write-Host "WinRT no disponible: $_" }

if (-not $usarWinRT) {
    Add-Type -AssemblyName System.Speech
    $sapi = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $sapi.SelectVoice('Microsoft Helena Desktop')
    $sapi.Rate = 0
    Write-Host 'Voz: Helena (SAPI)'
}

foreach ($e in $guion) {
    $archivo = Join-Path $salida "$($e.escena).wav"
    if ($usarWinRT) {
        $stream = Esperar ($sint.SynthesizeTextToStreamAsync($e.texto)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
        $lector = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
        $n = [uint32]$stream.Size
        Esperar ($lector.LoadAsync($n)) ([uint32]) | Out-Null
        $bytes = New-Object byte[] $n
        $lector.ReadBytes($bytes)
        [IO.File]::WriteAllBytes($archivo, $bytes)
    } else {
        $sapi.SetOutputToWaveFile($archivo)
        $sapi.Speak($e.texto)
        $sapi.SetOutputToNull()
    }
    Write-Host "  $($e.escena).wav"
}

