// # 墙，@ 机器人，$ 木箱，. 星星
const levels=[
  ['初次装货',
    '#######',
    '#     #',
    '# @$ .#',
    '#     #',
    '#######'],
  ['绕到背后',
    '#######',
    '#     #',
    '# .$# #',
    '# @   #',
    '#     #',
    '#######'],
  ['并排出发',
    '########',
    '##  .  #',
    '#   $  #',
    '#.  $  #',
    '# @  # #',
    '########'],
  ['拐角通道',
    '########',
    '#   .  #',
    '# # # @#',
    '#  $  ##',
    '#  #   #',
    '#    $.#',
    '########'],
  ['双箱接力',
    '########',
    '# .##  #',
    '#   #$.#',
    '##   $ #',
    '# @#   #',
    '#      #',
    '########'],
  ['三层货架',
    '########',
    '# $  . #',
    '#  $  ##',
    '#   #  #',
    '# #  # #',
    '# @$# ##',
    '#  . . #',
    '########'],
  ['北侧月台',
    '#########',
    '#@ #.  .#',
    '## # $###',
    '#  $   .#',
    '# $     #',
    '##    # #',
    '#########'],
  ['分岔仓库',
    '#########',
    '# ###@..#',
    '#   $  ##',
    '#  $    #',
    '#.  ##  #',
    '# $  #  #',
    '#    # ##',
    '#########'],
  ['四箱中转',
    '#########',
    '#    #. #',
    '# @ $#$ #',
    '##..  $ #',
    '# .#  $ #',
    '####    #',
    '#    #  #',
    '#########'],
  ['星港总站',
    '#########',
    '#  ##   #',
    '#.# $ $ #',
    '#  $  .##',
    '#$.#   ##',
    '# .   #@#',
    '##      #',
    '#########'],
];
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const arrows=[...document.querySelectorAll('[data-key]')];
const delta={L:-1,R:1,U:-10,D:10},keys={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',KeyW:'U',KeyA:'L',KeyS:'D',KeyD:'R'};
let stage,floor,boxes,stars,bot,moves,pushes,won,side,ox,oy,drag;
levels.forEach(([name],i)=>$('pick').append(new Option((i+1)+' / 10 · '+name,i)));
function load(i){
  stage=i;floor=new Set();boxes=new Set();stars=new Set();moves=[];pushes=0;drag=null;
  const grid=levels[stage].slice(1);
  side=Math.floor(Math.min(1080/grid[0].length,960/grid.length));
  ox=(1080-grid[0].length*side)/2;oy=(960-grid.length*side)/2;
  grid.forEach((line,y)=>[...line].forEach((c,x)=>{
    const p=y*10+x;
    if(c!=='#')floor.add(p);
    if(c==='$')boxes.add(p);
    if(c==='.')stars.add(p);
    if(c==='@')bot=p;
  }));
  $('pick').selectedIndex=i;$('stage').textContent=$('pick').options[i].text;
  refresh();
}
function walk(d){
  if(won)return;
  const dest=bot+d,push=boxes.has(dest);
  if(!floor.has(dest))return;
  if(push){
    if(!floor.has(dest+d)||boxes.has(dest+d))return;
    boxes.delete(dest);boxes.add(dest+d);pushes++;
  }
  moves.push({from:bot,push,d});bot=dest;refresh();
}
function undo(){
  if(!moves.length)return;
  const {from,push,d}=moves.pop();
  if(push){boxes.delete(bot+d);boxes.add(bot);pushes--}
  bot=from;refresh();
}
function refresh(){
  const count=[...boxes].filter(p=>stars.has(p)).length;
  won=count===stars.size;
  $('steps').textContent=moves.length;$('push').textContent=pushes;
  $('done').textContent=count+' / '+stars.size;
  $('undo').disabled=!moves.length;
  $('next').hidden=!won;
  $('next').textContent=stage===levels.length-1?'再玩一轮':'下一关';
  arrows.forEach(b=>b.hidden=won);
  const stuck=[...boxes].some(p=>!stars.has(p)&&(!floor.has(p+1)||!floor.has(p-1))&&(!floor.has(p+10)||!floor.has(p-10)));
  $('hint').textContent=won?(stage===levels.length-1?'十关全部完成！':'装货完成！按空格或点下一关'):
    stuck?'箱子卡在墙角了，按 Z 撤销试试！':'用方向键或滑动，把木箱推到星星上。只能推，不能拉。';
  draw();
}
function next(){if(won)load((stage+1)%levels.length)}
$('next').onclick=next;$('undo').onclick=undo;$('reset').onclick=()=>load(stage);
$('pick').onchange=e=>{load(e.target.selectedIndex);e.target.blur()};
arrows.forEach(b=>b.onclick=()=>walk(delta[b.dataset.key]));
window.addEventListener('keydown',e=>{
  if(e.target===$('pick'))return;
  if(keys[e.code]||e.code==='Space')e.preventDefault();
  if(keys[e.code])walk(delta[keys[e.code]]);
  if(e.code==='KeyZ')undo();
  if(e.code==='Space'&&!e.repeat)next();
});
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
  if(!drag)return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null;
  if(Math.hypot(dx,dy)>12)return walk(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):10*Math.sign(dy));
  const r=canvas.getBoundingClientRect();
  const x=Math.floor(((e.clientX-r.left)*1080/r.width-ox)/side);
  const y=Math.floor(((e.clientY-r.top)*960/r.height-oy)/side);
  const d=x+10*y-bot;
  if(Object.values(delta).includes(d))walk(d);
};

