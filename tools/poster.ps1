# Экспорт HTML-постера (1280×720) в PNG через headless Edge.
#   powershell tools/poster.ps1 posters/launcher-pc.html
# Результат: samples/poster-<имя>.png. Шрифты грузятся из Google Fonts — нужен интернет.
param([Parameter(Mandatory)][string]$Html)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$src = (Resolve-Path (Join-Path $root $Html)).Path
$name = [IO.Path]::GetFileNameWithoutExtension($src)
$out = Join-Path $root "samples/poster-$name.png"
$tmp = Join-Path ([IO.Path]::GetTempPath()) "bw-poster-$name"
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
  Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Не найден Microsoft Edge' }

# Окно больше холста: у headless-вьюпорта бывают отступы; лишнее обрезаем ниже.
$url = 'file:///' + ($src -replace '\\', '/') + '#raw'
Start-Process -FilePath $edge -Wait -NoNewWindow -ArgumentList @(
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1340,1000', '--virtual-time-budget=8000', "--user-data-dir=$tmp", "--screenshot=$tmp.png", $url)

Add-Type -AssemblyName System.Drawing
$img = [Drawing.Image]::FromFile("$tmp.png")
$crop = New-Object Drawing.Bitmap 1280, 720
$g = [Drawing.Graphics]::FromImage($crop)
$g.DrawImage($img, (New-Object Drawing.Rectangle 0, 0, 1280, 720), (New-Object Drawing.Rectangle 0, 0, 1280, 720), [Drawing.GraphicsUnit]::Pixel)
$crop.Save($out, [Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $crop.Dispose(); $img.Dispose()
Remove-Item "$tmp.png" -ErrorAction SilentlyContinue
"Готово: $out"
