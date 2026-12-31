# Gives every building in data/map.js a height with a recorded source, and writes data/heights.js
#
#   powershell -ExecutionPolicy Bypass -File tools\build-heights.ps1 [-Cache folder]
#
# Sources, best first:
#   1 osm-height   height tag in OpenStreetMap (ODbL)
#   2 osm-levels   floor count in OpenStreetMap, turned into metres with an assumed floor height
#   3 obt-2023     Google Open Buildings 2.5D Temporal, 2023 (CC BY 4.0 / ODbL): a satellite estimate, accepted only if it passes every check below
#   4 obt-2022-low the 2022 and 2023 estimates disagree and everything else passes: the 2022 height is used, but only as LOW CONFIDENCE. It never counts as matched.
#   0 guessed      none of these; the game makes a height up
# Why 2022: on 25 such buildings with a mapped floor count, 2022 is off by 3.4 m on average, the game's guess by 5.5 m and 2023 by 6.4 m.
# GlobalBuildingAtlas heights are not used: they are CC BY-NC, which does not fit with ODbL map data.
# The added eastern piece: -Map data\map-east.js -Out data\heights-east.js -Cache another folder
param([string]$Cache = (Join-Path $env:TEMP 'obt-cache'), [string]$Map = 'data\map.js', [string]$Out = 'data\heights.js')
$ErrorActionPreference = 'Stop'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; [Net.ServicePointManager]::DefaultConnectionLimit = 8
$root = Split-Path $PSScriptRoot -Parent; New-Item -ItemType Directory -Force $Cache | Out-Null
if (-not ('HeightRaster' -as [type])) { Add-Type -TypeDefinition ([IO.File]::ReadAllText("$PSScriptRoot\heights.cs")) }

# ---- the checks a satellite height must pass
$MinCover = .5      # share of the footprint where the dataset sees a building
$MinArea = 48       # m2: three of the dataset's effective 4 m pixels
$MaxSpread = .4     # standard deviation inside the footprint / median height
$MinH = 2.5; $MaxH = 90   # the model levels off below 100 m, so tall towers need another source
$AgreeM = 3; $AgreeShare = .25   # 2022 and 2023 must agree within the larger of these

$lat0 = 17.446; $lon0 = 78.384; $mLat = 110574.0; $mLon = 111320.0 * [Math]::Cos($lat0 * [Math]::PI / 180)
$js = [IO.File]::ReadAllText("$root\$Map"); $i = $js.IndexOf('"buildings":['); $j = $js.IndexOf('"areas":[')
$b = foreach ($r in [regex]::Matches($js.Substring($i, $j - $i), '(?m)^\[(\d+),(\d+),"([^"]*)","((?:[^"\\]|\\.)*)",\[([-\d,]+)\]')) {
  $a = [int[]]$r.Groups[5].Value.Split(','); $u = New-Object double[] $a.Length
  for ($k = 0; $k -lt $a.Length; $k += 2) { $q = [HeightRaster]::Utm($lat0 - $a[$k + 1] / 10 / $mLat, $lon0 + $a[$k] / 10 / $mLon, 81); $u[$k] = $q[0]; $u[$k + 1] = $q[1] }
  [pscustomobject]@{ h = [int]$r.Groups[1].Value; lv = [int]$r.Groups[2].Value; type = $r.Groups[3].Value; name = $r.Groups[4].Value; ring = $u }
}
$x0 = 1e9; $x1 = 0; $y0 = 1e9; $y1 = 0; foreach ($q in $b) { for ($k = 0; $k -lt $q.ring.Length; $k += 2) { $x0 = [Math]::Min($x0, $q.ring[$k]); $x1 = [Math]::Max($x1, $q.ring[$k]); $y0 = [Math]::Min($y0, $q.ring[$k + 1]); $y1 = [Math]::Max($y1, $q.ring[$k + 1]) } }
$x0 -= 50; $y0 -= 50; $x1 += 50; $y1 += 50

