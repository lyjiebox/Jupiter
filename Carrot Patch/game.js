const $=id=>document.getElementById(id);
const duration=120000, lifetime=3000, goal=50;
const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const arrows=document.querySelectorAll('.arrow');
const plots=Array.from({length:9},(_,i)=>{
  const plot=document.createElement('button');
  plot.className='plot';
  plot.append(document.createElement('i'));
  plot.onclick=()=>stepToward(i);
  $('garden').append(plot);
  return plot;
});
let state='ready',rabbit=4,carrot=2,score=0,deadline,expires;
function showGarden(){
  plots.forEach((p,i)=>{
    const name=i===rabbit?'小兔':i===carrot?'胡萝卜':'空地';
    p.classList.toggle('rabbit',i===rabbit);
    p.classList.toggle('target',i===carrot);
    p.setAttribute('aria-label',(Math.floor(i/3)+1)+' 行 '+(i%3+1)+' 列 '+name);
  });
}
function spawn(now){
  const empty=plots.map((_,i)=>i).filter(i=>i!==rabbit&&i!==carrot);
  carrot=empty[Math.floor(Math.random()*empty.length)];
  expires=now+lifetime;
  showGarden();
  plots[carrot].firstElementChild.style.transform='scaleX(1)';
}
function controls(){
  $('go').hidden=state==='playing';
  arrows.forEach(b=>b.hidden=state!=='playing');
}
function showScore(){
  $('score').textContent=score;
  document.querySelector('progress').value=Math.min(score,goal);
  $('hint').textContent=score>=goal?'已达标！继续拔，看看能得多少分':'每根停留 3 秒 · 方向键移动，满 50 分过关';
}
function start(){
  const now=performance.now();
  state='playing';score=0;rabbit=4;carrot=-1;deadline=now+duration;
  $('result').hidden=true;
  document.querySelectorAll('.plus').forEach(el=>el.remove());
  controls();showScore();spawn(now);tick(now);
}
function finish(){
  state='done';carrot=-1;showGarden();controls();
  $('title').textContent=score>=goal?'过关啦！':'时间到！';
  $('summary').textContent='共拔了 '+score+' 根萝卜，得 '+score+' 分';
  $('result').hidden=false;
  $('hint').textContent=score>=goal?'挑战成功！下次能拔得更多吗？':'再拔 '+(goal-score)+' 根就能过关啦！';
  $('go').textContent='再玩一次';
}
// 输入和动画使用同一只时钟，过期的萝卜不能补分。
function tick(now){
  if(state!=='playing')return;
  const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
  const clock=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  if($('time').textContent!==clock)$('time').textContent=clock;
  $('time').classList.toggle('urgent',seconds<=10);
  if(now>=deadline)return finish();
  if(now>=expires)spawn(now);
  plots[carrot].firstElementChild.style.transform='scaleX('+((expires-now)/lifetime)+')';
}
function move(dx,dy){
  const now=performance.now();
  tick(now);
  if(state!=='playing')return;
  const x=rabbit%3+dx,y=Math.floor(rabbit/3)+dy;
  if(x<0||x>2||y<0||y>2)return;
  rabbit=y*3+x;
  if(rabbit!==carrot)return showGarden();
  score++;showScore();
  const point=document.createElement('span');
  point.className='plus';point.textContent='+1';
  plots[rabbit].append(point);
  point.onanimationend=()=>point.remove();
  spawn(now);
}
function stepToward(i){
  const dx=i%3-rabbit%3,dy=Math.floor(i/3)-Math.floor(rabbit/3);
  if(dx||dy)move(dx?Math.sign(dx):0,dx?0:Math.sign(dy));
}
window.addEventListener('keydown',e=>{
  if(directions[e.code]){
    e.preventDefault();
    if(state==='ready')start();
    move(...directions[e.code]);
  }else if((e.code==='Space'||e.code==='Enter')&&state!=='playing'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();if(!e.repeat)start();
  }
});
arrows.forEach(b=>b.onclick=()=>move(...directions[b.dataset.key]));
$('go').onclick=$('reset').onclick=start;
function frame(){if(state==='playing')tick(performance.now());requestAnimationFrame(frame)}
showGarden();requestAnimationFrame(frame);
