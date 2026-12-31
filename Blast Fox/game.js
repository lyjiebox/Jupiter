const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const W=15,dirs=[-1,1,-W,W],home=16;
const stages=[
  ['青苔矿井',
  '###############',
  '#S..B...C....E#',
  '#.#.#C#.#.#C#.#',
  '#..R....C..m..#',
  '#C#.#.#C#.#.#.#',
  '#..C..C...R.C.#',
  '#.#C#.#.#C#.#.#',
  '#..m..B.C...m.#',
  '#.#.#C#.#.#C#.#',
  '#...C...R.....#',
  '###############'],
  ['紫晶回廊',
  '###############',
  '#S..R.C..C...E#',
  '#.#.#.#C#.#.#.#',
  '#.B..C..m..C..#',
  '#.#.#C#.#.#.#C#',
  '#C..m..B..C..h#',
  '#.#C#.#.#C#.#.#',
  '#..R.C...C..C.#',
  '#C#.#.#C#.#.#.#',
  '#...m..C..R...#',
  '###############'],
  ['熔岩深谷',
  '###############',
  '#S..B.C...h.CE#',
  '#.#.#.#C#.#.#.#',
  '#..R..C..C..m.#',
  '#C#.#C#.#.#C#.#',
  '#..C.h..B..C..#',
  '#.#.#.#C#C#.#C#',
  '#.m.C..R...m..#',
  '#.#C#.#.#C#.#.#',
  '#...C....C..R.#',
  '###############'],
  ['冰川栈桥',
  '###############',
  '#S..B...C.m..E#',
  '#.#.###.###.#.#',
  '#..R..C...C.h.#',
  '#C#.#.#C#.#.#C#',
  '#...m..B...m..#',
  '#C#.#.#C#.#.#C#',
  '#..C..R.C..C..#',
  '#.#.###.###.#.#',
  '#...C.h...B...#',
  '###############'],
  ['琥珀蜂巢',
  '###############',
  '#S..R.C..m.C.E#',
  '#.#.#..##..#C.#',
  '#..B.#C..C#..h#',
  '##.C..#..#..C.#',
  '#..C.m.B...C..#',
  '#.#..C#..#C.#.#',
  '#...#..h..#..m#',
  '#C#..##..B..#.#',
  '#..m..C..R.C..#',
  '###############'],
  ['深海水闸',
  '###############',
  '#S..B..#...m.E#',
  '#.#.#C.#.#.#C.#',
  '#..R#..C..h#..#',
  '#C#.#C###C.#C.#',
  '#...C..B..C...#',
  '#.#C#.#.#.#C#.#',
  '#.m.#..R..#..h#',
  '#.#.##C.C##.#.#',
  '#..h..C.m..B..#',
  '###############'],
  ['落日峡谷',
  '###############',
  '#S..R..C..m..E#',
  '#.#.###.#.###.#',
  '#..B..#C#..Ch.#',
  '#C###.#.#C#.#.#',
  '#..m..C.B..h..#',
  '#.#.#C#.#.###C#',
  '#.h.C.#C#...m.#',
  '#.###.#.###.#.#',
  '#..C..R.m..C..#',
  '###############'],
  ['翡翠迷城',
  '###############',
  '#S..B.C...h.CE#',
  '#.#.####C####.#',
  '#..R..m..C..m.#',
  '#C#.#C###.#.#C#',
  '#...#..B..#...#',
  '#.#.#.###C#.#.#',
  '#.h..C..R..Ch.#',
  '#C####.####.#C#',
  '#..m..B..h....#',
  '###############'],
  ['雷霆熔炉',
  '###############',
  '#S..B.C..h...E#',
  '#.#.#C#.#.###C#',
  '#..R...m#..Cm.#',
  '#C###C#.#C#.#.#',
  '#..h..B.C..h..#',
  '#.#.#C#.#C###.#',
  '#.mC..#m...R..#',
  '#C###.#.#C#.#C#',
  '#...h..C..B.h.#',
  '###############'],
  ['星核要塞',
  '###############',
  '#S..B.C..h.C.E#',
  '#.#.#.##C##.#.#',
  '#..R#..m..#Ch.#',
  '#C#C#.###.#.#C#',
  '#.m..C.B.C..m.#',
  '#.#.#.###.#C#.#',
  '#.hC#..h..#R.h#',
  '#C#.##C.C##.#C#',
  '#..m..B.C..h..#',
  '###############']
];
// 地面、相邻地砖、矿砂、晶石
const palettes=[
  ['#236355','#296c58','#3e8466','#67e5d3'],
  ['#493663','#533d6d','#75548b','#e59cff'],
  ['#6d3543','#773a46','#985044','#ff8853'],
  ['#305c82','#366893','#5999b6','#a0f6ff'],
  ['#755020','#805a2b','#ab743e','#ffdb71'],
  ['#174564','#1d5274','#247592','#55daff'],
  ['#7b3e40','#874a42','#af6257','#ffa469'],
  ['#185345','#23614a','#348761','#68ff9e'],
  ['#433269','#503c79','#725495','#fff585'],
  ['#273558','#303f6a','#495980','#ff6698']
];
const picker=$('picker');
stages.forEach(([name],i)=>picker.append(new Option((i+1)+' / '+stages.length+' · '+name,i)));
picker.onchange=()=>{reset(picker.selectedIndex);picker.blur()};
let level,tiles,foes,bombs,flames,items,hero,door,life,points,range,limit,mode,immune,wait,time,last=0;
const held=new Map(),pad=[...document.querySelectorAll('[data-d]')];
function clearInputs(){
  held.clear();pad.forEach(b=>b.classList.remove('held'));
}
function statusBar(){
  picker.selectedIndex=level;
  $('stage').textContent=picker.options[level].text;
  $('life').textContent='♥'.repeat(life);
  $('gear').textContent='弹 '+(limit-bombs.length)+'/'+limit+' · 火力 '+range;
  $('score').textContent=points+' 分';
  $('pause').textContent=mode==='pause'?'继续 P':'暂停 P';
  $('hint').textContent=({ready:'方向键移动 · 空格放弹 · 快躲到拐角后面！',pause:'按 P 或点画面继续',
    play:foes.length?'还剩 '+foes.length+' 只怪物 · 炸开木箱找道具，别碰爆风！':'星门已开启！走到右上角的星门',
    won:level===stages.length-1?'十关完成！点画面再玩一轮':'点画面或按空格进入下一关',lost:'点画面或按空格再试一次'})[mode];
}
function reset(i){
  level=i;tiles=[...stages[i].slice(1).join('')];foes=[];bombs=[];flames=new Map();items=new Map();
  hero=home;life=3;points=wait=time=0;range=2;limit=1;immune=0;mode='ready';clearInputs();
  tiles.forEach((v,p)=>{
    if(v==='E')door=p;
    if(v==='h'||v==='m')foes.push({p,prev:p,hunter:v==='h',delay:.6+foes.length*.12});
  });
  statusBar();
}
const crate=p=>'CBR'.includes(tiles[p]);
const bombAt=p=>bombs.find(b=>b.p===p);
const free=p=>tiles[p]!=='#'&&!crate(p)&&!bombAt(p);
function change(m){mode=m;clearInputs();statusBar()}
function pause(){
  if(mode==='play')change('pause');
  else if(mode==='pause')change('play');
}
function hurt(){
  if(immune>0||mode!=='play')return;
  if(--life===0)return change('lost');
  hero=home;immune=2.4;wait=0;clearInputs();statusBar();
}
function contact(){
  if(flames.has(hero)||foes.some(f=>f.p===hero))hurt();
  if(hero===door&&!foes.length&&mode==='play'){points+=500;change('won')}
}
function walk(d){
  if(wait>0||mode!=='play'||!free(hero+d))return;
  hero+=d;wait=.145;
  if(items.has(hero)){
    if(items.get(hero)==='R')range++;else limit++;
    items.delete(hero);points+=50;statusBar();
  }
  contact();
}
function press(key,d){
  if(mode==='ready')change('play');
  if(mode!=='play')return;
  held.set(key,d);walk(d);
}
function act(){
  if(mode==='won')return reset((level+1)%stages.length);
  if(mode==='lost')return reset(level);
  if(mode!=='play')return change('play');
  if(bombs.length>=limit||bombAt(hero)||flames.has(hero))return;
  bombs.push({p:hero,fuse:2.25,range});statusBar();
}
// 同一轮爆风共用原来的木箱位置，木箱挡住爆风后再移走。
function explode(){
  const queue=bombs.filter(b=>b.fuse<=0),destroyed=new Set();
  if(!queue.length)return;
  for(const b of queue){
    flames.set(b.p,.46);
    for(const d of dirs){
      for(let i=1;i<=b.range;i++){
        const p=b.p+d*i;
        if(tiles[p]==='#')break;
        flames.set(p,.46);
        if(crate(p)){destroyed.add(p);break}
        const other=bombAt(p);
        if(other){if(!queue.includes(other))queue.push(other);break}
      }
    }
  }
  bombs=bombs.filter(b=>!queue.includes(b));
  for(const p of destroyed){
    if(tiles[p]!=='C')items.set(p,tiles[p]);
    tiles[p]='.';points+=10;
  }
  statusBar();
}
function distance(p){return Math.abs(p%W-hero%W)+Math.abs(Math.floor(p/W)-Math.floor(hero/W))}
function update(dt){
  if(mode!=='play')return;
  time+=dt;immune=Math.max(0,immune-dt);wait=Math.max(0,wait-dt);
  for(const [p,t] of flames)if(t<=dt)flames.delete(p);else flames.set(p,t-dt);
  for(const b of bombs)b.fuse-=dt;
  explode();
  for(const f of foes){
    f.delay-=dt;
    if(f.delay>0||flames.has(f.p))continue;
    const ways=dirs.map(d=>f.p+d).filter(p=>free(p)&&!foes.some(v=>v.p===p));
    if(ways.length){
      const choices=ways.length>1?ways.filter(p=>p!==f.prev):ways;
      f.prev=f.p;
      f.p=f.hunter?choices.sort((a,b)=>distance(a)-distance(b))[0]:choices[Math.floor(Math.random()*choices.length)];
    }
    const extra=Math.max(0,level-2);
    f.delay=f.hunter ? .38-extra*.01 : .52-Math.min(level,2)*.045-extra*.01;
  }
  const n=foes.length;
  foes=foes.filter(f=>!flames.has(f.p));
  if(n!==foes.length){points+=(n-foes.length)*100;statusBar()}
  contact();
  if(held.size)walk([...held.values()].pop());
}
const keys={ArrowUp:-W,ArrowDown:W,ArrowLeft:-1,ArrowRight:1,KeyW:-W,KeyS:W,KeyA:-1,KeyD:1};
window.addEventListener('keydown',e=>{
  if(e.target===picker)return;
  if(keys[e.code]||e.code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(keys[e.code])press(e.code,keys[e.code]);
  if(e.code==='Space')act();
  if(e.code==='KeyP')pause();
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='play')pause()});
for(const b of pad){
  b.onpointerdown=e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);
    press(e.pointerId,+b.dataset.d);b.classList.add('held');
  };
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{held.delete(e.pointerId);b.classList.remove('held')};
  b.onclick=e=>{if(!e.detail){press('tap',+b.dataset.d);held.delete('tap')}};
}
$('reset').onclick=()=>reset(level);$('pause').onclick=pause;$('fire').onclick=act;
canvas.onclick=e=>{
  if(mode!=='play')return act();
  const r=canvas.getBoundingClientRect();
  const dx=(e.clientX-r.left)*15/r.width-hero%W-.5,dy=(e.clientY-r.top)*11/r.height-Math.floor(hero/W)-.5;
  if(Math.max(Math.abs(dx),Math.abs(dy))<.5)return act();
  walk(Math.abs(dx)>Math.abs(dy)?dx>0?1:-1:dy>0?W:-W);
};

