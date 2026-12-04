const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const WORLD_RADIUS = 2600;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const TARGET_FOOD_COUNT = 680;
const TARGET_POWERUP_COUNT = 12;
const MIN_TOTAL_WORMS = 16;

const SKIN_IDS = [
  'rainbow',
  'dragon',
  'cyber',
  'latvia',
  'bumblebee',
  'watermelon',
  'candycane',
  'galaxy',
  'magma',
  'berry'
];

const BOT_NAMES = [
  'Saldummīlis', 'Kūciņa', 'Virtulis', 'Zibens', 'Lācītis',
  'Karamelīte', 'TurboTārps', 'Čempions', 'Mellenīte', 'Zefīrs',
  'Šokolāde', 'Pūķis', 'Konfekte', 'Vētra', 'Smaidiņš',
  'Medus', 'Pica', 'Vafele', 'Oga', 'Kosmoss',
  'Nindzja', 'Kapteinis', 'Rēgs', 'Sprīdītis'
];

const FOOD_TYPES = [
  { type: 'jelly', value: 2, radius: 7, weight: 38 },
  { type: 'candy', value: 3, radius: 9, weight: 26 },
  { type: 'cookie', value: 5, radius: 11, weight: 14 },
  { type: 'lollipop', value: 7, radius: 13, weight: 9 },
  { type: 'cupcake', value: 8, radius: 14, weight: 6 },
  { type: 'donut', value: 11, radius: 15, weight: 4 },
  { type: 'cake', value: 15, radius: 17, weight: 3 }
];
const FOOD_WEIGHT_TOTAL = FOOD_TYPES.reduce((s, f) => s + f.weight, 0);

const POWERUP_TYPES = ['magnet', 'x2', 'speed', 'radar'];
const POWERUP_DURATIONS = {
  magnet: 14,
  x2: 15,
  speed: 10,
  radar: 14
};

const CANDY_COLORS = [
  '#ff4d6d', '#ff9f1c', '#2ec4b6', '#8338ec', '#3a86ff',
  '#ffbe0b', '#fb5607', '#ff006e', '#06d6a0', '#ff70a6'
];

let nextId = 1;
const worms = new Map();
const foods = new Map();
const powerups = new Map();
const clients = new Map(); // ws -> { id, wormId, viewRadius }
let tickEvents = []; // per-tick bursts & kill feed events

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

