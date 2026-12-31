const $=id=>document.getElementById(id);
const allNames=['橘猫','白兔','小狐','熊猫'],allFaces=allNames.map((name,i)=>`<span class="animal" style="--row:${i*100/3}%" aria-hidden="true"></span>`);
let names,faces,teams;
const allTeams=['--team:#df592e;--tint:#ffcfad','--team:#4265de;--tint:#cbdcff','--team:#168252;--tint:#b1f2cf','--team:#893db0;--tint:#ebceff'];
const rounds=24;
const tools={
  '遥控骰':'指定这次要走的步数，从 1 到 6 中选一个。',
  '双骰':'同时掷两颗骰子，前进两颗骰子的点数之和。',
  '逆行帆':'这回合逆时针前进，倒着经过起点没有补给。',
  '免租券':'接下来一次踩到对方的房产时免付租金，用完消失。',
  '施工队':'免费升级自己的一栋建筑，最高三级。',
  '补给箱':'立即获得 360 金币。'
};
const specials={
  0:['启航','⛵','正向经过或停在这里可领 500 金币。'],
  3:['宝箱','🎁','随机得到一件道具。'],6:['商店','🛍️','可以花 160 金币选购一件道具。'],
  9:['潮汐','🌊','抽取一张海湾事件卡。'],12:['渡口','⛴️','可免费乘船到对岸渡口，不领起点补给。'],
  15:['奖金','💰','领到 300 金币。'],18:['宝箱'],21:['潮汐'],23:['商店'],
  25:['灯塔','🗼','领到 200 金币和一件随机道具。'],
  28:['宝箱'],31:['商店'],34:['潮汐'],37:['渡口'],40:['奖金'],43:['宝箱'],46:['潮汐'],48:['商店']
};
const places='麦田 面包坊 风车 农庄 花店 书屋 果园 茶馆 客栈 鱼市 餐厅 船厂 水族馆 码头 渔村 海景房 美术馆 剧院 商场 图书馆 学院 科技园 公寓 电视塔 车站 酒店 城堡 乐园 体育馆 博物馆 银行 摩天楼'.split(' ');
const route=[];
let x=0,y=0;
for(const [dx,dy,n] of [[1,0,3],[0,1,2],[1,0,5],[0,-1,2],[1,0,3],[0,1,2],[-1,0,1],[0,1,4],[1,0,1],[0,1,2],[-1,0,3],[0,-1,2],[-1,0,5],[0,1,2],[-1,0,3],[0,-1,2],[1,0,1],[0,-1,4],[-1,0,1],[0,-1,2]]){
  for(let k=0;k<n;k++){route.push([x,y]);x+=dx;y+=dy}
}
let landIndex=0;
const board=route.map(([col,row],i)=>{
  const el=document.createElement('button');
  el.style.gridArea=(row+1)+' / '+(col+1);
  el.onclick=()=>inspect(i);$('tiles').append(el);
  const tile={el,owner:-1,rank:0};
  if(specials[i]){
    const [name,icon,info]=Object.values(specials).find(s=>s[0]===specials[i][0]&&s.length===3);
    return {...tile,name,icon,info};
  }
  const id=landIndex++;
  return {...tile,name:places[id],id,price:200+Math.floor(id/8)*80+id%4*40};
});
const rent=t=>Math.round(t.price*[0,.45,1,1.8][t.rank]);
const cost=t=>t.price/2;
const value=t=>t.price+(t.rank-1)*cost(t);
function building(t){
  const color=['#e36339','#009e9b','#7658bf','#d45282'][Math.floor(t.id/8)];
  const h=14+(t.id%4)*3+Math.max(0,t.rank-1)*5;
  const roof=44-h;
  const top=[
    '<path d="M4 1L25 -14L46 1Z"/>',
    '<path d="M6 2V-5H44V2Z M15 -5V-10H35V-5Z"/>',
    '<path d="M5 1Q25 -25 45 1Z"/>',
    '<path d="M6 0V-8H14V-4H22V-10H28V-4H36V-8H44V0Z"/>'
  ][(t.id+Math.floor(t.id/4))%4];
  let windows='';
  for(let r=0;r<Math.floor(h/8);r++)for(const u of [11,22,33]){
    if(u===22&&r===0)continue;
    windows+='<rect x="'+u+'" y="'+(36-r*8)+'" width="6" height="5" fill="'+(t.rank?'#ffe46b':'#54809c')+'"/>';
  }
  return `<svg viewBox="0 -5 50 55" aria-hidden="true"><ellipse cx="25" cy="45" rx="24" ry="4" fill="#8b6f5844"/>
    <rect x="8" y="${roof}" width="34" height="${h}" fill="${t.rank?'#ffb852':'#fffaf1'}" stroke="#645048" stroke-width="2"/>
    <g transform="translate(0 ${roof})" fill="${color}" stroke="#553a39" stroke-width="1.5">${top}</g>
    ${windows}<rect x="21" y="35" width="8" height="10" fill="#3c5267"/>
    <circle cx="6" cy="36" r="5" fill="#5eb653"/><path d="M6 38V45" stroke="#85522f" stroke-width="2"/></svg>`;
}
let players,order,turn,round,phase,used,built,historyLog,timer,notice;
const me=()=>players[turn];
const owned=i=>board.filter(t=>t.owner===i);
const total=i=>players[i].cash+owned(i).reduce((a,t)=>a+value(t),0);
const random=n=>Math.floor(Math.random()*n);
function button(parent,label,fn,primary=false){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;
  if(primary)b.className='primary';$(parent).append(b);return b;
}
function dialog(title,body,choices=[]){
  $('modal').classList.remove('choosing');
  $('heading').textContent=title;$('detail').textContent=body;$('options').replaceChildren();
  const close=()=>$('modal').close();
  for(const [label,fn] of choices)button('detail',label,()=>{close();fn()});
  button('options',choices.length?'取消':'知道了',close);
  $('modal').showModal();
}
function inspect(i){
  if(phase==='move')return;
  const t=board[i];
  dialog((i+1)+' · '+t.name,t.info||(t.owner<0?'尚未出售，地价 '+t.price+'，初始租金 '+Math.round(t.price*.45)+'。':names[t.owner]+'的 '+t.rank+' 级建筑，租金 '+rent(t)+'，房产价值 '+value(t)+'。'));
}
function log(str){historyLog.unshift(str);historyLog.length=Math.min(historyLog.length,4)}
function render(){
  $('round').textContent='第 '+round+' / '+rounds+' 轮';
  $('players').innerHTML=order.map((i,seat)=>{const p=players[i];return `<div class="player ${i===turn?'current':''}" style="${teams[i]}"><span>${seat+1}号 ${faces[i]} ${names[i]}</span><b>${p.out?'已破产':p.cash+' 金'}</b><small>${owned(i).length} 处房产 · 总值 ${total(i)}</small></div>`}).join('');
  $('log').innerHTML=historyLog.map(s=>'<li>'+s+'</li>').join('');
  board.forEach((t,i)=>{
    t.el.className='cell'+(t.icon?' special':'')+(t.owner>=0?' owned':'')+(me().pos===i?' active':'');
    t.el.style.cssText='grid-area:'+(route[i][1]+1)+' / '+(route[i][0]+1)+';'+(teams[t.owner]||'');
    const desc=t.icon?'':t.owner<0?t.price:names[t.owner]+' · '+t.rank+'级';
    t.el.innerHTML='<span class="id">'+(i+1)+'</span>'+(t.icon?'<span class="icon">'+t.icon+'</span>':building(t))+t.name+'<small>'+desc+'</small>';
    t.el.setAttribute('aria-label',(i+1)+' '+t.name+' '+desc);
  });
  tokens();
  $('who').innerHTML=faces[turn]+' '+names[turn]+'的回合'+(me().shield?' · 已免租':'');
  $('items').replaceChildren();
  for(const item of new Set(me().bag)){
    const n=me().bag.filter(k=>k===item).length;
    button('items',item+(n>1?' ×'+n:''),()=>use(item)).disabled=phase!=='roll'||used||me().bot;
  }
  if(!me().bag.length)$('items').textContent='到宝箱或商店补充道具';
  $('message').textContent=notice;
  $('actions').replaceChildren();
}
function position(el,x,y){
  el.style.left=(x+.5)*100/12+'%';
  el.style.top=(y+.5)*100/9+'%';
}
function tokens(){
  $('pieces').replaceChildren();
  players.forEach((p,i)=>{
    if(p.out||phase==='setup')return;
    const sharing=order.filter(j=>!players[j].out&&players[j].pos===p.pos);
    const slot=sharing.indexOf(i),[x,y]=route[p.pos];
    const el=document.createElement('div');
    el.className='piece'+(sharing.length>1?' shared':'');
    el.style.cssText=teams[i];el.innerHTML=faces[i];
    el.id='piece'+i;
    $('pieces').append(el);
    position(el,x+(sharing.length>1?(slot%2? .22:-.22):0),y+(sharing.length>2?(slot<2?-.22:.22):0));
  });
}
// 每段路单独插值，只有抵达格子中心才改变游戏位置。
function travel(steps,dir,port=null){
  const p=me(),sailing=port!==null;
  const el=$('piece'+turn),sprite=el.firstChild;
  const duration=sailing?1250:p.id===3?440:p.id===1?340:380;
  const startX=parseFloat(el.style.left)*12/100-.5,startY=parseFloat(el.style.top)*9/100-.5;
  el.className='piece moving'+(sailing?' sailing':'');
  let previous=performance.now(),progress=0,first=true;
  function frame(now){
    const dt=Math.min(80,now-previous);previous=now;
    if(!$('modal').open)progress+=dt/duration;
    const dest=sailing?port:(p.pos+dir+board.length)%board.length;
    const [x,y]=route[p.pos],[u,v]=route[dest],t=Math.min(1,progress);
    const a=first?startX:x,b=first?startY:y;
    position(el,a+(u-a)*t,b+(v-b)*t);
    if(!sailing){
      const cycle=Math.min(9,Math.floor(t*10));
      const col=(u!==x?1:v>y?11:21)+cycle;
      sprite.style.backgroundPositionX=col*100/30+'%';
      sprite.style.transform=u<x?'scaleX(-1)':'';
    }
    if(t===1){
      p.pos=dest;first=false;progress-=1;
      if(sailing)return settle('渡船抵达对岸。');
      if(dir===1&&!p.pos){p.cash+=500;log(names[turn]+'经过起点 +500')}
      if(--steps===0)return land();
    }
    timer=requestAnimationFrame(frame);
  }
  timer=requestAnimationFrame(frame);
}
function sail(){
  phase='move';notice='乘船前往对岸…';render();
  travel(1,0,me().pos===12?37:12);
}
const bgm=$('bgm'),musicButton=$('music');
bgm.volume=0.28;
let musicOn=true;
function updateMusic(){
  musicButton.textContent=musicOn?'♫ 开':'♫ 关';
  musicButton.setAttribute('aria-pressed',String(musicOn));
  if(!musicOn||document.hidden||phase==='setup'){bgm.pause();return}
  if(bgm.paused)bgm.play().catch(error=>{
    if(error.name==='AbortError')return;
    musicOn=false;updateMusic();
  });
}
musicButton.onclick=()=>{musicOn=!musicOn;updateMusic();musicButton.blur()};
document.addEventListener('visibilitychange',updateMusic);
let botTimer;
function chooseMode(restart=false){
  dialog('几位真人一起玩？',restart?'选择后会清空本局的金币、房产和道具。':'默认有两位电脑参加，小狐和熊猫会自动行动。',[
    ['1 位真人 + 2 位电脑',()=>reset(3)],
    ['2 位真人 + 2 位电脑',()=>reset(4)],
    ['仅两位真人 · 不加电脑',()=>reset(2)]
  ]);
  $('modal').classList.add('choosing');
  [[0,2,3],[0,1,2,3],[0,1]].forEach((ids,i)=>{
    $('detail').children[i].insertAdjacentHTML('afterbegin',ids.map(j=>allFaces[j]).join('')+' ');
  });
  if(!restart)$('options').replaceChildren();
}
$('modal').oncancel=e=>{if(phase==='setup')e.preventDefault()};
function reset(count){
  clearTimeout(botTimer);
  cancelAnimationFrame(timer);
  // 三人局去掉白兔，保留两位电脑原来的颜色和策略。
  const roster=count===3?[0,2,3]:count===2?[0,1]:[0,1,2,3];
  names=roster.map(id=>allNames[id]);
  faces=roster.map(id=>allFaces[id]);
  teams=roster.map(id=>allTeams[id]);
  players=roster.map(id=>({id,bot:id>=2,investor:id===2,out:false,cash:2400,pos:0,bag:['遥控骰','双骰','免租券'],shield:false}));
  for(const t of board){t.owner=-1;t.rank=0}
  order=players.map((_,i)=>i);
  round=1;
  if(count===0){
    phase='setup';turn=0;notice='请选择真人玩家人数';historyLog=[];
    render();return chooseMode();
  }
  if(count===2){
    turn=0;phase='roll';updateMusic();historyLog=['双人模式，每人带 2400 金币启航。'];
    return begin();
  }
  // 只洗牌行动顺序，角色编号仍然用于房产归属和电脑策略。
  for(let i=order.length-1;i>0;i--){
    const j=random(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  turn=order[0];phase='draw';updateMusic();
  historyLog=['本局顺序 · '+order.map(i=>names[i]).join(' → ')];
  notice='等待开局';$('dice').textContent='⚄';render();
  $('tickets').innerHTML=order.map((i,seat)=>
    `<li style="${teams[i]}"><b>${seat+1}</b> ${faces[i]} ${names[i]}<small>${players[i].bot?'电脑':'真人玩家 '+(i+1)}</small></li>`
  ).join('');
  $('start').textContent='开始对局 · '+names[turn]+'先走';
  $('draw').showModal();
}
$('draw').oncancel=e=>e.preventDefault();
$('start').onclick=()=>{
  $('draw').close();
  begin();
};
function begin(){
  used=built=false;$('dice').textContent='⚄';
  if(me().bot){
    phase='thinking';notice='电脑正在选择道具和房产…';render();
    return later(botPlay);
  }
  prepare('掷骰出发，或先使用道具。经过起点领 500 金币。');
}
function prepare(msg){
  phase='roll';notice=msg;render();
  button('actions','掷骰子',()=>roll(),true);
  if(!built)button('actions','升级房产',()=>upgrade(false)).disabled=!owned(turn).some(t=>t.rank<3&&cost(t)<=me().cash);
}
function consume(item){
  me().bag.splice(me().bag.indexOf(item),1);used=true;log(names[turn]+'用了'+item);
}
function upgrade(free){
  const list=owned(turn).filter(t=>t.rank<3&&(free||cost(t)<=me().cash));
  if(!list.length)return dialog('施工队','先买一块地，或选择还没升到三级的房产。');
  dialog('选择升级的建筑','每回合可升级一次，最高三级。',list.map(t=>[
    t.name+' · '+(t.rank+1)+'级 · 花费 '+(free?0:cost(t))+' · 新租金 '+rent({...t,rank:t.rank+1}),
    ()=>{if(free)consume('施工队');else me().cash-=cost(t);
      t.rank++;built=true;log(t.name+'升到 '+t.rank+' 级');prepare('升级成功！现在租金是 '+rent(t)+' 金币。')}
  ]));
}
function use(item){
  if(item==='遥控骰')return dialog(item,tools[item],[1,2,3,4,5,6].map(n=>[n+' 步 · '+board[(me().pos+n)%board.length].name,()=>{consume(item);roll(n)}]));
  if(item==='施工队')return built?dialog(item,'这回合已经升级过了。'):upgrade(true);
  if(item==='免租券'&&me().shield)return dialog(item,'已有一张免租券生效。');
  dialog(item,tools[item],[['确认使用',()=>{
    consume(item);
    if(item==='双骰')return roll(0,2);
    if(item==='逆行帆')return roll(0,1,-1);
    if(item==='免租券')me().shield=true;
    if(item==='补给箱')me().cash+=360;
    prepare(item+'已生效，可以掷骰了。');
  }]]);
}
function roll(fixed=0,count=1,dir=1){
  if(phase!=='roll')return;
  const dice=Array.from({length:count},()=>fixed||1+random(6));
  let steps=dice.reduce((a,b)=>a+b);
  $('dice').textContent=dice.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('');
  phase='move';notice=(dir===1?'前进':'后退')+steps+' 格';render();
  travel(steps,dir);
}
function later(fn){
  clearTimeout(botTimer);
  botTimer=setTimeout(()=>{if($('modal').open)later(fn);else fn()},750);
}
function botPlay(){
  phase="roll";
  const p=me(),has=item=>p.bag.includes(item);
  // 小狐偏向投资，熊猫多留现金以备交租。
  const reserve=p.investor?500:850;
  const land=owned(turn).filter(t=>t.rank<3).sort((a,b)=>b.price-a.price)[0];
  if(land&&(has('施工队')||p.cash>=reserve+cost(land))){
    if(has('施工队'))consume('施工队');else p.cash-=cost(land);
    land.rank++;built=true;log(names[turn]+'升级了'+land.name);
  }
  const ahead=Array.from({length:6},(_,i)=>board[(p.pos+i+1)%board.length]);
  const risky=t=>t.owner>=0&&t.owner!==turn;
  if(!used){
    if(has('补给箱')){consume('补给箱');p.cash+=360}
    else if(has('遥控骰')){
      const score=t=>risky(t)?-rent(t):t.name==='灯塔'?400:t.name==='奖金'?300:
        t.icon?0:t.owner<0&&p.cash>=t.price+200?t.price:0;
      const best=ahead.slice().sort((a,b)=>score(b)-score(a))[0];
      consume('遥控骰');return roll(ahead.indexOf(best)+1);
    }else if(!p.shield&&has('免租券')&&ahead.some(risky)){
      consume('免租券');p.shield=true;
    }else if(has('双骰')){consume('双骰');return roll(0,2)}
    else if(has('逆行帆')&&ahead.filter(risky).length>=2){consume('逆行帆');return roll(0,1,-1)}
  }
  roll();
}
function settle(msg){
  if(me().cash<0){
    me().out=true;
    for(const t of owned(turn)){t.owner=-1;t.rank=0}
    msg+=' 现金不足，'+names[turn]+'破产出局。';
  }
  log(names[turn]+' · '+msg);
  const active=order.filter(i=>!players[i].out);
  if(active.length===1)return finish(active,msg);
  const seat=order.indexOf(turn);
  const next=active.find(i=>order.indexOf(i)>seat)??active[0];
  const wrapped=order.indexOf(next)<=seat;
  if(wrapped&&round===rounds)return finish(active,rounds+' 轮结束');
  phase='end';notice=msg;render();
  function advance(){
    if(wrapped)round++;
    turn=next;begin();
  }
  if(me().bot)later(advance);
  else button('actions','交给'+names[next]+(players[next].bot?'（电脑）':''),advance,true);
}
function finish(active,why){
  active.sort((a,b)=>total(b)-total(a));
  const winners=active.filter(i=>total(i)===total(active[0]));
  phase='done';notice=why+'。'+active.map(i=>names[i]+'总值 '+total(i)).join('，');render();
  $('who').innerHTML=winners.map(i=>faces[i]+names[i]).join('、')+(winners.length>1?'并列第一！':'获胜！');
  button('actions','再玩一局',()=>chooseMode(true),true);
}
function reward(){
  const item=Object.keys(tools)[random(6)];me().bag.push(item);return item;
}
function land(){
  const p=me(),t=board[p.pos],other=players[t.owner];
  phase='offer';
  if(!t.icon){
    if(t.owner===turn)return settle('回到自己的'+t.name+'，不用付租金。');
    if(t.owner!==-1){
      if(p.shield){p.shield=false;return settle('免租券抵消了 '+rent(t)+' 金币租金。')}
      p.cash-=rent(t);other.cash+=rent(t);
      return settle(t.name+'向'+names[t.owner]+'付租 '+rent(t)+' 金币。');
    }
    if(p.cash<t.price)return settle(t.name+'售价 '+t.price+'，现金不够。');
    const buy=()=>{p.cash-=t.price;t.owner=turn;t.rank=1;settle('买下了'+t.name+'！')};
    if(p.bot)return p.cash>=t.price+(p.investor?240:480)?buy():settle('放弃购买'+t.name);
    notice=t.name+' · 买下后建成一级建筑，对方停在这里要付 '+Math.round(t.price*.45)+' 金币。';render();
    button('actions','买下 · '+t.price,buy,true);
    button('actions','放弃',()=>settle('放弃购买'+t.name));
    return;
  }
  switch(t.name){
    case '启航':return settle('抵达启航码头。');
    case '奖金':p.cash+=300;return settle('渔获丰收 +300 金币！');
    case '灯塔':p.cash+=200;return settle('灯塔补给 +200 金币，得到'+reward());
    case '宝箱':return settle('打开宝箱，得到'+reward());
    case '潮汐':{
      const [event,amount]=[['海风节摊位收入',240],['暴雨修缮费',-150],['珊瑚保护奖励',180],['航道清理费',-100],['街区分红',80+60*owned(turn).length]][random(5)];
      p.cash+=amount;return settle(event+' '+(amount>0?'+':'')+amount+' 金币。');
    }
    case '渡口':
      if(p.bot){
        if(p.pos===12)return sail();
        return settle('留在渡口。');
      }
      notice='免费渡船能到对岸的 '+(p.pos===12?38:13)+' 号格，跳过中间的地段。';render();
      button('actions','乘船',sail,true);
      button('actions','留下',()=>settle('留在渡口。'));return;
    case '商店':
      if(p.bot){
        if(p.cash<500||p.bag.length>=3)return settle('经过道具店。');
        const item=p.cash<900?'补给箱':p.investor?'施工队':'遥控骰';
        p.cash-=160;p.bag.push(item);return settle('买到'+item);
      }
      notice='道具店 · 每件 160 金币，可选购一件。';render();
      button('actions','挑选道具',()=>dialog('港口商店','每件 160 金币，下回合起可用。',Object.entries(tools).map(([name,desc])=>[name+' · '+desc,()=>{
        p.cash-=160;p.bag.push(name);settle('买到'+name);
      }])) ,true).disabled=p.cash<160;
      button('actions','离开',()=>settle('经过道具店。'));return;
  }
}
$('help').onclick=()=>dialog('对局玩法','单人操作橘猫，双人再加入白兔。有电脑参加时，所有角色抽签决定每轮顺序，小狐和熊猫自动行动。纯双人局橘猫先走。掷骰前可使用一件道具、升级一处房产。点道具查看说明，点棋格查看地价和租金。\n\n买地即建一级楼，升级费是地价的一半。对手落在你的地上要支付租金。正向经过起点领 500 金币。\n\n现金低于零者出局，房产重新出售。只剩一人即获胜，否则玩满 '+rounds+' 轮后按现金加房产价值决胜，房产价值包含升级费。');
$('restart').onclick=()=>chooseMode(true);
window.addEventListener('keydown',e=>{
  if($('draw').open||$('modal').open||e.code!=='Space'||e.target.tagName==='BUTTON')return;
  e.preventDefault();if(!e.repeat&&phase==='roll')roll();
});
reset(0);
