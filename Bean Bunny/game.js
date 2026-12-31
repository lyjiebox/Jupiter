const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
g.scale(2,2);
const maps=[
[
'#################',
'#o.....#.......o#',
'#.###..#.###.##.#',
'#...#......#....#',
'##.###.###...##.#',
'#......#..B#....#',
'#.##.#...#.###..#',
'T....#..S..#....T',
'##.#.###.#...##.#',
'#..#.....###....#',
'#.###.#B...#.##.#',
'#.....###..#....#',
'#.###.....###.#.#',
'#o....#.......#o#',
'#################'
],[
'#################',
'#..o....#....B..#',
'#.##.##...##.##.#',
'#....#..#..#....#',
'T.##.#.###.#.##.T',
'#..#...B...#..#.#',
'##.###.###...##.#',
'#o......S.##...o#',
'#.##.#.##....##.#',
'#....#....##....#',
'##.#.####..#.##.#',
'#..#.....#.#....#',
'#.###.##.#.####.#',
'#.B......#....o.#',
'#################'
],[
'#################',
'#o..#...B...#..o#',
'##..#.##.##.#..##',
'#.....#...#.....#',
'#.###...#...###.#',
'#...#.#####.#...#',
'###.#...S...#.###',
'#B....##.##....B#',
'#.###.......###.#',
'#...#.##.##.#...#',
'T.#...#...#...#.T',
'#.###...#...###.#',
'#....##.#.##....#',
'#o.#....B....#.o#',
'#################'
]];
const names=['薄荷小径','莓果山谷','暮光森林'];
const dirs=[-1,-17,17,1],keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'];
const center=i=>({x:i%17*40+20,y:Math.floor(i/17)*40+20});
let level,tiles,beans,hero,bugs,doors,mode,lives,score,power,shield,wish,move,clock,fx,drag,last=0;
function actor(i){return {home:i,cell:i,to:i,progress:0,prev:-1,rest:0,...center(i)}}
function sync(){
  $('level').textContent=(level+1)+' · '+names[level];
  $('left').textContent=beans.size;$('score').textContent=score;$('lives').textContent='♥'.repeat(lives);
  $('pause').textContent=mode==='pause'?'继续 P':'暂停 P';
  $('hint').textContent=mode==='play'?(power>0?'金萝卜加速！追甲虫还剩 '+Math.ceil(power)+' 秒':'方向键或滑动转弯 · 蓝色地洞可以穿越树篱'):
    {ready:'按方向键或点击画面开始',pause:'按 P 或点击画面继续',won:'豆子吃光啦！点击或按空格继续',lost:'点击或按空格再试一次'}[mode];
}
function reset(i){
  level=i;tiles=maps[i].join('');beans=new Set();doors=[];bugs=[];
  for(let j=0;j<tiles.length;j++){
    const c=tiles[j];
    if(c==='.'||c==='o')beans.add(j);
    if(c==='T')doors.push(j);
    if(c==='S')hero=actor(j);
    if(c==='B')bugs.push(actor(j));
  }
  clock=score=power=0;shield=2;lives=3;fx=[];move=wish=-1;drag=null;mode='ready';sync();
}
function step(i,d){
  if(d<0)return -1;
  const j=i+dirs[d];
  if(!tiles[j]||tiles[j]==='#'||(i%17===0&&d===0)||(i%17===16&&d===3))return -1;
  return j;
}
function exit(i){return tiles[i]==='T'?doors[1-doors.indexOf(i)]:i}
function turn(d){
  if(mode==='ready'){mode='play';sync()}
  if(mode!=='play')return;
  wish=d;
  if(hero.cell!==hero.to&&d===3-move){
    [hero.cell,hero.to]=[hero.to,hero.cell];hero.progress=1-hero.progress;move=d;
  }
}
function action(){
  if(mode==='ready')turn(0);
  else if(mode==='lost'||mode==='won')reset(mode==='lost'?level:(level+1)%maps.length);
  else if(mode==='pause')pause();
}
function pause(){
  if(mode==='play'||mode==='pause'){mode=mode==='play'?'pause':'play';drag=null;sync()}
}
function choose(b,n){
  const options=dirs.map((_,d)=>step(b.cell,d)).filter(i=>i>=0);
  const other=options.filter(i=>i!==b.prev);
  const choices=other.length?other:options;
  const rank=i=>{
    const p=center(exit(i)),dist=Math.hypot(hero.x-p.x,hero.y-p.y);
    return dist*(power>0?-1:1)+Math.random()*(n%2?210:38);
  };
  return choices.map(i=>[i,rank(i)]).sort((a,b)=>a[1]-b[1])[0][0];
}
function advance(a,dt,speed,n){
  if(a.rest>0){a.rest-=dt;return}
  if(a.cell===a.to){
    if(a===hero){
      if(step(a.cell,wish)>=0)move=wish;
      a.to=step(a.cell,move);
      if(a.to<0){a.to=a.cell;return}
    }else a.to=choose(a,n);
  }
  a.progress+=dt*speed;
  const p=center(a.cell),q=center(a.to);
  a.x=p.x+(q.x-p.x)*a.progress;a.y=p.y+(q.y-p.y)*a.progress;
  if(a.progress<1)return;
  a.progress-=1;a.prev=a.cell;a.cell=a.to=exit(a.to);Object.assign(a,center(a.cell));
  if(a!==hero||!beans.delete(a.cell))return;
  const carrot=tiles[a.cell]==='o';
  score+=carrot?50:10;
  if(carrot){power=6;fx.push({x:a.x,y:a.y,label:'金萝卜！',life:1})}
  if(!beans.size)mode='won';
  sync();
}
function update(dt){
  if(mode!=='play')return;
  clock+=dt;shield=Math.max(0,shield-dt);
  const before=Math.ceil(power);power=Math.max(0,power-dt);if(before!==Math.ceil(power))sync();
  for(const f of fx){f.life-=dt;f.y-=dt*35}
  fx=fx.filter(f=>f.life>0);
  advance(hero,dt,power?7.6:6);
  if(mode==='won')return;
  for(const [n,b] of bugs.entries()){
    advance(b,dt,power?2.6:3.35+level*.48,n);
    if(b.rest>0||Math.hypot(hero.x-b.x,hero.y-b.y)>27)continue;
    if(power>0){
      score+=100;fx.push({x:b.x,y:b.y,label:'+100',life:1});
      bugs[n]=actor(b.home);bugs[n].rest=3;sync();
    }else if(!shield){
      lives--;hero=actor(hero.home);bugs=bugs.map(v=>actor(v.home));move=wish=-1;
      shield=2;mode=lives?'ready':'lost';sync();break;
    }
  }
}
$('reset').onclick=()=>reset(level);$('pause').onclick=pause;
document.querySelectorAll('[data-dir]').forEach(btn=>btn.onclick=()=>turn(+btn.dataset.dir));
window.addEventListener('keydown',e=>{
  const d=keys.indexOf(e.code);
  if(d>=0||e.code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(d>=0)turn(d);
  if(e.code==='Space'||e.code==='Enter')action();
  if(e.code==='KeyP')pause();
});
window.addEventListener('blur',()=>{if(mode==='play')pause()});
canvas.onpointerdown=e=>{
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY};
};
canvas.onpointercancel=()=>{drag=null};
canvas.onpointerup=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
  if(mode!=='play'&&!(mode==='ready'&&Math.hypot(dx,dy)>12))return action();
  if(Math.hypot(dx,dy)>12)turn(Math.abs(dx)>Math.abs(dy)?dx>0?3:0:dy>0?2:1);
  else{
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*680/r.width-hero.x,y=(e.clientY-r.top)*600/r.height-hero.y;
    turn(Math.abs(x)>Math.abs(y)?x>0?3:0:y>0?2:1);
  }
};

