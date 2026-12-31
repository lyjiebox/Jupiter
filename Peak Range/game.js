'use strict';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const H=600, limit=20, pass=100;
const keys=new Set(),shots=[];
const rounds=Array.from({length:limit},()=>$('ammo').appendChild(document.createElement('i')));
let W,R,land,elapsed,last,score,best=0,aimX,aimY,pointer=null;
try{best=Number(localStorage.peakBest)||0}catch{}
const routes=['横向滑行','斜坡往返','波浪起伏','八字穿梭','变速回旋'];
const peaks=['松林','溪谷','山麓','石桥','云岭','峭壁','冰川','雪线','天梯','峰顶'];
const stages=peaks.flatMap((peak,i)=>routes.map((route,j)=>{
 const n=i*routes.length+j+1;
 return {n,name:peak+' · '+route,path:j,speed:1.15+.016*(n-1),scale:1-.008*(n-1)};
}));
const picker=$('level'),wins=new Set();
try{
 for(const n of JSON.parse(localStorage.peakWins||'[]')){
  if(Number.isInteger(n)&&n>=1&&n<=stages.length)wins.add(n);
 }
}catch{}
let stage=stages.find(s=>!wins.has(s.n))||stages[0];
function stageLabel(s){
 return '第 '+s.n+' 关　'+s.name+(wins.has(s.n)?' ✓':'');
}
for(const s of stages)picker.add(new Option(stageLabel(s),s.n));
function selectStage(s){
 stage=s;
 picker.blur();
 reset();
}
picker.onchange=()=>selectStage(stages[picker.selectedIndex]);
function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function poly(color,...a){
 c.beginPath();
 for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
 c.closePath();c.fillStyle=color;c.fill();
}
function disk(color,x,y,r){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
}
function text(str,x,y,size,color){
 c.font='900 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=color;c.fillText(str,x,y);
}
function scenery(){
 const sky=c.createLinearGradient(0,0,0,360);
 sky.addColorStop(0,'#57b8e2');sky.addColorStop(1,'#fdfade');
 box(sky,0,0,W,H);
 disk('#ffffff40',W*.81,86,65);disk('#fff5ba',W*.81,86,48);
 for(let i=0;i<4;i++){
  const x=W*i/3,y=58+Math.sin(i*5)*32;
  c.beginPath();for(let j=-2;j<=2;j++){c.moveTo(x+22*j,y+8*Math.abs(j));c.arc(x+22*j,y+8*Math.abs(j),28-Math.abs(j)*7,0,Math.PI*2)}c.fillStyle='#ffffff99';c.fill();
 }
 for(let i=0;i<7;i++){
  const x=W*i/6,y=94+Math.abs(Math.sin(i*4))*94;
  poly('#78abbd',x-250,365,x,y,x+250,365);
  poly('#5089a8',x,y,x+250,365,x-36,365);
  const d=250/(365-y)*67;
  poly('#e6f7fc',x-d,y+67,x,y,x+d,y+67,x+18,y+45,x,y+66,x-14,y+44);
 }
 for(let layer=0;layer<2;layer++){
  for(let i=0;i<=W+40;i+=11){
   const y=232+layer*48+30*Math.sin(i*.012+layer)+16*Math.sin(i*19);
   const color=layer?'#24736c':'#489493';
   poly(color,i-34,y+110,i,y,i+34,y+110);box(color,i-8,y+90,17,110);
  }
 }
 box('#9ac95f',0,356,W,244);
 for(let i=-6;i<6;i+=2)poly('#85bb59',W/2+60*i,356,W/2+60*(i+1),356,W/2+215*(i+1),600,W/2+215*i,600);
 for(let i=0;i<W+50;i+=55){
  box('#855445',i,330,51,58);box('#bb8053',i,330,51,8);
  disk('#563d38',i+25,346,3);
 }
 box('#344952',0,386,W,13);box('#b7c9ce',0,386,W,4);
 box('#6c4537',0,548,W,52);box('#d9a069',0,548,W,12);
 for(let i=0;i<W;i+=132)box('#432f2d',i,548,4,52);
}
function resize(){
 const width=H*canvas.clientWidth/canvas.clientHeight;
 aimX=W?aimX*width/W:width/2;W=width;R=targetRadius();
 const scale=Math.min(3,devicePixelRatio*canvas.clientHeight/H)||1;
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 scenery();
 land=document.createElement('canvas');land.width=canvas.width;land.height=canvas.height;
 land.getContext('2d').drawImage(canvas,0,0);
 draw();
}
function targetRadius(){return Math.min(143,W*.225)*stage.scale}
function targetPosition(){
 const t=elapsed*stage.speed;
 const phase=stage.path===4?t+.28*Math.sin(3*t):t;
 const horizontal=Math.sin(phase);
 const vertical=[0,horizontal,Math.sin(3*t),Math.sin(2*t),Math.sin(2*phase)*Math.cos(t)][stage.path];
 // 给靶沿和底座留空间，靶杆随高度伸缩。
 const lift=stage.path===0?0:Math.min(92,(200-R)/1.65);
 return {x:W/2+(W/2-R-24)*horizontal,y:216+lift*(vertical-.65)};
}
function drawTarget(){
 const {x,y}=targetPosition(),foot=374-y;
 c.save();c.translate(x,y);
 box('#683e30',-17,0,34,foot);box('#da9560',-12,0,18,foot);
 box('#162e42',-46,foot,92,17);box('#748997',-40,foot,80,5);
 disk('#142836',0,6,R+9);disk('#ecb259',0,0,R+6);
 const colors=['#fff9eb','#202e44','#2598ce','#ee4444','#ffcf40'];
 for(let ring=1;ring<=10;ring++){
  disk(colors[Math.floor((ring-1)/2)],0,0,R*(11-ring)/10);
  c.strokeStyle=ring===3||ring===4?'#acbed0':'#12243c88';c.lineWidth=1;c.stroke();
  if(ring<10)for(const sign of [-1,1])text(ring,sign*R*(10.5-ring)/10,0,R*.081,ring<3||ring===9?'#172435':'white');
 }
 text('10',0,0,R*.094,'#5a3900');
 for(const s of shots)if(s.points){
  disk('#fff6db',s.dx*R,s.dy*R,5);disk('#251e2b',s.dx*R,s.dy*R,3.6);
 }
 c.restore();
}
function gun(age){
 const x=W/2+(aimX-W/2)*.33;
 c.save();c.translate(x,H+Math.max(0,1-age*6)*25);
 c.rotate((aimX-x)/W*.76);
 const height=180+(260-aimY)*.12;
 c.scale(1,height/180);
 if(age<.09){
  const rays=[];
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,r=i%2?21:50;
   rays.push(r*Math.cos(a),-181+r*Math.sin(a));
  }
  poly('#ffac22',...rays);disk('#fffbc6',0,-181,24);
 }
 // 从后方看到的运动气枪，橙色枪身和双点照门。
 poly('#14283d',-83,40,-28,-178,28,-178,83,40);
 poly('#ff8139',-73,35,-26,-173,26,-173,73,35);
 poly('#ae492a',44,-74,73,35,28,35,24,-74);
 poly('#344d62',-54,-12,-22,-175,22,-175,54,-12);
 poly('#66849b',-39,-68,-20,-175,20,-175,39,-68);
 poly('#1b3247',-17,-65,-9,-168,9,-168,17,-65);
 box('#0e2236',-7,-190,14,24);box('#ffed79',-3,-187,6,12);
 for(const d of [-1,1]){
  for(let i=0;i<4;i++)box('#18283a',d*(32+i*2)-5,-113+i*10,10,5);
  box('#102237',d*28-16,-89,32,28);disk('#74ffe5',d*28,-78,5);
 }
 box('#0e2132',-48,-64,96,70);box('#416176',-41,-58,82,7);
 box('#07131d',-29,-44,58,35);text(String(limit-shots.length).padStart(2,'0'),0,-26,24,'#82ffe9');
 c.restore();
}
function draw(){
 c.drawImage(land,0,0,W,H);drawTarget();
 const s=shots[shots.length-1],age=s?elapsed-s.time:Infinity;
 gun(age);
 c.save();c.translate(aimX,aimY);
 for(let i=0;i<4;i++){
  box('#11283a',-2.5,6,5,16);box('white',-1,7,2,14);c.rotate(Math.PI/2);
 }
 disk('#081929',0,0,3);disk('#8affee',0,0,1.6);c.restore();
 if(age<.72){
  c.globalAlpha=Math.min(1,(.72-age)*4);
  const x=Math.max(65,Math.min(W-65,s.x*W)),y=Math.max(25,s.y-40-age*46);
  box('#09233dea',x-55,y-19,110,38);
  text(s.points?'+'+s.points+' 分':'脱靶',x,y,24,s.points?'#ffdf66':'#fff');
  c.globalAlpha=1;
 }
}
function hud(){
 $('score').textContent=score;$('left').textContent=limit-shots.length;$('best').textContent=best;
 rounds.forEach((r,i)=>r.classList.toggle('spent',i>=limit-shots.length));
}
function reset(){
 picker.value=stage.n;
 R=targetRadius();
 $('progress').textContent='已通关 '+wins.size+' / '+stages.length;
 shots.length=0;keys.clear();pointer=null;elapsed=score=0;aimX=W/2;aimY=targetPosition().y;
 $('result').hidden=true;hud();draw();
}
function shoot(){
 if(shots.length>=limit)return;
 const {x,y}=targetPosition();
 const dx=(aimX-x)/R,dy=(aimY-y)/R;
 const points=Math.max(0,Math.min(10,11-Math.ceil(Math.hypot(dx,dy)*10-1e-9)));
 shots.push({dx,dy,points,x:aimX/W,y:aimY,time:elapsed});
 score+=points;
 if(shots.length===limit){
  best=Math.max(best,score);
  try{localStorage.peakBest=best}catch{}
  const won=score>=pass;
  if(won){
   wins.add(stage.n);
   try{localStorage.peakWins=JSON.stringify([...wins])}catch{}
   picker.options[stage.n-1].text=stageLabel(stage);
   $('progress').textContent='已通关 '+wins.size+' / '+stages.length;
  }
  $('next').hidden=!won||stage.n===stages.length;
  $('title').textContent=won?(wins.size===stages.length?'50 关全通！':'第 '+stage.n+' 关挑战成功！'):'再练一局吧';
  $('total').textContent=score+' / 200';
  $('stats').textContent='命中 '+shots.filter(s=>s.points).length+' 发 · 十环 '+shots.filter(s=>s.points===10).length+' 发';
  $('result').hidden=false;
  keys.clear();
 }
 hud();draw();
}
function aim(e){
 const b=canvas.getBoundingClientRect();
 aimX=(e.clientX-b.left)*W/b.width;aimY=(e.clientY-b.top)*H/b.height;
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 aim(e);pointer=e.pointerId;canvas.setPointerCapture(pointer);
};
canvas.onpointermove=e=>{if(e.isPrimary&&(pointer===e.pointerId||e.pointerType==='mouse'))aim(e)};
canvas.onpointerup=e=>{
 if(pointer!==e.pointerId)return;
 pointer=null;aim(e);
 if(aimX>=0&&aimX<=W&&aimY>=0&&aimY<=H)shoot();
};
canvas.onlostpointercapture=()=>pointer=null;
$('reset').onclick=$('again').onclick=function(){this.blur();reset()};
$('next').onclick=()=>{
 if(shots.length===limit&&score>=pass&&stage.n<stages.length)selectStage(stages[stage.n]);
};
addEventListener('keydown',e=>{
 if(e.target===picker)return;
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Enter'&&shots.length===limit){e.preventDefault();if(!e.repeat)($('next').hidden?$('again'):$('next')).click();return}
 if(e.code==='Space'){
  if(e.target.matches?.('button:focus-visible'))return;
  e.preventDefault();if(!e.repeat)shoot();
 }
 if(e.code.startsWith('Arrow')){e.preventDefault();keys.add(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();pointer=null});
addEventListener('resize',resize);
function frame(now){
 const dt=Math.min(.04,(now-last)/1000||0);last=now;
 if(shots.length<limit&&!document.hidden){
  elapsed+=dt;
  aimX=Math.min(W,Math.max(0,aimX+dt*285*(keys.has('ArrowRight')-keys.has('ArrowLeft'))));
  aimY=Math.min(H,Math.max(0,aimY+dt*285*(keys.has('ArrowDown')-keys.has('ArrowUp'))));
  draw();
 }
 requestAnimationFrame(frame);
}
elapsed=0;aimY=216;resize();reset();requestAnimationFrame(frame);
