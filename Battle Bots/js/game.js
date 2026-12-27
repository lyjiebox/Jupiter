(() => {
  const $ = s => document.querySelector(s);
  const savedLevel='battlebots.currentLevel';
  const sounds = {
    punch:[185,45,.085,'triangle'],hit:[108,32,.12,'sawtooth'],
    pulse:[165,615,.72,'triangle'],release:[90,24,.31,'square'],
    lost:[222,50,.55,'triangle'],won:[415,880,.21,'square'],
    complete:[415,1200,.42,'triangle'],ready:[480,620,.11,'square']
  };
  let audio, muted=false;
  function unlock() {
    if(!window.AudioContext || muted) return;
    audio ??= new AudioContext();
    if(audio.state==='suspended') audio.resume();
  }
  function play(key) {
    if(!audio || muted || !sounds[key]) return;
    const [from,to,duration,type]=sounds[key];
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
    osc.type=type;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.055,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);osc.stop(t+duration);
  }

  const sheet=new Image();
  sheet.src='assets/fighters.png';
  sheet.onload=() => {
    const view=new Renderer(sheet);
    let level=1;
    try {level=Number(localStorage.getItem(savedLevel))||1} catch {}
    const match=new Battle.Match(level,(name,subject,damage)=>{
      if(['ready','won','complete'].includes(name)) {
        const checkpoint=name==='complete'?1:subject.level+Number(name==='won');
        try {localStorage.setItem(savedLevel,checkpoint)} catch {}
      }
      view.event(name,subject,damage);
      play(name);
    });
    const keys=new Set(), touches=new Map();
    let tapped=false;
    const pressed=code=>keys.has(code)||[...touches.values()].includes(code);
    const controls=[...document.querySelectorAll('[data-key]')];
    const updateKeys=()=>controls.forEach(el=>el.classList.toggle('held',pressed(el.dataset.key)));
    function clearInput() {keys.clear();touches.clear();tapped=false;updateKeys()}
    function pause() {clearInput();match.pause()}
    function enter() {unlock();clearInput();match.confirm()}
    function press(code) {
      unlock();
      if (match.phase==='intro') match.confirm();
      else if (code==='Space' && match.phase==='playing') tapped=true;
      updateKeys();
    }
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey) return;
      const key=e.code;
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyP','Escape','Enter'].includes(key)) return;
      if(key==='Enter'&&document.activeElement.tagName==='BUTTON') return;
      e.preventDefault();
      if(e.repeat) return;
      if(['Escape','KeyP'].includes(key)) return pause();
      if(key==='Enter') return enter();
      keys.add(key);press(key);
    });
    window.addEventListener('keyup',e=>{keys.delete(e.code);updateKeys()});
    function leave() {
      clearInput();
      if(['ready','playing'].includes(match.phase)) match.pause();
    }
    window.addEventListener('blur',leave);
    document.addEventListener('visibilitychange',()=>{if(document.hidden) leave()});
    for(const button of controls){
      button.addEventListener('pointerdown',e=>{
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        touches.set(e.pointerId,button.dataset.key);
        press(button.dataset.key);
      });
      button.addEventListener('lostpointercapture',e=>{
        touches.delete(e.pointerId);updateKeys();
      });
    }
    $('#action').onclick=enter;
    $('#retry').onclick=()=>{
      if(match.phase!=='paused') return;
      clearInput();
      match.start(match.level);
    };
    $('#pauseBtn').onclick=pause;
    function icon(btn,name,title) {
      btn.querySelector('use').setAttribute('href','#'+name);
      btn.title=title;btn.setAttribute('aria-label',title);
    }
    $('#sound').onclick=()=>{
      muted=!muted;
      icon($('#sound'),muted?'mute':'volume',muted?'开启音效':'关闭音效');
      unlock();play('ready');
    };
    $('#full').hidden=!document.fullscreenEnabled;
    $('#full').onclick=async()=>{
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    };
    document.addEventListener('fullscreenchange',()=>{
      const full=!!document.fullscreenElement;
      icon($('#full'),full?'shrink':'expand',full?'退出全屏':'全屏');
    });
    let last=performance.now(), accumulator=0;
    document.addEventListener('visibilitychange',()=>{last=performance.now()});
    function frame(now) {
      if(document.hidden) {
        requestAnimationFrame(frame);
        return;
      }
      const dt=Math.max(0,(now-last)/1000);
      last=now;
      accumulator+=dt*Battle.rules.hz;
      const input={
        x:+pressed('ArrowRight')-pressed('ArrowLeft'),
        y:+pressed('ArrowDown')-pressed('ArrowUp'),
        punch:pressed('Space')||tapped
      };
      while(accumulator>=1){
        match.tick(input);
        tapped=false;
        accumulator--;
      }
      view.draw(match,Math.min(dt,.05));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})();
