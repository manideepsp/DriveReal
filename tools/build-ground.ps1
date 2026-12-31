# Downloads open elevation tiles and writes data/ground.js: the height of the ground on a 20 m grid, smoothed.
#   powershell -ExecutionPolicy Bypass -File tools\build-ground.ps1 [-Tiles folder]
# Source: Terrain Tiles on AWS, https://registry.opendata.aws/terrain-tiles/ (here SRTM, courtesy of the U.S. Geological Survey).
# The measurements also see roofs and tree tops, so small bumps are smoothed away. The projection must match tools/build-map.ps1.
param([string]$Tiles="$env:TEMP\ground-tiles")
$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; $root=Split-Path $PSScriptRoot -Parent; [Net.ServicePointManager]::SecurityProtocol='Tls12'; New-Item -ItemType Directory -Force $Tiles | Out-Null
for($i=11758;$i -le 11761;$i++){ for($j=7384;$j -le 7387;$j++){ $f="$Tiles\t-14-$i-$j.png"; if(-not(Test-Path $f)){ Invoke-WebRequest -UseBasicParsing "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/$i/$j.png" -OutFile $f } } }
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;using System.Drawing;using System.IO;
public static class Ground{
 const int I0=11758,J0=7384,K=4; static double[,] a=new double[K*256,K*256];
 static double At(double lat,double lon){ double n=Math.Pow(2,14)*256,x=(lon+180)/360*n-.5-I0*256.0,r=lat*Math.PI/180,y=(1-Math.Log(Math.Tan(r)+1/Math.Cos(r))/Math.PI)/2*n-.5-J0*256.0; int i=(int)x,j=(int)y; double u=x-i,v=y-j; return (a[i,j]*(1-u)+a[i+1,j]*u)*(1-v)+(a[i,j+1]*(1-u)+a[i+1,j+1]*u)*v; }
 public static string Make(string dir,int x0,int z0,int nx,int nz,int q,double sigma){
  for(int i=0;i<K;i++)for(int j=0;j<K;j++)using(var b=new Bitmap(Path.Combine(dir,"t-14-"+(I0+i)+"-"+(J0+j)+".png")))for(int x=0;x<256;x++)for(int y=0;y<256;y++){ var c=b.GetPixel(x,y); a[i*256+x,j*256+y]=c.R*256.0+c.G+c.B/256.0-32768; }
  { var m=new double[K*256,K*256]; int R=4; var l=new double[81]; for(int x=0;x<K*256;x++)for(int y=0;y<K*256;y++){ int n=0; for(int u=-R;u<=R;u++)for(int v=-R;v<=R;v++)l[n++]=a[Math.Max(0,Math.Min(K*256-1,x+u)),Math.Max(0,Math.Min(K*256-1,y+v))]; Array.Sort(l); m[x,y]=l[36]; } a=m; } // takes out towers and single buildings
  double la0=17.446,lo0=78.384,mx=111320.0*Math.Cos(la0*Math.PI/180); int p=(int)Math.Ceiling(sigma*3/q); var h=new double[nx+2*p,nz+2*p];
  for(int i=0;i<nx+2*p;i++)for(int j=0;j<nz+2*p;j++)h[i,j]=At(la0-(z0+(j-p)*q)/110574.0,lo0+(x0+(i-p)*q)/mx);
  var w=new double[2*p+1];double s=0;for(int k=-p;k<=p;k++)s+=w[k+p]=Math.Exp(-k*k*(double)q*q/(2*sigma*sigma)); var t=new double[nx,nz+2*p]; for(int i=0;i<nx;i++)for(int j=0;j<nz+2*p;j++)for(int k=0;k<=2*p;k++)t[i,j]+=h[i+k,j]*w[k]/s;
  var o=new byte[nx*nz*2];double lo=1e9,hi=0,st=0; var f=new double[nx,nz]; for(int i=0;i<nx;i++)for(int j=0;j<nz;j++){ for(int k=0;k<=2*p;k++)f[i,j]+=t[i,j+k]*w[k]/s; lo=Math.Min(lo,f[i,j]);hi=Math.Max(hi,f[i,j]); }
  for(int j=0;j<nz;j++)for(int i=0;i<nx;i++){ if(i>0)st=Math.Max(st,Math.Abs(f[i,j]-f[i-1,j])/q); int v=(int)Math.Round((f[i,j]-500)*100); o[(j*nx+i)*2]=(byte)v;o[(j*nx+i)*2+1]=(byte)(v>>8); }
  Console.WriteLine("lowest {0:0.0} highest {1:0.0} steepest {2:0.0}%",lo,hi,st*100); return Convert.ToBase64String(o); } }
"@
$x0=-2400;$z0=-2200;$nx=325;$nz=265;$q=20; $d=[Ground]::Make($Tiles,$x0,$z0,$nx,$nz,$q,38)
$js="// Height of the ground in centimetres above 500 m, on a $q m grid. Terrain Tiles on AWS: SRTM, courtesy of the U.S. Geological Survey. Made by tools/build-ground.ps1.`nwindow.GROUND={x0:$x0,z0:$z0,nx:$nx,nz:$nz,q:$q,data:'$d'};`n"
[IO.File]::WriteAllText("$root\data\ground.js",$js,(New-Object Text.UTF8Encoding $false)); "ground.js $([int]($js.Length/1KB)) KB"