param(
  [Parameter(Mandatory = $true)][string]$InputPath,
  [Parameter(Mandatory = $true)][string]$OutputDir
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$zip = [System.IO.Compression.ZipFile]::OpenRead($InputPath)
try {
  foreach ($entry in $zip.Entries) {
    if ($entry.FullName -eq 'word/document.xml' -or
        $entry.FullName -eq 'word/comments.xml' -or
        $entry.FullName -eq 'word/footnotes.xml' -or
        $entry.FullName -eq 'word/endnotes.xml' -or
        $entry.FullName -like 'word/media/*') {
      $target = Join-Path $OutputDir ($entry.FullName -replace '/', '\')
      $parent = Split-Path -Parent $target
      New-Item -ItemType Directory -Force -Path $parent | Out-Null
      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)
    }
  }
} finally {
  $zip.Dispose()
}

$xmlPath = Join-Path $OutputDir 'word\document.xml'
$xml = New-Object System.Xml.XmlDocument
$xml.PreserveWhitespace = $true
$xml.Load($xmlPath)
$ns = New-Object System.Xml.XmlNamespaceManager($xml.NameTable)
$ns.AddNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main')

$lines = New-Object System.Collections.Generic.List[string]
foreach ($node in $xml.SelectNodes('//w:body/*', $ns)) {
  if ($node.LocalName -eq 'p') {
    $text = (($node.SelectNodes('.//w:t', $ns) | ForEach-Object { $_.'#text' }) -join '')
    if ($text.Trim()) { $lines.Add($text) }
  } elseif ($node.LocalName -eq 'tbl') {
    $lines.Add('--- TABLE ---')
    foreach ($row in $node.SelectNodes('./w:tr', $ns)) {
      $cells = foreach ($cell in $row.SelectNodes('./w:tc', $ns)) {
        (($cell.SelectNodes('.//w:t', $ns) | ForEach-Object { $_.'#text' }) -join '').Trim()
      }
      $lines.Add(($cells -join ' | '))
    }
    $lines.Add('--- END TABLE ---')
  }
}

$textPath = Join-Path $OutputDir 'document.txt'
[System.IO.File]::WriteAllLines($textPath, $lines, [System.Text.UTF8Encoding]::new($false))
Write-Output $textPath
