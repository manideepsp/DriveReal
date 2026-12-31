# Opens the game in a hidden Edge window on the GTX 1650, runs one JavaScript file in it and prints the result.
# Several checks belong in one file: loading the city is the slow part. -profile lists the functions that cost the most.
param([string]$js,[string]$tag='test',[string]$out=$env:TEMP,[string]$dir=(Resolve-Path "$PSScriptRoot\..\.."),[int]$port=9351,[int]$wait=300,[switch]$profile,[switch]$noshot,[string]$size='1920,1080',[string]$query='',[string]$base='',[string]$pre='')
$url='file:///'+($dir -replace '\\','/')+'/index.html'; if($base){ $url=$base+'index.html' }; $url+=$query
$a=@('--headless=new','--no-first-run',"--user-data-dir=$out\edge-$tag","--remote-debugging-port=$port","--window-size=$size",'--force-device-scale-factor=1','--force_high_performance_gpu','--disable-gpu-vsync','--disable-frame-rate-limit','--enable-precise-memory-info','--js-flags=--expose-gc')
$p=Start-Process 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -PassThru -ArgumentList ($a+$url)
try {
  $t=$null; for($i=0;$i -lt 60 -and -not $t;$i++){ Start-Sleep -Milliseconds 250; try{ $t=(Invoke-RestMethod "http://127.0.0.1:$port/json" -TimeoutSec 2) | ? {$_.type -eq 'page' -and $_.url -like '*index.html*'} | select -First 1 }catch{} }
  $ws=New-Object Net.WebSockets.ClientWebSocket; $ws.ConnectAsync($t.webSocketDebuggerUrl,[Threading.CancellationToken]::None).Wait(5000) | Out-Null; $script:id=0; $script:errs=@()
  function Send-Cdp($m,$prm,[switch]$raw){ $script:id++; $b=[Text.Encoding]::UTF8.GetBytes((@{id=$script:id;method=$m;params=$prm}|ConvertTo-Json -Depth 6 -Compress)); $ws.SendAsync([ArraySegment[byte]]$b,'Text',$true,[Threading.CancellationToken]::None).Wait(); $buf=New-Object byte[] 262144
    while($true){ $ms=New-Object IO.MemoryStream; do{ $k=$ws.ReceiveAsync([ArraySegment[byte]]$buf,[Threading.CancellationToken]::None); if(-not $k.Wait($wait*1000)){throw 'cdp timeout'}; $ms.Write($buf,0,$k.Result.Count) }until($k.Result.EndOfMessage); $txt=[Text.Encoding]::UTF8.GetString($ms.ToArray()); if($raw -and $txt.StartsWith('{"id":'+$script:id+',')){return $txt}; $r=$txt|ConvertFrom-Json; if($r.method -eq 'Runtime.exceptionThrown' -or ($r.method -eq 'Runtime.consoleAPICalled' -and $r.params.type -match 'error|warning')){$script:errs+=$txt.Substring(0,[Math]::Min(700,$txt.Length))}; if($r.id -eq $script:id){return $r.result} } }
  function Invoke-Js($e){ $q=Send-Cdp 'Runtime.evaluate' @{expression=$e;returnByValue=$true;awaitPromise=$true}; if($q.exceptionDetails){'EXC '+($q.exceptionDetails|ConvertTo-Json -Depth 5 -Compress)}else{$q.result.value} }
  Send-Cdp 'Runtime.enable' @{} | Out-Null; for($i=0;$i -lt 200 -and -not (Invoke-Js '!!window.Game');$i++){ Start-Sleep -Milliseconds 300 }
  "[$tag] " + (Invoke-Js "(()=>{const g=Game.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)+' | '+innerWidth+'x'+innerHeight+' | build ms '+World.stats.ms})()")
  Invoke-Js ([IO.File]::ReadAllText("$PSScriptRoot\lib.js",[Text.Encoding]::UTF8)) | Out-Null
  if($profile){ Send-Cdp 'Profiler.enable' @{} | Out-Null; Send-Cdp 'Profiler.setSamplingInterval' @{interval=1000} | Out-Null; Send-Cdp 'Profiler.start' @{} | Out-Null }
  if($pre){ Invoke-Js "$pre;0" | Out-Null }
  Invoke-Js ([IO.File]::ReadAllText($js,[Text.Encoding]::UTF8))
  if($profile){ $x=Send-Cdp 'Profiler.stop' @{} -raw; $h=@{}; $tot=0; foreach($m in [regex]::Matches($x,'"functionName":"([^"]*)"[^}]*?"lineNumber":(-?\d+)[^}]*\},"hitCount":(\d+)')){ $n=[int]$m.Groups[3].Value; $h[$m.Groups[1].Value+':'+([int]$m.Groups[2].Value+1)]+=$n; $tot+=$n }; 'PROFILE '+(($h.GetEnumerator()|sort Value -Descending|select -First 16|%{ $_.Key+' '+[math]::Round(100*$_.Value/$tot,1)+'%' }) -join ', ') }
  if(-not $noshot){ $png=(Send-Cdp 'Page.captureScreenshot' @{format='png'}).data; [IO.File]::WriteAllBytes("$out\$tag.png",[Convert]::FromBase64String($png)) }
  "errors: $($script:errs.Count)"; $script:errs | select -First 3
} finally { taskkill /PID $p.Id /T /F | Out-Null }