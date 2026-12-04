// In-browser game engine fallback for static hosting (Netlify / GitHub Pages)
// Full feature parity: Classic & Battle Royale, Golden Cake Boss, 6 Power-Ups (incl. Ghost & Freeze), Emotes.
window.LocalGameEngine = class LocalGameEngine {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.BASE_WORLD_RADIUS = 2600;
    this.BR_MIN_RADIUS = 440;
    this.worldRadius = this.BASE_WORLD_RADIUS;
    this.mode = 'classic';
    this.roomCode = 'LOCAL';
    this.TICK_RATE = 30;
    this.DT = 1 / this.TICK_RATE;
    this.TARGET_FOOD_COUNT = 600;
    this.TARGET_POWERUP_COUNT = 13;
    this.MIN_TOTAL_WORMS = 16;

    this.SKIN_IDS = (window.WORM_SKINS || []).map(s => s.id);
    if (this.SKIN_IDS.length === 0) this.SKIN_IDS = ['rainbow'];

    this.BOT_NAMES = [
      'Saldummīlis', 'Kūciņa', 'Virtulis', 'Zibens', 'Lācītis',
      'Karamelīte', 'TurboTārps', 'Čempions', 'Mellenīte', 'Zefīrs',
      'Šokolāde', 'Pūķis', 'Konfekte', 'Vētra', 'Smaidiņš',
      'Medus', 'Pica', 'Vafele', 'Oga', 'Kosmoss',
      'Nindzja', 'Kapteinis', 'Rēgs', 'Sprīdītis'
    ];

    this.FOOD_TYPES = [
      { type: 'jelly', value: 2, radius: 7, weight: 38 },
      { type: 'candy', value: 3, radius: 9, weight: 26 },
      { type: 'cookie', value: 5, radius: 11, weight: 14 },
      { type: 'lollipop', value: 7, radius: 13, weight: 9 },
      { type: 'cupcake', value: 8, radius: 14, weight: 6 },
      { type: 'donut', value: 11, radius: 15, weight: 4 },
      { type: 'cake', value: 15, radius: 17, weight: 3 }
    ];
    this.FOOD_WEIGHT_TOTAL = this.FOOD_TYPES.reduce((s, f) => s + f.weight, 0);

    this.POWERUP_TYPES = ['magnet', 'x2', 'speed', 'radar', 'ghost', 'freeze'];
    this.POWERUP_DURATIONS = { magnet: 14, x2: 15, speed: 10, radar: 14, ghost: 6, freeze: 6 };
    this.CANDY_COLORS = [
      '#ff4d6d', '#ff9f1c', '#2ec4b6', '#8338ec', '#3a86ff',
      '#ffbe0b', '#fb5607', '#ff006e', '#06d6a0', '#ff70a6'
    ];
    this.ALLOWED_EMOTES = ['😎', '😂', '🔥', '💀'];

    this.nextId = 1;
    this.worms = new Map();
    this.foods = new Map();
    this.powerups = new Map();
    this.playerWormId = null;
    this.tickEvents = [];
    this.goldenCake = null;
    this.goldenCakeTimer = 26;
    this.brResetTimer = 0;

    this.seedWorld();
    this.onMessage({ type: 'welcome', worldRadius: this.worldRadius, skins: this.SKIN_IDS });
    this.interval = setInterval(() => this.tick(), 1000 / this.TICK_RATE);
  }

  seedWorld() {
    this.worldRadius = this.BASE_WORLD_RADIUS;
    this.worms.clear();
    this.foods.clear();
    this.powerups.clear();
    this.goldenCake = null;
    this.goldenCakeTimer = 26;
    this.brResetTimer = 0;
    for (let i = 0; i < this.TARGET_FOOD_COUNT; i++) this.spawnFood();
    for (let i = 0; i < this.TARGET_POWERUP_COUNT; i++) this.spawnPowerup();
    for (let i = 0; i < this.MIN_TOTAL_WORMS; i++) this.spawnBot();
  }

  stop() {
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
  }

  send(msg) {
    if (msg.type === 'join') {
      const requestedMode = msg.mode === 'royale' ? 'royale' : 'classic';
      if (requestedMode !== this.mode || (requestedMode === 'royale' && this.worms.size < 4)) {
        this.mode = requestedMode;
        this.seedWorld();
      }
      if (this.playerWormId && this.worms.has(this.playerWormId)) return;
      const name = typeof msg.name === 'string' && msg.name.trim()
        ? msg.name.trim().slice(0, 16)
        : 'Spēlētājs';
      const skin = typeof msg.skin === 'string' ? msg.skin : 'rainbow';
      const worm = this.createWorm({ name, skin, isBot: false });
      this.playerWormId = worm.id;
      this.onMessage({ type: 'joined', wormId: worm.id, room: 'LOCAL', mode: this.mode });
    } else if (msg.type === 'input') {
      if (!this.playerWormId) return;
      const worm = this.worms.get(this.playerWormId);
      if (!worm) return;
      if (typeof msg.angle === 'number' && Number.isFinite(msg.angle)) {
        worm.targetAngle = this.normalizeAngle(msg.angle);
      }
      if (typeof msg.boosting === 'boolean') worm.boosting = msg.boosting;
    } else if (msg.type === 'emote') {
      if (!this.playerWormId) return;
      const worm = this.worms.get(this.playerWormId);
      if (!worm || !this.ALLOWED_EMOTES.includes(msg.icon)) return;
      worm.emote = msg.icon;
      worm.emoteTimer = 2.6;
    }
  }

  rand(min, max) { return Math.random() * (max - min) + min; }
  randInt(min, max) { return Math.floor(this.rand(min, max + 1)); }

  randomPointInCircle(maxRadius) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * Math.max(80, maxRadius);
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
  }

  normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  lerpAngle(current, target, maxStep) {
    const diff = this.normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return this.normalizeAngle(current + Math.sign(diff) * maxStep);
  }

  pickFoodType(highValueOnly = false) {
    if (highValueOnly) {
      const high = this.FOOD_TYPES.slice(2);
      return high[Math.floor(Math.random() * high.length)];
    }
    let r = Math.random() * this.FOOD_WEIGHT_TOTAL;
    for (const ft of this.FOOD_TYPES) {
      r -= ft.weight;
      if (r <= 0) return ft;
    }
    return this.FOOD_TYPES[0];
  }

  spawnFood(x, y, forcedType = null, isLoot = false) {
    const maxR = Math.max(120, this.worldRadius - 80);
    const pos = (x !== undefined && y !== undefined) ? { x, y } : this.randomPointInCircle(maxR);
    const dist = Math.hypot(pos.x, pos.y);
    if (dist > maxR) {
      const scale = maxR / dist;
      pos.x *= scale;
      pos.y *= scale;
    }
    const ft = forcedType
      ? this.FOOD_TYPES.find(f => f.type === forcedType) || this.pickFoodType()
      : this.pickFoodType(isLoot);

    const id = this.nextId++;
    const food = {
      id,
      x: pos.x,
      y: pos.y,
      type: ft.type,
      value: isLoot ? Math.round(ft.value * 1.4) : ft.value,
      radius: ft.radius,
      color: this.CANDY_COLORS[Math.floor(Math.random() * this.CANDY_COLORS.length)],
      loot: isLoot
    };
    this.foods.set(id, food);
    return food;
  }

  spawnPowerup() {
    const pos = this.randomPointInCircle(Math.max(160, this.worldRadius - 240));
    const id = this.nextId++;
    const type = this.POWERUP_TYPES[Math.floor(Math.random() * this.POWERUP_TYPES.length)];
    const p = { id, x: pos.x, y: pos.y, type, radius: 22 };
    this.powerups.set(id, p);
    return p;
  }

  getWormRadius(score) {
    return 11.5 + Math.min(34.5, Math.pow(Math.max(10, score), 0.42) * 1.48);
  }

  getTargetSegments(score) {
    return Math.min(380, Math.floor(9 + Math.pow(Math.max(10, score), 0.78) * 1.42));
  }

  createWorm({ name, skin, isBot = false }) {
    const id = this.nextId++;
    let spawnPos = this.randomPointInCircle(this.worldRadius * 0.72);
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = this.randomPointInCircle(this.worldRadius * 0.74);
      let safe = true;
      for (const other of this.worms.values()) {
        if (Math.hypot(candidate.x - other.x, candidate.y - other.y) < 320) { safe = false; break; }
      }
      if (safe) { spawnPos = candidate; break; }
    }

    const angle = this.rand(-Math.PI, Math.PI);
    const startScore = isBot ? this.randInt(25, 240) : 20;
    const radius = this.getWormRadius(startScore);
    const segCount = this.getTargetSegments(startScore);
    const spacing = radius * 0.42;

    const segments = [];
    for (let i = 0; i < segCount; i++) {
      segments.push({
        x: spawnPos.x - Math.cos(angle) * spacing * i,
        y: spawnPos.y - Math.sin(angle) * spacing * i
      });
    }

    const worm = {
      id,
      name: (name || 'Tārpiņš').slice(0, 16),
      skin: this.SKIN_IDS.includes(skin) ? skin : this.SKIN_IDS[0],
      isBot,
      x: spawnPos.x,
      y: spawnPos.y,
      angle,
      targetAngle: angle,
      score: startScore,
      radius,
      boosting: false,
      boostDropTimer: 0,
      kills: 0,
      spawnTime: Date.now(),
      invulnTimer: 2.5,
      emote: null,
      emoteTimer: 0,
      slowed: false,
      effects: { magnet: 0, x2: 0, speed: 0, radar: 0, ghost: 0, freeze: 0 },
      segments,
      aiTimer: 0,
      aiWanderAngle: angle,
      aiPersonality: Math.random()
    };

    this.worms.set(id, worm);
    return worm;
  }

  spawnBot() {
    const usedNames = new Set([...this.worms.values()].map(w => w.name));
    const available = this.BOT_NAMES.filter(n => !usedNames.has(n));
    const name = available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : `Bots #${this.randInt(10, 99)}`;
    const skin = this.SKIN_IDS[Math.floor(Math.random() * Math.min(10, this.SKIN_IDS.length))];
    return this.createWorm({ name, skin, isBot: true });
  }

  updateBotAI(worm) {
    worm.aiTimer -= this.DT;

    if (Math.hypot(worm.x, worm.y) > this.worldRadius - 300) {
      worm.targetAngle = Math.atan2(-worm.y, -worm.x);
      worm.boosting = false;
      return;
    }

    if (worm.effects.ghost <= 0) {
      let avoidX = 0, avoidY = 0, dangerLevel = 0;
      const lookAhead = 190 + worm.radius * 3.0;
      for (const other of this.worms.values()) {
        if (other.id === worm.id || other.effects.ghost > 0) continue;
        const step = other.segments.length > 50 ? 2 : 1;
        for (let i = 0; i < other.segments.length; i += step) {
          const seg = other.segments[i];
          const dx = seg.x - worm.x, dy = seg.y - worm.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < lookAhead * lookAhead) {
            const dist = Math.sqrt(distSq) || 1;
            const relAngle = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - worm.angle));
            if (relAngle < Math.PI * 0.65 || dist < worm.radius + other.radius + 55) {
              const weight = Math.pow((lookAhead - dist) / lookAhead, 2) * (i === 0 ? 1.4 : 1.0);
              avoidX -= (dx / dist) * weight;
              avoidY -= (dy / dist) * weight;
              dangerLevel += weight;
            }
          }
        }
      }
      if (dangerLevel > 0.35) {
        worm.targetAngle = Math.atan2(avoidY, avoidX);
        worm.boosting = dangerLevel > 1.3 && worm.score > 45;
        return;
      }
    }

    if (worm.aiTimer <= 0) {
      worm.aiTimer = this.rand(0.18, 0.4);
      let bestTarget = null, bestScore = -Infinity;

      if (this.goldenCake) {
        const d = Math.hypot(this.goldenCake.x - worm.x, this.goldenCake.y - worm.y);
        if (d < 850) {
          bestScore = 2500 / (d + 50);
          bestTarget = { x: this.goldenCake.x, y: this.goldenCake.y, boost: d < 420 && worm.score > 50 };
        }
      }

      for (const p of this.powerups.values()) {
        const d = Math.hypot(p.x - worm.x, p.y - worm.y);
        if (d < 500) {
          const val = 420 / (d + 40);
          if (val > bestScore) { bestScore = val; bestTarget = { x: p.x, y: p.y, boost: d < 250 && worm.score > 60 }; }
        }
      }

      const searchRadius = 460;
      for (const f of this.foods.values()) {
        const dx = f.x - worm.x, dy = f.y - worm.y;
        if (Math.abs(dx) > searchRadius || Math.abs(dy) > searchRadius) continue;
        const d = Math.hypot(dx, dy);
        if (d < searchRadius) {
          const val = (f.value * (f.loot ? 3.2 : 1.0) * 18) / (d + 35);
          if (val > bestScore) {
            bestScore = val;
            bestTarget = { x: f.x, y: f.y, boost: f.loot && d > 90 && d < 280 && worm.score > 55 && worm.aiPersonality > 0.35 };
          }
        }
      }

      if (bestTarget) {
        worm.targetAngle = Math.atan2(bestTarget.y - worm.y, bestTarget.x - worm.x);
        worm.boosting = Boolean(bestTarget.boost);
      } else {
        worm.aiWanderAngle += this.rand(-0.65, 0.65);
        worm.targetAngle = worm.aiWanderAngle;
        worm.boosting = false;
      }
    }
  }

  killWorm(worm, killer = null, reason = 'wall') {
    if (!this.worms.has(worm.id)) return;
    this.worms.delete(worm.id);

    const step = Math.max(1, Math.floor(worm.segments.length / Math.min(48, Math.max(10, Math.floor(worm.score / 8)))));
    for (let i = 0; i < worm.segments.length; i += step) {
      const seg = worm.segments[i];
      const jitter = worm.radius * 0.7;
      this.spawnFood(seg.x + this.rand(-jitter, jitter), seg.y + this.rand(-jitter, jitter), null, true);
    }

    if (killer && this.worms.has(killer.id)) {
      killer.kills += 1;
      this.tickEvents.push({ type: 'kill', killer: killer.name, victim: worm.name, x: Math.round(worm.x), y: Math.round(worm.y) });
    } else {
      this.tickEvents.push({ type: 'burst', x: Math.round(worm.x), y: Math.round(worm.y) });
    }

    if (worm.id === this.playerWormId) {
      this.playerWormId = null;
      const survivalSec = Math.floor((Date.now() - worm.spawnTime) / 1000);
      this.onMessage({
        type: 'dead',
        score: Math.floor(worm.score),
        length: worm.segments.length,
        kills: worm.kills,
        survivalSec,
        killedBy: killer ? killer.name : (reason === 'wall' ? 'Arēnas robeža' : 'Sadursme')
      });
    }
  }

  tick() {
    if (this.mode === 'royale') {
      if (this.brResetTimer > 0) {
        this.brResetTimer -= this.DT;
        if (this.brResetTimer <= 0) {
          this.seedWorld();
          this.tickEvents.push({ type: 'banner', text: '🔥 Jauns Battle Royale raunds sākās!' });
        }
      } else {
        if (this.worldRadius > this.BR_MIN_RADIUS) {
          this.worldRadius = Math.max(this.BR_MIN_RADIUS, this.worldRadius - 22 * this.DT);
        }
        for (const [fid, f] of this.foods) {
          if (Math.hypot(f.x, f.y) > this.worldRadius - 30) this.foods.delete(fid);
        }
        for (const [pid, p] of this.powerups) {
          if (Math.hypot(p.x, p.y) > this.worldRadius - 40) this.powerups.delete(pid);
        }
        if (this.worms.size <= 1) {
          const winner = [...this.worms.values()][0];
          this.brResetTimer = 5.0;
          this.tickEvents.push({
            type: 'br_win',
            winner: winner ? winner.name : 'Neizšķirts',
            winnerId: winner ? winner.id : null
          });
        }
      }
    } else {
      while (this.worms.size < this.MIN_TOTAL_WORMS) this.spawnBot();
    }

    const areaRatio = Math.pow(this.worldRadius / this.BASE_WORLD_RADIUS, 2);
    const foodTarget = Math.max(90, Math.floor(this.TARGET_FOOD_COUNT * areaRatio));
    while (this.foods.size < foodTarget) this.spawnFood();
    while (this.powerups.size < Math.max(4, Math.floor(this.TARGET_POWERUP_COUNT * areaRatio))) this.spawnPowerup();

    if (!this.goldenCake) {
      this.goldenCakeTimer -= this.DT;
      if (this.goldenCakeTimer <= 0) {
        const pos = this.randomPointInCircle(Math.min(380, this.worldRadius * 0.45));
        this.goldenCake = { id: this.nextId++, x: pos.x, y: pos.y, value: 150, radius: 42 };
        this.tickEvents.push({ type: 'banner', text: '🎂 Zelta Torte parādījās centrā (+150)!' });
      }
    }

    for (const w of this.worms.values()) w.slowed = false;
    for (const freezer of this.worms.values()) {
      if (freezer.effects.freeze <= 0) continue;
      for (const other of this.worms.values()) {
        if (other.id === freezer.id) continue;
        if (Math.hypot(other.x - freezer.x, other.y - freezer.y) < 380) other.slowed = true;
      }
    }

    for (const worm of this.worms.values()) {
      if (worm.invulnTimer > 0) worm.invulnTimer = Math.max(0, worm.invulnTimer - this.DT);
      if (worm.emoteTimer > 0) {
        worm.emoteTimer = Math.max(0, worm.emoteTimer - this.DT);
        if (worm.emoteTimer <= 0) worm.emote = null;
      }
      for (const key of this.POWERUP_TYPES) {
        if (worm.effects[key] > 0) worm.effects[key] = Math.max(0, worm.effects[key] - this.DT);
      }

      if (worm.isBot) this.updateBotAI(worm);

      const hasSpeedBuff = worm.effects.speed > 0;
      const canBoost = worm.boosting && (worm.score > 24 || hasSpeedBuff);
      const turnSpeed = (canBoost ? 4.4 : 5.2) * (1 - Math.min(0.32, (worm.radius - 12) * 0.01));
      worm.angle = this.lerpAngle(worm.angle, worm.targetAngle, turnSpeed * this.DT);

      let speed = 215;
      if (hasSpeedBuff && canBoost) speed = 435;
      else if (canBoost) speed = 380;
      else if (hasSpeedBuff) speed = 335;
      if (worm.slowed) speed *= 0.55;

      worm.x += Math.cos(worm.angle) * speed * this.DT;
      worm.y += Math.sin(worm.angle) * speed * this.DT;

      if (canBoost && !hasSpeedBuff) {
        worm.score = Math.max(20, worm.score - 13 * this.DT);
        worm.boostDropTimer += this.DT;
        if (worm.boostDropTimer >= 0.24) {
          worm.boostDropTimer = 0;
          const tail = worm.segments[worm.segments.length - 1];
          if (tail) this.spawnFood(tail.x + this.rand(-6, 6), tail.y + this.rand(-6, 6), 'jelly', false);
        }
      } else {
        worm.boostDropTimer = 0;
      }

      worm.radius = this.getWormRadius(worm.score);
      const spacing = worm.radius * 0.42;
      const targetLen = this.getTargetSegments(worm.score);

      worm.segments[0].x = worm.x;
      worm.segments[0].y = worm.y;

      for (let i = 1; i < worm.segments.length; i++) {
        const prev = worm.segments[i - 1];
        const curr = worm.segments[i];
        const dx = prev.x - curr.x, dy = prev.y - curr.y;
        const dist = Math.hypot(dx, dy);
        if (dist > spacing) {
          const move = dist - spacing;
          curr.x += (dx / dist) * move;
          curr.y += (dy / dist) * move;
        }
      }

      while (worm.segments.length < targetLen) {
        const last = worm.segments[worm.segments.length - 1];
        worm.segments.push({ x: last.x, y: last.y });
      }
      while (worm.segments.length > targetLen && worm.segments.length > 10) worm.segments.pop();
    }

    const eaten = [];
    for (const worm of this.worms.values()) {
      const eatDist = worm.radius + 14;
      const magnetRange = worm.effects.magnet > 0 ? (250 + worm.radius * 3.5) : (worm.radius + 46);
      const pullStrength = worm.effects.magnet > 0 ? 540 : 195;

      if (this.goldenCake) {
        const d = Math.hypot(worm.x - this.goldenCake.x, worm.y - this.goldenCake.y);
        if (d < worm.radius + this.goldenCake.radius) {
          const gained = this.goldenCake.value * (worm.effects.x2 > 0 ? 2 : 1);
          worm.score += gained;
          this.tickEvents.push({
            type: 'golden_cake',
            by: worm.name,
            byId: worm.id,
            x: Math.round(this.goldenCake.x),
            y: Math.round(this.goldenCake.y),
            value: gained
          });
          if (worm.id === this.playerWormId) {
            eaten.push({ x: Math.round(this.goldenCake.x), y: Math.round(this.goldenCake.y), v: gained, c: '#ffbe0b' });
          }
          this.goldenCake = null;
          this.goldenCakeTimer = 50;
        }
      }

      for (const [fid, f] of this.foods) {
        const dx = worm.x - f.x, dy = worm.y - f.y;
        const maxR = magnetRange + f.radius;
        if (Math.abs(dx) > maxR || Math.abs(dy) > maxR) continue;
        const dist = Math.hypot(dx, dy);

        if (dist < eatDist + f.radius * 0.7) {
          const gained = f.value * (worm.effects.x2 > 0 ? 2 : 1);
          worm.score += gained;
          this.foods.delete(fid);
          if (worm.id === this.playerWormId) eaten.push({ x: Math.round(f.x), y: Math.round(f.y), v: gained, c: f.color });
        } else if (dist < maxR) {
          const pull = (pullStrength * this.DT) * (1 - dist / maxR + 0.35);
          f.x += (dx / dist) * Math.min(dist, pull);
          f.y += (dy / dist) * Math.min(dist, pull);
        }
      }

      for (const [pid, p] of this.powerups) {
        if (Math.hypot(worm.x - p.x, worm.y - p.y) < worm.radius + p.radius + 6) {
          worm.effects[p.type] = this.POWERUP_DURATIONS[p.type];
          this.powerups.delete(pid);
          if (worm.id === this.playerWormId) {
            this.onMessage({ type: 'powerup', effect: p.type, duration: this.POWERUP_DURATIONS[p.type] });
          }
        }
      }
    }

    const deaths = [];
    const wormList = [...this.worms.values()];
    for (const w of wormList) {
      if (Math.hypot(w.x, w.y) > this.worldRadius - w.radius * 0.55) {
        deaths.push({ worm: w, killer: null, reason: 'wall' });
        continue;
      }
      if (w.invulnTimer > 0 || w.effects.ghost > 0) continue;

      let hit = false;
      for (const other of wormList) {
        if (other.id === w.id || other.invulnTimer > 0 || other.effects.ghost > 0) continue;
        const hitDist = w.radius * 0.72 + other.radius * 0.78;
        const hitDistSq = hitDist * hitDist;

        const hdx = w.x - other.x, hdy = w.y - other.y;
        if (hdx * hdx + hdy * hdy < hitDistSq && w.score <= other.score) {
          deaths.push({ worm: w, killer: other, reason: 'worm' });
          hit = true;
          break;
        }
        for (let i = 1; i < other.segments.length; i++) {
          const seg = other.segments[i];
          const dx = w.x - seg.x, dy = w.y - seg.y;
          if (dx * dx + dy * dy < hitDistSq) {
            deaths.push({ worm: w, killer: other, reason: 'worm' });
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }
    for (const d of deaths) this.killWorm(d.worm, d.killer, d.reason);

    this.emitState(eaten);
  }

  emitState(eaten) {
    const sortedWorms = [...this.worms.values()].sort((a, b) => b.score - a.score);
    const leaderId = sortedWorms.length > 0 ? sortedWorms[0].id : null;
    const leaderboard = sortedWorms.slice(0, 10).map((w, idx) => ({
      id: w.id, rank: idx + 1, name: w.name, score: Math.floor(w.score), skin: w.skin
    }));

    const myWorm = this.playerWormId ? this.worms.get(this.playerWormId) : null;
    const camX = myWorm ? myWorm.x : (sortedWorms[0] ? sortedWorms[0].x : 0);
    const camY = myWorm ? myWorm.y : (sortedWorms[0] ? sortedWorms[0].y : 0);
    const radarMult = (myWorm && myWorm.effects.radar > 0) ? 1.48 : 1.0;
    const sizeBonus = myWorm ? Math.min(550, (myWorm.radius - 12) * 18) : 0;
    const viewW = (1180 + sizeBonus) * radarMult;
    const viewH = (790 + sizeBonus * 0.7) * radarMult;

    const visFoods = [];
    for (const f of this.foods.values()) {
      if (Math.abs(f.x - camX) <= viewW && Math.abs(f.y - camY) <= viewH) {
        visFoods.push([f.id, Math.round(f.x), Math.round(f.y), f.type, f.radius, f.color, f.loot ? 1 : 0]);
      }
    }

    const visPowerups = [];
    for (const p of this.powerups.values()) {
      if (Math.abs(p.x - camX) <= viewW && Math.abs(p.y - camY) <= viewH) {
        visPowerups.push([p.id, Math.round(p.x), Math.round(p.y), p.type]);
      }
    }

    const visWorms = [];
    for (const w of this.worms.values()) {
      let inView = Math.abs(w.x - camX) <= viewW + 220 && Math.abs(w.y - camY) <= viewH + 220;
      if (!inView) {
        for (let i = 0; i < w.segments.length; i += 4) {
          const s = w.segments[i];
          if (Math.abs(s.x - camX) <= viewW + 120 && Math.abs(s.y - camY) <= viewH + 120) { inView = true; break; }
        }
      }
      if (!inView) continue;

      const segs = new Array(w.segments.length * 2);
      for (let i = 0; i < w.segments.length; i++) {
        segs[i * 2] = Math.round(w.segments[i].x * 10) / 10;
        segs[i * 2 + 1] = Math.round(w.segments[i].y * 10) / 10;
      }

      visWorms.push({
        id: w.id, name: w.name, skin: w.skin,
        angle: Math.round(w.angle * 1000) / 1000,
        radius: Math.round(w.radius * 10) / 10,
        score: Math.floor(w.score),
        boosting: w.boosting && (w.score > 24 || w.effects.speed > 0),
        invuln: w.invulnTimer > 0,
        leader: w.id === leaderId,
        magnet: w.effects.magnet > 0,
        speed: w.effects.speed > 0,
        x2: w.effects.x2 > 0,
        ghost: w.effects.ghost > 0,
        freeze: w.effects.freeze > 0,
        slowed: w.slowed,
        emote: w.emote,
        segs
      });
    }

    let me = null;
    if (myWorm) {
      const rank = sortedWorms.findIndex(w => w.id === myWorm.id) + 1;
      me = {
        id: myWorm.id,
        score: Math.floor(myWorm.score),
        length: myWorm.segments.length,
        kills: myWorm.kills,
        rank,
        totalWorms: sortedWorms.length,
        effects: {
          magnet: Math.round(myWorm.effects.magnet * 10) / 10,
          x2: Math.round(myWorm.effects.x2 * 10) / 10,
          speed: Math.round(myWorm.effects.speed * 10) / 10,
          radar: Math.round(myWorm.effects.radar * 10) / 10,
          ghost: Math.round(myWorm.effects.ghost * 10) / 10,
          freeze: Math.round(myWorm.effects.freeze * 10) / 10
        }
      };
    }

    this.onMessage({
      type: 'state',
      room: 'LOCAL',
      mode: this.mode,
      worldRadius: Math.round(this.worldRadius),
      onlinePlayers: 0,
      aliveCount: sortedWorms.length,
      camX: Math.round(camX),
      camY: Math.round(camY),
      goldenCake: this.goldenCake ? { x: Math.round(this.goldenCake.x), y: Math.round(this.goldenCake.y), r: this.goldenCake.radius } : null,
      me,
      worms: visWorms,
      foods: visFoods,
      powerups: visPowerups,
      leaderboard,
      minimap: {
        worms: sortedWorms.map(w => ({ id: w.id, x: Math.round(w.x), y: Math.round(w.y), leader: w.id === leaderId })),
        powerups: [...this.powerups.values()].map(p => ({ x: Math.round(p.x), y: Math.round(p.y), type: p.type }))
      },
      eaten,
      events: this.tickEvents
    });
    this.tickEvents = [];
  }
};