// 每格 16×16 像素，放大三倍绘制。
const fox=[
'..oo........oo..',
'.oaao......oaao.',
'.oawao....oawao.',
'.oawaaooooaawao.',
'.oaaaaaaaaaaaao.',
'..oaaaayyaaaao..',
'.oaaaaaaaaaaaao.',
'.oawwoawwaowwao.',
'.owwwoawwaowwwo.',
'..owwwwoowwwwo..',
'...oowwwwwwoo...',
'..obbbbbbbbbbbo.',
'..ooobbbbbbooo..',
'....oaawwaao....',
'...okkkookkko...',
'...oooo..oooo...'];
const slime=[
'.......oo.......','.....ooggoo.....','...ooggggggoo...','..ogghhggggggo..',
'.ogghgggggggggo.','.oggggggggggggo.','ogggwwggggwwgggo','ogggwoggggowgggo',
'ogggwoggggowgggo','oggggggooggggggo','.oggggggggggggo.','.oddddddddddddo.',
'..oooooddooooo..','..oddooddooddo..','..oooo.oo.oooo..'];
const orb=[
'..........yy....','.......kkyaa....','......k..yy.....','.....ooo........',
'....okkkko......','...ooooooooo....','..oottkkkkkoo...','.oottkkkkkkkoo..',
'.ootkkkkkkkkoo..','.ookkkkkkkkkoo..','.ookkkkkkkkdoo..','.ookkkkkkkddoo..',
'..ookkkkdddoo...','...oodddddoo....','....ooooooo.....'];
const ink={o:'#130f28',a:'#ff832e',w:'#fff6d5',b:'#23ddda',y:'#ffdf52',k:'#322b51',t:'#cbd9ff',d:'#584979'};
function sprite(rows,palette,dy=0){
  rows.forEach((line,y)=>{
    for(let x=0;x<line.length;x++)if(line[x]!=='.')rect(x,y+dy,1,1,palette[line[x]]);
  });
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x*3,y*3,w*3,h*3)}
function text(s,x,y,size,color){
  g.font='bold '+size+'px system-ui,sans-serif';g.fillStyle=color;
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
}
function tile(p){
  const x=p%W,y=Math.floor(p/W);
  const [base,alt,spot,gem]=palettes[level];
  rect(0,0,16,16,(x+y)%2?base:alt);
  rect(2,4,2,1,spot);rect(5,3,1,1,spot);rect(12,12,2,1,spot);
  if(tiles[p]==='#'){
    rect(0,0,16,16,'#1b1734');rect(1,0,14,15,'#393959');
    rect(1,0,14,12,'#697398');rect(1,0,13,2,'#a0afd0');rect(1,1,2,10,'#8793ba');
    rect(13,2,2,11,'#4d5176');rect(3,11,10,1,'#50577c');
    for(const u of [3,11])for(const v of [2,9])rect(u,v,2,2,'#404665');
    if((x+y*3)%5===0){rect(6,4,4,5,'#535781');rect(7,3,2,7,'#4b4972');rect(7,4,2,3,gem)}
  }else if(crate(p)){
    rect(0,0,16,16,'#3b2030');rect(1,0,14,14,'#a45132');rect(2,1,12,11,'#683239');
    for(let k=0;k<3;k++)rect(2+k*4,2,3,10,'#bb6034');
    for(let k=0;k<10;k++){
      rect(2+k,11-k,2,2,'#fcb754');rect(2+k,2+k,2,2,'#e89240');
    }
    rect(1,0,14,2,'#ffcf76');rect(1,12,14,2,'#e59447');
    for(const u of [2,12])for(const v of [1,12])rect(u,v,1,1,'#66343b');
  }else if(p===door){
    const c=foes.length?'#ada4d2':'#ffdc58';
    rect(1,2,14,14,c);rect(3,0,10,16,c);rect(3,4,10,12,'#1d1936');rect(5,2,6,2,'#1d1936');
    if(foes.length){rect(5,8,6,5,c);rect(6,5,4,3,c);rect(7,6,2,2,'#1d1936');rect(7,9,2,3,'#1d1936')}
    else text('★',24,27,30,c);
  }
  if(items.has(p)){
    rect(2,2,12,12,'#fff1aa');rect(3,3,10,10,items.get(p)==='B'?'#2461ae':'#d93d34');
    text(items.get(p)==='B'?'弹':'火',24,24,24,'white');
  }
}
function place(p,draw){
  g.save();g.translate(p%W*48,Math.floor(p/W)*48);draw();g.restore();
}
function draw(){
  for(let p=0;p<tiles.length;p++)place(p,()=>tile(p));
  for(const b of bombs)place(b.p,()=>{
    const hot=b.fuse<.85&&Math.floor(time*9)%2;
    sprite(orb,{...ink,k:hot?'#fa354b':ink.k});
    text(Math.ceil(b.fuse),23,31,19,'#fff');
  });
  for(const f of foes)place(f.p,()=>{
    const hunter=f.hunter;
    sprite(slime,{...ink,g:hunter?'#ff465e':'#b48cff',h:'#fff1ff',d:hunter?'#a62b50':'#7745b1'},Math.floor(time*5)%2);
    if(hunter){rect(2,4,3,1,ink.o);rect(11,4,3,1,ink.o)}
  });
  for(const [p,t] of flames)place(p,()=>{
    const h=Math.ceil(t*10);
    for(const [w,c] of [[6,'#fd4934'],[4,'#ffad25'],[2,'#fff5ae']]){
      rect(8-w,0,w*2,16,c);rect(0,8-w,16,w*2,c);
    }
    rect(h,3,2,2,'#fff');rect(12,14-h,2,2,'#fff');
  });
  place(hero,()=>{
    if(immune>0){rect(0,0,16,16,'#98ffff55');g.globalAlpha=.6+.4*Math.abs(Math.cos(time*10))}
    sprite(fox,ink);
    if(bombAt(hero)){rect(10,9,6,7,'#170d27');text(Math.ceil(bombAt(hero).fuse),39,37,19,'#ffec55')}
  });
  if(mode!=='play'){
    g.fillStyle='#09051c73';g.fillRect(0,0,720,528);
    rect(36,52,168,72,'#171329');rect(36,50,168,72,'#ffc25f');rect(37,51,166,70,'#252442');
    const title={ready:'星矿行动',pause:'已暂停',lost:'再试一次！',won:level===stages.length-1?'星矿守护成功！':'过关啦！'};
    text(title[mode],360,196,40,'#ffcf6a');
    text(mode==='ready'?'炸掉怪物，走进右上角的星门':'本关得分  '+points,360,248,25,'#f7f3ff');
    rect(76,96,88,18,'#ffb548');
    text({ready:'点击开始',pause:'继续游戏',won:level===stages.length-1?'再玩一轮':'下一关',lost:'重试本关'}[mode],360,316,26,'#351832');
  }
}
function frame(ms){
  update(Math.min(.05,(ms-last)/1000));last=ms;draw();requestAnimationFrame(frame);
}
reset(0);requestAnimationFrame(frame);
