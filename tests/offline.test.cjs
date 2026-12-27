const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

function checkFiles(folder, entry) {
  const base = path.resolve(root,folder);
  const visited = new Set();
  function visit(file) {
    const relative = path.relative(base, fs.realpathSync(file));
    assert.ok(!relative.startsWith('..') && !path.isAbsolute(relative), relative);
    assert.doesNotMatch(relative, /(^|[/\\])(dist|node_modules)[/\\]/);
    if (visited.has(file) || !/\.(css|html)$/.test(file)) return;
    visited.add(file);
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(?:\b(?:src|href)=["']|url\(["']?)([^"')]+)["')]/gi)) {
      const ref = match[1];
      if (/^(#|data:)/.test(ref)) continue;
      assert.doesNotMatch(ref, /^(?:[a-z]+:|\/)/i);
      visit(path.resolve(path.dirname(file), decodeURIComponent(ref.split(/[?#]/)[0])));
    }
  }
  visit(path.join(base,entry));
}
test('大厅链接和各游戏的本地资源都在相应目录内', () => {
  checkFiles('.', 'index.html');
  const home = fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const dir of ['Battle Bots','snake3d','Bubble Shooter']) {
    assert.ok(decodeURIComponent(home).includes(dir+'/index.html'));
    checkFiles(dir,'index.html');
  }
  for(const file of fs.readdirSync(path.join(root,'snake3d')).filter(f=>f.endsWith('.html'))) {
    checkFiles('snake3d',file);
    assert.doesNotMatch(fs.readFileSync(path.join(root,'snake3d',file),'utf8'), /https?:\/\//);
  }
});

test('练习场连续发射，打破 30 个泡泡后可以再来一次', () => {
  const score = {};
  const noop = () => {};
  const pen = new Proxy({
    arc(x,y,r){assert.ok(r>=0 && Number.isFinite(r))},
    createRadialGradient(){return {addColorStop:noop}}
  },{get(target,name){return target[name] ?? noop}});
  const canvas = {getContext:()=>pen,addEventListener:noop};
  const context = vm.createContext({
    document:{querySelector:s=>s==='canvas'?canvas:score},
    window:{addEventListener:noop},requestAnimationFrame:noop
  });
  const run = code => vm.runInContext(code,context);
  run(fs.readFileSync(path.join(root,'Bubble Shooter/game.js'),'utf8'));
  for(let i=1;i<=30;i++){
    run(`{
      const t=targets[targets.length-1];
      setAngle(Math.atan2(t.x-start.x,start.y-t.y));
      shoot();
      for(let j=0;j<72;j++){update(1/60);draw(j*1000/60)}
    }`);
    assert.equal(score.textContent,i+' / 30');
  }
  run('shoot()');
  assert.equal(score.textContent,'0 / 30');
});
