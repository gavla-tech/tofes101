/* אנימציות סיום שלב: רקטות, זיקוקים וקונפטי. Rockets.play(0..8) לשלב רגיל, Rockets.finale() לסיום הכול */
(function(){
const COL=['#069AED','#DEDC00','#3E84BF','#ffffff','#6CC4F5','#f6b400'];
let P=[],R=[],T=0,last=0,raf=0,W=0,H=0;
const rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-t,3),eio=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
let cv=null,x=null;
function size(){W=innerWidth;H=innerHeight;cv.width=W*devicePixelRatio;cv.height=H*devicePixelRatio;x.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
function conf(px,py,n,sp,up=0,g=420,l=2){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=sp*rnd(.3,1.1);P.push({k:'c',x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s-up,g,r:rnd(0,6),vr:rnd(-14,14),c:COL[i%6],w:rnd(7,13),h:rnd(4,7),l:l*rnd(.7,1.2),a:0})}}
function stars(px,py,n,sp=120){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(.3,1)*sp;P.push({k:'t',x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:60,r:rnd(6,11),l:rnd(.9,1.5),a:0,c:i%3?'#DEDC00':'#fff'})}}
function sparks(px,py,n,sp,c){for(let i=0;i<n;i++){const a=i/n*6.28,s=sp*rnd(.85,1.1);P.push({k:'p',x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:120,r:2.6,l:rnd(1,1.4),a:0,c:c||COL[i%5],px,py})}}
function puff(px,py,n=2,vy=30){for(let i=0;i<n;i++)P.push({k:'s',x:px+rnd(-10,10),y:py,vx:rnd(-40,40),vy:rnd(vy*.6,vy*1.3),g:-8,r:rnd(7,15),l:rnd(.9,1.4),a:0})}
function trail(px,py,c='#DEDC00'){P.push({k:'d',x:px,y:py,vx:rnd(-10,10),vy:rnd(10,30),g:0,r:rnd(3,5),l:.55,a:0,c})}
function cannon(side,n){const px=side<0?0:W,py=H;for(let i=0;i<n;i++){const a=side<0?rnd(-1.35,-.75):rnd(-2.4,-1.8),s=rnd(420,820);P.push({k:'c',x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:520,r:rnd(0,6),vr:rnd(-14,14),c:COL[i%6],w:rnd(8,13),h:rnd(4,7),l:rnd(2,3),a:0})}}
function rain(n){for(let i=0;i<n;i++)P.push({k:'c',x:rnd(0,W),y:rnd(-H*.6,-10),vx:rnd(-30,30),vy:rnd(60,140),g:110,r:rnd(0,6),vr:rnd(-10,10),c:COL[i%6],w:9,h:5,l:rnd(2.6,3.4),a:0})}
// rocket: {t0,dur,path(u)->[x,y,angDeg], tr:trail type, end:fn, gone}
function rocket(t0,dur,path,tr,end,col='#3E84BF',sz=1){R.push({t0,dur,path,tr,end,col,sz,fired:0})}
const V=[
()=>rocket(0,1.7,u=>[lerp(-.08,1.08,u)*W,lerp(.95,-.12,u)*H-Math.sin(u*3.14)*50,-40+Math.sin(u*7)*6],'conf'),
()=>rocket(0,1.5,u=>{const k=ease(u);return[W*.5+Math.sin(u*10)*6,lerp(1.1,.28,k)*H,-90]},'spark',(p)=>{sparks(p[0],p[1],48,260);conf(p[0],p[1],80,300,0,200,2.2);stars(p[0],p[1],12,180)}),
()=>rocket(.55,1.6,u=>[W*.5+(u<.05?rnd(-2,2):0),lerp(.8,-.25,u*u)*H,-90],'smoke',null,'#3E84BF',1.1),
()=>rocket(0,2.1,u=>{if(u<.8){const a=u/.8*6.28*1.15-1.57,cx=lerp(W*.1,W*.5,Math.min(1,u*3)),cy=H*.45,r=Math.min(W,H)*.2;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r,a*57.3+90]}const k=(u-.8)/.2;return[W*.5+k*W*.7,H*.45-k*H*.8,-35]},'dot',null),
()=>{[0,1,2].forEach(i=>rocket(i*.15,1.4,u=>[W*(.25+i*.25),lerp(1.1,.25+(i%2)*.08,ease(u))*H,-90],'spark',(p)=>{sparks(p[0],p[1],36,200,COL[i]);conf(p[0],p[1],40,240,0,220,2)},COL[i]))},
()=>rocket(0,1.9,u=>{const y=lerp(1.08,-.15,u)*H;const xx=W*.5+Math.sin(u*14)*W*.28;return[xx,y,-90+Math.cos(u*14)*40]},'star'),
()=>rocket(0,2.2,u=>{const a=-1.57+u*6.28*1.02,r=Math.min(W,H)*.36;return[W*.5+Math.cos(a)*r*1.15,H*.48+Math.sin(a)*r,a*57.3+90]},'dot',(p)=>{for(let i=0;i<90;i++){const a=i/90*6.28;P.push({k:'c',x:W*.5,y:H*.48,vx:Math.cos(a)*rnd(240,320),vy:Math.sin(a)*rnd(240,320),g:160,r:rnd(0,6),vr:rnd(-12,12),c:COL[i%6],w:10,h:5,l:2,a:0})}}),
()=>{rocket(0,1.2,u=>[lerp(-.1,.5,ease(u))*W,lerp(.85,.42,ease(u))*H,-25],'dot',(p)=>{sparks(p[0],p[1],60,320);conf(p[0],p[1],120,380,60,300,2.4);stars(p[0],p[1],10,220)},'#069AED');rocket(0,1.2,u=>[lerp(1.1,.5,ease(u))*W,lerp(.85,.42,ease(u))*H,-155],'dot',null,'#DEDC00')},
()=>rocket(0,2,u=>{const r=Math.min(W,H)*.32*(1-u);const a=u*6.28*3;return[W*.5+Math.cos(a)*r,H*.5+Math.sin(a)*r,a*57.3+90]},'conf',(p)=>{for(let i=0;i<120;i++){const a=i*.35,s=60+i*2.4;P.push({k:'c',x:p[0],y:p[1],vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:140,r:rnd(0,6),vr:rnd(-12,12),c:COL[i%6],w:10,h:5,l:2.2,a:0})}stars(p[0],p[1],14,200)}),
()=>{for(let i=0;i<6;i++){const fx=rnd(.15,.85),fy=rnd(.15,.38);rocket(i*.32,1.1,u=>[W*fx+Math.sin(u*9)*5,lerp(1.1,fy,ease(u))*H,-90],'spark',(p)=>{sparks(p[0],p[1],44,rnd(220,300),COL[i%5]);conf(p[0],p[1],50,260,0,200,2.2);stars(p[0],p[1],6,160)},COL[i%5])}
  R.push({t0:.2,dur:.01,path:()=>[0,0,0],tr:'',end:()=>{cannon(-1,90);cannon(1,90)},col:'',sz:0,fired:0,hidden:1});
  R.push({t0:1.6,dur:.01,path:()=>[0,0,0],tr:'',end:()=>{rain(140);cannon(-1,60);cannon(1,60)},col:'',sz:0,fired:0,hidden:1})}
];
let queue=[],cur=-1;
function play(i){if(!cv){cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:30';document.body.appendChild(cv);x=cv.getContext('2d');addEventListener('resize',size)}size();P=[];R=[];T=0;cur=i;V[i]();if(!raf){last=0;raf=requestAnimationFrame(loop)}}
function drawRocket(p,col,sz){x.save();x.translate(p[0],p[1]);x.rotate((p[2]+90)*Math.PI/180);x.scale(sz,sz);
 x.fillStyle='#DEDC00';x.beginPath();x.moveTo(-6,18);x.lineTo(0,30+Math.random()*10);x.lineTo(6,18);x.fill();
 x.fillStyle=col;x.beginPath();x.moveTo(0,-26);x.quadraticCurveTo(13,-10,10,16);x.lineTo(-10,16);x.quadraticCurveTo(-13,-10,0,-26);x.fill();
 x.fillStyle='#fff';x.beginPath();x.arc(0,-6,5,0,6.3);x.fill();x.fillStyle='#0b2552';x.beginPath();x.arc(0,-6,2.6,0,6.3);x.fill();
 x.fillStyle='#e9eef8';x.beginPath();x.moveTo(-10,6);x.lineTo(-18,20);x.lineTo(-9,16);x.fill();x.beginPath();x.moveTo(10,6);x.lineTo(18,20);x.lineTo(9,16);x.fill();x.restore()}
function loop(now){const dt=last?Math.min(.05,(now-last)/1000):0;last=now;T+=dt;
 x.clearRect(0,0,W,H);
 if(cur===2&&T<.6){puff(W*.5,H*.8+26,3,20)}
 let alive=0;
 for(const r of R){const u=(T-r.t0)/r.dur;if(u<0){alive++;continue}
  if(u<1){alive++;const p=r.path(u);r.lp=p;if(!r.hidden){
   const a=(p[2]+90)*Math.PI/180,tx=p[0]-Math.sin(a)*-24,ty=p[1]+Math.cos(a)*24;
   if(r.tr==='conf'){conf(tx,ty,2,50,0,180,1.4)}else if(r.tr==='spark'){trail(tx,ty)}else if(r.tr==='smoke'){puff(tx,ty,1,40);if(Math.random()<.3)stars(tx,ty,1,60)}else if(r.tr==='dot'){trail(tx,ty,r.col==='#DEDC00'?'#fff':'#DEDC00')}else if(r.tr==='star'){if(Math.random()<.5)stars(tx,ty,1,40);trail(tx,ty)}
   drawRocket(p,r.col,r.sz)}}
  else if(!r.fired){r.fired=1;if(r.end)r.end(r.lp||r.path(1))}}
 P=P.filter(p=>(p.a+=dt)<p.l);
 for(const p of P){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==='c'||p.k==='p'){p.vx*=.992}const f=1-p.a/p.l;
  if(p.k==='c'){p.r+=p.vr*dt;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.scale(1,Math.cos(p.a*9+p.r));x.globalAlpha=Math.min(1,f*2.2);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()}
  else if(p.k==='s'){x.globalAlpha=f*.28;x.fillStyle='#c9d6ea';x.beginPath();x.arc(p.x,p.y,p.r*(1+p.a*1.6),0,6.3);x.fill()}
  else if(p.k==='d'){x.globalAlpha=f*.9;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r*f,0,6.3);x.fill()}
  else if(p.k==='p'){x.globalAlpha=f;x.strokeStyle=p.c;x.lineWidth=2.4;x.lineCap='round';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);x.stroke()}
  else{x.globalAlpha=f;x.fillStyle=p.c;x.save();x.translate(p.x,p.y);x.rotate(p.a*3);x.beginPath();for(let i=0;i<10;i++){const rr=i%2?p.r*.42:p.r,a=i*.628-1.57;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.fill();x.restore()}}
 x.globalAlpha=1;
 if(alive||P.length){raf=requestAnimationFrame(loop)}else{raf=0;x.clearRect(0,0,W,H)}
}

window.Rockets={play:i=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;play(((i%9)+9)%9)},finale:()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;play(9)}};
})();
