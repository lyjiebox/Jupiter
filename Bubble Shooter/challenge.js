const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
ctx.scale(2,2);
const $=id=>document.getElementById(id);
const stages=[
  ['浅水湾',['0011221100','001122110',' 22 00 22 ']],
  ['珊瑚林',['3300112233','322110033',' 11003322 ',' 22 11 33']],
  ['月光礁',['4400331122','411332200',' 22004411 ',' 33 22 00',' 00    44 ']]
];
const palette=['#ff567f','#32dcb0','#ffbd25','#aa79ff','#42beff'];
const symbols=['♥','◆','★','✿','●'];
const origin={x:300,y:622}, danger=548;
let board,level,points,angle,shot,current,next,state,effects,previous=0,route;
function cell(row,col,color){
  return {row,col,color,x:30+60*col+30*(row%2),y:35+52*row};
}
function neighbors(a,b){return a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<61}
function flood(seeds,allowed){
  const group=new Set(seeds);
  for(const a of group)for(const b of board)
    if(!group.has(b)&&allowed(b)&&neighbors(a,b))group.add(b);
  return group;
}
function pick(){
  const choices=[...new Set(board.map(b=>b.color))];
  return choices[Math.floor(Math.random()*choices.length)];
}
function start(i){
  level=i;points=0;angle=0;shot=null;board=[];effects=[];state='play';
  stages[i][1].forEach((line,r)=>[...line].forEach((c,k)=>{
    if(c!==' ')board.push(cell(r,k,+c));
  }));
  current=pick();next=pick();
  $('level').textContent='第 '+(i+1)+' 关 · '+stages[i][0];
  $('score').textContent=0;
  $('hint').textContent='点击发射 · 连起 3 个同色泡泡 · ← → 瞄准，空格发射';
  predict();
}
function burst(b,fall){
  if(fall)effects.push({...b,life:.8,vx:(Math.random()-.5)*100,vy:60,fall});
  else for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    effects.push({...b,life:.38,vx:Math.cos(a)*165,vy:Math.sin(a)*165});
  }
}
function land(b){
  shot=null;
  if(b){
    board.push(b);
    const match=flood([b],t=>t.color===b.color);
    if(match.size>=3){
      board=board.filter(t=>!match.has(t));
      const held=flood(board.filter(t=>t.row===0),()=>true);
      for(const t of match)burst(t,false);
      for(const t of board)if(!held.has(t))burst(t,true);
      points+=10*match.size+20*(board.length-held.size);
      board=board.filter(t=>held.has(t));
      $('score').textContent=points;
    }
  }
  if(!board.length)state='won';
  else if(!b||board.some(t=>t.y+29>=danger))state='lost';
  if(state!=='play'){
    $('hint').textContent=message()+' · 点击画面或按空格继续';
    return;
  }
  current=board.some(t=>t.color===next)?next:pick();next=pick();predict();
}
function message(){
  return state==='lost'?'碰到警戒线啦':level===stages.length-1?'三关全通！':'过关啦！';
}
// 预览和实际发射共用一条路线，撞墙后水平速度反向。
function predict(){
  let {x,y}=origin,vx=Math.sin(angle)*5,vy=-Math.cos(angle)*5;
  route=[];
  for(;;){
    x+=vx;y+=vy;
    if(x<30||x>570){x=x<30?60-x:1140-x;vx=-vx}
    route.push({x,y});
    const hit=board.find(t=>Math.hypot(x-t.x,y-t.y)<=59);
    if(y>35&&!hit)continue;
    const spots=[];
    for(let r=hit?Math.max(0,hit.row-1):0;r<=(hit?hit.row+1:0);r++){
      for(let k=0;k<10-r%2;k++){
        const b=cell(r,k,current);
        if(hit&&!neighbors(hit,b))continue;
        if(!board.some(t=>t.row===r&&t.col===k))spots.push(b);
      }
    }
    const dist=b=>Math.hypot(b.x-x,b.y-y);
    route.end=spots.filter(b=>dist(b)<61).sort((a,b)=>dist(a)-dist(b))[0];
    return;
  }
}
function aim(a){
  if(shot||state!=='play')return;
  angle=Math.max(-1.16,Math.min(1.16,a));predict();
}
function shoot(){
  if(state!=='play')return start(state==='lost'?level:(level+1)%stages.length);
  if(!shot)shot={...origin,progress:0};
}
function swap(){
  if(!shot&&state==='play'){[current,next]=[next,current];predict()}
}
$('swap').onclick=swap;
$('reset').onclick=()=>start(level);
function pointer(e){
  const rect=canvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)*600/rect.width,y=(e.clientY-rect.top)*760/rect.height;
  if(y>origin.y)return Math.hypot(x-444,y-683)<44?'swap':null;
  aim(Math.atan2(x-300,origin.y-y));return true;
}
let touching=null;
canvas.onpointermove=e=>{if(e.pointerType!=='touch'||e.pointerId===touching)pointer(e)};
canvas.onpointerdown=e=>{
  e.preventDefault();
  if(state!=='play')return shoot();
  const action=pointer(e);
  if(action==='swap')return swap();
  if(!action)return;
  if(e.pointerType==='touch'){
    touching=e.pointerId;canvas.setPointerCapture(touching);
  }else shoot();
};
canvas.onpointerup=e=>{
  if(e.pointerId===touching){touching=null;if(pointer(e)===true)shoot()}
};
canvas.onpointercancel=()=>{touching=null};
window.addEventListener('keydown',e=>{
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();aim(angle+(e.code==='ArrowLeft'?-.024:.024));
  }
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)shoot()}
  if(e.code==='KeyX'&&!e.repeat)swap();
});
function update(dt){
  for(const t of effects){t.x+=t.vx*dt;t.y+=t.vy*dt;t.vy+=dt*680;t.life-=dt}
  effects=effects.filter(t=>t.life>0);
  if(!shot)return;
  shot.progress+=dt*190;
  if(shot.progress>=route.length)land(route.end);
  else Object.assign(shot,route[Math.floor(shot.progress)]);
}

