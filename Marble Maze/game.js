const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
g.scale(2,2);
const TAU=2*Math.PI,X=420,Y=360,D=42;
const colors=['#fc507d','#24e3b2','#ffc439','#53afff','#c586ff'];
const marks=['♥','◆','★','●','✿'];
// 径向曲线保留从炮口到每颗珠子的直线路径。
const maps=[
  ['星环湾','#174762',()=>1],
  ['双月谷','#45306c',a=>.84+.16*Math.cos(2*a)],
  ['日冕花园','#184d52',a=>.86+.14*Math.cos(5*a+.4)],
  ['云顶城堡','#58365f',a=>.94/Math.pow(Math.cos(a)**6+Math.sin(a)**6,1/6)],
  ['三叶星洲','#155a52',a=>.85+.15*Math.sin(3*a)],
  ['流星漩涡','#26457b',(a,t)=>.68+.32*t],
  ['蝴蝶星云','#744065',a=>.83-.17*Math.cos(4*a)],
  ['水晶菱岛','#284e6b',a=>.85+.15*Math.cos(4*a)],
  ['潮汐海峡','#1d486a',a=>.85+.095*Math.sin(2*a)+.055*Math.cos(6*a)],
  ['极光皇冠','#564283',a=>.9+.1*Math.cos(7*a-.65)]
];
const rounds=['初探','进阶','挑战'];
const levels=rounds.flatMap((round,tier)=>maps.map(([name,sky,curve],m)=>({
  name,sky,curve,tier,m,round,
  speed:14+7*tier+Math.floor(m*.65),
  kinds:Math.min(5,3+tier+Math.floor(m/4)),
  fill:.54+.09*tier+.011*m
})));
levels.forEach((cfg,i)=>{
  if(cfg.m===0){
    const group=document.createElement('optgroup');
    group.label=cfg.round;$('level').append(group);
  }
  $('level').lastChild.append(new Option((i+1)+' / '+levels.length+' · '+cfg.name,i));
});
$('level').onchange=e=>{reset(+e.target.value,true);e.target.blur()};
let level,track,lengthPx,balls,points,mode,current,next,angle,shot,combo,join,slow,reverse,particles,labels;
let last=0,held=new Set(),finger=null;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// 沿曲线每隔约一像素取样，让弯道上的彩珠也能匀速滚动。
function buildTrack(){
  track=[];
  let prev,total=0;
  for(let i=0;i<=5000;i++){
    const a=Math.PI/2+.24+(TAU-.48)*i/5000;
    const r=levels[level].curve(a,i/5000);
    const p={x:X+351*r*Math.cos(a),y:Y+285*r*Math.sin(a)};
    if(prev)total+=dist(p,prev);
    if(total>=track.length)track.push(p);
    prev=p;
  }
  lengthPx=track.length-1;
}
function at(s){return track[Math.max(0,Math.min(lengthPx,Math.round(s)))]}
function pos(b){return at(b.s)}
function pick(){
  const options=[...new Set(balls.map(b=>b.c))];
  return options[Math.floor(Math.random()*options.length)];
}
function refresh(){
  const select=$('level');
  select.selectedIndex=level;
  $('levelText').textContent=select.options[level].text;
  $('score').textContent=points;$('left').textContent=balls.length;
  $('pause').textContent=mode==='paused'?'继续 P':'暂停 P';
  $('help').textContent=mode==='play'?'点击发射 · 连起 3 颗同色珠 · ← → 瞄准，空格发射':
    mode==='ready'?'瞄准同色珠，守住红色星门 · 点击画面或按空格开始':
    mode==='paused'?'点击画面或按 P 继续':'点击画面或按空格继续';
}
function reset(i,ready=false){
  level=i;buildTrack();
  const cfg=levels[i];
  balls=[];points=slow=reverse=combo=0;shot=join=finger=null;
  particles=[];labels=[];held.clear();
  // 按轨道长度给星门留出余量。越到后面，越多单珠拆开同色对。
  const count=Math.round(lengthPx*cfg.fill/D);
  const runs=[[2,2,2,2,2,2,2,2],[2,2,1,2,2,1,2,2],[2,1,2,1,2,2,1,1]][cfg.tier];
  const specials=new Map([[5,'慢'],[Math.floor(count*.53),'爆'],[count-3,'退']]);
  if(count>33)specials.set(Math.floor(count*.76),'爆');
  let group=0;
  while(balls.length<count){
    const c=(group+Math.floor(group/cfg.kinds)+cfg.m)%cfg.kinds;
    const size=runs[(group+cfg.m)%runs.length];
    for(let k=0;k<size&&balls.length<count;k++){
      const j=balls.length;
      balls.push({s:20+j*D,c,power:specials.get(j)});
    }
    group++;
  }
  current=balls[0].c;next=balls.find(b=>b.c!==current).c;
  const p=pos(balls[0]);angle=Math.atan2(p.y-Y,p.x-X);
  mode=ready?'ready':'play';refresh();
}
function pause(){
  if(mode!=='play'&&mode!=='paused')return;
  mode=mode==='play'?'paused':'play';held.clear();finger=null;refresh();
}
function swap(){
  if(mode==='play'&&!shot&&join===null)[current,next]=[next,current];
}
function fire(){
  if(mode==='ready'||mode==='paused'){mode='play';refresh();return}
  if(mode==='lost'||mode==='won')return reset(mode==='won'?(level+1)%levels.length:level);
  if(shot||join!==null)return;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  shot={x:X+dx*68,y:Y+dy*68,dx,dy,c:current};
  current=next;next=pick();combo=0;
}
function finishTurn(){
  join=null;
  if(!balls.length){mode='won';refresh();return}
  if(!balls.some(b=>b.c===current))current=pick();
  if(!balls.some(b=>b.c===next))next=pick();
  refresh();
}
function match(index){
  let lo=index,hi=index;
  const color=balls[index].c;
  while(lo>0&&balls[lo-1].c===color)lo--;
  while(hi+1<balls.length&&balls[hi+1].c===color)hi++;
  if(hi-lo<2)return finishTurn();
  combo++;
  const where=pos(balls[index]),powers=new Set();
  // 爆炸珠额外击碎两边各两颗，所有被消掉的机关同时生效。
  if(balls.slice(lo,hi+1).some(b=>b.power==='爆')){
    lo=Math.max(0,lo-2);hi=Math.min(balls.length-1,hi+2);
  }
  const gone=balls.splice(lo,hi-lo+1),bonus=gone.length*10*combo;
  points+=bonus;
  for(const b of gone){
    if(b.power)powers.add(b.power);
    const p=pos(b);
    for(let j=0;j<9;j++){
      const a=j*TAU/9;
      particles.push({...p,c:b.c,vx:Math.cos(a)*145,vy:Math.sin(a)*145,life:.43});
    }
  }
  if(powers.has('慢'))slow=6;
  if(powers.has('退'))reverse=2.5;
  const desc={慢:'减速',退:'倒退',爆:'爆炸'};
  labels.push({x:Math.max(110,Math.min(730,where.x)),y:Math.max(94,where.y),life:1.1,
    str:(combo>1?combo+' 连击 ':'')+[...powers].map(k=>desc[k]).join(' ')+' +'+bonus});
  refresh();
  if(lo>0&&lo<balls.length)join=lo;
  else finishTurn();
}
function insert(i){
  const a=balls[i],p=at(a.s-3),q=at(a.s+3),b=pos(a);
  const after=(shot.x-b.x)*(q.x-p.x)+(shot.y-b.y)*(q.y-p.y)>0;
  const k=i+Number(after),s=a.s+(after?D:0);
  for(let j=k;j<balls.length;j++)balls[j].s+=D;
  balls.splice(k,0,{s,c:shot.c});shot=null;
  match(k);
}
function update(dt){
  if(mode!=='play')return;
  angle+=(Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft')))*dt*2.1;
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
  for(const l of labels){l.y-=dt*50;l.life-=dt}
  particles=particles.filter(p=>p.life>0);labels=labels.filter(l=>l.life>0);
  if(join!==null){
    const gap=balls[join].s-balls[join-1].s-D;
    const move=Math.min(gap,dt*600);
    for(let j=join;j<balls.length;j++)balls[j].s-=move;
    if(gap<=move+.001){
      if(balls[join].c===balls[join-1].c)match(join);
      else finishTurn();
    }
    return;
  }
  const speed=levels[level].speed;
  const advance=reverse>0?-Math.min(balls[0].s,dt*100):dt*speed*(slow>0?.3:1);
  slow=Math.max(0,slow-dt);reverse=Math.max(0,reverse-dt);
  for(const b of balls)b.s+=advance;
  if(shot){
    const n=Math.ceil(dt*1000/6);
    for(let k=0;k<n&&shot;k++){
      shot.x+=shot.dx*1000*dt/n;shot.y+=shot.dy*1000*dt/n;
      const hit=balls.findIndex(b=>dist(pos(b),shot)<D-1);
      if(hit>=0)insert(hit);
      else if(shot.x<-22||shot.x>862||shot.y<-22||shot.y>742)shot=null;
    }
  }
  if(balls.length&&join===null&&balls[balls.length-1].s>=lengthPx){mode='lost';refresh()}
}

$('reset').onclick=()=>reset(level);
$('pause').onclick=pause;$('swap').onclick=swap;
window.addEventListener('keydown',e=>{
  if(e.target===$('level'))return;
  if(['ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Space')fire();
  if(e.code==='KeyX')swap();
  if(e.code==='KeyP')pause();
  if(mode==='play'&&['ArrowRight','ArrowLeft'].includes(e.code)){
    held.add(e.code);angle+=e.code==='ArrowRight'?.025:-.025;
  }
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='play')pause()});
function aim(e){
  const rect=canvas.getBoundingClientRect();
  angle=Math.atan2((e.clientY-rect.top)*720/rect.height-Y,(e.clientX-rect.left)*840/rect.width-X);
}
canvas.onpointerdown=e=>{
  e.preventDefault();
  if(mode!=='play')return fire();
  if(finger!==null)return;
  aim(e);
  if(e.pointerType==='touch'){finger=e.pointerId;canvas.setPointerCapture(finger)}
  else fire();
};
canvas.onpointermove=e=>{if(mode==='play'&&(e.pointerType==='mouse'||finger===e.pointerId))aim(e)};
canvas.onpointercancel=()=>{finger=null};
canvas.onpointerup=e=>{if(finger===e.pointerId){finger=null;aim(e);fire()}};

function circle(x,y,r,fill,stroke,w=1){
  g.beginPath();g.arc(x,y,r,0,TAU);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function text(str,x,y,size,color='#fff5d6'){
  g.fillStyle=color;g.font='bold '+size+'px system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y);
}
function polygon(points,fill){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();
  g.fillStyle=fill;g.fill();
}
function star(x,y,r,color){
  polygon([[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],[x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]],color);
}
function marble(p,r,c,power){
  const {x,y}=p;
  circle(x,y+3,r+1,'#040b24');
  const light=g.createRadialGradient(x-r*.36,y-r*.4,1,x,y,r);
  light.addColorStop(0,'#fff');light.addColorStop(.42,colors[c]);light.addColorStop(.8,colors[c]);light.addColorStop(1,'#151542');
  circle(x,y,r,light,power?'#fff3ae':'#deedff99',power?3:1);
  if(power)circle(x,y,14,'#261536c9');
  text(power||marks[c],x,y+1,power?19:r*.9,power?'#fff':'#19113caa');
  circle(x-r*.39,y-r*.52,r*.16,'#ffffffda');
}
function landscape(t){
  const sky=g.createRadialGradient(X,Y,20,X,Y,560);
  sky.addColorStop(0,levels[level].sky);
  sky.addColorStop(1,'#080d27');g.fillStyle=sky;g.fillRect(0,0,840,720);
  for(let i=1;i<155;i++){
    const x=(i*317)%840,y=(i*i*37)%720;
    if(i%9===0)star(x,y,5+Math.sin(t+i)*2,'#ffe4a7');
    else circle(x,y,i%3*.65+.5,'#b1dafa80');
  }
  for(const r of [106,126,173,253,337,393])circle(X,Y,r,null,'#94eaff20',1.5);
  for(let i=0;i<48;i++){
    const a=i*TAU/48;
    circle(X+126*Math.cos(a),Y+126*Math.sin(a),i%6===0?4:1.6,'#ffe3a98c');
  }
  g.beginPath();
  for(let i=0;i<track.length;i+=3)g.lineTo(track[i].x,track[i].y);
  g.lineCap='round';g.lineJoin='round';
  for(const [w,c] of [[62,'#080b21'],[57,'#b6955d'],[53,'#3d4270'],[46,'#111531'],[2,'#647ba0']]){
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  for(let s=60;s<lengthPx-45;s+=82){
    const p=at(s),q=at(s+4);
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x));
    polygon([[-6,-9],[6,0],[-6,9],[-2,0]],'#b9d8ec88');g.restore();
  }
  for(const end of [false,true]){
    const {x,y}=at(end?lengthPx:0),c=end?'#ff636c':'#48efcf';
    circle(x,y,36,'#07091f',c,4);circle(x,y,28,null,c,1.5);
    if(end){
      for(let i=0;i<8;i++){
        const a=i*TAU/8+t*.6;
        star(x+22*Math.cos(a),y+22*Math.sin(a),5,c);
      }
      circle(x,y,14+Math.sin(t*5)*2,'#7a153f',c,2);
    }
    text(end?'星门':'起点',x,y+57,19,c);
  }
}
function owl(){
  g.save();g.translate(X,Y);
  circle(0,0,87,'#121730','#d6a460',4);
  circle(0,0,79,'#252855','#6c70a5',2);
  g.rotate(angle+Math.PI/2);
  polygon([[-34,-19],[-26,-80],[26,-80],[34,-19]],'#e7a34c');
  polygon([[-21,-25],[-17,-78],[17,-78],[21,-25]],'#39436a');
  for(const s of [-1,1]){
    polygon([[s*22,2],[s*66,-43],[s*56,20],[s*22,54]],'#ffc567');
    circle(s*26,4,31,'#f79a46');circle(s*26,4,25,'#fff3c5');
    circle(s*26,-1,17,'#17204a');circle(s*26-4,-7,6,'#fff');
  }
  polygon([[-12,20],[0,39],[12,20],[0,12]],'#ff9862');
  marble({x:0,y:-67},21,current);
  g.restore();
  circle(X,Y+117,23,'#13142e','#958268',2);
  marble({x:X,y:Y+117},17,next);
  text('下一颗',X,Y+157,17,'#c7dbff');
}
function draw(t){
  landscape(t);
  const head=balls[balls.length-1];
  if(head&&lengthPx-head.s<220){
    const gate=at(lengthPx);
    circle(gate.x,gate.y,41+Math.sin(t*9)*4,null,'#ff5066',4);
  }
  if(mode==='play'&&!shot&&join===null){
    for(let d=96;d<570;d+=15){
      const p={x:X+Math.cos(angle)*d,y:Y+Math.sin(angle)*d};
      if(balls.some(b=>dist(p,pos(b))<D))break;
      circle(p.x,p.y,2.8,'#fff6c9ca');
    }
  }
  owl();
  for(const b of balls)marble(pos(b),20,b.c,b.power);
  if(shot)marble(shot,20,shot.c);
  for(const p of particles)circle(p.x,p.y,p.life*13,colors[p.c]);
  for(const l of labels){
    g.shadowColor='#050518';g.shadowBlur=8;text(l.str,l.x,l.y,24,'#ffed8f');g.shadowBlur=0;
  }
  if(reverse||slow)text(reverse?'倒退中':'减速 '+Math.ceil(slow)+' 秒',X,Y-118,21,'#76fbe5');
  if(mode!=='play'){
    const final=level===levels.length-1;
    const title={ready:levels[level].name,paused:'已暂停',won:final?'守住全部星门！':'星门安全啦！',lost:'彩珠进入星门了'}[mode];
    const action={ready:'开始挑战',paused:'继续游戏',won:final?'再玩一轮':'进入下一关',lost:'再试一次'}[mode];
    g.fillStyle='#060a205e';g.fillRect(0,0,840,720);
    g.fillStyle='#101638f5';g.beginPath();g.roundRect(160,214,520,292,38);g.fill();
    g.lineWidth=3;g.strokeStyle='#e6bf77';g.stroke();
    star(222,276,17,'#ffd584');star(618,276,17,'#ffd584');
    text(title,X,276,44,'#ffe0a0');
    text(mode==='ready'?(level===0?'连起 3 颗同色珠，别让彩珠进入红门':levels[level].round+' · '+balls.length+' 颗彩珠 · 速度 '+levels[level].speed):'本关得分  '+points,X,345,25,'#ccddff');
    g.fillStyle='#ffca68';g.beginPath();g.roundRect(274,396,292,72,36);g.fill();
    text(action,X,432,30,'#34204a');
  }
}
function frame(ms){
  update(Math.min(.04,(ms-last)/1000));last=ms;
  draw(ms/1000);requestAnimationFrame(frame);
}
reset(0,true);requestAnimationFrame(frame);
