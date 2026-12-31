# Downloads OpenStreetMap data for HITEC City / Madhapur and converts it to data/map.js
#
#   powershell -ExecutionPolicy Bypass -File tools\build-map.ps1
#   powershell -ExecutionPolicy Bypass -File tools\build-map.ps1 -RawFile some\overpass.json   (skip the download)
#
# To drive somewhere else, change the bounding box below.
param(
  [double]$South = 17.430, [double]$West = 78.366,
  [double]$North = 17.462, [double]$East = 78.402,
  [string]$RawFile = '', [string]$Out = '', [switch]$Append   # -Append: writes an extra piece that is added to the map (tools/build-east.ps1)
)
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
$root = Split-Path $PSScriptRoot -Parent

if (-not $RawFile) {
  $bbox = [string]::Format($inv, '{0},{1},{2},{3}', $South, $West, $North, $East)
  $query = "[out:json][timeout:120][bbox:$bbox];(way[highway];way[building];relation[building];" +
    'way[natural=water];relation[natural=water];way[leisure~"park|garden|pitch"];' +
    'way[landuse~"grass|forest|recreation_ground"];way[natural~"wood|scrub"];way[railway];node[natural=tree];);out body geom;'
  $RawFile = Join-Path $env:TEMP 'osm-raw.json'
  Write-Host 'Downloading from Overpass...'
  Invoke-WebRequest -UseBasicParsing -Method Post -Uri 'https://overpass-api.de/api/interpreter' `
    -Body @{ data = $query } -UserAgent 'osm-driving-game/1.0' -OutFile $RawFile
}
$osm = [IO.File]::ReadAllText((Resolve-Path $RawFile), [Text.Encoding]::UTF8) | ConvertFrom-Json

# ---- projection: local metres around the bbox centre, x = east, z = south, stored as decimetre integers
$lat0 = ($South + $North) / 2; $lon0 = ($West + $East) / 2
$mLat = 110574.0; $mLon = 111320.0 * [Math]::Cos($lat0 * [Math]::PI / 180)
function Get-X($lon) { [int][Math]::Round(($lon - $lon0) * $mLon * 10) }
function Get-Z($lat) { [int][Math]::Round(($lat0 - $lat) * $mLat * 10) }
function Convert-Line($geom) {
  $o = New-Object System.Collections.Generic.List[int]
  $px = $null; $pz = $null
  foreach ($p in $geom) {
    if ($null -eq $p) { continue }
    $x = Get-X $p.lon; $z = Get-Z $p.lat
    if ($x -ne $px -or $z -ne $pz) { $o.Add($x); $o.Add($z); $px = $x; $pz = $z }
  }
  , $o
}
function ConvertTo-Str($s) {
  if (-not $s) { return '""' }
  '"' + ($s -replace '\\', '\\' -replace '"', '\"' -replace '[\x00-\x1f\u2028\u2029]', ' ' -replace '<', '\u003c') + '"'
}
function Get-Num($s) { if ("$s" -match '^\s*(\d+(\.\d+)?)') { [double]::Parse($Matches[1], $inv) } else { 0 } }

# Joins multipolygon member ways into closed rings.
function Join-Rings($members) {
  $open = New-Object System.Collections.ArrayList
  foreach ($m in $members) { $l = Convert-Line $m.geometry; if ($l.Count -ge 4) { [void]$open.Add($l) } }
  $rings = @()
  while ($open.Count) {
    $cur = $open[0]; $open.RemoveAt(0)
    while (-not ($cur[0] -eq $cur[$cur.Count - 2] -and $cur[1] -eq $cur[$cur.Count - 1])) {
      $ex = $cur[$cur.Count - 2]; $ez = $cur[$cur.Count - 1]; $hit = $false
      for ($i = 0; $i -lt $open.Count; $i++) {
        $o = $open[$i]; $n = $o.Count
        if ($o[0] -eq $ex -and $o[1] -eq $ez) { for ($k = 2; $k -lt $n; $k++) { $cur.Add($o[$k]) } $hit = $true }
        elseif ($o[$n - 2] -eq $ex -and $o[$n - 1] -eq $ez) { for ($k = $n - 4; $k -ge 0; $k -= 2) { $cur.Add($o[$k]); $cur.Add($o[$k + 1]) } $hit = $true }
        if ($hit) { $open.RemoveAt($i); break }
      }
      if (-not $hit) { break }
    }
    if ($cur.Count -ge 8) { $rings += , $cur }
  }
  , $rings
}
function Get-Rings($e) {   # -> @{ outer = rings; inner = rings }
  if ($e.type -eq 'way') {
    $l = Convert-Line $e.geometry
    if ($l.Count -lt 8) { return @{ outer = @(); inner = @() } }
    return @{ outer = @(, $l); inner = @() }
  }
  $mem = $e.members | Where-Object { $_.type -eq 'way' -and $_.geometry }
  @{ outer = (Join-Rings ($mem | Where-Object { $_.role -ne 'inner' })); inner = (Join-Rings ($mem | Where-Object { $_.role -eq 'inner' })) }
}

$drop = 'construction', 'proposed', 'steps', 'corridor', 'elevator', 'platform', 'raceway'
$roads = New-Object System.Collections.Generic.List[string]
$blds = New-Object System.Collections.Generic.List[string]
$areas = New-Object System.Collections.Generic.List[string]
$rails = New-Object System.Collections.Generic.List[string]
$trees = New-Object System.Collections.Generic.List[int]

foreach ($e in $osm.elements) {
  $t = $e.tags
  if (-not $t) { continue }
  if ($e.type -eq 'node') {
    if ($t.natural -eq 'tree') { $trees.Add((Get-X $e.lon)); $trees.Add((Get-Z $e.lat)) }
    continue
  }
  if ($t.building -and $t.building -ne 'no') {
    $h = [int]((Get-Num $t.height) * 10); $lv = [int](Get-Num $t.'building:levels')
    $r = Get-Rings $e
    foreach ($o in $r.outer) {
      $holes = if ($r.outer.Count -eq 1) { ($r.inner | ForEach-Object { ',[' + ($_ -join ',') + ']' }) -join '' } else { '' }
      $blds.Add("[$h,$lv,$(ConvertTo-Str $t.building),$(ConvertTo-Str $t.name),[$($o -join ',')]$holes]")
    }
  }
  elseif ($t.highway) {
    if ($drop -contains $t.highway -or $t.area -eq 'yes') { continue }
    $l = Convert-Line $e.geometry
    if ($l.Count -lt 4) { continue }
    $one = if ($t.oneway -eq 'yes' -or $t.oneway -eq '1' -or $t.junction -eq 'roundabout') { 1 } elseif ($t.oneway -eq '-1') { -1 } else { 0 }
    $br = if ($t.bridge -and $t.bridge -ne 'no') { [Math]::Max(1, [int](Get-Num $t.layer)) } else { 0 }
    if ($br -and $t.name -match 'Level 2') { $br = 2 }   # both Bio-Diversity flyovers are tagged layer=1
    $tn = if ($t.tunnel -and $t.tunnel -ne 'no') { 1 } else { 0 }
    $roads.Add("[$(ConvertTo-Str $t.highway),$(ConvertTo-Str $t.name),$([int](Get-Num $t.lanes)),$one,$br,$tn,[$($l -join ',')]]")
  }
  elseif ($t.railway) {
    if ('subway', 'rail' -contains $t.railway) { $rails.Add("[$(ConvertTo-Str $t.railway),[$((Convert-Line $e.geometry) -join ',')]]") }
  }
  else {
    $kind = if ($t.natural -eq 'water') { 'water' } elseif ($t.natural -eq 'wood' -or $t.landuse -eq 'forest') { 'wood' } `
      elseif ($t.natural -eq 'scrub') { 'scrub' } elseif ($t.leisure -eq 'pitch') { 'pitch' } else { 'grass' }
    $r = Get-Rings $e
    foreach ($o in $r.outer) {
      $holes = if ($r.outer.Count -eq 1) { ($r.inner | ForEach-Object { ',[' + ($_ -join ',') + ']' }) -join '' } else { '' }
      $areas.Add("[$(ConvertTo-Str $kind),$(ConvertTo-Str $t.name),[$($o -join ',')]$holes]")
    }
  }
}

