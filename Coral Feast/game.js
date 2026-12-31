'use strict';
const $=id=>document.getElementById(id);
const sea=$('sea'), c=sea.getContext('2d');
const radii=[13,19,26,34,44,56,69];
const keys=new Set(), random=n=>Math.random()*n;
let W,H,background,state='ready',player,school,pops,target,time=0,score,level,eaten,lives,shield;
const zones=['珊瑚湾','翡翠海草林','蓝鲸海峡','紫晶礁','落日浅滩','冰川湾','荧光暗礁','熔岩海沟','星空海域','皇冠深渊'];
const modes=['鱼群巡游','闪电冲刺','波浪回旋','鲨鱼追击','风暴试炼'];
const stages=zones.flatMap((zone,z)=>modes.map((mode,m)=>{
 const n=z*5+m+1;
 return {n,family:Math.floor((n-1)/10),name:zone+' · '+mode,mode:m,hue:[0,-32,20,64,154,12,-50,180,45,84][z],
  need:5+Math.floor((n-1)/15),speed:1+(n-1)*.011,
  danger:5+Math.floor(z/3)+(m===4?1:0)};
}));
const picker=$('stage');
const cleared=new Set();
let stage=stages[0];
try{
 // 旧存档按顺序过关，数字代表从第 1 关开始连续通过的关数。
 const saved=Number(localStorage.reefCleared);
 if(Number.isInteger(saved)&&saved>0&&saved<=stages.length){
  for(let n=1;n<=saved;n++)cleared.add(n);
 }
 for(const n of JSON.parse(localStorage.reefWins||'[]')){
  if(Number.isInteger(n)&&n>=1&&n<=stages.length)cleared.add(n);
 }
 stage=stages.find(s=>!cleared.has(s.n))||stages[stages.length-1];
}catch{}
function stageLabel(s){
 return '第 '+s.n+' 关　'+s.name+(cleared.has(s.n)?' ✓':'');
}
for(const s of stages)picker.add(new Option(stageLabel(s),s.n));
picker.onfocus=()=>{if(state==='play')action()};
function selectStage(next){
 stage=next;
 album.selectedIndex=stage.family;
 reset();
 resize();
}
picker.onchange=()=>{
 if(picker.selectedIndex>=0)selectStage(stages[picker.selectedIndex]);
 picker.blur();
};
let skin=-1,best=0,found=new Set();
try{
 best=Number(localStorage.reefBest)||0;
 found=new Set(JSON.parse(localStorage.reefBook||'[]'));
 const saved=Number(localStorage.reefSkin);
 if(Number.isInteger(saved)&&species[saved]&&found.has(saved))skin=saved;
}catch{}
function chooseFish(id){
 if(id!==-1&&!found.has(id))return;
 skin=id;
 try{localStorage.reefSkin=skin}catch{}
 hud();
}
$('restore').onclick=()=>chooseFish(-1);
const album=$('family');
families.forEach((name,i)=>album.add(new Option('第 '+(10*i+1)+'～'+(10*i+10)+' 关 · '+name+'鱼群',i)));
album.selectedIndex=stage.family;
album.onchange=()=>{hud();album.blur()};
species.forEach(([name],i)=>{
 const card=document.createElement('button'),icon=document.createElement('canvas');
 icon.width=180;icon.height=102;
 fish(icon.getContext('2d'),i,96,50,32,1,0);
 card.onclick=()=>chooseFish(i);
 card.append(icon,name);$('book').append(card);
});
function hud(){
 $('life').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives);
 picker.value=stage.n;
 $('unlock').textContent='已通关 '+cleared.size+'/'+stages.length;
 $('goal').textContent='已吃 '+((level-1)*stage.need+eaten)+' / '+stage.need*6+' 条';
 $('size').textContent='等级 '+level+'　'+eaten+'/'+stage.need;
 $('growth').max=stage.need;
 $('growth').value=eaten;
 $('score').textContent=score;
 $('best').textContent=best;
 $('shoal').textContent=families[stage.family]+'鱼群';
 $('count').textContent=found.size+' / '+species.length;
 let collected=0;
 $('current').textContent='当前 · '+(species[skin]||hero)[0];
 $('restore').hidden=skin===-1;
 [...$('book').children].forEach((card,i)=>{
  card.hidden=Math.floor(i/familySize)!==album.selectedIndex;
  card.disabled=!found.has(i);
  if(!card.hidden&&!card.disabled)collected++;
  card.setAttribute('aria-pressed',String(i===skin));
 });
 $('collected').textContent=collected+' / '+familySize;
 $('action').textContent={ready:'开始游戏',play:'暂停',pause:'继续',win:stage.n===stages.length?'再战第 50 关':'下一关',lost:'重试本关'}[state];
}
function resize(){
 const oldW=W,oldH=H;
 W=innerWidth<640&&innerHeight>innerWidth?650:1000;
 H=W===650?700:540;
 sea.width=W*1.5;sea.height=H*1.5;c.scale(1.5,1.5);
 if(player){
  for(const f of [player,...school]){f.x*=W/oldW;f.y*=H/oldH}
  target=null;
 }
 background=document.createElement('canvas');
 background.width=sea.width;background.height=sea.height;
 const b=background.getContext('2d');b.scale(1.5,1.5);
 const seaBlue=b.createLinearGradient(0,0,0,H);
 [182,197,205,218].forEach((v,i)=>seaBlue.addColorStop(i/3,'hsl('+(v+stage.hue)+' 75% '+[46,34,25,18][i]+'%)'));
 b.fillStyle=seaBlue;b.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){
  const x=random(W+300);
  shape(b,'#ceffff0d',x,0,x+random(90),0,x-210,H,x-350,H);
 }
 for(let i=0;i<120;i++)oval(b,random(W),random(22),random(34),1,'#ffffff44');
 for(let i=0;i<40;i++)oval(b,random(W),H,40+random(90),random(100),'#10345e88');
 function coral(x,y,len,a,color){
  const dx=x+Math.sin(a)*len,dy=y-Math.cos(a)*len;
  b.lineCap='round';b.strokeStyle=color;b.lineWidth=len*.24;
  b.beginPath();b.moveTo(x,y);b.lineTo(dx,dy);b.stroke();
  if(len>6)for(const sign of [-1,1])coral(dx,dy,len*.68,a+sign*(.26+random(.49)),color);
 }
 for(let i=0;i<24;i++){
  const x=random(W);
  coral(x,H,10+30*Math.pow(2*x/W-1,2),random(.6)-.3,['#197e91','#d35d84','#405894','#26a69f'][i%4]);
 }
 for(let i=0;i<80;i++)oval(b,random(W),H+6,15+random(38),random(30),i%2?'#071e40':'#103056');
}
function spawn(rank,initial=false){
 const id=stage.family*familySize+rank*3+Math.floor(random(3)),dir=random(1)<.5?1:-1,r=radii[rank];
 const y=45+random(H-90);
 const x=initial?W/2-dir*(120+random(W/2-120)):dir>0?-r*2:W+r*2;
 const group=rank===0?3:1;
 for(let i=0;i<group;i++){
  school.push({id,rank,r,dir,x:x-i*dir*34,y:y+(i%2)*28,phase:random(6),speed:(64+random(45)-rank*6)*stage.speed});
 }
}
function dangerRank(){
 if(stage.mode>=3&&random(1)<.34)return 5;
 return Math.min(5,level+Math.floor(random(3)));
}
function reset(){
 level=1;lives=3;score=eaten=0;shield=2;school=[];pops=[];target=null;keys.clear();
 player={x:W/2,y:H/2,dir:1};
 for(let i=0;i<3;i++)spawn(0,true);
 for(let i=0;i<stage.danger;i++)spawn(i===0&&stage.mode>=3?5:dangerRank(),true);
 state='ready';hud();
}
function action(){
 if(state==='win'&&stage.n<stages.length)selectStage(stages[stage.n]);
 else if(state==='win'||state==='lost')reset();
 state=state==='play'?'pause':'play';keys.clear();target=null;hud();
}
function update(dt){
 time+=dt;shield=Math.max(0,shield-dt);
 const p=player,r=radii[level]||radii[6];
 let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
 if(target){dx=target.x-p.x;dy=target.y-p.y}
 const dist=Math.hypot(dx,dy),step=Math.min(dt*226,target?dist:Infinity)/(dist||1);
 if(Math.abs(dx)>.01)p.dir=Math.sign(dx);
 p.x=Math.max(r,Math.min(W-r,p.x+step*dx));
 p.y=Math.max(r,Math.min(H-r,p.y+step*dy));
 for(const f of school){
  const wave=Math.sin(time*2+f.phase);
  const sprint=stage.mode===1||stage.mode===4;
  const dart=([1,4,8,13,14].includes(f.id%familySize)||sprint)&&wave>(sprint?.64:.78);
  const swell=stage.mode===2||stage.mode===4?2.4:1;
  f.x+=dt*f.dir*f.speed*(dart?1.85:1);
  const chase=f.rank===5&&f.rank>=level&&(p.x-f.x)*f.dir>0;
  f.y+=dt*(chase?Math.max(-48,Math.min(48,p.y-f.y)):wave*swell*(f.rank===0?14:36));
  f.y=Math.max(42,Math.min(H-38,f.y));
  if(f.dir>0?f.x>W+2*f.r:f.x< -2*f.r){f.gone=true;continue}
  if(Math.hypot((p.x-f.x)*.9,(p.y-f.y)*1.35)>(r+f.r)*.81)continue;
  if(f.rank<level){
   f.gone=true;found.add(f.id);
   const points=(f.rank+1)*10;
   score+=points;best=Math.max(best,score);
   try{localStorage.reefBest=best;localStorage.reefBook=JSON.stringify([...found])}catch{}
   eaten++;
   let text=species[f.id][0]+' +'+points;
   if(eaten===stage.need){
    if(level===6){
     state='win';
     cleared.add(stage.n);
     picker.options[stage.n-1].text=stageLabel(stage);
     try{localStorage.reefWins=JSON.stringify([...cleared])}catch{}
    }
    else{level++;eaten=0;text='长大啦！等级 '+level}
   }
   pops.push({x:p.x,y:p.y-r,text,life:1});hud();
   if(state==='win')break;
  }else if(!shield){
   shield=2.5;lives--;
   pops.push({x:p.x,y:p.y-r,text:'−1 ♥',life:1});
   if(!lives)state='lost';
   hud();if(!lives)break;
  }
 }
 school=school.filter(f=>!f.gone);
 pops=pops.filter(a=>(a.life-=dt)>0);
 if(school.filter(f=>f.rank<level).length<9)spawn(random(1)<.45?level-1:Math.floor(random(level)));
 if(level<6&&school.filter(f=>f.rank>=level).length<stage.danger)spawn(dangerRank());
}
function label(text,x,y,size,color){
 c.font='bold '+size+'px system-ui';c.textAlign='center';
 c.lineWidth=4;c.strokeStyle='#073054';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
}
function draw(){
 c.drawImage(background,0,0,W,H);
 for(let i=1;i<48;i++){
  const x=i*127%W+6*Math.sin(time+i),y=H-((time*(9+i%17)+i*67)%H);
  c.beginPath();c.arc(x,y,2+i%6,0,Math.PI*2);c.strokeStyle='#b4ffff55';c.lineWidth=1.5;c.stroke();
  oval(c,x-1,y-1-i%4,1,1,'#dcffffaa');
 }
 for(const f of school){
  fish(c,f.id,f.x,f.y,f.r,f.dir,time+f.phase);
  if(f.x < -f.r || f.x > W+f.r)continue;
  const x=Math.max(12,Math.min(W-12,f.x)),y=Math.max(14,f.y-f.r*species[f.id][3]-13);
  if(f.rank<level){oval(c,x,y,6,6,'#063956');oval(c,x,y,4,4,'#65ffac')}
  else{shape(c,'#ff435e',x,y-11,x-10,y+7,x+10,y+7);label('!',x,y+5,14,'white')}
 }
 const {x,y,dir}=player,r=radii[level];
 if(shield>0){
  c.beginPath();c.arc(x,y,1.4*r,0,Math.PI*2);c.strokeStyle='#aaffff';c.lineWidth=2;c.stroke();
 }
 fish(c,skin,x,y,r,dir,time);
 const top=Math.max(16,y-r-9);
 shape(c,'#ffe16b',x-10,top-10,x-4,top-6,x,top-13,x+4,top-6,x+10,top-10,x+7,top,x-7,top);
 for(const a of pops)label(a.text,Math.max(83,Math.min(W-83,a.x)),Math.max(24,a.y-25-40*(1-a.life)),21,'#fff290');
 if(state==='play')return;
 c.fillStyle='#04142e48';c.fillRect(0,0,W,H);
 c.fillStyle='#042749ef';c.beginPath();c.roundRect(W/2-245,H/2-130,490,260,35);c.fill();
 c.strokeStyle='#68e5e5';c.lineWidth=2;c.stroke();
 fish(c,skin,W/2,H/2-76,44,1,time);
 label({ready:'第 '+stage.n+' 关 · '+stage.name,pause:'休息一下',lost:'再试一次吧',win:cleared.size===stages.length?'50 关全通！海洋之王！':'第 '+stage.n+' 关通过！'}[state],W/2,H/2+8,30,'#ffdc73');
 label(state==='ready'?'跟着皇冠游，吃绿点鱼，躲红色警告':`本局 ${score} 分　吃掉 ${(level-1)*stage.need+eaten} 条鱼`,W/2,H/2+48,21,'white');
 label(state==='ready'?'点这里开始 · 吃满 '+stage.need*6+' 条过关':'点击'+$('action').textContent,W/2,H/2+94,24,'#6affd5');
}
$('action').onclick=action;
$('reset').onclick=reset;
addEventListener('keydown',e=>{
 if(e.target===picker||e.target===album)return;
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(['Space','Enter','KeyP'].includes(e.code)){
  if(e.code==='Enter'&&e.target.matches?.('button,summary'))return;
  if(e.code==='Space'&&e.target.matches?.('details button:focus-visible,summary:focus-visible'))return;
  e.preventDefault();if(!e.repeat)action();return;
 }
 if(!/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code))return;
 e.preventDefault();if(state==='ready')action();
 keys.add(e.code);target=null;
});
addEventListener('keyup',e=>keys.delete(e.code));
function aim(e){
 const box=sea.getBoundingClientRect();
 target={x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};
}
sea.onpointerdown=e=>{
 if(!e.isPrimary)return;
 if(state!=='play')action();
 sea.setPointerCapture(e.pointerId);aim(e);
};
sea.onpointermove=e=>{if(sea.hasPointerCapture(e.pointerId))aim(e)};
sea.onlostpointercapture=()=>target=null;
addEventListener('blur',()=>{if(state==='play')action()});
addEventListener('resize',resize);
resize();reset();
let last=0;
function frame(now){
 if(state==='play')update(Math.min(.04,(now-last)/1000));
 last=now;draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