function randomPointInCircle(maxRadius) {
  const angle = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random()) * maxRadius;
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current, target, maxStep) {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

function pickFoodType(highValueOnly = false) {
  if (highValueOnly) {
    const high = FOOD_TYPES.slice(2);
    return high[Math.floor(Math.random() * high.length)];
  }
  let r = Math.random() * FOOD_WEIGHT_TOTAL;
  for (const ft of FOOD_TYPES) {
    r -= ft.weight;
    if (r <= 0) return ft;
  }
  return FOOD_TYPES[0];
}

function spawnFood(x, y, forcedType = null, isLoot = false) {
  const pos = (x !== undefined && y !== undefined)
    ? { x, y }
    : randomPointInCircle(WORLD_RADIUS - 80);

  // Clamp inside arena
  const dist = Math.hypot(pos.x, pos.y);
  if (dist > WORLD_RADIUS - 50) {
    const scale = (WORLD_RADIUS - 50) / dist;
    pos.x *= scale;
    pos.y *= scale;
  }

  const ft = forcedType
    ? FOOD_TYPES.find(f => f.type === forcedType) || pickFoodType()
    : pickFoodType(isLoot);

  const id = nextId++;
  const food = {
    id,
    x: pos.x,
    y: pos.y,
    type: ft.type,
    value: isLoot ? Math.round(ft.value * 1.4) : ft.value,
    radius: ft.radius,
    color: CANDY_COLORS[Math.floor(Math.random() * CANDY_COLORS.length)],
    rot: rand(0, Math.PI * 2),
    loot: isLoot,
    phase: rand(0, Math.PI * 2)
  };
  foods.set(id, food);
  return food;
}

function spawnPowerup() {
  const pos = randomPointInCircle(WORLD_RADIUS - 260);
  const id = nextId++;
  const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
  const p = {
    id,
    x: pos.x,
    y: pos.y,
    type,
    radius: 22,
    phase: rand(0, Math.PI * 2)
  };
  powerups.set(id, p);
  return p;
}

function getWormRadius(score) {
  // Starts sleek (12) and visibly thickens into a giant boss worm (up to 46)
  return 11.5 + Math.min(34.5, Math.pow(Math.max(10, score), 0.42) * 1.48);
}

function getTargetSegments(score) {
  // Starts at 12 segments and visibly stretches up to 380 segments as you eat
  return Math.min(380, Math.floor(9 + Math.pow(Math.max(10, score), 0.78) * 1.42));
}

function createWorm({ name, skin, isBot = false, ws = null }) {
  const id = nextId++;
  // Find a relatively safe spawn point away from other worms' heads
  let spawnPos = randomPointInCircle(WORLD_RADIUS * 0.72);
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = randomPointInCircle(WORLD_RADIUS * 0.75);
    let safe = true;
    for (const other of worms.values()) {
      const d = Math.hypot(candidate.x - other.x, candidate.y - other.y);
      if (d < 340) {
        safe = false;
        break;
      }
    }
    if (safe) {
      spawnPos = candidate;
      break;
    }
  }

  const angle = rand(-Math.PI, Math.PI);
  const startScore = isBot ? randInt(25, 260) : 20;
  const radius = getWormRadius(startScore);
  const segCount = getTargetSegments(startScore);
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
    skin: SKIN_IDS.includes(skin) ? skin : SKIN_IDS[Math.floor(Math.random() * SKIN_IDS.length)],
    isBot,
    ws,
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
    effects: {
      magnet: 0,
      x2: 0,
      speed: 0,
      radar: 0
    },
    segments,
    // Bot AI state
    aiTimer: 0,
    aiWanderAngle: angle,
    aiPersonality: Math.random() // 0..1 cautious to greedy
  };

  worms.set(id, worm);
  return worm;
}

function spawnBot() {
  const usedNames = new Set([...worms.values()].map(w => w.name));
  const available = BOT_NAMES.filter(n => !usedNames.has(n));
  const name = available.length > 0
    ? available[Math.floor(Math.random() * available.length)]
    : `Bots #${randInt(10, 99)}`;
  const skin = SKIN_IDS[Math.floor(Math.random() * SKIN_IDS.length)];
  return createWorm({ name, skin, isBot: true });
}

