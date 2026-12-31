const $=id=>document.getElementById(id),field=$('field');
let g=field.getContext('2d');g.scale(2,2);
const seeds=[
 ['流星兰',60,110,'向右发射星弹，放在后排保护整条路。'],
 ['蜜灯草',40,85,'每 6 秒自动收集 25 点月露。'],
 ['寒铃花',85,100,'冰晶能让同一路的僵尸减速。'],
 ['石甲莲',45,520,'能扛住多次攻击，适合挡在前面。'],
 ['移栽铲',0,0,'挖走一株植物，返还一半月露，向下取整。'],
 ['焰果',75,60,'同路僵尸靠近就爆开，伤害周围三路的敌人，只用一次。'],
 ['甘霖菇',65,100,'每 3 秒给周围八格的受伤植物各恢复 35 点生命。'],
 ['雷藤',120,95,'从同路前方开始放电，最多连续击中 3 只附近的僵尸。'],
 ['尖刺球',70,260,'抵挡僵尸，持续反伤每只正在啃咬它的敌人。']
];
const nights=[
 ['萤火溪',14,3.4,1,'#245c51','#306b58'],
 ['薄雾林',22,2.7,1.55,'#274c5a','#305c67'],
 ['紫月岭',30,2.15,2.05,'#3e4162','#514d70']
];
const chapters=[
  ['星露谷','#273968','#23564c','#326b5c','星沙滩 风铃坡 露珠桥 森林门 青石径 月牙湖 萤火堡'],
  ['珊瑚湾','#103e69','#1d5265','#266478','潮声岸 贝壳滩 灯鱼湾 蓝鲸港 水晶礁 海星岛 浪花桥 海螺塔 深海沟 潮汐殿'],
  ['琥珀山','#603459','#624552','#754e56','枫林道 橙光丘 红叶坡 云杉林 金穗田 蜜糖溪 暮色岩 琉璃桥 霞光峰 琥珀城'],
  ['极光原','#203964','#305475','#3d6386','初雪镇 松雪林 霜花湖 白熊谷 冰凌桥 雪松岗 风雪崖 银霜塔 极光河 冰晶宫'],
  ['月影城','#52226a','#493863','#574975','星尘路 暗香园 紫藤巷 流光井 弦月桥 幻星台 夜幕门 天镜湖 星辰塔 满月之巅']
];
for(const [,sky,base,alt,names] of chapters){
  for(const name of names.split(' ')){
    const n=nights.length;
    nights.push([name,28+n,2.13-(n-3)*.021,2.05+(n-3)*.025,base,alt,sky]);
  }
}
const finale=n=>n===nights.length-1;
const bossNight=n=>(n+1)%10===0;
const types=[
 ['纸符僵尸',86,29,21,100],
 ['疾风僵尸',65,52,23,150],
 ['铜甲僵尸',285,29,40,250],
 ['金冠首领',500,23,54,600]
];
let level,state,dew,lives,score,kills,selected,plants,foes,shots,effects,queue,elapsed,last=0,clock=0,cursor,aiming,beam;
const bgm=$('bgm'),musicButton=$('music');
bgm.volume=0.38;
let musicOn=true;
function updateMusic(){
  musicButton.textContent=musicOn?'♫ 开':'♫ 关';
  musicButton.setAttribute('aria-pressed',String(musicOn));
  if(!musicOn||document.hidden||state!=='play'){bgm.pause();return}
  if(bgm.paused)bgm.play().catch(error=>{
    if(error.name==='AbortError')return;
    musicOn=false;updateMusic();
  });
}
musicButton.onclick=()=>{musicOn=!musicOn;updateMusic();musicButton.blur()};
document.addEventListener('visibilitychange',updateMusic);
const cards=[];
const center=i=>({x:143+i%7*96,y:159+Math.floor(i/7)*96,row:Math.floor(i/7)});
function hint(msg){$('hint').textContent=msg}
function sync(){
  $('dew').textContent=Math.floor(dew);
  $('life').textContent='♥'.repeat(lives)||'0';
  $('kills').textContent=kills+' / '+nights[level][1];
  $('score').textContent=score;
  cards.forEach((b,i)=>{
    b.setAttribute('aria-pressed',selected===i);
    b.classList.toggle('poor',dew<seeds[i][1]);
  });
  $('pause').textContent=state==='paused'?'继续':'暂停';
  $('pause').disabled=!['play','paused'].includes(state);
  $('go').textContent=({ready:'开始守夜',paused:'继续守夜',won:finale(level)?'再玩一轮':'下一关',lost:'再试一次',play:beam>=5?'释放月华':'月华 '+beam+'/5'})[state];
  $('go').disabled=state==='play'&&beam<5;
}
// 每组四只，数字表示相对起始行，下一波轮换主攻方向。
const formations=[
  ['四路轮攻',[0,1,2,3]],
  ['两路夹击',[0,2,0,2]],
  ['中路突袭',[1,2,1,3]],
  ['交叉快攻',[0,3,1,2]],
  ['连续冲锋',[0,0,2,1]]
];
function planWaves(n){
  const [,count,gap]=nights[n],chapter=Math.floor(n/10);
  let at=2;
  for(let i=0;i<count;i++){
    const wave=Math.floor(i/4),slot=i%4;
    const pattern=wave===0?[1,3,0,2]:formations[n%5][1];
    const row=(pattern[slot]+n+wave*(n%5===1?1:3))%4;
    const mix=(wave*7+slot*3+n)%12;
    let type=wave===0?0:mix<3+Math.floor(chapter/2)?2:mix<7+chapter?1:0;
    if(bossNight(n)&&i===count-1)type=3;
    queue.push({at,row,type});
    at+=gap*(n%5===3&&slot%2===0 ? .55 : 1)+(slot===3?1.5:0);
  }
}
function reset(n){
  level=n;$('level').selectedIndex=n;
  $('label').textContent=(n+1)+' · '+nights[n][0];
  state='ready';updateMusic();dew=260;lives=3;
  score=kills=elapsed=beam=0;cursor=8;aiming=false;selected=0;
  plants=Array(28).fill(null);foes=[];shots=[];effects=[];queue=[];
  if(n<3){
    // 每四只组成一波，入场前在对应行亮起警示灯。
    for(let i=0;i<nights[n][1];i++){
      const wave=Math.floor(i/4);
      const row=n>0&&wave>0&&i%4===3?(wave+n)%4:([1,3,0,2][i%4]+wave+n)%4;
      const type=(n>0&&i%6===5)||(n===2&&i%6===2)?2:(i>=4&&i%(n===2?2:3)===1?1:0);
      queue.push({at:2+i*nights[n][2]+wave*1.5,row,type});
    }
  }else{
    planWaves(n);
  }
  if(n>=3){
    hint(bossNight(n)?'金冠首领会在最后一波出现！试试寒铃花搭配雷藤。':'第 '+(n+1)+' 夜 · '+formations[n%5][0]+'。先布阵，再开始守夜。');
    sync();return;
  }
  hint('先点击花圃种下流星兰，再开始守夜。守住左侧的四盏灯！');sync();
}
function action(){
  if(state==='won')return reset((level+1)%nights.length);
  if(state==='lost')return reset(level);
  if(state==='play'){
    if(beam<5)return;
    beam=0;
    for(const f of foes){f.hp-=95;f.slow=2.5}
    effect(450,90,'月华绽放！','#fff499');
    clearFoes();sync();return;
  }
  state='play';updateMusic();hint('右侧红箭头预告来敌。击退 5 只后按空格，用月华攻击全场。');sync();
}
function pause(){
  if(state==='paused')return action();
  if(state==='play'){state='paused';updateMusic();hint('守夜已暂停，按 P 或点继续。');sync()}
}
function select(i){selected=i;hint(seeds[i][3]);sync()}
function plant(i){
  if(!['play','ready'].includes(state)||i<0||i>=28)return;
  const p=plants[i];
  if(selected===4){
    if(!p)return hint('请选择一株要挖走的植物。');
    dew+=Math.floor(seeds[p.kind][1]/2);plants[i]=null;hint('已收回一半月露。');sync();return;
  }
  if(p)return hint('这里已经种了植物，可以用移栽铲挖走。');
  const [name,cost,hp]=seeds[selected],pos=center(i);
  if(foes.some(f=>f.row===pos.row&&Math.abs(f.x-pos.x)<35))return hint('格子被僵尸占住了。');
  if(dew<cost)return hint('月露不够啦！开始守夜后会自动增加。');
  dew-=cost;plants[i]={...pos,kind:selected,hp,cool:selected===1?6:selected===6?3:0};
  hint('种下了'+name+'。'+(state==='ready'?'准备好了就点「开始守夜」。':seeds[selected][3]));sync();
}
function effect(x,y,label,color){effects.push({x,y,label,color,life:.88})}
function clearFoes(){
  foes=foes.filter(f=>{
    if(f.hp>0)return true;
    const bonus=types[f.type][4];
    kills++;score+=bonus;dew+=12;beam=Math.min(5,beam+1);
    effect(f.x,f.y,'+'+bonus,'#ffed96');sync();return false;
  });
  if(!queue.length&&!foes.length&&lives>0){
    state='won';updateMusic();score+=lives*100;hint('每颗剩余的心奖励 100 分！');sync();
  }
}
function discharge(p){
  let target=foes.filter(f=>f.hp>0&&f.row===p.row&&f.x>=p.x).sort((a,b)=>a.x-b.x)[0];
  if(!target)return;
  const chain=[p];
  while(target&&chain.length<=3){
    const from=chain[chain.length-1];
    effects.push({bolt:true,x:from.x,y:from.y,endX:target.x,endY:target.y,life:.23});
    target.hp-=42;target.hit=.14;
    chain.push(target);
    const distance=f=>Math.hypot(f.x-target.x,f.y-target.y);
    target=foes.filter(f=>f.hp>0&&!chain.includes(f)&&distance(f)<=175)
      .sort((a,b)=>distance(a)-distance(b))[0];
  }
  p.cool=1.65;
}
function update(dt){
  if(state!=='play')return;
  elapsed+=dt;
  const old=Math.floor(dew);dew+=dt*4;
  if(old!==Math.floor(dew))sync();
  while(queue.length&&elapsed>=queue[0].at){
    const {row,type}=queue.shift(),hp=Math.round(types[type][1]*nights[level][3]);
    foes.push({row,type,hp,max:hp,x:869,y:159+row*96,slow:0,hit:0});
  }
  plants.forEach((p,i)=>{
    if(!p||p.kind===3||p.kind===8)return;
    p.cool-=dt;
    if(p.cool>0)return;
    if(p.kind===5){
      if(foes.some(f=>f.hp>0&&f.row===p.row&&Math.abs(f.x-p.x)<=72)){
        for(const f of foes){
          if(Math.abs(f.row-p.row)<=1&&Math.abs(f.x-p.x)<=144){f.hp-=170;f.hit=.2}
        }
        effects.push({blast:true,x:p.x,y:p.y,life:.45});
        plants[i]=null;
      }
      return;
    }
    if(p.kind===6){
      for(const q of plants){
        if(!q||q===p||Math.abs(q.x-p.x)>96||Math.abs(q.row-p.row)>1)continue;
        const heal=Math.min(35,seeds[q.kind][2]-q.hp);
        if(heal>0){q.hp+=heal;effect(q.x,q.y-20,'+'+Math.ceil(heal),'#9fffc9')}
      }
      p.cool=3;return;
    }
    if(p.kind===7)return discharge(p);
    if(p.kind===1){p.cool=6;dew+=25;effect(p.x,p.y-24,'+25','#b2fff3');sync()}
    else if(foes.some(f=>f.row===p.row&&f.x>p.x)){
      shots.push({x:p.x+14,y:p.y-6,row:p.row,ice:p.kind===2});
      p.cool=p.kind===2?1.25:.95;
    }
  });
  for(const s of shots){
    s.x+=dt*410;
    const f=foes.filter(v=>v.hp>0&&v.row===s.row&&Math.abs(v.x-s.x)<29).sort((a,b)=>a.x-b.x)[0];
    if(f){f.hp-=24;if(s.ice)f.slow=2;f.hit=.12;s.x=999}
  }
  shots=shots.filter(s=>s.x<910);
  for(const f of foes){
    if(f.hp<=0)continue;
    f.hit-=dt;f.slow-=dt;
    const target=plants.findIndex(p=>p&&p.row===f.row&&f.x>=p.x&&f.x-p.x<=50);
    f.attack=target>=0;
    if(f.attack){
      if(plants[target].kind===8){
        f.hp-=dt*38;
        if(f.hit<=-.3){f.hit=.08;effect(f.x,f.y-6,'✦','#ffdb73')}
      }
      if((plants[target].hp-=dt*types[f.type][3])<=0)plants[target]=null;
    }else f.x-=types[f.type][2]*dt*(f.slow>0?.44:1);
    if(f.x<65){
      f.escaped=true;lives--;effect(82,f.y,'−1 ♥','#ff9c90');sync();
      if(!lives){state='lost';updateMusic();hint('三盏心灯都熄灭了，试试把石甲莲种在前面。');sync();return}
    }
  }
  foes=foes.filter(f=>!f.escaped);clearFoes();
  effects=effects.filter(e=>{if(!e.bolt&&!e.blast)e.y-=dt*48;return (e.life-=dt)>0});
}
const TAU=Math.PI*2;
function oval(x,y,w,h,c,r=0){
  g.beginPath();g.ellipse(x,y,w,h,r,0,TAU);g.fillStyle=c;g.fill();
}
function box(x,y,w,h,r,c){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function line(x,y,X,Y,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.stroke();
}
function star(x,y,r,c,n=5){
  g.beginPath();
  for(let i=0;i<n*2;i++){
    const a=i*Math.PI/n-Math.PI/2,d=i%2?r*.48:r;
    g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
  }
  g.closePath();g.fillStyle=c;g.fill();
}
function text(msg,x,y,size,c){
  g.fillStyle=c;g.font='bold '+size+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(msg,x,y);
}
function sprout(k,t){
  if(k===4){
    line(-17,22,20,-26,9,'#ce915a');oval(18,-23,10,10,'#ffa855');oval(18,-23,5,5,'#292744');
    box(-36,7,30,24,8,'#a1b3d5');oval(-26,24,12,14,'#c5dbef');return;
  }
  oval(0,28,33,10,'#10283688');
  line(0,22,0,-4,9,'#75c758');
  for(const side of [-1,1]){
    oval(side*16,20,19,10,'#259563',-side*.46);
    oval(side*15,16,17,7,'#8ed863',-side*.46);
  }
  g.save();g.translate(0,Math.sin(t*3)*2-6);
  if(k===0){
    for(let i=0;i<6;i++){
      const a=i*TAU/6+t*.35;
      oval(Math.cos(a)*18,Math.sin(a)*18,17,10,'#f079ac',a);
      oval(Math.cos(a)*14,Math.sin(a)*14,13,6,'#ffc2d7',a);
    }
    star(0,0,24,'#fff09d');
  }else if(k===1){
    g.shadowColor='#ffbc46';g.shadowBlur=19;
    oval(0,0,24,28,'#ffa830');g.shadowBlur=0;
    oval(0,4,19,21,'#ffeb74');
    for(let i=-1;i<=1;i++)oval(i*14,-21,8,14,'#6bbb55',i*.85);
    star(9,-11,6,'white',4);
  }else if(k===2){
    line(-19,17,-19,-10,5,'#7fdcff');oval(-19,-12,16,11,'#5cb7ef',-.55);
    oval(5,-5,21,23,'#7fdcff');box(-21,0,52,14,7,'#a6f3ff');star(5,-24,14,'#dcfffc',6);
  }else if(k===5){
    oval(0,2,27,25,'#cb3442');oval(-2,-2,24,22,'#ff6546');
    oval(-12,-12,8,4,'#ffbd75',-.5);
    line(1,-21,9,-30,5,'#693943');star(11,-30,9+Math.sin(t*7)*2,'#ffde58');
    oval(-8,-24,12,5,'#a1df59',.4);
  }else if(k===6){
    box(-17,-9,34,33,12,'#fff1c9');
    oval(0,-17,27,18,'#23bda9');box(-33,-18,66,12,6,'#86f3d3');
    box(-3,-32,6,17,1,'white');box(-9,-27,18,6,1,'white');
    for(const s of [-1,1])oval(s*23,6,4,7,'#78dbff');
  }else if(k===7){
    for(const s of [-1,1]){
      line(s*13,13,s*30,-16,6,'#8468ce');star(s*30,-18,9,'#ffde5c',4);
    }
    oval(0,1,21,23,'#b897ff');
    g.fillStyle='#ffef76';g.beginPath();
    for(const [x,y] of [[-1,-36],[12,-36],[3,-23],[13,-23],[-5,-5],[0,-18],[-10,-18]])g.lineTo(x,y);
    g.fill();
  }else if(k===8){
    star(0,0,38,'#ffdc88',13);oval(0,0,26,26,'#30ad79');oval(0,0,17,25,'#8ada69');
    for(const s of [-1,1])for(const y of [-12,9])star(s*18,y,5,'#fff2aa',4);
    star(-4,-23,10,'#fc75a3',6);
  }else{
    for(let i=-2;i<=2;i++)oval(i*13,1+Math.abs(i)*6,12,26,'#8297d8',i*.43);
    box(-26,-20,52,48,15,'#555c9c');box(-24,-23,48,41,13,'#bac9eb');
    star(0,-20,12,'#89ffe2',4);
  }
  for(const x of [-6,7])oval(x+2,2,2.7,4.1,'#252143');
  line(0,8,4,8,2,'#50334a');g.restore();
}
function zombie(f){
  const big=f.type>=2,fast=f.type===1,t=clock*(fast?12:7);
  g.save();g.translate(f.x,f.y);
  oval(0,31,32,10,'#13213677');
  for(const i of [-1,1])box(i*11-9,15+Math.sin(t)*i*6,16,18,5,'#17132c');
  g.translate(f.attack?-5+Math.sin(t*2)*4:0,Math.cos(t)*2);
  if(big)g.scale(1.12,1.12);
  box(-19,-10,39,35,8,big?'#bf603d':fast?'#cb4175':'#604897');
  line(-13,4,-31,0,10,'#92c99e');line(11,7,-12,7,9,'#82bda2');
  box(-25,-33,46,33,10,'#92c99e');
  for(const x of [-16,2]){
    oval(x,-15,6,7,'#34244a');oval(x-2,-15,3,3,'#ffca60');
  }
  line(-17,-5,-7,-5,3,'#39294c');
  box(-13,-6,4,6,1,'#fff5c7');
  if(fast)line(10,-22,34,-30,7,'#ff6582');
  if(big)for(const y of [1,10,19])line(-13,y,16,y,5,'#ffc271');
  box(-23,-40,39,16,6,big?'#bc7847':'#282449');
  box(-29,-31,52,7,3,big?'#ffbc63':fast?'#fc6897':'#9577d2');
  box(-11,-31,10,16,1,'#ffd980');line(-8,-26,-4,-23,2,'#bb4e42');
  if(f.type===3){
    box(-23,-41,40,10,2,'#ffb725');
    for(const x of [-19,-3,13])star(x,-42,9,'#ffeb73');
    oval(-3,-36,4,4,'#f14774');
  }
  if(f.slow>0)star(21,-7,13,'#7ffaff',6);
  if(f.hit>0)star(-20,-5,14,'#fffbc6',6);
  g.restore();
}
function bar(x,y,ratio,c){
  box(x-27,y,54,6,3,'#131932');box(x-26,y+1,52*ratio,4,2,c);
}
function draw(){
  const sky=g.createLinearGradient(0,0,0,540);
  sky.addColorStop(0,nights[level][6]||['#22265a','#113d59','#4a235d'][level]);sky.addColorStop(1,'#16172e');
  g.fillStyle=sky;g.fillRect(0,0,900,540);
  for(let j=0;j<56;j++)star(j*173%900,j*43%100,2+j%4,'#fff4b2',4);
  g.shadowColor='#fff3bc';g.shadowBlur=28;oval(746,61,38,38,'#ffedb3');g.shadowBlur=0;
  for(let i=0;i<19;i++)oval(i*54,119,62,30+i*23%42,'#162742');
  for(let i=0;i<25;i++){
    const x=i*38;line(x,110,x,72,8,'#573956');oval(x,73,4,4,'#ffac61');
  }
  line(0,90,900,90,7,'#8e605e');
  text(nights[level][0]+'  ·  第 '+(level+1)+' 夜',450,42,27,'#fff1c2');
  for(let i=0;i<28;i++){
    const p=center(i);
    box(p.x-47,p.y-47,94,94,12,nights[level][4-(i%2)]);
    oval(p.x,p.y+14,32,14,'#101f3438');
    for(let j=0;j<4;j++)oval(p.x+((i*27+j*13)%80)-40,p.y+((i*7+j*27)%77)-38,2,3,'#a2f0bb44',.6);
    if(i===cursor&&aiming){g.strokeStyle='#ffe488';g.lineWidth=4;g.strokeRect(p.x-43,p.y-43,86,86)}
  }
  for(let r=0;r<4;r++){
    const y=159+r*96;
    box(26,y-21,39,57,6,'#5b5068');box(31,y-13,29,24,4,'#ffb146');
    star(45,y,14,'#fff792',4);box(19,y-27,53,8,4,'#9485a3');
    if(queue.some(q=>q.row===r&&q.at-elapsed<=3))text('◀',803,y,33,'#ff806a');
  }
  for(let i=0;i<66;i++)oval((i*149+clock*3)%900,513+Math.sin(i+clock*.9)*12,2+i%3,3,'#fff68999');
  plants.forEach((p,i)=>{
    if(!p)return;
    g.save();g.translate(p.x,p.y);sprout(p.kind,clock+i);g.restore();
    if(p.hp<seeds[p.kind][2])bar(p.x,p.y+36,p.hp/seeds[p.kind][2],'#95ffaf');
  });
  for(const f of foes){zombie(f);if(f.hp<f.max)bar(f.x,f.y+36,f.hp/f.max,'#ff896a')}
  for(const s of shots)star(s.x,s.y,12,s.ice?'#71ffff':'#ffde67',s.ice?6:5);
  for(const e of effects){
    if(e.bolt){
      const mx=(e.x+e.endX)/2+12,my=(e.y+e.endY)/2-13;
      for(const [w,c] of [[8,'#a167fc'],[3,'#ffff97']]){
        line(e.x,e.y,mx,my,w,c);line(mx,my,e.endX,e.endY,w,c);
      }
    }else if(e.blast){
      g.save();g.globalAlpha=e.life/.45;
      star(e.x,e.y,144*(1-e.life/.55),'#ff7132',14);
      star(e.x,e.y,98*(1-e.life/.55),'#ffeb78',10);g.restore();
    }else text(e.label,e.x,e.y,24,e.color);
  }
  if(['lost','won','paused'].includes(state)){
    box(0,0,900,540,0,'#090b22c4');
    text(state==='paused'?'休息一下':state==='lost'?'花园失守了':finale(level)?'50 夜全部守住了！':'天亮啦！',450,205,54,'#ffe69c');
    text('击退 '+kills+' 只  ·  得分 '+score,450,280,30,'#ebf8ff');
    text('点击画面'+$('go').textContent,450,349,26,'#98edcf');
  }
}
chapters.forEach(([title],i)=>{
  const group=document.createElement('optgroup');
  group.label=title+' · 第 '+(i*10+1)+'–'+(i*10+10)+' 关';
  nights.slice(i*10,i*10+10).forEach(([name],j)=>{
    const n=i*10+j;
    group.append(new Option((n+1)+' · '+name,n));
  });
  $('level').append(group);
});
seeds.forEach(([name,cost],i)=>{
  const b=document.createElement('button');
  b.innerHTML='<canvas width="180" height="180"></canvas><span>'+name+'<small>'+(cost?cost+' 月露':'回收')+'</small></span>';
  b.title=(i+1)+' · '+seeds[i][3];b.onclick=()=>select(i);
  $('tray').append(b);cards.push(b);
  const main=g;g=b.firstChild.getContext('2d');g.translate(90,96);g.scale(2,2);sprout(i,0);g=main;
});
field.onclick=e=>{
  if(!['ready','play'].includes(state))return action();
  const r=field.getBoundingClientRect();
  const x=Math.floor(((e.clientX-r.left)*900/r.width-95)/96),y=Math.floor(((e.clientY-r.top)*540/r.height-111)/96);
  if(x<0||x>=7||y<0||y>=4)return;
  aiming=false;cursor=y*7+x;plant(cursor);
};
$('go').onclick=action;$('pause').onclick=pause;$('reset').onclick=()=>reset(level);
$('level').onchange=e=>{reset(e.target.selectedIndex);e.target.blur()};
window.addEventListener('keydown',e=>{
  if(e.target===$('level'))return;
  const k=e.code;
  if(k.startsWith('Arrow')||k==='Space'||k==='Enter')e.preventDefault();
  if(e.repeat&&!k.startsWith('Arrow'))return;
  if(/^Digit[1-9]$/.test(k))select(+k[5]-1);
  if(k==='Space')action();
  if(k==='KeyP')pause();
  if(k==='Enter'){aiming=true;plant(cursor)}
  if(k.startsWith('Arrow')){
    aiming=true;
    if(k==='ArrowLeft'&&cursor%7>0)cursor--;
    if(k==='ArrowRight'&&cursor%7<6)cursor++;
    if(k==='ArrowUp'&&cursor>=7)cursor-=7;
    if(k==='ArrowDown'&&cursor<21)cursor+=7;
  }
});
window.addEventListener('blur',()=>{if(state==='play')pause()});
function frame(ms){
  const dt=Math.min(.05,(ms-last)/1000);last=ms;
  if(state!=='paused')clock+=dt;
  update(dt);draw();requestAnimationFrame(frame);
}
reset(0);requestAnimationFrame(frame);
