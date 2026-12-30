// The 12 driving tests from stage 1. Traffic is off, so results compare with the earlier runs; traffic.js tests driving among vehicles.
(()=>{const all={};let out={};
const drive=(sec,k)=>{Object.assign(Game.inp,{up:false,down:false,left:false,right:false,hand:false},k);Game.advance(sec);};
const at=(x,z,yaw)=>{Game.car.x=x;Game.car.z=z;Game.car.yaw=yaw||0;Game.car.toRoad(x,z,1);Game.snap();};
const onBridge=(name,f)=>{const r=World.roads.filter(r=>r.bridge&&r.name===name).sort((a,b)=>b.pts.length-a.pts.length)[0];const i=Math.floor(r.pts.length*f),p=r.pts[i],q=r.pts[i+1];Game.car.place(p[0],p[1],q[0]-p[0],q[1]-p[1]);Game.car.y=r.h[i];Game.car.deck=true;Game.snap();return r;};
const S={
 logic(){
  out.stats=World.stats; const c=Game.car; out.start=[c.x,c.z,c.yaw,c.road&&c.road.name];
  drive(0.02,{});const x0=c.x,z0=c.z;drive(3,{up:true});out.up3s={kmh:c.speed*3.6,dist:Math.hypot(c.x-x0,c.z-z0)};
  const y0=c.yaw;drive(.5,{up:true,left:true});out.leftYaw=c.yaw-y0;drive(3,{down:true});out.brake=c.speed*3.6;drive(2,{down:true});out.rev=c.speed*3.6;
 },
 jump(){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}));const b=document.getElementById('big'),q=b.getBoundingClientRect(),B=World.bounds;b.dispatchEvent(new MouseEvent('click',{clientX:q.left+(672-B.x0)/(B.x1-B.x0)*q.width,clientY:q.top+(-386-B.z0)/(B.z1-B.z0)*q.height}));Game.draw(.2);out.jump=[Game.car.x|0,Game.car.z|0,document.getElementById('mapwrap').hidden]},
 clear(){const c=Game.car;
  // bridges: ends stats & clearance over ground roads
  const comps={};for(const r of World.roads)if(r.bridge){const k=r.name||r.type;(comps[k]=comps[k]||[]).push(Math.max(...r.h).toFixed(1)+'/'+r.pts.length)}out.bridges=comps;
  const low=[];for(const r of World.roads)if(r.bridge)for(let i=1;i<r.pts.length;i++){const a={ax:r.pts[i-1][0],az:r.pts[i-1][1],bx:r.pts[i][0],bz:r.pts[i][1]};for(const g of World.roads)if(g.drive&&!g.bridge)for(let j=1;j<g.pts.length;j++){const b={ax:g.pts[j-1][0],az:g.pts[j-1][1],bx:g.pts[j][0],bz:g.pts[j][1]};if(Math.min(a.ax,a.bx)>Math.max(b.ax,b.bx)||Math.max(a.ax,a.bx)<Math.min(b.ax,b.bx)||Math.min(a.az,a.bz)>Math.max(b.az,b.bz)||Math.max(a.az,a.bz)<Math.min(b.az,b.bz))continue;const t=World.util.cross(a,b);if(t>=0){const h=r.h[i-1]+(r.h[i]-r.h[i-1])*t;if(h>.05&&h<4)low.push([r.name||r.type,h.toFixed(1),g.type,g.name,Math.round(a.ax),Math.round(a.az)].join('|'))}}}out.low=low;
 },
 flyA(){const c=Game.car;
  // drive along each flyover by steering to follow it
  out.fly={};for(const n of ['HITEC City Flyover','Durgam Cheruvu Bridge','Shilpa Layout Flyover','Mindspace Junction Flyover','Bio-Diversity Park Level 2 Flyover','Kothaguda-Kondapur Flyover','Gachibowli Flyover']){const r=World.roads.filter(r=>r.bridge&&r.name===n).sort((a,b)=>b.pts.length-a.pts.length)[0];if(!r){out.fly[n]='none';continue}
   c.place(r.pts[0][0],r.pts[0][1],r.pts[1][0]-r.pts[0][0],r.pts[1][1]-r.pts[0][1]);c.y=r.h[0];c.deck=true;let i=1,mx=0,mn=99,mxErr=0,t=0;
   while(i<r.pts.length-1&&t<230){while(i<r.pts.length-1&&Math.hypot(r.pts[i][0]-c.x,r.pts[i][1]-c.z)<9)i++;const w=Math.atan2(-(r.pts[i][0]-c.x),-(r.pts[i][1]-c.z));let d=w-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));drive(1/30,{up:c.speed<14,left:d>.03,right:d<-.03});t+=1/30;mx=Math.max(mx,c.y);mxErr=Math.max(mxErr,Math.abs(c.y-r.h[Math.max(0,i-1)]))}
   out.fly[n]={done:i>=r.pts.length-1,maxY:+mx.toFixed(1),maxErr:+mxErr.toFixed(1),hEnd:+r.h[r.h.length-1].toFixed(1),t:+t.toFixed(0),pos:[c.x|0,c.y.toFixed(1),c.z|0],i,n:r.pts.length,target:r.pts[i].map(Math.round),v:c.speed.toFixed(1),solids:World.solidAt(c.x,c.z).filter(s=>World.nearest(s,c.x,c.z).d<3).map(s=>s.kind+s.top)}}
 },
 para(){const c=Game.car;
  // parapet: full lock off a bridge
  onBridge('Durgam Cheruvu Bridge',.5);const yb=c.y;let mny=99;for(let i=0;i<120;i++){drive(.05,{up:true,right:i%40<25});mny=Math.min(mny,c.y)}out.parapet={yb,mny};
 },
 fuzz(){const c=Game.car;
  // fuzz: random driving, look for NaN / ending inside a solid building
  let bad=0,nan=0,stuck=0,maxStep=0;let sd=1;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const P=performance.now();
  for(let k=0;k<60;k++){at((R()-.5)*3400,(R()-.5)*3200,R()*6);const sx=c.x,sz=c.z;for(let i=0;i<40;i++){const px=c.x,pz=c.z;drive(.25,{up:R()<.85,down:R()<.1,left:R()<.3,right:R()<.3,hand:R()<.05});maxStep=Math.max(maxStep,Math.hypot(c.x-px,c.z-pz));}
   if(!isFinite(c.x+c.y+c.z+c.yaw))nan++;if(Math.hypot(c.x-sx,c.z-sz)<5)stuck++;for(const b of World.buildings)if(!b.skip&&b.solid&&c.y<b.h&&World.util.inPoly(b.o,c.x,c.z)){bad++;(out.badAt=out.badAt||[]).push([c.x|0,c.z|0,b.type,b.A|0])}}
  out.fuzz={nan,bad,stuck,maxStep,physMsPerSimSec:(performance.now()-P)/600};
 },
 block(){
  // spawn anywhere: are roads blocked by buildings at centreline?
  let blk=0,tot=0;for(const r of World.roads)if(r.rank>=2&&!r.bridge&&!r.tunnel)for(const p of r.pts){tot++;if(World.buildings.some(b=>!b.skip&&b.solid&&Math.abs(b.cx-p[0])<150&&Math.abs(b.cz-p[1])<150&&World.util.inPoly(b.o,p[0],p[1])))blk++}out.centreBlocked=[blk,tot];
 },
 keys(){const c=Game.car;out.keys=[];for(let k=1;k<=Landmarks.length;k++){dispatchEvent(new KeyboardEvent('keydown',{code:k>9?'KeyL':'Digit'+k}));Game.advance(.05);const x=c.x,z=c.z,near=World.solidAt(x,z).filter(s=>c.y<s.top&&c.y+1.4>s.base).map(s=>World.nearest(s,x,z).d-(s.r||0)).sort((a,b)=>a-b)[0];const srf=World.surface(x,z,c.y);Game.draw(.3);const nm=document.getElementById('road').textContent+' / '+document.getElementById('near').textContent;drive(2,{up:true});out.keys.push([Landmarks[k-1].name,x|0,z|0,'y'+c.y.toFixed(1),'road '+!!srf.road,'clear '+(near===undefined?'>':near.toFixed(1)),'moved '+Math.hypot(c.x-x,c.z-z).toFixed(1),nm].join(' | '))}drive(1,{})},
 lanes(){const seen=new Map();for(const r of World.roads)if(r.drive&&!r.bridge&&!r.tunnel)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],seg={ax:a[0],az:a[1],bx:b[0],bz:b[1]},L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=0;d<=L;d+=2){const x=a[0]+(b[0]-a[0])*d/(L||1),z=a[1]+(b[1]-a[1])*d/(L||1);for(const s of World.solidAt(x,z)){if(s.base>1.3||s.kind==='water')continue;const q=World.nearest(s,x,z).d-(s.r||0)-r.hw;if(q<-.05){const k=s;const o=seen.get(k);if(!o||q<o[0])seen.set(k,[q,s.kind,r.rank,x|0,z|0,r.name])}}}}
  const by={};for(const v of seen.values()){const k=v[1]+'/rank'+v[2];(by[k]=by[k]||[0,0,null]);by[k][0]++;if(v[0]<by[k][1]){by[k][1]=+v[0].toFixed(2);by[k][2]=v.slice(3)}}out.lanes=by},
 hits(){const c=Game.car;const ram=(n,x,z,tx,tz,sec=4)=>{c.place(x,z,tx-x,tz-z);let m=0;for(let i=0;i<sec*20;i++){drive(.05,{up:true});m=Math.max(m,(c.x-x)*(tx-x)/Math.hypot(tx-x,tz-z)+(c.z-z)*(tz-z)/Math.hypot(tx-x,tz-z))}(out.hits=out.hits||{})[n]=['travel '+m.toFixed(1),'target '+Math.hypot(tx-x,tz-z).toFixed(1)].join(' ')};
  ram('gate passes',-492,-762.8,-530,-762.8,5);ram('gate pillar',-496,-768.5,-506,-768.5);ram('horse plinth',-492,-754.2,-503,-754.2);ram('gateway leg',-716,-45,-742,-37);ram('gateway centre passes',-715,-54.2,-800,-81.5,8);ram('gateway glass',-790,-20,-782,-42);ram('cyber towers wall',-306,-430,-306,-449);ram('mall south',240,1400,240,1375,4);ram('mall cylinder',213,1395,222,1380);
  const near=(l,k)=>{const q=l[k];const dx=Math.sin(q.r),dz=Math.cos(q.r);ram(k+(l===Street.items.bikes?' bike':' stall'),q.x+dx*7,q.z+dz*7,q.x,q.z,3)};for(const k of [5,400,1500])near(Street.items.stalls,k);for(const k of [10,2000,9000])near(Street.items.bikes,k);
  const pr=World.stats.cable;out.offline=[...performance.getEntriesByType('resource')].map(e=>e.name).filter(n=>/^https?:/.test(n))},
 metroRoad(){const c=Game.car;c.place(-26,-248,-46,-59);let far=0;const x=c.x,z=c.z;for(let i=0;i<20*16;i++){const w=Math.atan2(.63,.776);let d=w-c.yaw-(((c.x-x)*.776-(c.z-z)*.63)*-.02);d=Math.atan2(Math.sin(d),Math.cos(d));drive(.05,{up:c.speed<15,left:d>.03,right:d<-.03});far=Math.max(far,Math.hypot(c.x-x,c.z-z))}out.metroRoad={far,pos:[c.x|0,c.z|0]};out.ct=World.buildings.filter(b=>b.name==='Cyber Towers').map(b=>b.o.map(p=>{const dx=p[0]+306,dz=p[1]+495.6;return Math.round(Math.atan2(dz,dx)*57.3)+':'+Math.hypot(dx,dz).toFixed(0)}).join(' '))},
 piersIn(){const o=[];for(const r of World.roads)if(r.drive&&!r.bridge&&!r.tunnel&&true)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i];const seg={ax:a[0],az:a[1],bx:b[0],bz:b[1]},L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;for(let d=0;d<=L;d+=2){const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L;for(const s of World.solidAt(x,z))if(s.kind==='pier'&&!s.seen){const q=World.nearest(s,x,z).d-(s.r||0)-r.hw;if(q<-1.8){s.seen=1;o.push([r.rank,r.one?1:0,r.hw,r.name,s.ax|0,s.az|0,'top'+s.top.toFixed(1),'r'+(s.r||0).toFixed(2),q.toFixed(1)].join(','))}}}}out.n=o.length;out.piers=o.slice(0,40)},
 nearCT(){const o=[];for(const r of World.roads)if(r.drive&&!r.bridge)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=0;d<L;d+=8){const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L,D=Math.hypot(x+306,z+495.6),A=Math.atan2(z+495.6,x+306)*57.3;if(D>85&&D<190&&(Math.abs(A-147)<14||Math.abs(A+33)<14))o.push([x|0,z|0,D|0,A|0,r.rank].join(','))}}out.o=o},
 start(){at(-355,-480)}, 

 fly(){onBridge('HITEC City Flyover',.4)}, durgam(){onBridge('Durgam Cheruvu Bridge',.3)},
 colony(){at(672,-386)}, mind(){at(-600,300)}, metro(){const r=MAP_DATA.rails.filter(r=>r[0]==='subway').sort((a,b)=>b[1].length-a[1].length)[0][1];const m=(r.length>>2)*2;at(r[m]/10,r[m+1]/10)},
 pylon(){onBridge('Durgam Cheruvu Bridge',.7)}, shops(){const r=World.roads.find(r=>r.name==='Ayyappa Society Main Road'&&r.pts.length>3);const p=r.pts[r.pts.length>>1];at(p[0],p[1])}, bonnet(){at(-355,-520);Game.car.toRoad(-355,-520,5);Game.setView(1)}, over(){}, map(){}, under(){onBridge('Mindspace Junction Flyover',.5)}
};

Traffic.setLevel(0);for(const n of ['logic','lanes','block','hits','fuzz','jump','clear','metroRoad','para','flyA','piersIn','keys']){out={};if(n==='logic')Game.car.toRoad(-355,-480,5);const T0=performance.now();try{S[n]()}catch(e){out.exc=e.stack}out.ms=Math.round(performance.now()-T0);if(out.stats)delete out.stats;all[n]=out}return Object.keys(all).map(n=>n+': '+JSON.stringify(all[n]).slice(0,1500)).join('\n')})()