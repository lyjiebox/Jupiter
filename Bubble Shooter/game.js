// 练习场里的珍珠可以打破任意颜色的泡泡。
const canvas = document.querySelector('canvas');
const pen = canvas.getContext('2d');
const score = document.querySelector('#score');
const colors = ['#ff6482','#32edbd','#ffcd38','#b68bff','#49d8ff'];
const start = {x:300,y:435};
const radius = 30;
let targets, pearl, angle, sparks, total;

function reset() {
  targets = [];
  for(let row=0;row<4;row++) {
    for(let col=0;col<8-row%2;col++) {
      targets.push({x:55+70*col+35*(row%2), y:54+63*row,
        color:colors[(row*2+Math.floor(col/2))%colors.length]});
    }
  }
  total = targets.length;
  pearl = null;
  angle = 0;
  sparks = [];
  showScore();
}
function showScore() {
  score.textContent = (total-targets.length)+' / '+total;
}
function setAngle(value) {
  if(!pearl) angle = Math.max(-1.26,Math.min(1.26,value));
}
function aim(e) {
  const box=canvas.getBoundingClientRect();
  const x=(e.clientX-box.left)*600/box.width;
  const y=(e.clientY-box.top)*570/box.height;
  setAngle(Math.atan2(x-start.x,Math.max(1,start.y-y)));
}
function shoot() {
  if(!targets.length) return reset();
  if(pearl) return;
  pearl = {...start, vx:Math.sin(angle)*690, vy:-Math.cos(angle)*690};
}
canvas.addEventListener('pointermove',aim);
canvas.addEventListener('pointerdown',e=>{aim(e);shoot()});
document.querySelector('#reset').onclick=reset;
window.addEventListener('keydown',e=>{
  if(e.code==='Space') {
    e.preventDefault();
    if(!e.repeat) shoot();
  }
  if(e.code==='ArrowLeft') setAngle(angle-.04);
  if(e.code==='ArrowRight') setAngle(angle+.04);
});

function update(dt) {
  for(const dot of sparks) {
    dot.x+=dt*dot.vx;dot.y+=dt*dot.vy;dot.life-=dt;
  }
  sparks=sparks.filter(dot=>dot.life>0);
  if(!pearl) return;
  pearl.x+=dt*pearl.vx;
  pearl.y+=dt*pearl.vy;
  if(pearl.x<12||pearl.x>588) {
    pearl.vx*=-1;
    pearl.x=Math.max(12,Math.min(588,pearl.x));
  }
  const hit=targets.find(item=>Math.hypot(pearl.x-item.x,pearl.y-item.y)<radius+12);
  if(hit) {
    targets.splice(targets.indexOf(hit),1);
    for(let a=0;a<Math.PI*2;a+=Math.PI/8) {
      sparks.push({...hit,vx:Math.cos(a)*145,vy:Math.sin(a)*145,life:.3});
    }
    showScore();
    pearl=null;
  }else if(pearl.y < -12) pearl=null;
}
function circle(x,y,r,color) {
  pen.fillStyle=color;pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill();
}
function bubble(x,y,r,color) {
  circle(x,y+3,r+1,'#05135570');
  const glow=pen.createRadialGradient(x-r*.28,y-r*.48,1,x,y,r);
  glow.addColorStop(0,'white');glow.addColorStop(.48,color);
  glow.addColorStop(.88,color);glow.addColorStop(1,'#ffffff');
  circle(x,y,r,glow);
  circle(x-r*.36,y-r*.45,r*.17,'white');
  circle(x+r*.4,y+r*.43,r*.09,'white');
}
function octopus() {
  for(let i=-3;i<=3;i++) circle(300+i*19,544-i*i*2,14,'#cb8efa');
  circle(300,504,51,'#a060dd');
  circle(300,499,49,'#df9cfc');
  for(const x of [280,320]) {
    circle(x,497,12,'white');circle(x,494,9,'#221955');circle(x-2,491,3,'white');
    circle(x+(x-300)*.58,510,6,'#ff7fa9');
  }
  pen.strokeStyle='#4d226c';pen.lineWidth=4;
  pen.beginPath();pen.arc(300,511,9,.15,Math.PI-.15);pen.stroke();
}
function draw(time) {
  pen.clearRect(0,0,600,570);
  for(let i=0;i<52;i++) {
    circle(i*331%600,580-((i*71+time*.018)%600),2+i%9,'#b0faff29');
  }
  targets.forEach(t=>bubble(t.x,t.y,radius,t.color));
  octopus();
  if(!pearl&&targets.length) {
    for(let d=28;d<184;d+=17) {
      circle(start.x+d*Math.sin(angle),start.y-d*Math.cos(angle),3,'#ffffffa8');
    }
  }
  const shot=pearl||start;
  bubble(shot.x,shot.y,13,'#fef4bb');
  sparks.forEach(dot=>circle(dot.x,dot.y,dot.life*19,dot.color));
  if(!targets.length) {
    pen.textAlign='center';pen.fillStyle='white';
    pen.font='bold 44px system-ui';pen.fillText('全部打破啦！',300,226);
    pen.font='23px system-ui';pen.fillText('点击再玩一次',300,278);
  }
}
let previous=0;
function loop(time) {
  update(Math.min(.032,(time-previous)/1000));
  previous=time;draw(time);requestAnimationFrame(loop);
}
reset();
requestAnimationFrame(loop);
