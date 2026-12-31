'use strict';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const spots=[...document.querySelectorAll('nav button:not(#action)')];
// 按每十关一组排列，首组沿用旧存档的 0～11 号。
const families=['落日','繁花','秋枫','水晶','星月'];
const perGroup=12;
const names=[
 '小银鱼 红尾鱼 太阳鱼 金锦鲤 蓝鲫鱼 彩虹鳟 花鲈鱼 月光鲤 青鲶鱼 黑鳍鱼 紫金鲟 星光龙鱼',
 '桃花灯鱼 蝶尾鱼 樱花鲷 芙蓉锦鲤 翠叶鲫 蔷薇鳟 兰花鲈 睡莲鲤 荷须鲶 紫藤鱼 百花鲟 玉兰龙鱼',
 '金粟鱼 枫尾鱼 柿子鱼 夕霞锦鲤 银杏鲫 赤霞鳟 虎纹鲈 丹枫鲤 栗壳鲶 火羽鱼 琥珀鲟 红莲龙鱼',
 '碎冰鱼 琉璃尾鱼 蓝晶鲷 翡翠锦鲤 碧玉鲫 紫晶鳟 孔雀石鲈 水玉鲤 冰须鲶 钻鳍鱼 宝石鲟 七彩龙鱼',
 '流星鱼 彗尾鱼 满月鲷 星云锦鲤 银辉鲫 极光鳟 夜空鲈 弦月鲤 星须鲶 暗影鱼 银河鲟 苍穹龙鱼'
].flatMap(row=>row.split(' '));
const colors=[
 '#beeaff #ff784e #ffbd36 #fff4c9 #64beff #ff8fac #8ee9c8 #fbec95 #80b6c8 #8d8bb2 #c599fb #ffda50',
 '#ffb9cb #b3a0ff #ff91ab #fff4c1 #7de6ad #ef5782 #a5c5ff #ffc4f0 #77cbbb #b287ed #ff9478 #fff7e0',
 '#ffdd76 #ff6337 #ff964f #ffbaa4 #fcdf4e #ee533a #faa033 #ed7245 #ce875c #ff7066 #ffb02b #ff473a',
 '#b3efff #88c5ff #4b87ff #40efbb #7efbdd #ac81f0 #31b6a5 #b9f7e8 #82caff #65e5fb #f184e5 #fff5a7',
 '#9fbfff #ba84ff #f5d77a #9659e7 #bac4eb #4dc6c7 #565bb5 #8193ea #5795c9 #585182 #bcb1ff #5c67ff'
].flatMap(row=>row.split(' '));
const fins=[
 '#649cc8 #ff383f #f57428 #ffa34f #1167bb #6b89bf #248b93 #f9b452 #3e718e #19253f #e5b259 #ff7932',
 '#ed5386 #8059c9 #f73b78 #fa7d9a #219b88 #ac235b #9470df #cc4f9d #267d79 #7037bb #e7446a #ff9dc4',
 '#e08226 #c42132 #e84924 #cb4343 #d99700 #a52a3b #803652 #c12031 #74312e #ffbb2c #b7501c #841833',
 '#2a92dc #42decf #174cb5 #008a86 #00aca1 #6235aa #185aa3 #529fe7 #3874ac #dbfaff #454ed1 #548bff',
 '#6145e0 #67fbff #da8c42 #542393 #5067a1 #7859ff #232268 #ffcb64 #25487f #211844 #4833b2 #ffbc4d'
].flatMap(row=>row.split(' '));
const album=$('album');
families.forEach((name,i)=>album.add(new Option('第 '+(10*i+1)+'～'+(10*i+10)+' 关 · '+name+'鱼群',i)));
album.onchange=()=>{album.blur();updateBook()};
function fishZone(id){return Math.floor(id%perGroup/4)}
const trade=$('trade'),cost=3;
let pending;
function upgrade(id){
 // 跨钓点时相邻两种鱼可能同分，跳过同分鱼。
 let next=id+1;
 const end=id-id%perGroup+perGroup;
 while(next<end&&fishPoints(next)<=fishPoints(id))next++;
 return next<end?next:null;
}
const cards=names.map((name,id)=>{
 const card=document.createElement('span'),icon=document.createElement('canvas');
 icon.width=288;icon.height=180;icon.setAttribute('aria-hidden','true');
 swimmer(id,154,96,78,null,icon.getContext('2d'),0);
 const info=document.createElement('small'),place=fishZone(id);
 info.textContent=spots[place].textContent+' · '+fishPoints(id)+' 分';
 const quantity=document.createElement('strong'),button=document.createElement('button');
 button.onclick=()=>offer(id);
 card.append(icon,name,quantity,info,button);$('book').append(card);return card;
});
let best=0,book=new Set();
const stock=names.map(()=>0);
try{
 best=Number(localStorage.lakeBest)||0;
 const saved=JSON.parse(localStorage.lakeStock||'null');
 // 老图鉴只记录鱼种。新存档里数量为零也代表收集过。
 if(saved){
  for(const [id,n] of saved.entries()){
   if(id<names.length&&Number.isSafeInteger(n)&&n>=0){
    book.add(id);stock[id]=n;
   }
  }
 }else{
  for(const id of JSON.parse(localStorage.lakeBook||'[]')){
   if(Number.isInteger(id)&&names[id]){book.add(id);stock[id]=1}
  }
 }
}catch{}
function saveStock(){
 try{
  localStorage.lakeStock=JSON.stringify(stock.map((n,i)=>book.has(i)?n:null));
 }catch{
  $('notice').textContent='浏览器无法保存，鱼的数量只在本次游戏中有效。';
 }
}
function offer(id){
 const next=upgrade(id);
 if(next===null||stock[id]<cost||trade.open)return;
 pending=id;
 const pen=$('preview').getContext('2d');
 pen.clearRect(0,0,288,180);
 swimmer(next,154,96,78,null,pen,0);
 $('offer').textContent='用 '+cost+' 条'+names[id]+'换 1 条'+names[next]+'（'+fishPoints(next)+' 分）？';
 $('balance').textContent='换完还剩 '+(stock[id]-cost)+' 条'+names[id]+'，本局分数不变。';
 trade.showModal();
}
trade.onclose=()=>cards[pending].querySelector('button').blur();
$('cancel').onclick=()=>trade.close();
$('confirm').onclick=()=>{
 if(!trade.open)return;
 const id=pending,next=upgrade(id);
 trade.close();
 if(next===null||stock[id]<cost)return;
 stock[id]-=cost;stock[next]++;book.add(next);
 $('notice').textContent='换到了 1 条'+names[next]+'！现在有 '+stock[next]+' 条。';
 saveStock();hud();
};
let state,zone=0,bait,caught,score,fish,timer,wait,line,force,held,points,success;
let W,back,time=0,last;
const lakes=['落日湖','青竹湾','桃花溪','翠鸟潭','金枫湖','薄雾湾','紫霞溪','碧玉潭','星光湾','月影湖'];
const modes=['悠闲垂钓','快速提竿','鱼群猛冲','长线挑战','钓王考验'];
const stages=lakes.flatMap((lake,i)=>modes.map((mode,j)=>({
 n:i*5+j+1,name:lake+' · '+mode,lake:i,group:Math.floor(i/2),goal:5+Math.floor(i/2),
 biteTime:1.9-i*.045-(j===1||j===4?.28:0),
 pull:44+i*2.3,surge:j===2||j===4?21:9,
 reelSpeed:j>=3?33:37
})));
const picker=$('stage'),wins=new Set();
try{
 for(const n of JSON.parse(localStorage.lakeWins||'[]')){
  if(Number.isInteger(n)&&n>=1&&n<=stages.length)wins.add(n);
 }
}catch{}
function label(s){return '第 '+s.n+' 关　'+s.name+(wins.has(s.n)?' ✓':'')}
for(const s of stages)picker.add(new Option(label(s),s.n));
let stage=stages.find(s=>!wins.has(s.n))||stages[0];
function changeStage(next){
 stage=next;
 reset();resize();draw();
}
picker.onchange=()=>{picker.blur();changeStage(stages[picker.selectedIndex])};
function canAdvance(){return caught>=stage.goal&&stage.n<stages.length}
function updateBook(){
 let count=0;
 cards.forEach((card,id)=>{
  card.hidden=Math.floor(id/perGroup)!==album.selectedIndex;
  card.classList.toggle('lit',book.has(id));
  if(card.hidden)return;
  card.querySelector('strong').textContent=' × '+stock[id];
  const next=upgrade(id),button=card.querySelector('button');
  button.disabled=next===null||stock[id]<cost;
  button.textContent=next===null?'最高等级':(button.disabled?'还差 '+(cost-stock[id])+' 条':'用 '+cost+' 条')+'换'+names[next];
  if(book.has(id))count++;
 });
 $('pageCount').textContent='本组 '+count+' / '+perGroup;
}
function hud(){
 $('progress').textContent='已通关 '+wins.size+' / '+stages.length;
 $('goal').textContent=stage.goal;
 for(const [id,n] of Object.entries({best,bait,caught,score,count:book.size}))$(id).textContent=n;
 spots.forEach((b,i)=>{b.disabled=state!=='ready';b.setAttribute('aria-pressed',String(i===zone))});
 updateBook();
 $('action').textContent={ready:'抛竿',cast:'抛竿中',wait:'等咬钩',bite:'快提竿！',reel:'按住收线',show:'查看渔获',end:canAdvance()?'下一关':'重试本关'}[state];
 $('action').disabled=['cast','wait','show'].includes(state);
}
function enter(next,msg){
 state=next;timer=0;$('message').textContent=msg;hud();
}
function reset(){
 picker.value=stage.n;album.selectedIndex=stage.group;
 bait=10;caught=score=line=force=0;held=success=false;
 enter('ready','10 份鱼饵，钓到 '+stage.goal+' 条就过关！');
}
function select(i){
 if(state!=='ready')return;
 zone=i;enter('ready',['浅滩 · 适合练习','湖心 · 鱼儿更有力','深潭 · 大鱼高分'][i]);
}
spots.forEach((b,i)=>b.onclick=()=>{select(i);b.blur()});
function fishPoints(id){return 10+fishZone(id)*15+id%4*5}
function press(){
 if(state==='end'){
  if(canAdvance())changeStage(stages[stage.n]);
  else reset();
  return;
 }
 if(state==='ready'){
  bait--;line=force=0;success=false;
  const r=Math.random();
  fish=stage.group*perGroup+zone*4+(r<.38?0:r<.69?1:r<.91?2:3);
  points=fishPoints(fish);
  wait=1+Math.random()*1.8;
  enter('cast','鱼饵飞出去啦！');
 }else if(state==='bite'||state==='reel'){
  held=true;
  if(state==='bite')enter('reel','按住收线，拉力变红就松手');
 }
}
function finish(ok,msg){
 success=ok;held=false;
 if(ok){
  caught++;score+=points;book.add(fish);stock[fish]++;saveStock();
 }
 enter('show',msg);
}
function update(dt){
 time+=dt;timer+=dt;
 if(state==='cast'&&timer>=.55)enter('wait','看好浮漂，等它下沉…');
 else if(state==='wait'&&timer>=wait)enter('bite','咬钩啦！快按住提竿！');
 else if(state==='bite'&&timer>stage.biteTime-zone*.2)finish(false,'鱼游走了，下次快一点！');
 else if(state==='reel'){
  force=Math.max(0,force+dt*(held?stage.pull+zone*13+fish%4*3+stage.surge*Math.sin(timer*5):-88));
  line=Math.max(0,line+dt*(held?stage.reelSpeed:-7));
  const warning=force>=76?'快松手！让拉力降下来':held?'正在收线…':'再按住，继续收线！';
  if($('message').textContent!==warning)$('message').textContent=warning;
  if(force>=100)finish(false,'拉力太大，鱼线断了！');
  else if(line>=100)finish(true,'钓到了 '+names[fish]+'！ +'+points+' 分');
  else if(timer>13)finish(false,'鱼挣脱了，再试试！');
 }else if(state==='show'&&timer>1.7){
  if(!bait){
   best=Math.max(best,score);
   try{localStorage.lakeBest=best}catch{}
   let result='再接再厉！';
   if(caught>=stage.goal){
    wins.add(stage.n);
    picker.options[stage.n-1].text=label(stage);
    try{localStorage.lakeWins=JSON.stringify([...wins])}catch{}
    result=wins.size===stages.length?'50 关全通！':'第 '+stage.n+' 关通过！';
   }
   enter('end',result+'钓到 '+caught+' 条，得 '+score+' 分');
  }else{
   line=force=0;
   enter('ready',caught>=stage.goal?'已达标！继续挑战高分':'选好钓点，再抛一竿吧');
  }
 }
 $('line').value=line;$('force').value=force;
}
function oval(col,x,y,w,h){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function path(col,...p){
 c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill();
}
function stroke(col,width,x,y,a,b,u,v){
 c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke();
}
function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function resize(){
 W=canvas.clientWidth/canvas.clientHeight*500;
 canvas.width=Math.round(W*2);canvas.height=1000;c.scale(2,2);
 const sky=c.createLinearGradient(0,0,0,500);
 const palettes=[
  ['#8070b2','#ff9a80','#ffdd94','#66bdb8','#267891','#153e63'],
  ['#539dcc','#a7e9c5','#fff4af','#5ed5ac','#238e89','#174654'],
  ['#aa7ad6','#ffb2cc','#ffdebb','#97bdd9','#4f81b5','#453969'],
  ['#4377bf','#7fd8fc','#fff9e2','#30c5d4','#0d80aa','#13406a'],
  ['#d25769','#ff9745','#ffdf81','#ffb66d','#ae6465','#593754'],
  ['#8298b9','#bbced4','#ffe3ce','#9acccc','#547e95','#384362'],
  ['#6244a2','#e587c0','#ffc3b4','#a48ddd','#695692','#332d61'],
  ['#478e92','#a0d5bf','#ffe6af','#52cdb6','#197877','#124054'],
  ['#1d275e','#604a9f','#ffad95','#5969ac','#2f5081','#191b41'],
  ['#101942','#35457c','#96ccee','#438aaa','#214770','#131738']
 ];
 palettes[stage.lake].forEach((col,i)=>sky.addColorStop([0,.23,.405,.41,.65,1][i],col));
 rect(sky,0,0,W,500);
 if(stage.lake>=8)for(let i=0;i<80;i++)oval('#fffbd9',Math.random()*W,Math.random()*118,1.3,1.3);
 oval('#ffefae44',W*.7,150,94,94);oval(stage.lake>=8?'#edffff':'#fff2ab',W*.7,150,66,66);
 for(let i=0;i<12;i++)oval('#ffddbb66',i*111%W,65+i*7,27+i*3,3);
 for(let j=0;j<3;j++){
  const col=['#ad7290','#765781','#424470'][j];
  for(let i=-1;i<=8;i++){
   const x=i*W/7,y=112+26*j+34*Math.sin(i*1.34+j);
   path(col,x-180,205,x,y,x+170,205);
  }
 }
 for(let i=0;i<W;i+=9){
  const h=10+Math.random()*35*(1+Math.cos(i*.009));
  path('#32375d',i-13,205,i,205-h,i+13,205);
 }
 for(let i=0;i<160;i++)oval('#e9ffed33',Math.random()*W,205+Math.random()*292,4+Math.random()*22,1);
 for(let i=0;i<46;i++)oval('#ffdc9277',W*.7+Math.sin(i*17)*38,210+i*3,4+Math.random()*34,1.6);
 back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;back.getContext('2d').drawImage(canvas,0,0);
}
// 图鉴和钓上来的鱼共用同一套画法。图鉴把摆尾时间固定在第一帧。
function swimmer(species,x,y,r,col,pen=c,clock=time){
 const group=Math.floor(species/perGroup),id=species%perGroup;
 const base=col||colors[species],fin=col||fins[species];
 pen.save();pen.translate(x,y);pen.scale(r,r);
 const h=[.32,.48,.78,.58,.68,.45,.54,.66,.46,.56,.41,.51][id];
 function dot(color,u,v,w,z){
  pen.beginPath();pen.ellipse(u,v,w,z,0,0,Math.PI*2);pen.fillStyle=color;pen.fill();
 }
 function triangle(color,a,b,d,e,f,g){
  pen.beginPath();pen.moveTo(a,b);pen.lineTo(d,e);pen.lineTo(f,g);pen.fillStyle=color;pen.fill();
 }
 const tail=(id===1||id===7?.84:.58)+.08*Math.sin(clock*8+id);
 for(const side of [-1,1])triangle(fin,-.5,0,-1.5,side*tail,-1.17,-side*.06);
 triangle(fin,-.73,-.1,-.48,-h-(id===9?.5:.25),.42,-.19);
 if(id===2||id===6)for(let j=0;j<5;j++)triangle(fin,-.72+j*.19,-.25,-.6+j*.19,-h-.16,-.36+j*.19,-.28);
 // 花瓣尾、枫叶鳍、晶簇和星灯触须也出现在水下剪影中。
 if(group===1){
  for(const side of [-1,1]){
   dot(fin,-1.21,side*tail*.54,.34,tail*.48);
   dot(base,-1.27,side*tail*.54,.17,tail*.27);
  }
 }else if(group===2){
  for(let j=-1;j<=1;j++){
   const u=-.34+j*.33;
   triangle(fin,u-.24,-h*.54,u-.23,-h-.36+Math.abs(j)*.16,u+.25,-h*.54);
  }
 }else if(group===3){
  for(let j=-1;j<=1;j++){
   const u=-.24+j*.34,v=-h-.4+Math.abs(j)*.18;
   triangle(fin,u-.24,-h*.5,u,v,u+.25,-h*.5);
   triangle(col||'#d6ffff',u,-h*.5,u,v,u+.17,-h*.5);
  }
 }else if(group===4){
  const u=.85+.09*Math.sin(clock*3),v=-h-.19;
  pen.strokeStyle=col||'#bdfdff';pen.lineWidth=.045;
  pen.beginPath();pen.moveTo(.23,-h*.7);pen.quadraticCurveTo(.42,v-.23,u,v);pen.stroke();
  dot(col||'#fff3a4',u,v,.13,.13);
 }
 const fill=pen.createLinearGradient(0,-h,0,h);
 fill.addColorStop(0,fin);fill.addColorStop(.46,base);fill.addColorStop(1,'#fff9e2');
 dot(col||fill,0,0,1,h);
 if(!col){
  pen.save();pen.clip();
  if(id===0||id===5)dot(id===0?'#ffffff':'#ff4a86',-.1,0,1,.064);
  if(id===2||id===4||id===9)for(let j=0;j<4;j++)dot(fin,-.69+j*.29,-h*.5,.064,h*.86);
  if(id===3||id===7){
   dot(fin,-.65,-.1,.21,.34);dot(fin,.16,-.45,.28,.29);
   dot(id===3?'#ef4928':'#fffceb',-.13,.08,.24,.23);
  }
  if(id===5||id===6)for(let j=0;j<12;j++)dot('#223961',-.74+j%6*.19,-.32+Math.floor(j/6)*.17+Math.sin(j)*.05,.038,.038);
  if(id===10||id===11)for(let j=0;j<5;j++){
   const u=-.78+j*.24,color=id===10?'#ffdb77':'#fffacc';
   triangle(color,u-.1,-.12,u,-.3,u+.1,-.12);triangle(color,u-.1,-.12,u,.04,u+.1,-.12);
  }
  if(group===1){
   for(let j=0;j<5;j++){
    const angle=j*Math.PI*2/5;
    dot('#fff2fb',-.32+Math.cos(angle)*.15,-.08+Math.sin(angle)*.15,.097,.097);
   }
   dot('#ffb624',-.32,-.08,.084,.084);
  }else if(group===2){
   triangle('#ffdc74',-.97,0,.2,-h*.46,-.2,.04);
   triangle('#ffec9d',-.97,0,.2,h*.46,-.2,-.04);
  }else if(group>=3){
   for(let j=0;j<3;j++){
    const u=-.63+j*.34,v=j===1?-.15:0;
    const shine=group===3?'#d6ffff':'#fff4a1';
    triangle(shine,u-.1,v,u,v-.18,u+.1,v);
    triangle(shine,u-.1,v,u,v+.18,u+.1,v);
    if(group===4)dot(shine,u,v,.18,.03);
   }
  }
  pen.restore();
  triangle(fin,.15,.06,-.41,.14,-.22,h*.92);
  dot('white',.59,-.08,.18,.18);dot('#162641',.63,-.08,.117,.117);dot('white',.66,-.13,.04,.04);
  pen.strokeStyle='#2b3149';pen.lineWidth=.034;pen.lineCap='round';
  pen.beginPath();pen.moveTo(.76,.09);pen.quadraticCurveTo(.82,.17,.94,.08);pen.stroke();
  if(id===8||id===11)for(const side of [-1,1]){
   pen.strokeStyle=id===8?'#b1edff':'#ffcf57';
   pen.beginPath();pen.moveTo(.86,.11);pen.quadraticCurveTo(1.34,side*.18,1.39,side*.45);pen.stroke();
  }
 }
 pen.restore();
}
function cat(){
 const fur='#f89a40',dark='#392439';
 for(const x of [32,152]){rect('#623744',x,345,22,85);oval('#192f53aa',x+10,430,30,6)}
 rect('#673846',0,333,214,23);rect('#e99a58',0,325,214,14);
 for(let i=0;i<6;i++)rect('#80434b',i*38,325,3,14);
 stroke(fur,19,107,307,28,351,44,278+Math.sin(time*3)*9);
 oval(fur,117,288,45,42);oval('#fff0d2',140,296,27,30);
 path(fur,71,239,72,180,113,210,161,179,166,246);
 path('#dc6064',80,212,80,196,99,209);path('#dc6064',138,209,155,192,154,219);
 oval(fur,119,238,52,39);oval('#ffebc8',131,251,36,21);
 for(const x of [100,116,132])path('#c46231',x-6,202,x+5,202,x,219);
 for(const x of [112,152]){
  oval(dark,x,235,5,7);oval('white',x+1,232,2,2);
  oval('#ff8673',x,247,8,4);
 }
 path(dark,127,244,138,244,132,249);
 stroke(dark,2,123,251,128,257,132,249);stroke(dark,2,132,249,139,257,143,251);
 for(let i=0;i<2;i++)stroke(dark,2,70,244+i*8,80,244+i*7,90,246+i*5);
 oval('#fff1cf',159,320,20,10);
}
function spot(i){return 258+(W-310)*(i+.16)/2.16}
function draw(){
 c.drawImage(back,0,0,W,500);
 for(let i=0;i<11;i++){
  const x=(i*91+time*(12+i*2))%(W+150)-60;
  swimmer(stage.group*perGroup+i,x,257+i*22+Math.sin(time+i)*7,15+i*1.3,'#102e503e');
 }
 cat();
 const pull=state==='reel',lift=state==='show'&&success;
 const tipX=264+(pull?23:0),tipY=137+(pull?force*.58:0)-(lift?48:0);
 stroke('#38243b',7,137,307,221,tipY-24,tipX,tipY);
 stroke('#ffce68',3,137,307,221,tipY-24,tipX,tipY);
 oval('#482947',158,281,14,14);oval('#ffc36c',158,281,8,8);
 oval('#fff0d1',148,282,14,10);
 const t=state==='cast'?timer/.55:1;
 const progress=pull?line/100:0;
 let x=spot(zone)*(1-progress)+237*progress,y=333+zone*25+Math.sin(time*4)*4;
 if(state==='ready'){
  for(let i=0;i<3;i++){
   c.beginPath();c.ellipse(spot(i),333+i*25,30,9,0,0,Math.PI*2);
   c.strokeStyle=i===zone?'#ffe58b':'#ffffff80';c.lineWidth=3;c.stroke();
  }
 }
 if(state==='cast'){x=tipX+(x-tipX)*t;y=tipY+(y-tipY)*t-130*Math.sin(Math.PI*t)}
 if(state==='bite')y+=23+Math.sin(time*25)*10;
 if(pull){x+=11*Math.sin(time*11);y+=Math.sin(time*9)*8}
 if(lift){x=Math.min(W*.69,382);y=213+8*Math.sin(time*4)}
 if(state==='ready'||state==='end'||(state==='show'&&!success)){x=tipX+12;y=tipY+72}
 stroke('#fff7dc',1.8,tipX,tipY,(tipX+x)/2,(tipY+y)/2+(pull?0:27),x,y);
 if(lift){swimmer(fish,x-36,y+8,47);return}
 if(['wait','bite','reel'].includes(state)){
  c.beginPath();c.ellipse(x,y,34+Math.sin(time*5)*7,9,0,0,Math.PI*2);c.strokeStyle='#d4ffffaa';c.lineWidth=2;c.stroke();
  if(state!=='wait'||wait-timer<.8)swimmer(fish,x-21,y+20,30+zone*6,pull?null:'#18345688');
 }
 oval('white',x,y-5,11,15);oval('#ff473e',x,y-11,11,10);rect('#ff473e',x-2,y-30,4,18);
 if(state==='bite'){
  oval('#ffda57',x,y-69,22,22);c.font='bold 32px system-ui';c.fillStyle='#642a25';c.textAlign='center';c.fillText('!',x,y-58);
 }
}
for(const el of [canvas,$('action')]){
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();el.setPointerCapture(e.pointerId);
  if(el===canvas&&state==='ready'){
   const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width;
   select([0,1,2].sort((a,b)=>Math.abs(x-spot(a))-Math.abs(x-spot(b)))[0]);
  }
  press();
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>held=false;
 el.oncontextmenu=e=>e.preventDefault();
}
$('reset').onclick=()=>{reset();$('reset').blur()};
$('action').onclick=e=>{if(e.detail===0){press();held=false}};
addEventListener('keydown',e=>{
 if(trade.open||e.target===picker||e.target===album||e.target.closest?.('#book button'))return;
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
  e.preventDefault();select((zone+(e.code==='ArrowLeft'?2:1))%3);
 }
 if(e.code==='Space'){
  e.preventDefault();if(!e.repeat)press();
 }
});
addEventListener('keyup',e=>{if(e.code==='Space')held=false});
addEventListener('blur',()=>held=false);
addEventListener('resize',resize);
function frame(now){
 if(!document.hidden&&!trade.open){update(Math.min(.05,(now-last)/1000||0));draw()}
 last=now;requestAnimationFrame(frame);
}
resize();reset();draw();requestAnimationFrame(frame);
