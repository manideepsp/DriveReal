# Saves openly licensed Wikimedia Commons photos into reference/<landmark>/ and records source, author and licence.
#   powershell -ExecutionPolicy Bypass -File tools\fetch-reference.ps1 -Landmark cyber-towers -Json list.json -Match 'regex'
# list.json is a Commons API reply (action=query, prop=imageinfo, iiprop=extmetadata|size|url, iiurlwidth=1280).
param([string]$Landmark, [string]$Json, [string]$Match = '.', [int]$Max = 8)
$root = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $root "reference\$Landmark"; New-Item -ItemType Directory -Force $dir | Out-Null
$log = Join-Path $dir 'SOURCES.md'
if (-not (Test-Path $log)) { [IO.File]::WriteAllText($log, "# $Landmark reference photos`n`nAll from Wikimedia Commons, resized to 1280 px. Used only as modelling reference; the game does not load them.`n`n| File | Source | Author | Licence |`n|---|---|---|---|`n") }
$clean = { param($s) (([Net.WebUtility]::HtmlDecode(($s -replace '<[^>]+>', ''))) -replace '[\r\n|]+', ' ').Trim() }
$pages = ([IO.File]::ReadAllText($Json) | ConvertFrom-Json).query.pages.PSObject.Properties | ForEach-Object { $_.Value } | Where-Object { $_.title -match $Match } | Select-Object -First $Max
foreach ($p in $pages) {
  $i = $p.imageinfo[0]; $m = $i.extmetadata; $lic = "$($m.LicenseShortName.value)"
  if ($lic -notmatch '^(CC0|CC BY|Public domain)') { "skip (licence '$lic') $($p.title)"; continue }
  $name = ($p.title.Substring(5) -replace '[^A-Za-z0-9.]+', '-' -replace '-+\.', '.').Trim('-').ToLower(); $file = Join-Path $dir $name
  if (Test-Path $file) { continue }
  $u = if ($i.thumburl) { $i.thumburl } else { $i.url }
  $code = curl.exe -sSL -A 'osm-driving-game/1.0' --max-time 30 -o $file -w '%{http_code}' $u
  if ($code -ne '200') { "failed $code $name"; Remove-Item $file -ErrorAction SilentlyContinue; Start-Sleep 5; continue }
  [IO.File]::AppendAllText($log, "| $name | $($i.descriptionurl) | $(& $clean $m.Artist.value) | $(if ($m.LicenseUrl.value) { "[$lic]($($m.LicenseUrl.value))" } else { $lic }) |`n")
  "saved $Landmark/$name"; Start-Sleep -Milliseconds 1200
}