function oval(x,y,w,h,c,r=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fill();
}
function box(x,y,w,h,r,c){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function label(str,x,y,size,c){
  g.fillStyle=c;g.font='bold '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y);
}
function hedge(i,x,y){
  const shade=['#155344','#5d3560','#23416c'][level],leaf=['#378960','#aa567d','#48739a'][level];
  box(x-20,y-19,40,40,10,shade);box(x-19,y-20,38,34,11,leaf);
  oval(x-6,y-10,9,4,'#ffffff24',-.32);oval(x+8,y+6,7,4,'#001d3430',-.42);
  if(i%7===2){
    for(let a=0;a<6;a++)oval(x+6*Math.cos(a*1.047),y+6*Math.sin(a*1.047),4,4,'#fff2c8');
    oval(x,y,4,4,'#ffa732');
  }
}
function bunny(x,y,size){
  g.save();g.translate(x,y);g.scale(size,size);
  oval(0,12,16,5,'#06182988');
  if(power){g.shadowBlur=22;g.shadowColor='#ffb631';oval(0,0,19,19,'#ffba4380');g.shadowBlur=0}
  for(const s of [-1,1]){
    oval(s*7,-12,5,11,'#fff8dd',s*.2);
    oval(s*7,-13,2.5,7,'#fda7a3',s*.2);
  }
  oval(0,2,16,14,'#fff8e7');
  for(const s of [-1,1]){
    oval(s*10,6,4,2.5,'#ffadac');
    oval(s*6+(move===0?-2:move===3?2:0),1,2.7,3.6,'#25213f');
  }
  oval(0,5,2.5,2,'#ae5350');
  box(-5,12,10,4,2,'#fa6853');oval(6,14,4,3,'#ffba4a');
  g.restore();
}
function beetle(b,n,t){
  if(b.rest>0)return;
  g.save();g.translate(b.x,b.y);
  const c=power?'#8adfff':['#ff5964','#b284ff','#ff913e','#ea65b3'][n];
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++)oval(s*13,7*i+Math.sin(14*t+i)*2,5,2.5,'#0a1022',s*i*.4);
    oval(s*8,-14,2,5,c,s*.5);
  }
  oval(0,1,15,16,'#100f28');
  for(const s of [-1,1]){
    oval(s*7,5,6,10,c,s*-.18);oval(s*7,6,2.8,3,'#312139');
    oval(s*5,-6,4,5,'white');oval(s*5,-5,2,3,'#120a2c');
  }
  g.restore();
}
function draw(t){
  g.fillStyle='#142638';g.fillRect(0,0,680,600);
  for(let i=0;i<tiles.length;i++){
    const {x,y}=center(i);
    if(tiles[i]==='#')hedge(i,x,y);
    else if(tiles[i]==='T'){
      for(let j=0;j<3;j++)oval(x,y,18-j*5,18-j*5,['#47edee','#2485b6','#122249'][j]);
      label('↔',x,y,22,'white');
    }else if(beans.has(i)){
      if(tiles[i]==='o'){
        oval(x,y,17+Math.sin(t*4)*2,17+Math.sin(t*4)*2,'#ffb64338');
        oval(x,y+2,7,13,'#ffad23',.52);oval(x-1,y,3,7,'#ffde57',.52);
        oval(x+5,y-10,3,7,'#89ed62',.12);oval(x+10,y-8,3,7,'#61d587',1.05);
      }else{
        oval(x,y,5.6,4.1,'#ffdc7a',-.6);oval(x-1,y-1,2.6,1.4,'#fff7bc',-.6);
      }
    }
  }
  bugs.forEach((b,n)=>beetle(b,n,t));
  if(shield>0&&mode==='play')oval(hero.x,hero.y,20,20,'#93fff933');
  bunny(hero.x,hero.y+(hero.cell===hero.to?0:Math.sin(hero.progress*Math.PI)*-3),1);
  for(const f of fx)label(f.label,Math.min(620,Math.max(60,f.x)),f.y,21,'#ffdf77');
  if(mode!=='play'){
    g.fillStyle='#06172568';g.fillRect(0,0,680,600);
    box(106,172,468,256,34,'#98d889');box(110,176,460,248,30,'#103638');
    bunny(340,184,2.1);
    const title={ready:lives===3?'树篱大冒险':'还剩 '+lives+' 颗心',pause:'休息一下',lost:'再试一次吧',won:level===2?'三座花园全收集！':'豆子收齐啦！'};
    label(title[mode],340,254,38,'#ffe49e');
    label(mode==='ready'?'吃光豆子，金萝卜能让你反击 6 秒':'本关得分  '+score,340,309,23,'#ddffdc');
    box(214,343,252,58,29,'#ffcd69');
    label({ready:'出发',pause:'继续',lost:'重玩本关',won:level===2?'再玩一轮':'下一关'}[mode],340,372,26,'#392532');
  }
}
function frame(ms){
  update(Math.min(.04,(ms-last)/1000));last=ms;draw(ms/1000);requestAnimationFrame(frame);
}
reset(0);requestAnimationFrame(frame);
