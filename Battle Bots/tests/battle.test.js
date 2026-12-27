const test = require('node:test');
const assert = require('node:assert/strict');
const { Match, rules, ticks, speedAt, skills } = require('../js/battle.js');

function advance(m, steps, input) {
  for (let i = 0; i < steps; i++) m.tick(input);
}
function start(level = 1) {
  const m = new Match(level);
  m.confirm();
  advance(m, ticks(rules.ready));
  assert.equal(m.phase, 'playing');
  assert.equal(m.time, ticks(120));
  return m;
}

test('开场不计时，方向移动、斜向归一化、场地边界和暂停恢复', () => {
  const m = new Match();
  advance(m, 300);
  assert.equal(m.phase, 'intro');
  m.confirm();
  m.pause();
  advance(m, 300);
  m.pause();
  assert.equal(m.phase, 'ready');
  advance(m, ticks(1));
  const p = m.player;
  const { x, y } = p;
  advance(m, 30, { x: 1, y: -1 });
  assert.ok(p.x > x && p.y < y);
  assert.ok(Math.abs(Math.hypot(x-p.x, (y-p.y)/rules.depthScale) - rules.speed / 4) < 1e-6);
  advance(m, ticks(1.5), { x: -1, y: 1 });
  assert.equal(p.x, rules.floor.left);
  assert.equal(p.y, rules.floor.bottom);
  m.pause();
  const paused = JSON.stringify(m);
  advance(m, ticks(5), { punch: true, x: 1 });
  assert.equal(JSON.stringify(m), paused);
  m.pause();
  assert.equal(m.phase, 'playing');
});

test('双方拳击只在命中帧造成 1 点伤害，收拳后有完整一秒冷却', () => {
  const m = start();
  m.bot.x = m.player.x + 142;
  for (let i = 1; i <= ticks(1.35) + 1; i++) {
    m.tick({ punch: true });
    for (const a of [m.player, m.bot]) {
      const spec = rules.punch[a.id];
      const target = a === m.player ? m.bot : m.player;
      const first = ticks(spec.windup);
      const second = first + ticks(spec.duration) + ticks(1);
      assert.equal(target.hp, i < first ? 50 : i < second ? 49 : 48);
      const elapsed = i - ticks(spec.duration);
      if (elapsed >= 0 && elapsed <= ticks(1)) {
        assert.equal(a.action, null);
        assert.equal(a.cooldown, ticks(1) - elapsed);
      }
      if (elapsed === ticks(1)+1) assert.equal(a.action.age, 1);
    }
  }
});

test('空拳也消耗冷却，机器人从纵向追击时能靠近并命中', () => {
  const m = start();
  advance(m, ticks(.25), { punch:true });
  assert.equal(m.bot.hp, 50);
  assert.equal(m.player.cooldown, ticks(1));
  m.bot.x = m.player.x;
  m.bot.y = rules.floor.top;
  m.player.y = rules.floor.bottom;
  advance(m,ticks(3));
  assert.ok(m.player.hp < 50);
});

test('第 120 秒到时判负，玩家倒地判负，重试保留本关且重置战斗', () => {
  const m = start(27);
  // Keep the opponent out of range to isolate the clock.
  m.bot.speed = 0;
  advance(m, ticks(120) - 1);
  assert.equal(m.phase, 'playing');
  m.tick();
  assert.equal(m.time, 0);
  assert.equal(m.reason, '超时');
  assert.equal(m.phase, 'lost');
  m.confirm();
  advance(m, ticks(100));
  assert.equal(m.player.hp, 0);
  assert.equal(m.reason, '击倒');
  assert.equal(m.phase, 'lost');
  m.confirm();
  assert.equal(m.level, 27);
  assert.equal(m.phase, 'ready');
  assert.deepEqual([m.player.hp, m.bot.hp,m.time], [50,50,ticks(120)]);
});

test('Boss 预警期间不伤人，圈内伤害 4 点，走出可躲避，技能单独冷却', () => {
  for (const dodge of [true,false]) {
    const m = start(10);
    m.bot.x = m.player.x + 145;
    m.bot.skillTimers.pulse = 0;
    const s = skills.pulse;
    advance(m, ticks(s.windup)-1, dodge ? {x:-1} : {});
    assert.equal(m.player.hp,50);
    assert.equal(m.bot.action.key,'pulse');
    m.tick();
    assert.equal(m.player.hp,dodge ? 50 : 46);
    advance(m,ticks(s.duration)-ticks(s.windup));
    assert.equal(m.bot.skillTimers.pulse,ticks(8));
  }
});

test('以正常输入从第 1 关连续打完第 100 关，包括全部 Boss 和自动晋级', () => {
  const m = new Match();
  m.confirm();
  for (let level = 1; level <= 100; level++) {
    assert.equal(m.level, level);
    assert.equal(m.phase, 'ready');
    assert.equal(m.boss, level % 10 === 0);
    assert.equal(m.player.speed, rules.speed);
    assert.equal(m.bot.speed, speedAt(level));
    if (level > 1) assert.ok(m.bot.speed > speedAt(level - 1));
    else assert.equal(m.bot.speed, m.player.speed);
    assert.deepEqual([m.player.hp, m.bot.hp], [50,50]);
    advance(m, ticks(rules.ready));
    while (m.phase === 'playing') {
      const { player:p, bot:b } = m;
      const dx = b.x-p.x;
      const danger = b.action?.key === 'pulse' && b.action.age < b.action.impact;
      // React to the telegraph after 200 ms, then return to punching distance.
      const retreat = danger && b.action.age > ticks(.2);
      const x = retreat ? (Math.abs(dx)<235 ? -Math.sign(dx) : 0)
        : (!danger && Math.abs(dx)>163 ? Math.sign(dx) : 0);
      m.tick({ x, punch:Math.abs(dx)<170 && !retreat });
    }
    assert.equal(m.bot.hp, 0);
    assert.ok(m.player.hp > 0);
    if (level < 100) {
      assert.equal(m.phase, 'won');
      advance(m, ticks(rules.victory));
    }
  }
  assert.equal(m.phase, 'complete');
  advance(m, ticks(3));
  assert.equal(m.level,100);
  m.confirm();
  assert.equal(m.level,1);
});