function updateBotAI(worm) {
  worm.aiTimer -= DT;

  // 1. Wall avoidance (highest priority)
  const distFromCenter = Math.hypot(worm.x, worm.y);
  if (distFromCenter > WORLD_RADIUS - 320) {
    const toCenter = Math.atan2(-worm.y, -worm.x);
    worm.targetAngle = toCenter;
    worm.boosting = false;
    return;
  }

  // 2. Danger avoidance: check other worms' segments ahead
  let avoidX = 0;
  let avoidY = 0;
  let dangerLevel = 0;
  const lookAhead = 190 + worm.radius * 3.2;

  for (const other of worms.values()) {
    if (other.id === worm.id) continue;
    // Quick bounding check with head first, then sample segments
    const step = other.segments.length > 50 ? 2 : 1;
    for (let i = 0; i < other.segments.length; i += step) {
      const seg = other.segments[i];
      const dx = seg.x - worm.x;
      const dy = seg.y - worm.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < lookAhead * lookAhead) {
        const dist = Math.sqrt(distSq) || 1;
        const angleToSeg = Math.atan2(dy, dx);
        const relAngle = Math.abs(normalizeAngle(angleToSeg - worm.angle));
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

  // 3. Seek power-ups or high-value food
  if (worm.aiTimer <= 0) {
    worm.aiTimer = rand(0.18, 0.42);
    let bestTarget = null;
    let bestScore = -Infinity;

    // Check powerups first
    for (const p of powerups.values()) {
      const d = Math.hypot(p.x - worm.x, p.y - worm.y);
      if (d < 520) {
        const val = 420 / (d + 40);
        if (val > bestScore) {
          bestScore = val;
          bestTarget = { x: p.x, y: p.y, boost: d < 260 && worm.score > 60 };
        }
      }
    }

    // Check nearby foods
    const searchRadius = 460;
    for (const f of foods.values()) {
      const dx = f.x - worm.x;
      const dy = f.y - worm.y;
      if (Math.abs(dx) > searchRadius || Math.abs(dy) > searchRadius) continue;
      const d = Math.hypot(dx, dy);
      if (d < searchRadius) {
        const lootBonus = f.loot ? 3.2 : 1.0;
        const val = (f.value * lootBonus * 18) / (d + 35);
        if (val > bestScore) {
          bestScore = val;
          bestTarget = {
            x: f.x,
            y: f.y,
            boost: f.loot && d > 90 && d < 280 && worm.score > 55 && worm.aiPersonality > 0.35
          };
        }
      }
    }

    if (bestTarget) {
      worm.targetAngle = Math.atan2(bestTarget.y - worm.y, bestTarget.x - worm.x);
      worm.boosting = Boolean(bestTarget.boost);
    } else {
      worm.aiWanderAngle += rand(-0.65, 0.65);
      worm.targetAngle = worm.aiWanderAngle;
      worm.boosting = false;
    }
  }
}

function killWorm(worm, killer = null, reason = 'wall') {
  if (!worms.has(worm.id)) return;
  worms.delete(worm.id);

  // Drop juicy sweets along the dead worm's body
  const step = Math.max(1, Math.floor(worm.segments.length / Math.min(48, Math.max(10, Math.floor(worm.score / 8)))));
  for (let i = 0; i < worm.segments.length; i += step) {
    const seg = worm.segments[i];
    const jitter = worm.radius * 0.7;
    spawnFood(
      seg.x + rand(-jitter, jitter),
      seg.y + rand(-jitter, jitter),
      null,
      true
    );
  }

  if (killer && worms.has(killer.id)) {
    killer.kills += 1;
    tickEvents.push({
      type: 'kill',
      killer: killer.name,
      victim: worm.name,
      x: Math.round(worm.x),
      y: Math.round(worm.y)
    });
  } else {
    tickEvents.push({
      type: 'burst',
      x: Math.round(worm.x),
      y: Math.round(worm.y)
    });
  }

  // Notify human player if applicable
  if (worm.ws && worm.ws.readyState === 1) {
    const survivalSec = Math.floor((Date.now() - worm.spawnTime) / 1000);
    worm.ws.send(JSON.stringify({
      type: 'dead',
      score: Math.floor(worm.score),
      length: worm.segments.length,
      kills: worm.kills,
      survivalSec,
      killedBy: killer ? killer.name : (reason === 'wall' ? 'Arēnas robeža' : 'Sadursme')
    }));
  }

  // Clear client's wormId
  if (worm.ws && clients.has(worm.ws)) {
    clients.get(worm.ws).wormId = null;
  }
}

function tick() {
  // Maintain food & powerups
  while (foods.size < TARGET_FOOD_COUNT) {
    spawnFood();
  }
  while (powerups.size < TARGET_POWERUP_COUNT) {
    spawnPowerup();
  }

  // Maintain bots so arena is lively
  while (worms.size < MIN_TOTAL_WORMS) {
    spawnBot();
  }

  // 1. Update worms movement & effects
  for (const worm of worms.values()) {
    if (worm.invulnTimer > 0) {
      worm.invulnTimer = Math.max(0, worm.invulnTimer - DT);
    }
    for (const key of POWERUP_TYPES) {
      if (worm.effects[key] > 0) {
        worm.effects[key] = Math.max(0, worm.effects[key] - DT);
      }
    }

    if (worm.isBot) {
      updateBotAI(worm);
    }

    const hasSpeedBuff = worm.effects.speed > 0;
    const canBoost = worm.boosting && (worm.score > 28 || hasSpeedBuff);
    const turnSpeed = (canBoost ? 4.4 : 5.2) * (1 - Math.min(0.32, (worm.radius - 13) * 0.012));
    worm.angle = lerpAngle(worm.angle, worm.targetAngle, turnSpeed * DT);

    let speed = 215;
    if (hasSpeedBuff && canBoost) {
      speed = 435;
    } else if (canBoost) {
      speed = 380;
    } else if (hasSpeedBuff) {
      speed = 335;
    }

    worm.x += Math.cos(worm.angle) * speed * DT;
    worm.y += Math.sin(worm.angle) * speed * DT;

    // Boosting mass cost & trail candy
    if (canBoost && !hasSpeedBuff) {
      const cost = 13 * DT;
      worm.score = Math.max(25, worm.score - cost);
      worm.boostDropTimer += DT;
      if (worm.boostDropTimer >= 0.24) {
        worm.boostDropTimer = 0;
        const tail = worm.segments[worm.segments.length - 1];
        if (tail) {
          spawnFood(
            tail.x + rand(-6, 6),
            tail.y + rand(-6, 6),
            'jelly',
            false
          );
        }
      }
    } else {
      worm.boostDropTimer = 0;
    }

    // Update size & smooth segment following
    worm.radius = getWormRadius(worm.score);
    const spacing = worm.radius * 0.42;
    const targetLen = getTargetSegments(worm.score);

    worm.segments[0].x = worm.x;
    worm.segments[0].y = worm.y;

    for (let i = 1; i < worm.segments.length; i++) {
      const prev = worm.segments[i - 1];
      const curr = worm.segments[i];
      const dx = prev.x - curr.x;
      const dy = prev.y - curr.y;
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
    while (worm.segments.length > targetLen && worm.segments.length > 10) {
      worm.segments.pop();
    }
  }

  // 2. Food eating & magnet suction
  const eatenEvents = new Map(); // wormId -> [{ x, y, value, color }]
  for (const worm of worms.values()) {
    const eatDist = worm.radius + 14;
    const magnetRange = worm.effects.magnet > 0 ? (240 + worm.radius * 3.5) : (worm.radius + 46);
    const pullStrength = worm.effects.magnet > 0 ? 520 : 190;

    for (const [fid, f] of foods) {
      const dx = worm.x - f.x;
      const dy = worm.y - f.y;
      const maxR = magnetRange + f.radius;
      if (Math.abs(dx) > maxR || Math.abs(dy) > maxR) continue;
      const dist = Math.hypot(dx, dy);

      if (dist < eatDist + f.radius * 0.7) {
        const mult = worm.effects.x2 > 0 ? 2 : 1;
        const gained = f.value * mult;
        worm.score += gained;
        foods.delete(fid);

        if (!worm.isBot) {
          if (!eatenEvents.has(worm.id)) eatenEvents.set(worm.id, []);
          eatenEvents.get(worm.id).push({ x: Math.round(f.x), y: Math.round(f.y), v: gained, c: f.color });
        }
      } else if (dist < maxR) {
        // Pull food smoothly toward mouth
        const pull = (pullStrength * DT) * (1 - dist / maxR + 0.35);
        f.x += (dx / dist) * Math.min(dist, pull);
        f.y += (dy / dist) * Math.min(dist, pull);
      }
    }

    // Power-up pickup
    for (const [pid, p] of powerups) {
      const d = Math.hypot(worm.x - p.x, worm.y - p.y);
      if (d < worm.radius + p.radius + 6) {
        worm.effects[p.type] = POWERUP_DURATIONS[p.type];
        powerups.delete(pid);
        if (worm.ws && worm.ws.readyState === 1) {
          worm.ws.send(JSON.stringify({
            type: 'powerup',
            effect: p.type,
            duration: POWERUP_DURATIONS[p.type]
          }));
        }
      }
    }
  }

  // 3. Collisions (boundary & worm-vs-worm)
  const deaths = []; // { worm, killer, reason }
  const wormList = [...worms.values()];

  for (const w of wormList) {
    // Boundary check
    if (Math.hypot(w.x, w.y) > WORLD_RADIUS - w.radius * 0.55) {
      deaths.push({ worm: w, killer: null, reason: 'wall' });
      continue;
    }

    if (w.invulnTimer > 0) continue;

    let hit = false;
    for (const other of wormList) {
      if (other.id === w.id || other.invulnTimer > 0) continue;

      const hitDist = w.radius * 0.72 + other.radius * 0.78;
      const hitDistSq = hitDist * hitDist;

      // Head-to-head check
      const hdx = w.x - other.x;
      const hdy = w.y - other.y;
      if (hdx * hdx + hdy * hdy < hitDistSq) {
        if (w.score <= other.score) {
          deaths.push({ worm: w, killer: other, reason: 'worm' });
          hit = true;
          break;
        }
      }

      // Head-to-body check (skip segment 0 already checked)
      for (let i = 1; i < other.segments.length; i++) {
        const seg = other.segments[i];
        const dx = w.x - seg.x;
        const dy = w.y - seg.y;
        if (dx * dx + dy * dy < hitDistSq) {
          deaths.push({ worm: w, killer: other, reason: 'worm' });
          hit = true;
          break;
        }
      }
      if (hit) break;
    }
  }

  for (const d of deaths) {
    killWorm(d.worm, d.killer, d.reason);
  }

  // 4. Broadcast snapshots to connected clients
  broadcastState(eatenEvents);
  tickEvents = [];
}

function broadcastState(eatenEvents) {
  if (clients.size === 0) return;

  // Build leaderboard (top 10)
  const sortedWorms = [...worms.values()].sort((a, b) => b.score - a.score);
  const leaderId = sortedWorms.length > 0 ? sortedWorms[0].id : null;
  const leaderboard = sortedWorms.slice(0, 10).map((w, idx) => ({
    id: w.id,
    rank: idx + 1,
    name: w.name,
    score: Math.floor(w.score),
    skin: w.skin
  }));

  // Minimap dots (lightweight)
  const minimapWorms = sortedWorms.map(w => ({
    id: w.id,
    x: Math.round(w.x),
    y: Math.round(w.y),
    leader: w.id === leaderId
  }));
  const minimapPowerups = [...powerups.values()].map(p => ({
    x: Math.round(p.x),
    y: Math.round(p.y),
    type: p.type
  }));

  let onlinePlayers = 0;
  for (const w of worms.values()) {
    if (!w.isBot) onlinePlayers++;
  }

  for (const [ws, client] of clients) {
    if (ws.readyState !== 1) continue;

    const myWorm = client.wormId ? worms.get(client.wormId) : null;
    // Camera center: player's worm, or spectate leader / center
    const camX = myWorm ? myWorm.x : (sortedWorms[0] ? sortedWorms[0].x : 0);
    const camY = myWorm ? myWorm.y : (sortedWorms[0] ? sortedWorms[0].y : 0);
    const radarMult = (myWorm && myWorm.effects.radar > 0) ? 1.48 : 1.0;
    const sizeBonus = myWorm ? Math.min(450, (myWorm.radius - 13) * 18) : 0;
    const viewW = (1150 + sizeBonus) * radarMult;
    const viewH = (760 + sizeBonus * 0.7) * radarMult;

    // Visible foods
    const visFoods = [];
    for (const f of foods.values()) {
      if (Math.abs(f.x - camX) <= viewW && Math.abs(f.y - camY) <= viewH) {
        visFoods.push([
          f.id,
          Math.round(f.x),
          Math.round(f.y),
          f.type,
          f.radius,
          f.color,
          f.loot ? 1 : 0
        ]);
      }
    }

    // Visible powerups
    const visPowerups = [];
    for (const p of powerups.values()) {
      if (Math.abs(p.x - camX) <= viewW && Math.abs(p.y - camY) <= viewH) {
        visPowerups.push([p.id, Math.round(p.x), Math.round(p.y), p.type]);
      }
    }

    // Visible worms (include if any segment is inside viewport)
    const visWorms = [];
    for (const w of worms.values()) {
      let inView = Math.abs(w.x - camX) <= viewW + 200 && Math.abs(w.y - camY) <= viewH + 200;
      if (!inView) {
        for (let i = 0; i < w.segments.length; i += 4) {
          const s = w.segments[i];
          if (Math.abs(s.x - camX) <= viewW + 100 && Math.abs(s.y - camY) <= viewH + 100) {
            inView = true;
            break;
          }
        }
      }
      if (!inView) continue;

      // Pack segments flat: [x0, y0, x1, y1, ...]
      const segs = new Array(w.segments.length * 2);
      for (let i = 0; i < w.segments.length; i++) {
        segs[i * 2] = Math.round(w.segments[i].x * 10) / 10;
        segs[i * 2 + 1] = Math.round(w.segments[i].y * 10) / 10;
      }

      visWorms.push({
        id: w.id,
        name: w.name,
        skin: w.skin,
        angle: Math.round(w.angle * 1000) / 1000,
        radius: Math.round(w.radius * 10) / 10,
        score: Math.floor(w.score),
        boosting: w.boosting && (w.score > 28 || w.effects.speed > 0),
        invuln: w.invulnTimer > 0,
        leader: w.id === leaderId,
        magnet: w.effects.magnet > 0,
        speed: w.effects.speed > 0,
        x2: w.effects.x2 > 0,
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
          radar: Math.round(myWorm.effects.radar * 10) / 10
        }
      };
    }

    const payload = {
      type: 'state',
      worldRadius: WORLD_RADIUS,
      onlinePlayers,
      camX: Math.round(camX),
      camY: Math.round(camY),
      me,
      worms: visWorms,
      foods: visFoods,
      powerups: visPowerups,
      leaderboard,
      minimap: {
        worms: minimapWorms,
        powerups: minimapPowerups
      },
      eaten: myWorm ? (eatenEvents.get(myWorm.id) || []) : [],
      events: tickEvents
    };

    ws.send(JSON.stringify(payload));
  }
}

// Express + WebSocket setup
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  const client = { id: nextId++, wormId: null };
  clients.set(ws, client);

  ws.send(JSON.stringify({
    type: 'welcome',
    worldRadius: WORLD_RADIUS,
    skins: SKIN_IDS
  }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === 'join') {
      // If already alive, ignore
      if (client.wormId && worms.has(client.wormId)) return;
      const name = typeof msg.name === 'string' && msg.name.trim()
        ? msg.name.trim().slice(0, 16)
        : 'Spēlētājs';
      const skin = typeof msg.skin === 'string' ? msg.skin : 'rainbow';
      const worm = createWorm({ name, skin, isBot: false, ws });
      client.wormId = worm.id;
      ws.send(JSON.stringify({ type: 'joined', wormId: worm.id }));
    } else if (msg.type === 'input') {
      if (!client.wormId) return;
      const worm = worms.get(client.wormId);
      if (!worm) return;
      if (typeof msg.angle === 'number' && Number.isFinite(msg.angle)) {
        worm.targetAngle = normalizeAngle(msg.angle);
      }
      if (typeof msg.boosting === 'boolean') {
        worm.boosting = msg.boosting;
      }
    }
  });

  ws.on('close', () => {
    if (client.wormId && worms.has(client.wormId)) {
      killWorm(worms.get(client.wormId), null, 'disconnect');
    }
    clients.delete(ws);
  });
});

// Seed initial world
for (let i = 0; i < TARGET_FOOD_COUNT; i++) spawnFood();
for (let i = 0; i < TARGET_POWERUP_COUNT; i++) spawnPowerup();
for (let i = 0; i < MIN_TOTAL_WORMS; i++) spawnBot();

setInterval(tick, 1000 / TICK_RATE);

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🪱 Wormate.io klons palaists!`);
  console.log(`   Lokāli:  http://localhost:${PORT}`);
  for (const ip of getLocalIPs()) {
    console.log(`   Tīklā:   http://${ip}:${PORT}  (draugi var pievienoties!)`);
  }
  console.log('');
});
