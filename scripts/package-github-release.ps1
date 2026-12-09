param(
  [string]$Version
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$releaseDir = Join-Path $root 'release'

function Get-Sha256 {
  param([System.IO.FileInfo]$File)

  $algorithm = [System.Security.Cryptography.SHA256]::Create()
  $stream = [System.IO.File]::OpenRead($File.FullName)
  try {
    $bytes = $algorithm.ComputeHash($stream)
    return ($bytes | ForEach-Object { $_.ToString('x2') }) -join ''
  } finally {
    $stream.Dispose()
    $algorithm.Dispose()
  }
}

if ([string]::IsNullOrWhiteSpace($Version)) {
  $package = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
  $Version = $package.version
}

if ([string]::IsNullOrWhiteSpace($Version)) {
  throw 'A release version is required.'
}

$exes = @(Get-ChildItem $releaseDir -File -Filter "PixelThief-$Version-Windows-x64.exe")
if ($exes.Count -ne 1) {
  throw "Expected one portable EXE for version $Version in $releaseDir."
}

$saveDir = Join-Path $releaseDir 'saves'
$saveReadme = Join-Path $saveDir 'README.txt'
if (!(Test-Path $saveReadme -PathType Leaf)) {
  throw "The portable save folder is incomplete: $saveReadme"
}

$artifactName = "PixelThief-$Version-Windows-x64"
$stagingRoot = Join-Path $root "build\github-release\$artifactName"
$archivePath = Join-Path $releaseDir "$artifactName.zip"
$checksumPath = Join-Path $releaseDir 'SHA256SUMS.txt'

Remove-Item $stagingRoot -Recurse -Force -ErrorAction SilentlyContinue
New-Item $stagingRoot -ItemType Directory -Force | Out-Null
Copy-Item $exes[0].FullName (Join-Path $stagingRoot $exes[0].Name)
Copy-Item $saveDir (Join-Path $stagingRoot 'saves') -Recurse

Remove-Item $archivePath -Force -ErrorAction SilentlyContinue
Compress-Archive -Path (Join-Path $stagingRoot '*') -DestinationPath $archivePath -CompressionLevel Optimal

$files = @($exes[0], (Get-Item $archivePath))
$checksumLines = foreach ($file in $files) {
  $hash = Get-Sha256 $file
  "$hash  $($file.Name)"
}
$checksumLines | Set-Content $checksumPath -Encoding ascii

Write-Output "Packaged GitHub release assets:"
$files | Select-Object -ExpandProperty FullName
Write-Output $checksumPath
