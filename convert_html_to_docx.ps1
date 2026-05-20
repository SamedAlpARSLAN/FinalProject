param(
    [Parameter(Mandatory = $true)]
    [string]$InputPath,

    [Parameter(Mandatory = $true)]
    [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$inputFullPath = (Resolve-Path -LiteralPath $InputPath).Path
$outputFullPath = [System.IO.Path]::GetFullPath($OutputPath)
$outputDirectory = Split-Path -Parent $outputFullPath

if (-not (Test-Path -LiteralPath $outputDirectory)) {
    New-Item -ItemType Directory -Path $outputDirectory | Out-Null
}

$word = $null
$document = $null

try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0

    $document = $word.Documents.Open($inputFullPath)
    $document.SaveAs([ref]$outputFullPath, [ref]16)
    $document.Close()
    $document = $null

    $word.Quit()
    $word = $null

    Write-Output "Olusturuldu: $outputFullPath"
}
finally {
    if ($document -ne $null) {
        try { $document.Close() } catch {}
    }

    if ($word -ne $null) {
        try { $word.Quit() } catch {}
    }

    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