function box(x,y,w,h,r,c){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function disk(x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function bar(x,y,u,v,w,c){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
}
function star(size,c){
  g.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2,r=i%2?size*.52:size;
    g.lineTo(50+r*Math.cos(a),50+r*Math.sin(a));
  }
  g.closePath();g.fillStyle=c;g.fill();
}
function wall(){
  box(1,1,98,98,9,'#151e34');box(3,2,94,91,8,'#36415e');
  box(3,1,94,78,8,'#92a6be');box(6,7,88,71,6,'#617995');
  box(19,16,62,49,8,'#48617b');box(21,20,58,43,6,'#526b86');
  for(const x of [12,88])for(const y of [11,68])disk(x,y,3,'#273b55');
  for(let i=0;i<3;i++)bar(32,32+i*10,68,32+i*10,4,'#364f6b');
}
function crate(placed){
  const light=placed?'#84ffce':'#ffcc6b',dark=placed?'#106759':'#934425',mid=placed?'#20aa85':'#df782e';
  box(5,7,90,91,9,'#15182d');box(6,2,88,89,7,dark);box(8,3,84,80,5,light);
  box(17,12,66,62,2,dark);
  for(let i=0;i<4;i++)box(20+16*i,15,13,56,1,mid);
  for(const [a,b] of [[16,84],[84,16]]){
    bar(a,15,b,74,14,dark);bar(a,13,b,71,10,light);
  }
  for(const x of [13,87])for(const y of [9,76])disk(x,y,3,dark);
  if(placed){disk(50,44,23,dark);bar(36,44,46,54,7,'white');bar(43,54,65,33,7,'white')}
}
function robot(){
  box(14,78,72,18,8,'#182335');bar(50,25,50,9,6,'#162937');disk(50,9,7,'#ff8854');
  for(const x of [12,72])box(x,57,16,23,7,'#79f2ed');
  box(26,57,48,30,9,'#16adbb');box(42,70,16,9,2,'#ffda63');
  box(9,17,82,49,15,'#166179');box(9,13,82,48,15,'#80faf5');
  box(17,21,66,33,12,'#0a213a');
  for(const x of [32,59])box(x,29,9,16,4,'#90ffe8');
  box(20,14,26,4,2,'white');
}
function draw(){
  g.clearRect(0,0,1080,960);
  levels[stage].slice(1).forEach((row,y)=>[...row].forEach((c,x)=>{
    const p=y*10+x;
    g.save();g.translate(ox+x*side,oy+y*side);g.scale(side/100,side/100);
    if(c==='#')wall();
    else{
      box(1,1,98,98,5,(x+y)%2?'#28465e':'#294d66');
      for(const a of [9,91])disk(a,9,2,'#40627b');
      if(stars.has(p)){disk(50,50,39,'#153449');disk(50,50,35,'#735032');star(30,'#ffdc63')}
      if(boxes.has(p))crate(stars.has(p));
      if(bot===p)robot();
    }
    g.restore();
  }));
}
load(0);
