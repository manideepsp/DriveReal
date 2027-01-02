# Fetches four CC0 skies from Poly Haven, turns each so that its sun stands in the first column, and writes them into data/sky.js.
# Needed only to change the skies; the game reads data/sky.js.
param([string]$cache="$env:TEMP\skies",[int]$width=4096)
$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; Add-Type -AssemblyName System.Drawing; Add-Type -Path "$PSScriptRoot\sky.cs" -ReferencedAssemblies System.Drawing; New-Item -ItemType Directory -Force $cache | Out-Null
$out=New-Object Text.StringBuilder; [void]$out.Append("// Made by tools/build-sky.ps1 from Poly Haven skies (CC0), see CREDITS.md. The upper half of each sky; the sun of the photo stands in the first column. Colour = (value ^ 2.2) * 4, where the mean of the whole sky is 1.`nwindow.SKY = {")
foreach($s in @(@('day','kloofendal_48d_partly_cloudy',80),@('low','kloppenheim_06',80),@('night','kloppenheim_02',84),@('rain','kloofendal_overcast',76))){
  $f="$cache\$($s[1])_4k.hdr"; if(-not (Test-Path $f)){ $c=New-Object Net.WebClient; $c.Headers['User-Agent']='osm-driving-game/1.0'; $c.DownloadFile("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/$($s[1])_puresky_4k.hdr","$f.part"); Move-Item "$f.part" $f }
  $k=[Sky]::Load($f); if($s[0] -eq 'night'){ $k.Flatten() }; $l=$k.Mean[0]*.2126+$k.Mean[1]*.7152+$k.Mean[2]*.0722; $j="$cache\$($s[0]).jpg"; $cut=$k.Save($j,$width,1/$l,4,0,$s[2]); $b=[IO.File]::ReadAllBytes($j)
  [void]$out.Append("`n  $($s[0]): 'data:image/jpeg;base64,"+[Convert]::ToBase64String($b)+"',"); "{0,-6} sun {1:n1} up, {2} KB, {3:p2} cut off, mean colour {4}" -f $s[0],$k.SunUp,[int]($b.Length/1KB),$cut,(($k.Mean|%{'{0:n2}' -f ($_/$l)}) -join ' ')
}
[void]$out.Append("`n};`n"); [IO.File]::WriteAllText("$PSScriptRoot\..\data\sky.js",$out.ToString(),(New-Object Text.UTF8Encoding $false)); "data/sky.js $([int]($out.Length/1KB)) KB"