$base = 'https://storage.googleapis.com/open-buildings-temporal-data/'; $ras = @{}
foreach ($year in 2023, 2022) {
  $bin = "$Cache\obt-$year.bin"
  if (-not (Test-Path $bin)) {
    $mf = "$Cache\manifest-$year.json"; if (-not (Test-Path $mf)) { (New-Object Net.WebClient).DownloadFile("${base}v1/manifests/3b_EPSG_32644_${year}_06_30.json", $mf) }
    $m = [IO.File]::ReadAllText($mf) | ConvertFrom-Json; $hr = New-Object HeightRaster($x0, $y0, $x1, $y1)
    foreach ($s in $m.tilesets.sources) { $t = $s.affineTransform; if ($t.translateX -lt $x1 -and ($t.translateX + .5 * $s.dimensions.width) -gt $x0 -and ($t.translateY - .5 * $s.dimensions.height) -lt $y1 -and $t.translateY -gt $y0) { $hr.Load(($m.uriPrefix + $s.uris[0]).Replace('gs://open-buildings-temporal-data/', $base), $t.translateX, $t.translateY) } }
    $hr.Save($bin); Write-Host "$year downloaded, $([int]($hr.Bytes / 1MB)) MB"
  }
  $ras[$year] = [HeightRaster]::Open($bin)
}

$n = @{}; $err = New-Object Collections.Generic.List[double]; $rows = foreach ($q in $b) {
  $s = $ras[2023].Measure($q.ring, 0, 0); $o = $ras[2022].Measure($q.ring, 0, 0); $h = $s[3]
  $why = if ($q.type -match '^(roof|train_station|construction)$') { 'type' } elseif ($s[0] -lt $MinArea) { 'small' } elseif ($s[1] -lt $MinCover) { 'cover' } elseif ($h -lt $MinH -or $h -gt $MaxH) { 'range' } elseif ($s[6] / $h -gt $MaxSpread) { 'spread' } `
    elseif ($o[1] -lt $MinCover -or [Math]::Abs($o[3] - $h) -gt [Math]::Max($AgreeM, $AgreeShare * $h)) { 'years' } else { '' }
  if ($q.lv -and -not $why) { $err.Add($h - $q.lv * 3.4) }
  $low = $why -eq 'years' -and $o[1] -ge $MinCover -and $o[3] -ge $MinH -and $o[3] -le $MaxH -and $o[6] / $o[3] -le $MaxSpread
  $src = if ($q.h) { 1 } elseif ($q.lv) { 2 } elseif (-not $why) { 3 } elseif ($low) { 4 } else { 0 }
  $key = if ($src) { "source $src" } else { "guessed: $why" }; $n[$key]++
  "[$(@($src, $(if ($src -eq 1) { $q.h } elseif ($src -eq 3) { [int]($h * 10) } elseif ($src -eq 4) { [int]($o[3] * 10) } else { 0 }), [int]($s[1] * 100), [int]($s[6] * 10)) -join ',')]"
}
$text = "// Building heights, in the order of $($Map.Replace('\','/')). Generated by tools/build-heights.ps1`n" +
  "// Contains Open Buildings 2.5D Temporal data (c) Google, CC BY 4.0, and OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0`n" +
  "// [source, height in dm, % of footprint seen as building, spread in dm]  source: 0 guessed, 1 OSM height, 2 OSM floors, 3 Open Buildings 2023, 4 Open Buildings 2022 (low confidence, not matched)`n" + $(if ($Map -eq 'data\map.js') { "window.HEIGHTS=[`n$($rows -join ",`n")`n];`n" } else { "(function(h){HEIGHTS.splice(HEIGHTS.length-h.length,h.length,...h);})([`n$($rows -join ",`n")`n]);`n" }) # an added piece replaces the empty rows its map file put at the end
[IO.File]::WriteAllText("$root\$Out", $text, (New-Object Text.UTF8Encoding $false))
$n.GetEnumerator() | Sort-Object Name | ForEach-Object { '{0,-18} {1,6}  {2:N1}%' -f $_.Name, $_.Value, (100 * $_.Value / $b.Count) }
$mt = ($n.GetEnumerator() | Where-Object { $_.Name -match 'source [123]' } | Measure-Object Value -Sum).Sum; "matched $mt of $($b.Count) = $([Math]::Round(100 * $mt / $b.Count, 1))%"
$abs = $err | ForEach-Object { [Math]::Abs($_) } | Sort-Object; "check against $($abs.Count) mapped floor counts (3.4 m a floor): median difference $([Math]::Round($abs[[int]($abs.Count / 2)], 1)) m, 80% within $([Math]::Round($abs[[int]($abs.Count * .8)], 1)) m"