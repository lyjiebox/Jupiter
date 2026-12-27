// The links work without scripts. Canvas adds the pixel lettering and scenery.
function drawTitle() {
  const c = document.querySelector('#logo').getContext('2d');
  const glyphs = {
    J:[31,6,6,6,6,54,28], U:[51,51,51,51,51,51,30],
    P:[62,51,51,62,48,48,48], I:[63,12,12,12,12,12,63],
    T:[63,63,12,12,12,12,12], E:[63,48,48,62,48,48,63],
    R:[62,51,51,62,54,51,51], A:[30,51,51,63,51,51,51],
    C:[31,48,48,48,48,48,31], D:[62,51,51,51,51,51,62]
  };
  const letters = [...'JUPITER ARCADE'];
  const pixels=[];
  letters.forEach((letter,i)=>{
    glyphs[letter]?.forEach((bits,row)=>{
      for(let col=0;col<6;col++) if(bits & (32>>col)) {
        pixels.push({x:2+i*16+col*2,y:2+row*2, gold:i>7});
      }
    });
  });
  for(const [radius,dy,base] of [[2,5,'#080721'],[2,0,'#080721'],[0,5,'#48318c'],[0,3,null],[0,0,null]]) {
    for(const {x,y,gold} of pixels) {
      const colors=gold?['#fff6b2','#ffde53','#ffae27','#e76229']:['#fff','#e6f7ff','#86e4ff','#3883eb'];
      c.fillStyle=base||colors[dy?3:y<=3?0:y<=10?1:2];
      c.fillRect(x-radius,y+dy-radius,2+2*radius,2+2*radius);
    }
  }
}

function planet() {
  const c=document.querySelector('#planet').getContext('2d');
  const stripes=['#ffdb94','#ef9065','#ffb270','#ffd790','#e97d6e','#ffbc80','#ffc581','#ba5874','#e37667','#ffaf82','#c75865','#9d4764'];
  for(let y=0;y<50;y++) for(let x=0;x<68;x++) {
    const dx=x-34,dy=y-25,d=Math.hypot(dx,dy);
    const h=dy+dx*.33,r=Math.hypot((dx-.29*h)/35,h/8);
    let col=null;
    if(d<19){
      col=stripes[Math.min(11, Math.floor((h+.007*dx*dx+21)/3.6))];
      if(d>18) col='#3c255a';
      else if(Math.hypot(dx+5,dy+5)>19) col='#ba516e';
      else if(Math.hypot(dx-4,dy-4)>20) col='#ffe5a2';
      if(Math.hypot((dx-7)*.56,h-4)<2.6) col='#df4c4b';
    }
    if((d>=19||h>0)&&r<1&&r>.71) col=r>.91?'#b878d2':r>.81?'#fff2ba':'#e1a2dd';
    if(col){c.fillStyle=col;c.fillRect(x,y,1,1)}
  }
}

function rocket() {
  const c=document.querySelector('#ship').getContext('2d');
  for(let y=0;y<40;y++)for(let x=0;x<38;x++){
    const t=34-(x-y)*.707-14, r=(x+y-37)*.707, a=Math.abs(r);
    let col;
    if(t>=0&&t<=22&&a<Math.min(6.4,t*.53+1,25-t)) {
      col=t<7?'#ff425a':r>3?'#91a8f7':'#fff9f3';
      const windowRadius=Math.hypot(t-12,r);
      if(windowRadius<4)col=windowRadius<2.7?'#34e3ff':'#39386d';
    } else if(t>13&&t<25&&a<t-9&&a<10&&a>t-18)col=r>0?'#ce295f':'#ff5664';
    else if(t>21&&t<25&&a<5)col='#63649f';
    else if(t>24&&t<39&&a<Math.min(4,(39-t)*.32))col=a<2&&t<33?'#fff2a1':'#ff8940';
    if(col){c.fillStyle=col;c.fillRect(x,y,1,1)}
  }
}

function backdrop() {
  const canvas=document.querySelector('#space');
  const c=canvas.getContext('2d');
  const w=canvas.width=Math.ceil(innerWidth/3), h=canvas.height=Math.ceil(innerHeight/3);
  let seed=51;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#0a0b29');g.addColorStop(.56,'#211553');g.addColorStop(.88,'#542887');g.addColorStop(1,'#ea609c');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h/320;i++){
    const x=Math.floor(random()*w),y=Math.floor(random()*h);
    c.fillStyle=['#8172d1','#4f4a92','#b6b0ff','#6666a6','#fff'][i%5];
    if(i%21===0){
      c.fillStyle=i%2?'#ffdc84':'#9cc9ff';
      c.fillRect(x-1,y,3,1);c.fillRect(x,y-2,1,5);
    }else c.fillRect(x,y,1,1);
  }
  for(let i=0;i<3;i++) {
    const x=Math.floor(w*[.25,.93,.09][i]),y=Math.floor(h*[.06,.39,.69][i]);
    for(let k=0;k<10;k++){
      c.fillStyle='rgba(156,170,255,'+(1-k/10)+')';
      c.fillRect(x+2*k,y-k,2,1);
    }
  }
  // Layered mountain ranges with a valley beneath the games.
  for(let layer=0;layer<3;layer++){
    let ridge=0;
    for(let x=0;x<w;x++){
      if(x%2===0)ridge=ridge*.84+random()*4-2;
      const edge=Math.abs(2*x/w-1);
      const height=Math.max(0,Math.round(h*(.105+.13*edge**3-.041*layer)+ridge+4*Math.sin(x*.1+layer)));
      c.fillStyle=['#512676','#2e205b','#110f32'][layer];c.fillRect(x,h-height,1,height);
      c.fillStyle=['#a253a7','#663599','#302157'][layer];c.fillRect(x,h-height,1,1);
    }
  }
}
drawTitle();planet();rocket();backdrop();
window.addEventListener('resize',backdrop);
const games=[...document.querySelectorAll('nav a')];
window.addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey) return;
  const index=games.indexOf(document.activeElement);
  if(event.key==='Enter'&&index===-1) games[0].click();
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const step=['ArrowRight','ArrowDown'].includes(event.key)?1:-1;
  games[index<0?(step===1?0:games.length-1):(index+step+games.length)%games.length].focus();
});
