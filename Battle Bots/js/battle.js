// The battle runs at a fixed tick rate. Time values below are in seconds.
const Battle = (() => {
  const rules = {
    hz: 120, levels: 100, bossEvery: 10, hp: 50, limit: 120,
    speed: 260, speedStep: 0.0025, depthScale: 0.65,
    floor: { left: 102, right: 1178, top: 438, bottom: 624 },
    contact: 128, contactDepth: 64, approach: 146,
    punch: { damage: 1, range: 178, depth: 88, cooldown: 1,
      player: { windup: 0.10, duration: 0.25 },
      bot: { windup: 0.25, duration: 0.35 } },
    ready: 1, victory: 1.8,
  };
  const skills = {
    pulse: { name: '冲击波', damage: 4, range: 222, depth: 144,
      windup: 1.15, duration: 1.45, cooldown: 8, firstUse: 6,
      canStart: (a, b) => distance(a, b, 0.65) <= 190 },
  };
  const ticks = seconds => Math.round(seconds * rules.hz);
  const distance = (a, b, depth) => Math.hypot(a.x - b.x, (a.y - b.y) / depth);
  const speedAt = level => rules.speed * (1 + (level - 1) * rules.speedStep);
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  function fighter(id, x, speed) {
    return { id, x, y: 532, speed, hp: rules.hp, moving: false, stride: 0,
      facing: id === 'player' ? 1 : -1, hit: 0, action: null, cooldown: 0, skillTimers: {} };
  }
  function place(a, x, y) {
    const f = rules.floor;
    a.x = clamp(x, f.left, f.right);
    a.y = clamp(y, f.top, f.bottom);
  }
  function move(a, dx, dy, remaining = Infinity) {
    const len = Math.hypot(dx, dy);
    if (!len || a.action) return;
    const step = Math.min(remaining, a.speed / rules.hz);
    place(a, a.x + dx * step / len, a.y + dy * step * rules.depthScale / len);
    a.moving = true;
    a.stride += step;
  }
  function separate(a, b) {
    // Resolve feet as ellipses, including at the edges of the arena.
    const d = distance(a, b, rules.contactDepth / rules.contact);
    if (d >= rules.contact) return;
    const dx = d ? (a.x - b.x) * (rules.contact / d - 1) : rules.contact;
    const dy = d ? (a.y - b.y) * (rules.contact / d - 1) : 0;
    const x = a.x, y = a.y;
    const share = b.action ? 1 : 0.5;
    place(a, x + dx * share, y + dy * share);
    const bx = b.x, by = b.y;
    place(b, bx - (dx - (a.x - x)), by - (dy - (a.y - y)));
    place(a, x + dx + b.x - bx, y + dy + b.y - by);
  }

  class Match {
    constructor(level = 1, onEvent = () => {}) {
      this.emit = onEvent;
      this.reset(Number.isInteger(level) && level >= 1 && level <= rules.levels ? level : 1);
      this.phase = 'intro';
    }
    reset(level) {
      this.level = level;
      this.boss = level % rules.bossEvery === 0;
      this.time = ticks(rules.limit);
      this.player = fighter('player', 317, rules.speed);
      this.bot = fighter('bot', 963, speedAt(level));
      if (this.boss) {
        for (const [key, skill] of Object.entries(skills)) {
          this.bot.skillTimers[key] = ticks(skill.firstUse);
        }
      }
      this.reason = '';
      this.phase = 'ready';
      this.delay = ticks(rules.ready);
    }
    start(level) {
      this.reset(level);
      this.emit('ready', this);
    }
    confirm() {
      if (this.phase === 'paused') this.pause();
      else if (this.phase === 'complete') this.start(1);
      else if (['intro', 'lost'].includes(this.phase)) this.start(this.level);
    }
    pause() {
      if (this.phase === 'paused') this.phase = this.beforePause;
      else if (['playing', 'ready'].includes(this.phase)) {
        this.beforePause = this.phase;
        this.phase = 'paused';
      }
    }
    begin(a, key = 'punch') {
      const spec = key === 'punch' ? { ...rules.punch, ...rules.punch[a.id] } : skills[key];
      a.action = { key, spec, age: 0, impact: ticks(spec.windup), end: ticks(spec.duration) };
      a.moving = false;
      this.emit(key, a);
    }
    updateAction(a, target) {
      // Only count time which elapsed after the preceding action ended.
      if (a.cooldown) a.cooldown--;
      for (const k in a.skillTimers) if (a.skillTimers[k]) a.skillTimers[k]--;
      const action = a.action;
      if (!action) return;
      const { spec, key, impact, end } = action;
      action.age++;
      if (action.age === impact) {
        if (key !== 'punch') this.emit('release', a);
        if (distance(a, target, spec.depth / spec.range) <= spec.range) {
          target.hp = Math.max(0, target.hp - spec.damage);
          target.hit = ticks(0.15);
          this.emit('hit', target, spec.damage);
        }
      }
      if (action.age === end) {
        a.action = null;
        if (key === 'punch') a.cooldown = ticks(spec.cooldown);
        else a.skillTimers[key] = ticks(spec.cooldown);
      }
    }
    chase(a, target) {
      if (a.action) return;
      for (const [key, timer] of Object.entries(a.skillTimers)) {
        if (!timer && skills[key].canStart(a, target)) return this.begin(a, key);
      }
      const d = distance(a, target, rules.punch.depth / rules.punch.range);
      // When approaching from above or below, step to a clear punching lane.
      if (Math.abs(a.x - target.x) < 104 && d < rules.punch.range) {
        const side = target.x < rules.floor.left + rules.approach ? 1 :
          target.x > rules.floor.right - rules.approach ? -1 : -a.facing;
        return move(a, target.x + side * rules.approach - a.x, (target.y - a.y) / rules.depthScale);
      }
      if (d <= rules.approach + 0.01) {
        if (!a.cooldown) this.begin(a);
      } else {
        move(a, target.x - a.x, (target.y - a.y) / rules.depthScale, d - rules.approach);
      }
    }
    tick(input = {}) {
      if (this.phase === 'won') {
        if (--this.delay <= 0) this.start(this.level + 1);
        return;
      }
      if (this.phase === 'ready') {
        if (--this.delay <= 0) this.phase = 'playing';
        return;
      }
      if (this.phase !== 'playing') return;
      const p = this.player, b = this.bot;
      for (const a of [p, b]) {
        a.moving = false;
        if (a.hit) a.hit--;
      }
      move(p, input.x || 0, input.y || 0);
      this.chase(b, p);
      separate(p, b);
      if (Math.abs(b.x - p.x) > 1) {
        p.facing = b.x > p.x ? 1 : -1;
        b.facing = -p.facing;
      }
      if (input.punch && !p.cooldown && !p.action) this.begin(p);
      this.updateAction(p, b);
      this.updateAction(b, p);
      this.time--;
      if (!p.hp || (!this.time && b.hp)) {
        this.reason = !p.hp ? '击倒' : '超时';
        this.phase = 'lost';
      } else if (!b.hp) {
        this.phase = this.level === rules.levels ? 'complete' : 'won';
        this.delay = ticks(rules.victory);
      }
      if (this.phase !== 'playing') this.emit(this.phase, this);
    }
  }
  return { Match, rules, skills, speedAt, ticks };
})();
if (typeof module !== 'undefined') module.exports = Battle;