function oval(x,y,w,h,fill,rotation=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,rotation,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();
}
function text(value,x,y,size,color='#fff'){
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function line(x,y,u,v,width,color){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function ball(x,y,r,c){
  const color=palette[c];
  oval(x,y+2,r+1,r+1,'#04144380');
  const glass=ctx.createRadialGradient(x-r*.25,y-r*.42,0,x,y,r);
  glass.addColorStop(0,'#fff');glass.addColorStop(.45,color);
  glass.addColorStop(.83,color);glass.addColorStop(.94,'#ffffffc9');glass.addColorStop(1,color);
  oval(x,y,r,r,glass);
  oval(x,y+r*.24,r*.86,r*.63,'#29105930');
  text(symbols[c],x,y+r*.12,r*.86,'#27144e99');
  oval(x-r*.42,y-r*.53,r*.29,r*.13,'#fff',-.58);
  oval(x+r*.56,y+r*.42,r*.095,r*.095,'#ffffffc9');
}
const sea=ctx.createLinearGradient(0,0,0,760);
sea.addColorStop(0,'#179fac');sea.addColorStop(.52,'#08588f');sea.addColorStop(1,'#15184b');
function background(t){
  ctx.fillStyle=sea;ctx.fillRect(0,0,600,760);
  for(const x of [80,180,450,485,700]){
    ctx.fillStyle='#abffff0c';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+32,0);
    ctx.lineTo(x-140,700);ctx.lineTo(x-310,700);ctx.fill();
  }
  for(let i=0;i<48;i++){
    const x=i*137%600+6*Math.sin(t+i),y=770-(i*73+t*21)%790;
    oval(x,y,2+i%7,2+i%7,'#bcffff20');oval(x-1,y-2,1,1,'#dfffff6a');
  }
  for(let i=0;i<6;i++){
    const x=(t*23+i*19+i%2*57)%810-120,y=398+i%3*27+6*Math.sin(t+i);
    oval(x,y,16,7,'#05285655');oval(x-16,y,4,8,'#05285655');
  }
  for(const side of [1,-1]){
    ctx.save();ctx.translate(side===1?0:600,760);ctx.scale(side,1);
    for(let i=0;i<10;i++){
      const h=54+29*Math.sin(i*5);
      oval(i*16,2-h,13,h+12,i%2?'#087c89':'#105079',.25*Math.sin(i+t*.5));
    }
    for(let i=0;i<4;i++){
      const x=18+i*28,y=-85+i*13;
      line(x,0,x,y,13,'#d85a91');
      line(x,y+30,x+15,y+17,10,'#d85a91');line(x+15,y+17,x+15,y+6,10,'#d85a91');
      line(x,y,x,y+8,11,'#ff9b96');
    }
    oval(56,7,210,41,'#27376d');oval(154,15,180,34,'#354881');
    for(let i=0;i<10;i++)oval(i*23,-i%4*5,4+i%6,3+i%3,'#5065a0');
    ctx.restore();
  }
}
function octopus(t){
  for(let i=-3;i<=3;i++){
    const y=743-i*i*2+3*Math.sin(t*3+i);
    oval(300+i*21,y,16,14,'#9d5ccf');
    oval(300+i*21,y-4,15,12,'#eb99ff');
  }
  oval(300,699,61,54,'#914dc9');oval(300,693,60,53,'#e79afe');
  oval(278,658,15,5,'#ffd9ff',-.36);
  for(const x of [278,322]){
    oval(x,692,14,16,'white');oval(x+Math.sin(angle)*4,689,10,12,'#221958');
    oval(x+Math.sin(angle)*4-3,685,3.5,3.5,'white');
    oval(x+(x-300)*.65,708,9,5,'#ff739f');
  }
  ctx.strokeStyle='#531b72';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(300,705,10,.2,Math.PI-.2);ctx.stroke();
}
function draw(t){
  background(t);
  ctx.setLineDash([9,10]);line(5,danger,595,danger,2,'#ffacac');ctx.setLineDash([]);
  text('警戒线',53,danger+19,17,'#ffd2d2');
  octopus(t);
  text('下一颗',444,638,20,'#caffff');ball(444,683,29,next);
  if(!shot&&state==='play'){
    for(let i=6;i<route.length;i+=4)oval(route[i].x,route[i].y,3,3,'#e5ffffce');
    const end=route.end;
    if(end){
      ctx.globalAlpha=.49;ball(end.x,end.y,28,current);ctx.globalAlpha=1;
    }
  }
  for(const b of board)ball(b.x,b.y,29,b.color);
  if(state==='play')ball((shot||origin).x,(shot||origin).y,29,current);
  for(const e of effects){
    if(e.fall)ball(e.x,e.y,29,e.color);
    else oval(e.x,e.y,e.life*17,e.life*17,palette[e.color]);
  }
  if(state!=='play'){
    ctx.fillStyle='#03163aaa';ctx.fillRect(0,0,600,760);
    ctx.fillStyle='#0b3460';ctx.beginPath();ctx.roundRect(65,238,470,262,36);ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#72efff';ctx.stroke();
    text(message(),300,302,43,'#ffe67c');text('本关得分  '+points,300,365,28);
    const action=state==='lost'?'重试本关':level===stages.length-1?'再玩一轮':'下一关';
    text('点击或按空格 · '+action,300,438,24,'#9cf7ff');
  }
}
function loop(time){
  update(Math.min(.04,(time-previous)/1000));previous=time;
  draw(time/1000);requestAnimationFrame(loop);
}
start(0);requestAnimationFrame(loop);