$b = "[$(Get-X $West),$(Get-Z $North),$(Get-X $East),$(Get-Z $South)]"
$js = "// Map data (c) OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright`n" +
  "// Generated by tools/build-map.ps1. Coordinates are decimetres: x east, z south.`n" +
  "// roads: [highway,name,lanes,oneway,bridgeLevel,tunnel,xz]  buildings: [height,levels,type,name,ring,...holes]`n" +
  "window.MAP_DATA={`"date`":$(ConvertTo-Str $osm.osm3s.timestamp_osm_base),`"bounds`":$b,`n" +
  "`"roads`":[`n$($roads -join ",`n")],`n`"buildings`":[`n$($blds -join ",`n")],`n`"areas`":[`n$($areas -join ",`n")],`n" +
  "`"rails`":[`n$($rails -join ",`n")],`n`"trees`":[$($trees -join ',')]};`n"
New-Item -ItemType Directory -Force (Join-Path $root 'data') | Out-Null
if ($Append) { $js = $js.Replace('window.MAP_DATA={', '(function(){const E={').TrimEnd() + "`n(function(D){for(const k of ['roads','buildings','areas','rails'])for(const r of E[k])D[k].push(r);D.trees.push(...E.trees);if(window.HEIGHTS)for(const b of E.buildings)HEIGHTS.push([0,0]);D.core=D.bounds;D.bounds=[-19116,-17692,35600,26800];})(window.MAP_DATA);})();`n" }
$out = if ($Out) { $Out } else { Join-Path $root 'data\map.js' }
[IO.File]::WriteAllText($out, $js, (New-Object Text.UTF8Encoding $false))
Write-Host "roads $($roads.Count)  buildings $($blds.Count)  areas $($areas.Count)  rails $($rails.Count)  trees $($trees.Count / 2)"
Write-Host "wrote $out ($([Math]::Round((Get-Item $out).Length / 1MB, 2)) MB)"
