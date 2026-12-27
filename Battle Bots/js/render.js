const Renderer = (() => {
  const $ = s => document.querySelector(s);
  const ctx = s => $(s).getContext('2d');
  const ink = '#100b26';
  const cyan = '#47fcff', red = '#ff5959';
  const digits = [
    '01110110111101111011110111101101110','00100011000010000100001000010001110',
    '11110000110001101110110001100011111','11110000110001101110000110001111110',
    '11011110111101111111000110001100011','11111110001100011110000110001111110',
    '01111110001100011110110111101101110','11111000110001100110011000110001100',
    '01110110111101101110110111101101110','01110110111101101111000110001111110'
  ];
  function clock(seconds) {
    const c = ctx('#time');
    const str = String(Math.floor(seconds / 60)).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
    c.canvas.setAttribute('aria-label', str);
    c.clearRect(0,0,147,36);
    c.fillStyle = seconds <= 10 ? red : 'white';
    let x = 3;
    for (const ch of str) {
      if (ch === ':') {
        c.fillRect(x + 3, 6, 7, 7);
        c.fillRect(x + 3, 23, 7, 7);
        x += 18;
      } else {
        [...digits[ch]].forEach((v,i) => {
          if (+v) c.fillRect(x + (i%5)*5, Math.floor(i/5)*5, 5, 5);
        });
        x += 32;
      }
    }
  }

  // Rasterize the slanted arcade lettering in whole pixels.
  function emblem() {
    const c = ctx('#versus canvas');
    const paths = [
      [[9,5],[19,5],[22,30],[33,5],[44,5],[27,40],[14,40]],
      [[55,5],[78,5],[75,13],[57,13],[55,18],[70,18],[74,23],[69,35],[63,40],[36,40],[40,32],[60,32],[62,26],[47,26],[43,22],[48,10]]
    ];
    const pixels = [];
    for (let y=0;y<45;y++) for(let x=0;x<85;x++) {
      if (paths.some(path => {
        let inside=false;
        for(let i=0;i<path.length;i++){
          const [a,b]=path[i], [d,e]=path[(i+1)%path.length];
          if ((b>y)!==(e>y) && x < (d-a)*(y-b)/(e-b)+a) inside=!inside;
        }
        return inside;
      })) pixels.push([x,y]);
    }
    for(const [size,offset,color] of [[3,4,ink],[3,0,ink],[1,3,'#b53518'],[1,0,'#fff6ab'],[0,0,null]]){
      for (const [x,y] of pixels){
        c.fillStyle=color || (y<8?'#fffad7':y<20?'#ffe655':y<24?'#ffbe22':y<35?'#ff8a18':'#ff531c');
        c.fillRect(x-size,y+offset-size,size*2+1,size*2+1);
      }
    }
    for(const [x,y] of [[4,15],[82,31],[6,32],[73,42]]){
      c.fillStyle='#ffe055';
      c.fillRect(x-2,y,5,1);c.fillRect(x,y-3,1,7);
    }
  }

  // Source rectangles, body pivot and feet baseline of each hand-drawn pose.
  const poses = {
    player:[[31,2,380,488,220,484],[486,9,549,482,716,484],[1125,2,300,495,1289,487]],
    bot:[[8,525,437,480,222,995],[460,530,577,475,778,995],[1112,531,395,478,1280,995]]
  };
  class View {
    constructor(sheet) {
      this.sheet=sheet;
      this.floor=ctx('#ground');
      this.actors=ctx('#fighters');
      this.fx=ctx('#fx');
      this.particles=[];
      this.t=0;
      this.tremor=0;
      this.lastTime=-1;
      this.lastPhase='';
      this.stats=['player','bot'].map(id=>({
        value:$('.'+id+' b'),fill:$('.'+id+' .fill')
      }));
      this.hint=$('#cooldown');
      this.resize();
      window.addEventListener('resize',()=>this.resize());
      ctx('.player canvas').drawImage(sheet,95,0,258,258,0,0,160,160);
      ctx('.bot canvas').drawImage(sheet,90,505,266,266,0,0,160,160);
      emblem();
    }
    resize() {
      const el=$('#arena');
      this.ratio=el.clientWidth/el.clientHeight/(1280/720);
    }
    event(name,a,damage) {
      if(name==='ready'){
        this.particles=[];
        this.tremor=0;
      }
      if(name==='hit'){
        this.tremor=0.1;
        const x=a.x+a.facing*38, y=a.y-112;
        for(let i=0;i<16;i++){
          const theta=Math.random()*Math.PI*2, v=110+Math.random()*330;
          this.particles.push({x,y,vx:Math.cos(theta)*v,vy:Math.sin(theta)*v,
            color:['#fff','#ffe431','#ff8842'][i%3], life:.23,age:0});
        }
        const side = a.x<165 ? 1 : a.x>1115 ? -1 : -a.facing;
        this.particles.push({x:a.x+side*86,y:a.y-180,vx:side*38,vy:-115,life:.55,age:0,text:'-'+damage});
      }
    }
    hud(m) {
      const seconds=Math.ceil(m.time/Battle.rules.hz);
      if (seconds!==this.lastTime) {clock(seconds);this.lastTime=seconds}
      for(const [i,a] of [m.player,m.bot].entries()) {
        const s=this.stats[i];
        if (s.hp!==a.hp) {
          s.hp=a.hp;
          s.value.textContent=a.hp;
          s.fill.style.width=(100*a.hp/Battle.rules.hp)+'%';
        }
      }
      const wait=m.player.cooldown/Battle.rules.hz;
      const active=m.player.action;
      const text=active?'出拳中':wait?'冷却 '+(Math.ceil(wait*10)/10).toFixed(1)+' s':'出拳就绪';
      if (this.coolText!==text) {
        this.hint.querySelector('span').textContent=text;
        this.hint.classList.toggle('busy',!!(active||wait));
        this.coolText=text;
      }
      this.hint.querySelector('i').style.width=(active?0:100*(1-wait/Battle.rules.punch.cooldown))+'%';
      if (this.lastPhase===m.phase && this.lastLevel===m.level) return;
      this.lastPhase=m.phase;
      this.lastLevel=m.level;
      $('#game').dataset.phase=m.phase;
      $('#level').textContent='第 '+String(m.level).padStart(2,'0')+' 关';
      $('#enemy').textContent=m.boss?'BOSS':'机器人';
      const paused=m.phase==='paused';
      $('#retry').hidden=!paused;
      const pause=$('#pauseBtn');
      pause.hidden=!['ready','paused','playing'].includes(m.phase);
      pause.title=paused?'继续 (P / Esc)':'暂停 (P / Esc)';
      pause.setAttribute('aria-label',paused?'继续':'暂停');
      pause.querySelector('use').setAttribute('href',paused?'#play':'#pause');
      this.hint.hidden=m.phase!=='playing';
      const [title,sub,button]={
        intro:['','',m.level===1?'开始对战':'继续挑战'],
        ready:[m.boss?'BOSS 来袭':'准备',m.boss?'躲开红色预警圈':''],
        playing:[],
        paused:['已暂停','第 '+m.level+' 关','继续对战'],
        won:['本关胜利','即将进入第 '+(m.level+1)+' 关'],
        lost:['本关失败',m.reason==='超时'?'时间耗尽':'你被击倒了','重试本关'],
        complete:['恭喜通关','已击败全部 100 名对手','再次挑战']
      }[m.phase];
      $('#status').hidden=!title;
      $('#status h1').textContent=title||'';
      $('#status p').textContent=sub||'';
      $('#action').hidden=!button;
      $('#action span').textContent=button||'';
    }
    shadow(a) {
      const c=this.floor;
      c.fillStyle='#08051ba6';
      c.beginPath();c.ellipse(a.x,a.y-4,99,16,0,0,Math.PI*2);c.fill();
      c.fillStyle='#08051b80';
      c.beginPath();c.ellipse(a.x,a.y-4,79,10,0,0,Math.PI*2);c.fill();
      const act=a.action;
      if(!act||act.key==='punch') return;
      const charging=act.age<act.impact;
      const r=act.age/act.impact;
      c.save();
      c.translate(a.x,a.y);
      c.scale(1,act.spec.depth/act.spec.range);
      c.fillStyle=charging?'rgba(255,32,39,'+(.14+r*.15)+')':'#fff19888';
      c.strokeStyle=charging?'#ff3b53':'#fffbd6';
      c.lineWidth=6;
      c.beginPath();c.arc(0,0,act.spec.range,0,Math.PI*2);c.fill();c.stroke();
      c.strokeStyle='#ffe0ac';
      c.beginPath();c.arc(0,0,act.spec.range*r,0,Math.PI*2);c.stroke();
      c.restore();
    }
    fighter(a,m) {
      const c=this.actors, p=a.id==='player', boss=m.boss&&!p;
      const act=a.action, dead=a.hp===0;
      const punch=act?.key==='punch';
      const out=punch && act.age>=act.impact-3 && act.age<act.end-3;
      const walking=a.moving&&!act;
      const frame=out?1:walking && Math.floor(a.stride/43)%2?2:0;
      const [sx,sy,w,h,cx,base]=poses[a.id][frame];
      const direction=a.facing*(p?1:-1);
      const lift=dead?0:walking?Math.abs(Math.sin(a.stride/27))*6:Math.sin(this.t*4.1+(p?0:1.3))*3;
      const size=(p?0.437:boss?0.515:0.467)*(1+(a.y-532)*.00048);
      const xScale=size/Math.max(.72,this.ratio);
      const yScale=size*Math.min(1,this.ratio/.72);
      const lean=act?(punch?(out?20:-9):-8):0;
      c.save();
      c.translate(Math.round(a.x+(lean-(a.hit?9:0))*a.facing),Math.round(a.y));
      c.scale(direction*xScale,yScale);
      if (dead) {c.scale(1,.47);c.globalAlpha=.72}
      if (boss) c.filter='hue-rotate(34deg) saturate(1.7) contrast(1.2)';
      if (a.hit>9) c.filter='brightness(2.6) saturate(.3)';
      c.drawImage(this.sheet,sx,sy,w,h,sx-cx,sy-base-lift,w,h+lift);
      c.restore();
      if(dead) return;
      const label=act && !punch?'! 冲击波':p?'1P':boss?'BOSS':'CPU';
      const y=a.y-(base-sy+lift)*yScale-35+Math.sin(this.t*4)*3;
      this.label(label,a.x,y,p?cyan:boss?'#ffcb32':red);
      const f=this.fx;
      f.fillStyle=ink;
      f.beginPath();f.moveTo(a.x-12,y+16);f.lineTo(a.x+12,y+16);f.lineTo(a.x,y+30);f.fill();
      f.fillStyle=p?cyan:boss?'#ffcb32':red;
      f.beginPath();f.moveTo(a.x-8,y+18);f.lineTo(a.x+8,y+18);f.lineTo(a.x,y+26);f.fill();
    }
    label(str,x,y,color) {
      const c=this.fx;
      c.save();c.translate(Math.round(x),Math.round(y));
      c.scale(1/Math.max(.7,this.ratio),Math.min(1,this.ratio/.7));
      c.font='30px Pixel, monospace';
      c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle=ink;c.lineWidth=6;c.lineJoin='round';
      c.strokeText(str,0,0);
      c.fillStyle=color;c.fillText(str,0,0);
      c.restore();
    }
    draw(m,dt) {
      this.hud(m);
      if(m.phase==='paused') return;
      this.t+=dt;
      this.tremor=Math.max(0,this.tremor-dt);
      for(const c of [this.actors,this.floor,this.fx]) c.clearRect(0,0,1280,720);
      const pair=[m.player,m.bot].sort((a,b)=>a.y-b.y);
      for(const a of pair) this.shadow(a);
      // Let the extended glove land in front of the defender.
      if (pair[0].action?.key==='punch' && !pair[1].action) pair.reverse();
      for(const a of pair) this.fighter(a,m);
      this.particles=this.particles.filter(v=>v.age<v.life);
      for(const v of this.particles) {
        v.age+=dt;v.x+=v.vx*dt;v.y+=v.vy*dt;
        if(v.text) this.label(v.text,v.x,v.y,'#ffe73c');
        else {
          this.fx.fillStyle=v.color;
          this.fx.fillRect(v.x,v.y,8,6);
          v.vy+=dt*640;
        }
      }
      if(this.tremor || this.shaking){
        this.shaking=!!this.tremor;
        $('#arena').style.transform='translateX('+Math.round(Math.sin(this.t*180)*this.tremor*43)+'px)';
      }
    }
  }
  return View;
})();
