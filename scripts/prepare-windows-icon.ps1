$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root 'public\pixel-thief-logo.jpg'
$outputDirectory = Join-Path $root 'build'
$outputPath = Join-Path $outputDirectory 'pixel-thief-icon.ico'

Add-Type -AssemblyName System.Drawing

[System.IO.Directory]::CreateDirectory($outputDirectory) | Out-Null
$source = [System.Drawing.Bitmap]::new($sourcePath)
$iconBitmap = [System.Drawing.Bitmap]::new(256, 256, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($iconBitmap)
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.DrawImage($source, 0, 0, 256, 256)

$handle = $iconBitmap.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($handle)
$stream = [System.IO.File]::Open($outputPath, [System.IO.FileMode]::Create)
$icon.Save($stream)
$stream.Dispose()
$icon.Dispose()
$graphics.Dispose()
$iconBitmap.Dispose()
$source.Dispose()

Write-Output "Prepared Windows icon from public/pixel-thief-logo.jpg"
