const crypto = require('crypto');
const express = require('express');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { WebSocketServer } = require('ws');

const HOF_FILE = path.join(__dirname, 'hall-of-fame.json');
let hallOfFame = [];
try {
  if (fs.existsSync(HOF_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(HOF_FILE, 'utf8'));
    if (Array.isArray(parsed)) hallOfFame = parsed.slice(0, 10);
  }
} catch {}

function recordHallOfFame(worm) {
  if (!worm || worm.isBot) return false;
  const score = Math.floor(worm.score || 0);
  if (score < 50) return false;
  hallOfFame.push({
    name: worm.name,
    ct: worm.clanTag || '',
    cc: worm.clanColor || '#00f5d4',
    score,
    kills: worm.kills || 0,
    date: new Date().toLocaleDateString('lv-LV')
  });
  hallOfFame.sort((a, b) => b.score - a.score);
  hallOfFame = hallOfFame.slice(0, 10);
  try { fs.writeFileSync(HOF_FILE, JSON.stringify(hallOfFame, null, 2)); } catch {}
  const payload = JSON.stringify({ type: 'hof', list: hallOfFame });
  for (const ws of clients.keys()) {
    if (ws.readyState === 1) ws.send(payload);
  }
  return true;
}

const PORT = process.env.PORT || 3000;
const BASE_WORLD_RADIUS = 6400;
const BR_MIN_RADIUS = 850;
const TICK_RATE = 60;
let DT = 1 / TICK_RATE;
const TARGET_FOOD_COUNT = 3200;
const TARGET_POWERUP_COUNT = 52;
const TARGET_BUG_COUNT = 48;
const TARGET_DRAGONFLY_COUNT = 22;
const TARGET_CHEST_COUNT = 20;
const MIN_TOTAL_WORMS = 26;

const SKIN_IDS = [
  'custom', 'frankenstein', 'berry_beast', 'grass_snake', 'pharaoh', 'emerald_dragon', 'giraffe', 'cactus', 'leviathan', 'tank', 'cyber_medic', 'cthulhu', 'dune_worm',
  'cowboy_pro', 'bandit', 'formula', 'pirate', 'ninja', 'police',
  'cobra', 'phoenix', 'storm_dragon', 'void_nebula', 'rainbow',
  'dragon', 'cyber', 'latvia', 'bumblebee', 'magma',
  'galaxy', 'watermelon', 'candycane', 'berry',
  'gold_emperor', 'diamond_king', 'lightning', 'cosmic_boss',
  'classic_green', 'classic_blue', 'classic_red', 'classic_yellow',
  'classic_purple', 'classic_orange', 'classic_pink', 'classic_coral'
];
const CLASSIC_BOT_SKINS = [
  'classic_green', 'classic_blue', 'classic_red', 'classic_yellow',
  'classic_purple', 'classic_orange', 'classic_pink', 'classic_coral',
  'watermelon', 'candycane', 'berry', 'rainbow', 'bumblebee'
];
const EPIC_BOT_SKINS = [
  'frankenstein', 'berry_beast', 'grass_snake', 'pharaoh', 'emerald_dragon', 'giraffe', 'cactus', 'leviathan', 'tank', 'cyber_medic', 'cthulhu', 'dune_worm',
  'cowboy_pro', 'bandit', 'formula', 'pirate', 'ninja', 'police',
  'cobra', 'phoenix', 'storm_dragon', 'void_nebula', 'dragon', 'cyber',
  'latvia', 'magma', 'galaxy', 'gold_emperor', 'diamond_king', 'lightning', 'cosmic_boss'
];

const BOT_NAMES = [
  'Kobra', 'Vipera', 'Pūķis', 'Zibens', 'Lācītis',
  'Smaragds', 'TurboČūska', 'Čempions', 'Mellenīte', 'Zefīrs',
  'Šokolāde', 'Anakonda', 'Mamba', 'Vētra', 'Smaidiņš',
  'Medus', 'Karamelīte', 'Vafele', 'Oga', 'Kosmoss',
  'Nindzja', 'Kapteinis', 'Rēgs', 'Sprīdītis'
];

const FOOD_TYPES = [
  { type: 'jelly', value: 2, radius: 7, weight: 40 },
  { type: 'candy', value: 3, radius: 9, weight: 26 },
  { type: 'cookie', value: 5, radius: 11, weight: 14 },
  { type: 'lollipop', value: 7, radius: 13, weight: 8 },
  { type: 'cupcake', value: 8, radius: 14, weight: 6 },
  { type: 'donut', value: 11, radius: 15, weight: 4 },
  { type: 'cake', value: 15, radius: 17, weight: 2 }
];
const FOOD_WEIGHT_TOTAL = FOOD_TYPES.reduce((s, f) => s + f.weight, 0);

const POWERUP_TYPES = ['magnet', 'x2', 'x5', 'x10', 'fever', 'speed', 'radar', 'ghost', 'freeze', 'shield'];
const POWERUP_WEIGHTS = {
  magnet: 16, x2: 18, x5: 10, x10: 5, fever: 9,
  speed: 14, radar: 10, ghost: 8, freeze: 8, shield: 10
};
const POWERUP_WEIGHT_TOTAL = Object.values(POWERUP_WEIGHTS).reduce((a, b) => a + b, 0);
const POWERUP_DURATIONS = {
  magnet: 14,
  x2: 15,
  x5: 10,
  x10: 6,
  fever: 8,
  speed: 10,
  radar: 14,
  ghost: 6,
  freeze: 6,
  shield: 14
};

const CANDY_COLORS = [
  '#ff4d6d', '#ff9f1c', '#2ec4b6', '#8338ec', '#3a86ff',
  '#ffbe0b', '#fb5607', '#ff006e', '#06d6a0', '#ff70a6'
];

const BUG_COLORS = ['#ff3b5c', '#ffbe0b', '#00f5d4', '#9b5de5', '#ff6d00'];
const ALLOWED_EMOTES = ['😎', '😂', '🔥', '💀'];

let nextId = 1;
const rooms = new Map();
const clients = new Map();

function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function clampSkill(v) { return Math.max(1, Math.min(5, Math.floor(Number(v) || 1))); }

function randomPointInCircle(maxRadius) {
  const angle = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random()) * Math.max(80, maxRadius);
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

function getWormRadius(score) {
  // Gradual, balanced growth: nimble early on, scaling up to truly massive 94px MEGA Titan!
  return 11 + Math.min(83, Math.max(0, (Math.pow(Math.max(20, score) + 450, 0.39) - Math.pow(470, 0.39)) * 0.52));
}

function getTargetSegments(score) {
  return Math.min(420, Math.floor(10 + Math.max(0, (Math.pow(Math.max(20, score) + 280, 0.52) - Math.pow(300, 0.52)) * 0.72)));
}

class GameRoom {
  constructor(code, mode = 'classic') {
    this.code = code;
    this.mode = (mode === 'royale' || mode === 'team') ? mode : 'classic';
    this.worldRadius = BASE_WORLD_RADIUS;
    this.worms = new Map();
    this.foods = new Map();
    this.powerups = new Map();
    this.creatures = new Map();
    this.chests = new Map();
    this.clients = new Set();
    this.tickEvents = [];
    this.pendingEaten = new Map();
    this.tickNum = 0;
    this.foodGrid = new Map();
    this.foodGridActive = [];

    this.goldenCake = null;
    this.goldenCakeTimer = 28;
    this.bountyWormId = null;
    this.bountyTimer = 18;
    this.portals = null;
    this.portalLife = 0;
    this.mapEventTimer = 26;
    this.worldEvent = null;
    this.worldEventTimer = 55;
    this.brResetTimer = 0;
    this.brWinner = null;

    this.seedWorld();
  }

  seedWorld() {
    this.worldRadius = BASE_WORLD_RADIUS;
    this.worms.clear();
    this.foods.clear();
    this.powerups.clear();
    this.creatures.clear();
    this.chests.clear();
    this.goldenCake = null;
    this.goldenCakeTimer = 28;
    this.bountyWormId = null;
    this.bountyTimer = 18;
    this.portals = null;
    this.portalLife = 0;
    this.mapEventTimer = 26;
    this.worldEvent = null;
    this.worldEventTimer = 55;
    this.brResetTimer = 0;
    this.brWinner = null;
    this.foodClusters = [];
    for (let i = 0; i < 16; i++) this.foodClusters.push(randomPointInCircle(this.worldRadius * 0.82));

    for (let i = 0; i < TARGET_FOOD_COUNT; i++) this.spawnFood();
    for (let i = 0; i < TARGET_POWERUP_COUNT; i++) this.spawnPowerup();
    for (let i = 0; i < TARGET_BUG_COUNT; i++) this.spawnCreature('beetle');
    for (let i = 0; i < TARGET_DRAGONFLY_COUNT; i++) this.spawnCreature('dragonfly');
    for (let i = 0; i < TARGET_CHEST_COUNT; i++) this.spawnChest();
    for (let i = 0; i < MIN_TOTAL_WORMS; i++) this.spawnBot();
  }

  spawnFood(x, y, forcedType = null, isLoot = false, forcedValue = null) {
    const maxR = Math.max(120, this.worldRadius - 80);
    let pos;
    if (x !== undefined && y !== undefined) {
      pos = { x, y };
    } else if (this.foodClusters && this.foodClusters.length > 0 && Math.random() < 0.42) {
      const cl = this.foodClusters[Math.floor(Math.random() * this.foodClusters.length)];
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 460;
      pos = { x: cl.x + Math.cos(a) * r, y: cl.y + Math.sin(a) * r };
    } else {
      pos = randomPointInCircle(maxR);
    }
    const dist = Math.hypot(pos.x, pos.y);
    if (dist > maxR) {
      const scale = maxR / dist;
      pos.x *= scale;
      pos.y *= scale;
    }

    const ft = forcedType
      ? FOOD_TYPES.find(f => f.type === forcedType) || pickFoodType()
      : pickFoodType(isLoot);

    const val = forcedValue !== null ? Math.max(2, Math.round(forcedValue)) : (isLoot ? Math.round(ft.value * 1.4) : ft.value);
    const radiusBoost = forcedValue !== null && forcedValue > 18 ? Math.min(11, Math.floor(Math.sqrt(forcedValue - 18) * 1.15)) : 0;

    const id = nextId++;
    const food = {
      id,
      x: pos.x,
      y: pos.y,
      type: ft.type,
      value: val,
      radius: ft.radius + radiusBoost,
      color: CANDY_COLORS[Math.floor(Math.random() * CANDY_COLORS.length)],
      loot: isLoot
    };
    this.foods.set(id, food);
    return food;
  }

  spawnPowerup() {
    const pos = randomPointInCircle(Math.max(160, this.worldRadius - 240));
    const id = nextId++;
    let r = Math.random() * POWERUP_WEIGHT_TOTAL;
    let type = 'magnet';
    for (const key of POWERUP_TYPES) {
      r -= POWERUP_WEIGHTS[key];
      if (r <= 0) { type = key; break; }
    }
    const p = { id, x: pos.x, y: pos.y, type, radius: 22 };
    this.powerups.set(id, p);
    return p;
  }

  spawnCreature(kind = 'beetle') {
    const pos = randomPointInCircle(Math.max(180, this.worldRadius - 240));
    const id = nextId++;
    const isFly = kind === 'dragonfly';
    const c = {
      id,
      kind,
      x: pos.x,
      y: pos.y,
      angle: rand(-Math.PI, Math.PI),
      speed: isFly ? 175 : 88,
      radius: isFly ? 18 : 16,
      value: isFly ? 45 : 28,
      color: BUG_COLORS[Math.floor(Math.random() * BUG_COLORS.length)],
      turnTimer: rand(0.4, 1.5)
    };
    this.creatures.set(id, c);
    return c;
  }

  spawnChest() {
    const pos = randomPointInCircle(Math.max(200, this.worldRadius - 300));
    const id = nextId++;
    const ch = { id, x: pos.x, y: pos.y, radius: 28 };
    this.chests.set(id, ch);
    return ch;
  }

  createWorm({ name, skin, trail = 'default', hat = 'none', clanTag = '', clanColor = '#00f5d4', startBoost = 'none', ultType = 'shockwave', playerId = '', friendIds = [], killFx = 'default', isBot = false, ws = null, skills = null }) {
    const id = nextId++;
    let spawnPos = randomPointInCircle(this.worldRadius * 0.78);
    let bestMinDist = -1;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = randomPointInCircle(this.worldRadius * 0.8);
      let minDist = Infinity;
      for (const other of this.worms.values()) {
        const hd = Math.hypot(candidate.x - other.x, candidate.y - other.y);
        if (hd < minDist) minDist = hd;
        const step = Math.max(1, Math.floor(other.segments.length / 18));
        for (let si = 0; si < other.segments.length; si += step) {
          const s = other.segments[si];
          const sd = Math.hypot(candidate.x - s.x, candidate.y - s.y) + 180;
          if (sd < minDist) minDist = sd;
        }
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        spawnPos = candidate;
      }
      if (minDist >= 680) break;
    }

    const angle = rand(-Math.PI, Math.PI);
    const sSkills = {
      magnet: clampSkill(skills && skills.magnet),
      boost: clampSkill(skills && skills.boost),
      greed: clampSkill(skills && skills.greed),
      vision: clampSkill(skills && skills.vision),
      potion: clampSkill(skills && skills.potion),
      startmass: clampSkill(skills && skills.startmass),
      startshield: clampSkill(skills && skills.startshield),
      agility: clampSkill(skills && skills.agility)
    };
    const sizeRoll = Math.random();
    const startScore = isBot
      ? (sizeRoll < 0.58 ? randInt(25, 150) : sizeRoll < 0.88 ? randInt(220, 1800) : randInt(42000, 115000))
      : (20 + (sSkills.startmass - 1) * 60);
    const radius = getWormRadius(startScore);
    const segCount = getTargetSegments(startScore);
    const spacing = radius * 0.42;

    const safeMaxR = Math.max(120, this.worldRadius - radius - 90);
    const segments = [{ x: spawnPos.x, y: spawnPos.y }];
    let segAngle = angle + Math.PI;
    const turnPerSeg = segCount > 35 ? 0.14 : 0.04;
    for (let i = 1; i < segCount; i++) {
      const prev = segments[i - 1];
      let sx = prev.x + Math.cos(segAngle) * spacing;
      let sy = prev.y + Math.sin(segAngle) * spacing;
      const sd = Math.hypot(sx, sy);
      if (sd > safeMaxR) {
        const sc = safeMaxR / sd;
        sx *= sc;
        sy *= sc;
      }
      segments.push({ x: sx, y: sy });
      segAngle += turnPerSeg;
    }

    const startShieldSec = (!isBot && sSkills.startshield > 1 ? (sSkills.startshield - 1) * 5 : 0) + (startBoost === 'shield' ? 20 : 0);
    const cleanClan = typeof clanTag === 'string' ? clanTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) : '';
    const cleanClanColor = typeof clanColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(clanColor) ? clanColor : '#00f5d4';

    let team = null;
    if (this.mode === 'team') {
      let reds = 0, blues = 0;
      for (const w of this.worms.values()) {
        if (w.team === 'red') reds++;
        else if (w.team === 'blue') blues++;
      }
      team = reds <= blues ? 'red' : 'blue';
    }

    const worm = {
      id,
      name: (name || 'Čūska').slice(0, 16),
      skin: SKIN_IDS.includes(skin) ? skin : SKIN_IDS[Math.floor(Math.random() * 14) + 1],
      trail: typeof trail === 'string' ? trail.slice(0, 16) : 'default',
      hat: ['none', 'shades', 'pixel', 'laser', 'heart', 'aviator', 'bow', 'cowboy', 'headphones', 'tophat', 'horns', 'bp_crown'].includes(hat) ? hat : 'none',
      playerId: typeof playerId === 'string' ? playerId.slice(0, 12) : '',
      friendIds: new Set(Array.isArray(friendIds) ? friendIds.slice(0, 150) : []),
      killFx: ['default', 'confetti', 'hearts', 'lightning', 'supernova'].includes(killFx) ? killFx : 'default',
      clanTag: cleanClan,
      clanColor: cleanClanColor,
      team,
      isBot,
      ws,
      skills: sSkills,
      x: spawnPos.x,
      y: spawnPos.y,
      angle,
      targetAngle: angle,
      score: startScore,
      radius,
      boosting: false,
      boostDropTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      portalCooldown: 0,
      ultType: ['shockwave', 'cloak', 'feast'].includes(ultType) ? ultType : 'shockwave',
      ultCharge: 0,
      kills: 0,
      spawnTime: Date.now(),
      invulnTimer: 1.8,
      emote: null,
      emoteTimer: 0,
      slowed: false,
      effects: {
        magnet: startBoost === 'magnet' ? 20 : 0,
        x2: startBoost === 'x2' ? 20 : 0,
        x5: 0, x10: 0, fever: 0,
        speed: startBoost === 'speed' ? 20 : 0,
        radar: 0, ghost: 0, freeze: 0, shield: startShieldSec
      },
      segments,
      aiTimer: 0,
      aiReactTimer: 0,
      aiWanderAngle: angle,
      aiPersonality: Math.random()
    };

    this.worms.set(id, worm);
    return worm;
  }

  spawnBot() {
    const usedNames = new Set([...this.worms.values()].map(w => w.name));
    const available = BOT_NAMES.filter(n => !usedNames.has(n));
    const name = available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : `Bots #${randInt(10, 99)}`;
    const skinPool = Math.random() < 0.65 ? CLASSIC_BOT_SKINS : EPIC_BOT_SKINS;
    const skin = skinPool[Math.floor(Math.random() * skinPool.length)];
    const botHats = ['shades', 'pixel', 'laser', 'aviator', 'heart', 'cowboy', 'tophat', 'headphones', 'bow', 'horns'];
    const hat = Math.random() < 0.25 ? botHats[Math.floor(Math.random() * botHats.length)] : 'none';
    const botClans = ['', '', '', '', '', '', 'LV', 'PRO', 'VIP'];
    const botClanColors = ['#00f5d4', '#ffbe0b', '#ff4d94', '#70ff4d', '#a78bfa'];
    const clanTag = botClans[Math.floor(Math.random() * botClans.length)];
    const clanColor = botClanColors[Math.floor(Math.random() * botClanColors.length)];
    return this.createWorm({ name, skin, hat, clanTag, clanColor, isBot: true });
  }

  updateCreatures() {
    for (const c of this.creatures.values()) {
      c.turnTimer -= DT;

      // Stay inside arena
      if (Math.hypot(c.x, c.y) > this.worldRadius - 180) {
        c.angle = lerpAngle(c.angle, Math.atan2(-c.y, -c.x), 5 * DT);
      } else {
        // Gently flee from very close snakes
        let fleeAngle = null;
        for (const w of this.worms.values()) {
          const d = Math.hypot(c.x - w.x, c.y - w.y);
          if (d < 170) {
            fleeAngle = Math.atan2(c.y - w.y, c.x - w.x);
            break;
          }
        }
        if (fleeAngle !== null) {
          c.angle = lerpAngle(c.angle, fleeAngle, 4.5 * DT);
        } else if (c.turnTimer <= 0) {
          c.turnTimer = rand(0.5, 1.6);
          c.angle = normalizeAngle(c.angle + rand(-1.1, 1.1));
        }
      }

      c.x += Math.cos(c.angle) * c.speed * DT;
      c.y += Math.sin(c.angle) * c.speed * DT;
    }
  }

  updateBotAI(worm) {
    worm.aiTimer -= DT;
    worm.aiReactTimer = (worm.aiReactTimer || 0) - DT;

    if (Math.hypot(worm.x, worm.y) > this.worldRadius - 300) {
      worm.targetAngle = Math.atan2(-worm.y, -worm.x);
      worm.boosting = false;
      return;
    }

    if (worm.effects.ghost <= 0 && worm.aiReactTimer <= 0) {
      worm.aiReactTimer = rand(0.16, 0.25);
      const lookAhead = 125 + worm.radius * 1.9;
      const lookSq = lookAhead * lookAhead;

      // Gather nearby enemy segments within lookAhead (fast local obstacle list)
      const nearObs = [];
      let closestAhead = Infinity;
      let totalDanger = 0;

      for (const other of this.worms.values()) {
        if (other.id === worm.id || other.effects.ghost > 0) continue;
        if (this.mode === 'team' && worm.team && worm.team === other.team) continue;
        const step = other.segments.length > 60 ? 2 : 1;
        const safePad = worm.radius + other.radius;
        for (let i = 0; i < other.segments.length; i += step) {
          const seg = other.segments[i];
          const dx = seg.x - worm.x, dy = seg.y - worm.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < lookSq) {
            const dist = Math.sqrt(distSq) || 1;
            const clear = dist - safePad;
            nearObs.push(dx, dy, clear);
            const relAngle = Math.abs(normalizeAngle(Math.atan2(dy, dx) - worm.angle));
            if (relAngle < Math.PI * 0.52 && clear < closestAhead) closestAhead = clear;
            if (clear < 95) totalDanger += (95 - clear) / 95;
          }
        }
      }

      if (nearObs.length > 0 && (closestAhead < 115 || totalDanger > 0.6)) {
        // Evaluate 9 candidate steering angles (-135° .. +135°) and pick the widest open escape gap!
        // Works even when fully encircled (circles smoothly inside the trap instead of ramming straight in!)
        const offsets = [0, -0.45, 0.45, -0.9, 0.9, -1.45, 1.45, -2.1, 2.1];
        let bestAng = worm.angle + Math.PI * 0.65;
        let bestScore = -Infinity;
        let maxClearance = -Infinity;

        for (let o = 0; o < offsets.length; o++) {
          const candAng = normalizeAngle(worm.angle + offsets[o]);
          const cx = Math.cos(candAng), cy = Math.sin(candAng);
          let minClear = lookAhead;

          for (let k = 0; k < nearObs.length; k += 3) {
            const ox = nearObs[k], oy = nearObs[k + 1], oClear = nearObs[k + 2];
            const proj = ox * cx + oy * cy;
            if (proj > -20) {
              const perp = Math.abs(ox * cy - oy * cx);
              if (perp < worm.radius * 2.6 + 26) {
                const eff = oClear + perp * 0.35;
                if (eff < minClear) minClear = eff;
              }
            }
          }
          // Penalize heading directly toward arena wall
          const testX = worm.x + cx * 140;
          const testY = worm.y + cy * 140;
          if (Math.hypot(testX, testY) > this.worldRadius - 220) minClear -= 120;

          if (minClear > maxClearance) maxClearance = minClear;
          // Slight preference for smoother turns when clearances are equal
          const score = minClear - Math.abs(offsets[o]) * 10;
          if (score > bestScore) {
            bestScore = score;
            bestAng = candAng;
          }
        }

        worm.targetAngle = bestAng;
        // CRITICAL: If trapped/encircled (tight clearance), TURN OFF boost so bot coils & dodges tightly instead of boosting into your body!
        const isEncircled = maxClearance < 95 || nearObs.length >= 24;
        worm.boosting = !isEncircled && closestAhead < 65 && worm.score > 50;
        worm.aiTimer = Math.max(worm.aiTimer, 0.22); // Prevent food-seeking from overriding active dodge!
        return;
      }
    }

    if (worm.aiTimer <= 0) {
      worm.aiTimer = rand(0.18, 0.4);
      let bestTarget = null, bestScore = -Infinity;

      // Tactical cut-off intercept against nearby rival or Bounty Boss!
      if (worm.aiPersonality > 0.58 && worm.score > 80) {
        for (const other of this.worms.values()) {
          if (other.id === worm.id || other.invulnTimer > 0) continue;
          if (this.mode === 'team' && worm.team && worm.team === other.team) continue;
          const d = Math.hypot(other.x - worm.x, other.y - worm.y);
          const isBounty = other.id === this.bountyWormId;
          if (d > 140 && d < (isBounty ? 680 : 380)) {
            const leadX = other.x + Math.cos(other.angle) * 145;
            const leadY = other.y + Math.sin(other.angle) * 145;
            const val = (isBounty ? 1600 : 520) / (d + 60);
            if (val > bestScore) {
              bestScore = val;
              bestTarget = { x: leadX, y: leadY, boost: d < 280 };
            }
          }
        }
      }

      if (this.goldenCake) {
        const d = Math.hypot(this.goldenCake.x - worm.x, this.goldenCake.y - worm.y);
        if (d < 850) {
          bestScore = 2500 / (d + 50);
          bestTarget = { x: this.goldenCake.x, y: this.goldenCake.y, boost: d < 420 && worm.score > 50 };
        }
      }

      // Hunt chests & bugs!
      for (const ch of this.chests.values()) {
        const d = Math.hypot(ch.x - worm.x, ch.y - worm.y);
        if (d < 540) {
          const val = 900 / (d + 40);
          if (val > bestScore) { bestScore = val; bestTarget = { x: ch.x, y: ch.y, boost: d < 240 && worm.score > 50 }; }
        }
      }
      for (const c of this.creatures.values()) {
        const d = Math.hypot(c.x - worm.x, c.y - worm.y);
        if (d < 440) {
          const val = (c.value * 22) / (d + 40);
          if (val > bestScore) { bestScore = val; bestTarget = { x: c.x, y: c.y, boost: d < 220 && worm.score > 55 }; }
        }
      }

      for (const p of this.powerups.values()) {
        const d = Math.hypot(p.x - worm.x, p.y - worm.y);
        if (d < 500) {
          const val = 420 / (d + 40);
          if (val > bestScore) { bestScore = val; bestTarget = { x: p.x, y: p.y, boost: d < 250 && worm.score > 60 }; }
        }
      }

      const CELL_SIZE = 260;
      const searchRadius = 460;
      const srSq = searchRadius * searchRadius;
      const bgx = Math.floor(worm.x / CELL_SIZE);
      const bgy = Math.floor(worm.y / CELL_SIZE);
      for (let gx = bgx - 2; gx <= bgx + 2; gx++) {
        const rowKey = (gx + 500) * 1000;
        for (let gy = bgy - 2; gy <= bgy + 2; gy++) {
          const bucket = this.foodGrid.get(rowKey + (gy + 500));
          if (!bucket || bucket.length === 0) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const f = bucket[bi];
            const dx = f.x - worm.x, dy = f.y - worm.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < srSq) {
              const d = Math.sqrt(dSq);
              const val = (f.value * (f.loot ? 3.2 : 1.0) * 18) / (d + 35);
              if (val > bestScore) {
                bestScore = val;
                bestTarget = { x: f.x, y: f.y, boost: f.loot && d > 90 && d < 280 && worm.score > 55 && worm.aiPersonality > 0.35 };
              }
            }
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

  triggerUltimate(worm) {
    if (!worm || worm.ultCharge < 100) return;
    worm.ultCharge = 0;
    const type = worm.ultType || 'shockwave';
    if (type === 'shockwave') {
      // Push nearby enemy worms back & pull sweets in!
      for (const other of this.worms.values()) {
        if (other.id === worm.id || (this.mode === 'team' && other.team === worm.team)) continue;
        const d = Math.hypot(other.x - worm.x, other.y - worm.y);
        if (d < 380 && d > 1) {
          const pushAngle = Math.atan2(other.y - worm.y, other.x - worm.x);
          other.targetAngle = pushAngle;
          other.angle = pushAngle;
        }
      }
      worm.effects.magnet = Math.max(worm.effects.magnet, 5);
    } else if (type === 'cloak') {
      worm.effects.ghost = Math.max(worm.effects.ghost, 4.5);
      worm.effects.speed = Math.max(worm.effects.speed, 4.5);
    } else if (type === 'feast') {
      worm.effects.speed = Math.max(worm.effects.speed, 5);
      for (let k = 0; k < 12; k++) {
        const dist = 90 + k * 24;
        const spread = rand(-55, 55);
        const fx = worm.x + Math.cos(worm.angle) * dist - Math.sin(worm.angle) * spread;
        const fy = worm.y + Math.sin(worm.angle) * dist + Math.cos(worm.angle) * spread;
        this.spawnFood(fx, fy, k % 2 === 0 ? 'cake' : 'donut', true, 18);
      }
    }
    this.tickEvents.push({ type: 'ult_burst', ultType: type, byId: worm.id, x: Math.round(worm.x), y: Math.round(worm.y) });
  }

  killWorm(worm, killer = null, reason = 'wall') {
    if (!this.worms.has(worm.id)) return;
    this.worms.delete(worm.id);

    // Drop ~85% of the dead snake's real eaten mass as a rich, rewarding candy trail along its full body!
    const totalMass = Math.max(20, Math.floor(worm.score));
    const dropMass = Math.max(18, Math.floor(totalMass * 0.85));
    const dropCount = Math.min(180, Math.max(10, Math.min(worm.segments.length, Math.ceil(dropMass / 14))));
    const perDropValue = Math.min(450, dropMass / dropCount);

    for (let k = 0; k < dropCount; k++) {
      const segIdx = Math.min(worm.segments.length - 1, Math.floor((k / dropCount) * worm.segments.length));
      const seg = worm.segments[segIdx];
      const jitter = worm.radius * 0.85;
      const forcedType = perDropValue >= 28 ? 'cake' : perDropValue >= 14 ? 'donut' : perDropValue >= 8 ? 'cupcake' : null;
      this.spawnFood(seg.x + rand(-jitter, jitter), seg.y + rand(-jitter, jitter), forcedType, true, perDropValue);
    }

    if (killer && this.worms.has(killer.id)) {
      killer.kills += 1;
      killer.ultCharge = Math.min(100, (killer.ultCharge || 0) + 40);
      if (Math.floor(worm.score) > (killer.bestVictimScore || 0)) {
        killer.bestVictimScore = Math.floor(worm.score);
        killer.bestVictimName = worm.name;
      }
      if (worm.id === this.bountyWormId) {
        this.bountyWormId = null;
        this.bountyTimer = 42;
        this.tickEvents.push({
          type: 'bounty_kill',
          killer: killer.name,
          killerId: killer.id,
          victim: worm.name,
          fx: killer.killFx || 'default',
          x: Math.round(worm.x),
          y: Math.round(worm.y)
        });
      } else if (worm.id === this.currentLeaderId && worm.score >= 300) {
        this.currentLeaderId = null;
        this.tickEvents.push({
          type: 'king_kill',
          killer: killer.name,
          killerId: killer.id,
          victim: worm.name,
          fx: killer.killFx || 'default',
          x: Math.round(worm.x),
          y: Math.round(worm.y)
        });
      } else {
        this.tickEvents.push({ type: 'kill', killer: killer.name, killerId: killer.id, victim: worm.name, fx: killer.killFx || 'default', x: Math.round(worm.x), y: Math.round(worm.y) });
      }
    } else {
      if (worm.id === this.bountyWormId) {
        this.bountyWormId = null;
        this.bountyTimer = 30;
      }
      this.tickEvents.push({ type: 'burst', x: Math.round(worm.x), y: Math.round(worm.y) });
    }

    if (!worm.isBot) recordHallOfFame(worm);

    if (worm.ws && worm.ws.readyState === 1) {
      const survivalSec = Math.floor((Date.now() - worm.spawnTime) / 1000);
      worm.ws.send(JSON.stringify({
        type: 'dead',
        score: Math.floor(worm.score),
        length: worm.segments.length,
        kills: worm.kills,
        survivalSec,
        bestVictimName: worm.bestVictimName || null,
        bestVictimScore: worm.bestVictimScore || 0,
        killedBy: killer ? killer.name : (reason === 'wall' ? 'Arēnas robeža' : 'Sadursme')
      }));
    }

    if (worm.ws && clients.has(worm.ws)) clients.get(worm.ws).wormId = null;
  }

  tick() {
    if (this.mode === 'royale') {
      if (this.brResetTimer > 0) {
        this.brResetTimer -= DT;
        if (this.brResetTimer <= 0) {
          this.seedWorld();
          this.tickEvents.push({ type: 'banner', text: '🔥 Jauns Battle Royale raunds sākās!' });
        }
      } else {
        if (this.worldRadius > BR_MIN_RADIUS) {
          this.worldRadius = Math.max(BR_MIN_RADIUS, this.worldRadius - 22 * DT);
        }
        for (const [fid, f] of this.foods) if (Math.hypot(f.x, f.y) > this.worldRadius - 30) this.foods.delete(fid);
        for (const [pid, p] of this.powerups) if (Math.hypot(p.x, p.y) > this.worldRadius - 40) this.powerups.delete(pid);
        for (const [cid, ch] of this.chests) if (Math.hypot(ch.x, ch.y) > this.worldRadius - 40) this.chests.delete(cid);

        if (this.worms.size <= 1) {
          const winner = [...this.worms.values()][0];
          this.brWinner = winner ? winner.name : 'Neizšķirts';
          this.brResetTimer = 5.0;
          this.tickEvents.push({ type: 'br_win', winner: this.brWinner, winnerId: winner ? winner.id : null });
        }
      }
    } else {
      while (this.worms.size < MIN_TOTAL_WORMS) this.spawnBot();
    }

    const areaRatio = Math.pow(this.worldRadius / BASE_WORLD_RADIUS, 2);
    const foodTarget = Math.max(90, Math.floor(TARGET_FOOD_COUNT * areaRatio));
    while (this.foods.size < foodTarget) this.spawnFood();
    while (this.powerups.size < Math.max(4, Math.floor(TARGET_POWERUP_COUNT * areaRatio))) this.spawnPowerup();

    // Maintain living beetles, dragonflies & treasure chests
    let beetleCount = 0, flyCount = 0;
    for (const c of this.creatures.values()) {
      if (c.kind === 'dragonfly') flyCount++;
      else beetleCount++;
    }
    while (beetleCount < Math.max(4, Math.floor(TARGET_BUG_COUNT * areaRatio))) { this.spawnCreature('beetle'); beetleCount++; }
    while (flyCount < Math.max(2, Math.floor(TARGET_DRAGONFLY_COUNT * areaRatio))) { this.spawnCreature('dragonfly'); flyCount++; }
    while (this.chests.size < Math.max(2, Math.floor(TARGET_CHEST_COUNT * areaRatio))) this.spawnChest();

    this.updateCreatures();

    if (!this.goldenCake) {
      this.goldenCakeTimer -= DT;
      if (this.goldenCakeTimer <= 0) {
        const pos = randomPointInCircle(Math.min(380, this.worldRadius * 0.45));
        this.goldenCake = { id: nextId++, x: pos.x, y: pos.y, value: 150, radius: 42 };
        this.tickEvents.push({ type: 'banner', text: '🎂 Zelta Torte parādījās centrā (+150)!' });
      }
    }

    // Bounty Boss Hunt ("Kill the Boss" event!)
    if (!this.bountyWormId || !this.worms.has(this.bountyWormId)) {
      this.bountyWormId = null;
      this.bountyTimer -= DT;
      if (this.bountyTimer <= 0 && this.worms.size >= 3) {
        const candidates = [...this.worms.values()].sort((a, b) => b.score - a.score);
        const pick = candidates.find(w => w.isBot) || candidates[0];
        if (pick) {
          this.bountyWormId = pick.id;
          this.tickEvents.push({ type: 'banner', text: `💀 Meklētais Boss: ${pick.name}! Pieveic par +150 🪙 un +5 💎!` });
        }
      }
    }

    // Dynamic Map Events: Teleport Portals OR Candy Meteor Shower!
    if (this.portals) {
      this.portalLife -= DT;
      if (this.portalLife <= 0) this.portals = null;
    } else {
      this.mapEventTimer -= DT;
      if (this.mapEventTimer <= 0) {
        this.mapEventTimer = 50;
        if (Math.random() < 0.55) {
          const pA = randomPointInCircle(this.worldRadius * 0.58);
          const pB = { x: -pA.x * 0.9, y: -pA.y * 0.9 };
          this.portals = { ax: Math.round(pA.x), ay: Math.round(pA.y), bx: Math.round(pB.x), by: Math.round(pB.y), r: 46 };
          this.portalLife = 28;
          this.tickEvents.push({ type: 'banner', text: '🌀 Teleporta portāli atvērās kartē!' });
        } else {
          for (let k = 0; k < 34; k++) {
            const mp = randomPointInCircle(this.worldRadius * 0.8);
            this.spawnFood(mp.x, mp.y, k % 2 === 0 ? 'cake' : 'donut', true, 24);
          }
          this.tickEvents.push({ type: 'banner', text: '🌠 Saldumu meteoru lietus! Mega kūkas pa visu karti!' });
        }
      }
    }

    // Live Arena World Events (Gold Rush x2 & Free Turbo Storm — every 85s!)
    if (this.worldEvent) {
      this.worldEvent.timer -= DT;
      if (this.worldEvent.timer <= 0) {
        this.worldEvent = null;
        this.worldEventTimer = 85;
      }
    } else {
      this.worldEventTimer -= DT;
      if (this.worldEventTimer <= 0) {
        if (Math.random() < 0.5) {
          this.worldEvent = { type: 'gold_rush', timer: 22, label: '🌟 ZELTA DRUDZIS (x2)' };
          this.tickEvents.push({ type: 'banner', text: '🌟 ZELTA DRUDZIS! 22s visi saldumi dod ×2 punktus!' });
        } else {
          this.worldEvent = { type: 'turbo_storm', timer: 18, label: '⚡ TURBO VĒTRA (Bezmaksas)' };
          this.tickEvents.push({ type: 'banner', text: '⚡ TURBO VĒTRA! 18s bezmaksas Turbo visiem bez masas zuduma!' });
        }
      }
    }

    for (const w of this.worms.values()) w.slowed = false;
    for (const freezer of this.worms.values()) {
      if (freezer.effects.freeze <= 0) continue;
      for (const other of this.worms.values()) {
        if (other.id === freezer.id || (this.mode === 'team' && other.team === freezer.team)) continue;
        if (Math.hypot(other.x - freezer.x, other.y - freezer.y) < 380) other.slowed = true;
      }
    }

    // 0b. Rebuild reusable Zero-GC Food Spatial Hash Grid BEFORE Bot AI & Eating!
    const CELL_SIZE = 260;
    for (let i = 0; i < this.foodGridActive.length; i++) this.foodGridActive[i].length = 0;
    this.foodGridActive.length = 0;
    for (const f of this.foods.values()) {
      const key = (Math.floor(f.x / CELL_SIZE) + 500) * 1000 + (Math.floor(f.y / CELL_SIZE) + 500);
      let bucket = this.foodGrid.get(key);
      if (!bucket) { bucket = []; this.foodGrid.set(key, bucket); }
      if (bucket.length === 0) this.foodGridActive.push(bucket);
      bucket.push(f);
    }

    // 1. Update worms
    for (const worm of this.worms.values()) {
      if (worm.invulnTimer > 0) worm.invulnTimer = Math.max(0, worm.invulnTimer - DT);
      if (worm.dashTimer > 0) worm.dashTimer = Math.max(0, worm.dashTimer - DT);
      if (worm.dashCooldown > 0) worm.dashCooldown = Math.max(0, worm.dashCooldown - DT);
      if (worm.portalCooldown > 0) worm.portalCooldown = Math.max(0, worm.portalCooldown - DT);
      if (worm.emoteTimer > 0) {
        worm.emoteTimer = Math.max(0, worm.emoteTimer - DT);
        if (worm.emoteTimer <= 0) worm.emote = null;
      }
      for (const key of POWERUP_TYPES) {
        if (worm.effects[key] > 0) worm.effects[key] = Math.max(0, worm.effects[key] - DT);
      }

      if (worm.isBot) this.updateBotAI(worm);

      const freeTurboEvent = Boolean(this.worldEvent && this.worldEvent.type === 'turbo_storm');
      const hasSpeedBuff = worm.effects.speed > 0 || worm.effects.fever > 0 || freeTurboEvent;
      if (worm.effects.fever > 0 && Math.random() < 0.25) {
        this.spawnFood(worm.x + Math.cos(worm.angle) * 140 + rand(-90, 90), worm.y + Math.sin(worm.angle) * 140 + rand(-90, 90), Math.random() > 0.5 ? 'donut' : 'cake', true);
      }
      const isDashing = worm.dashTimer > 0;
      const canBoost = worm.boosting && (worm.score > 16 || hasSpeedBuff);
      const agilityMult = 1 + (worm.skills.agility - 1) * 0.08;
      const turnSpeed = (canBoost ? 4.4 : 5.2) * agilityMult * (1 - Math.min(0.32, (worm.radius - 12) * 0.01)) * (worm.isBot ? 0.78 : 1);
      worm.angle = lerpAngle(worm.angle, worm.targetAngle, turnSpeed * DT);

      const boostSkillBonus = 1 + (worm.skills.boost - 1) * 0.04;
      let speed = 215;
      if (isDashing) speed = 680;
      else if (hasSpeedBuff && canBoost) speed = 435 * boostSkillBonus;
      else if (canBoost) speed = 380 * boostSkillBonus;
      else if (hasSpeedBuff) speed = 335;
      if (worm.slowed && !isDashing) speed *= 0.55;
      if (worm.isBot && !isDashing) speed *= 0.89;

      worm.prevX = worm.x;
      worm.prevY = worm.y;
      worm.x += Math.cos(worm.angle) * speed * DT;
      worm.y += Math.sin(worm.angle) * speed * DT;

      // Teleport Portal check!
      if (this.portals && worm.portalCooldown <= 0) {
        const pt = this.portals;
        let destX = null, destY = null;
        if (Math.hypot(worm.x - pt.ax, worm.y - pt.ay) < pt.r + worm.radius * 0.6) {
          destX = pt.bx; destY = pt.by;
        } else if (Math.hypot(worm.x - pt.bx, worm.y - pt.by) < pt.r + worm.radius * 0.6) {
          destX = pt.ax; destY = pt.ay;
        }
        if (destX !== null) {
          const dx = destX - worm.x;
          const dy = destY - worm.y;
          worm.x = destX;
          worm.y = destY;
          const maxSegR = Math.max(100, this.worldRadius - worm.radius - 25);
          for (const seg of worm.segments) {
            seg.x += dx;
            seg.y += dy;
            const sd = Math.hypot(seg.x, seg.y);
            if (sd > maxSegR) { const sc = maxSegR / sd; seg.x *= sc; seg.y *= sc; }
          }
          worm.portalCooldown = 3.0;
          worm.invulnTimer = Math.max(worm.invulnTimer, 1.0);
          this.tickEvents.push({ type: 'dash_burst', byId: worm.id, x: Math.round(destX), y: Math.round(destY) });
        }
      }

      if (canBoost && !hasSpeedBuff) {
        const boostCostMult = Math.max(0.5, 1 - (worm.skills.boost - 1) * 0.12);
        worm.score = Math.max(15, worm.score - 5.5 * boostCostMult * DT);
        worm.boostDropTimer += DT;
        if (worm.boostDropTimer >= 0.24) {
          worm.boostDropTimer = 0;
          const tail = worm.segments[worm.segments.length - 1];
          if (tail) this.spawnFood(tail.x + rand(-6, 6), tail.y + rand(-6, 6), 'jelly', false);
        }
      } else {
        worm.boostDropTimer = 0;
      }

      worm.radius = getWormRadius(worm.score);
      const spacing = worm.radius * 0.42;
      const targetLen = getTargetSegments(worm.score);

      worm.segments[0].x = worm.x;
      worm.segments[0].y = worm.y;

      for (let i = 1; i < worm.segments.length; i++) {
        const prev = worm.segments[i - 1];
        const curr = worm.segments[i];
        const dx = prev.x - curr.x, dy = prev.y - curr.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > spacing * spacing) {
          const dist = Math.sqrt(distSq);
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

    // 1b. Compute Worm AABBs (foodGrid already built in Zero-GC step 0b)
    const foodGrid = this.foodGrid;

    for (const w of this.worms.values()) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < w.segments.length; i++) {
        const s = w.segments[i];
        if (s.x < minX) minX = s.x;
        if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.y > maxY) maxY = s.y;
      }
      w.minX = minX; w.maxX = maxX; w.minY = minY; w.maxY = maxY;
    }

    // 2. Eating sweets, living bugs/dragonflies, treasure chests, Golden Cake & powerups
    const eatenEvents = this.pendingEaten;
    for (const worm of this.worms.values()) {
      const greedMult = 1 + (worm.skills.greed - 1) * 0.15;
      // Multipliers collected together MULTIPLY each other! (e.g. x2 * x5 * x10 = x100!)
      let bonusMult = 1;
      if (worm.effects.x2 > 0) bonusMult *= 2;
      if (worm.effects.x5 > 0) bonusMult *= 5;
      if (worm.effects.x10 > 0) bonusMult *= 10;
      if (worm.effects.fever > 0) bonusMult *= 2;
      if (this.worldEvent && this.worldEvent.type === 'gold_rush') bonusMult *= 2;
      bonusMult = Math.min(15, bonusMult);
      const totalMult = bonusMult * greedMult;
      const magMult = 1 + (worm.skills.magnet - 1) * 0.18;
      const eatDist = worm.radius + 14;
      const magnetRange = (worm.effects.magnet > 0 ? (250 + worm.radius * 3.5) : (worm.radius + 48)) * magMult;
      const pullStrength = worm.effects.magnet > 0 ? 540 : 210;

      // Golden Cake
      if (this.goldenCake) {
        if (Math.hypot(worm.x - this.goldenCake.x, worm.y - this.goldenCake.y) < worm.radius + this.goldenCake.radius) {
          const gained = Math.round(this.goldenCake.value * totalMult);
          worm.score += gained;
          worm.ultCharge = Math.min(100, (worm.ultCharge || 0) + 35);
          this.tickEvents.push({
            type: 'golden_cake', by: worm.name, byId: worm.id,
            x: Math.round(this.goldenCake.x), y: Math.round(this.goldenCake.y), value: gained
          });
          if (!worm.isBot) {
            if (!eatenEvents.has(worm.id)) eatenEvents.set(worm.id, []);
            eatenEvents.get(worm.id).push({ x: Math.round(this.goldenCake.x), y: Math.round(this.goldenCake.y), v: gained, c: '#ffbe0b' });
          }
          this.goldenCake = null;
          this.goldenCakeTimer = 50;
        }
      }

      // Living Beetles & Dragonflies
      for (const [cid, c] of this.creatures) {
        if (Math.hypot(worm.x - c.x, worm.y - c.y) < worm.radius + c.radius + 8) {
          const gained = Math.round(c.value * totalMult);
          worm.score += gained;
          worm.ultCharge = Math.min(100, (worm.ultCharge || 0) + 18);
          if (c.kind === 'dragonfly') {
            worm.effects.speed = Math.max(worm.effects.speed, 4);
          }
          for (let k = 0; k < 4; k++) {
            this.spawnFood(c.x + rand(-28, 28), c.y + rand(-28, 28), 'jelly', true);
          }
          this.tickEvents.push({
            type: 'bug_catch', kind: c.kind, byId: worm.id,
            x: Math.round(c.x), y: Math.round(c.y), value: gained
          });
          if (!worm.isBot) {
            if (!eatenEvents.has(worm.id)) eatenEvents.set(worm.id, []);
            eatenEvents.get(worm.id).push({ x: Math.round(c.x), y: Math.round(c.y), v: gained, c: c.color });
          }
          this.creatures.delete(cid);
        }
      }

      // Golden Treasure Chests
      for (const [chid, ch] of this.chests) {
        if (Math.hypot(worm.x - ch.x, worm.y - ch.y) < worm.radius + ch.radius + 6) {
          for (let k = 0; k < 10; k++) {
            this.spawnFood(ch.x + rand(-55, 55), ch.y + rand(-55, 55), null, true);
          }
          this.tickEvents.push({
            type: 'chest_open', by: worm.name, byId: worm.id,
            x: Math.round(ch.x), y: Math.round(ch.y)
          });
          this.chests.delete(chid);
        }
      }

      // Sweets (Spatial Hash Grid lookup — only checks nearby cells!)
      const cellRange = Math.ceil((magnetRange + 25) / CELL_SIZE);
      const wgx = Math.floor(worm.x / CELL_SIZE);
      const wgy = Math.floor(worm.y / CELL_SIZE);
      for (let gx = wgx - cellRange; gx <= wgx + cellRange; gx++) {
        const rowKey = (gx + 500) * 1000;
        for (let gy = wgy - cellRange; gy <= wgy + cellRange; gy++) {
          const bucket = foodGrid.get(rowKey + (gy + 500));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const f = bucket[bi];
            if (!this.foods.has(f.id)) continue;
            const dx = worm.x - f.x, dy = worm.y - f.y;
            const maxR = magnetRange + f.radius;
            if (Math.abs(dx) > maxR || Math.abs(dy) > maxR) continue;
            const distSq = dx * dx + dy * dy;
            if (distSq >= maxR * maxR) continue;
            const eatR = eatDist + f.radius * 0.7;

            if (distSq < eatR * eatR) {
              const effMult = f.loot ? (Math.min(2, bonusMult) * greedMult) : totalMult;
              const gained = Math.round(f.value * effMult);
              worm.score += gained;
              worm.ultCharge = Math.min(100, (worm.ultCharge || 0) + Math.min(10, Math.max(0.8, f.value * 0.35)));
              this.foods.delete(f.id);
              if (!worm.isBot) {
                if (!eatenEvents.has(worm.id)) eatenEvents.set(worm.id, []);
                eatenEvents.get(worm.id).push({ x: Math.round(f.x), y: Math.round(f.y), v: gained, c: f.color });
              }
            } else {
              const dist = Math.sqrt(distSq);
              const pull = (pullStrength * DT) * (1 - dist / maxR + 0.35);
              f.x += (dx / dist) * Math.min(dist, pull);
              f.y += (dy / dist) * Math.min(dist, pull);
            }
          }
        }
      }

      // Power-ups (extended by Potion Master skill!)
      const potionDurMult = 1 + (worm.skills.potion - 1) * 0.2;
      for (const [pid, p] of this.powerups) {
        if (Math.hypot(worm.x - p.x, worm.y - p.y) < worm.radius + p.radius + 6) {
          const dur = Math.round(POWERUP_DURATIONS[p.type] * potionDurMult * 10) / 10;
          worm.effects[p.type] = Math.max(worm.effects[p.type], dur);
          this.powerups.delete(pid);
          if (!worm.isBot) recordHallOfFame(worm);

    if (worm.ws && worm.ws.readyState === 1) {
            worm.ws.send(JSON.stringify({ type: 'powerup', effect: p.type, duration: dur }));
          }
        }
      }
    }

    // 3. Collisions (Bubble Shield absorbs 1 fatal worm hit!)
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
        if (this.mode === 'team' && w.team && w.team === other.team) continue; // Friendly pass-through!
        if ((w.playerId && other.friendIds && other.friendIds.has(w.playerId)) ||
            (other.playerId && w.friendIds && w.friendIds.has(other.playerId))) continue; // Friends Party Mode pass-through!
        const hitDist = w.radius * 0.88 + other.radius * 0.92;
        const midX = w.prevX !== undefined ? (w.prevX + w.x) * 0.5 : w.x;
        const midY = w.prevY !== undefined ? (w.prevY + w.y) * 0.5 : w.y;
        // O(1) AABB bounding-box reject before scanning segments!
        const pad = hitDist + 24;
        if (w.x < other.minX - pad || w.x > other.maxX + pad || w.y < other.minY - pad || w.y > other.maxY + pad) {
          continue;
        }
        const hitDistSq = hitDist * hitDist;

        let collided = false;
        const hdx = w.x - other.x, hdy = w.y - other.y;
        if (hdx * hdx + hdy * hdy < hitDistSq && w.score <= other.score) collided = true;

        if (!collided) {
          for (let i = 1; i < other.segments.length; i++) {
            const seg = other.segments[i];
            const dx = w.x - seg.x, dy = w.y - seg.y;
            if (dx * dx + dy * dy < hitDistSq) { collided = true; break; }
            const mdx = midX - seg.x, mdy = midY - seg.y;
            if (mdx * mdx + mdy * mdy < hitDistSq) { collided = true; break; }
          }
        }

        if (collided) {
          if (w.effects.shield > 0) {
            // Shield saves the worm!
            w.effects.shield = 0;
            w.invulnTimer = 1.8;
            w.angle = normalizeAngle(w.angle + Math.PI);
            w.targetAngle = w.angle;
            this.tickEvents.push({ type: 'shield_pop', byId: w.id, x: Math.round(w.x), y: Math.round(w.y) });
          } else {
            deaths.push({ worm: w, killer: other, reason: 'worm' });
          }
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }

    for (const d of deaths) this.killWorm(d.worm, d.killer, d.reason);

    // 60Hz physics, strict steady 30Hz network broadcast (never breaks cadence!)
    this.tickNum++;
    if (this.tickNum % 2 === 0) {
      this.broadcastState(this.pendingEaten, this.tickNum % 6 === 0);
      this.pendingEaten.clear();
      this.tickEvents = [];
    }
  }

  broadcastState(eatenEvents, includeHeavyMeta = true) {
    if (this.clients.size === 0) return;
    const serverTimeMs = Math.round(Number(process.hrtime.bigint() - serverStartNs) / 1e6);

    const sortedWorms = [...this.worms.values()].sort((a, b) => b.score - a.score);
    const leaderId = sortedWorms.length > 0 ? sortedWorms[0].id : null;
    this.currentLeaderId = leaderId;
    const leaderboard = includeHeavyMeta ? sortedWorms.slice(0, 10).map((w, idx) => ({
      id: w.id, rank: idx + 1, name: w.name, score: Math.floor(w.score), skin: w.skin, ct: w.clanTag || '', cc: w.clanColor || ''
    })) : null;

    let onlinePlayers = 0;
    let redScore = 0, blueScore = 0;
    for (const w of this.worms.values()) {
      if (!w.isBot) onlinePlayers++;
      if (w.team === 'red') redScore += Math.floor(w.score);
      else if (w.team === 'blue') blueScore += Math.floor(w.score);
    }
    const teamScores = this.mode === 'team' ? { red: redScore, blue: blueScore } : null;

    const minimapPayload = includeHeavyMeta ? {
      worms: sortedWorms.map(w => ({
        id: w.id, name: w.name, pid: w.playerId || '', x: Math.round(w.x), y: Math.round(w.y),
        leader: w.id === leaderId,
        bounty: w.id === this.bountyWormId
      })),
      powerups: [...this.powerups.values()].map(p => ({ x: Math.round(p.x), y: Math.round(p.y), type: p.type })),
      chests: [...this.chests.values()].map(ch => ({ x: Math.round(ch.x), y: Math.round(ch.y) }))
    } : null;
    const bountyWorm = this.bountyWormId ? this.worms.get(this.bountyWormId) : null;
    const bountyPos = bountyWorm ? { x: Math.round(bountyWorm.x), y: Math.round(bountyWorm.y), name: bountyWorm.name } : null;

    for (const ws of this.clients) {
      if (ws.readyState !== 1) continue;
      const client = clients.get(ws);
      const myWorm = (client && client.wormId) ? this.worms.get(client.wormId) : null;

      const camX = myWorm ? myWorm.x : (sortedWorms[0] ? sortedWorms[0].x : 0);
      const camY = myWorm ? myWorm.y : (sortedWorms[0] ? sortedWorms[0].y : 0);
      const visionBonus = myWorm ? (1 + (myWorm.skills.vision - 1) * 0.06) : 1;
      const radarMult = ((myWorm && myWorm.effects.radar > 0) ? 1.48 : 1.0) * visionBonus;
      const sizeBonus = myWorm ? Math.min(1200, (myWorm.radius - 12) * 20) : 0;
      const viewW = (1180 + sizeBonus) * radarMult;
      const viewH = (790 + sizeBonus * 0.7) * radarMult;

      const visFoods = [];
      const fCell = 260;
      const gxMin = Math.floor((camX - viewW) / fCell);
      const gxMax = Math.floor((camX + viewW) / fCell);
      const gyMin = Math.floor((camY - viewH) / fCell);
      const gyMax = Math.floor((camY + viewH) / fCell);
      for (let gx = gxMin; gx <= gxMax; gx++) {
        const rowKey = (gx + 500) * 1000;
        for (let gy = gyMin; gy <= gyMax; gy++) {
          const bucket = this.foodGrid.get(rowKey + (gy + 500));
          if (!bucket || bucket.length === 0) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const f = bucket[bi];
            if (!this.foods.has(f.id)) continue;
            if (Math.abs(f.x - camX) <= viewW && Math.abs(f.y - camY) <= viewH) {
              visFoods.push([f.id, Math.round(f.x), Math.round(f.y), f.type, f.radius, f.color, f.loot ? 1 : 0]);
            }
          }
        }
      }

      const visPowerups = [];
      for (const p of this.powerups.values()) {
        if (Math.abs(p.x - camX) <= viewW && Math.abs(p.y - camY) <= viewH) {
          visPowerups.push([p.id, Math.round(p.x), Math.round(p.y), p.type]);
        }
      }

      const visCreatures = [];
      for (const c of this.creatures.values()) {
        if (Math.abs(c.x - camX) <= viewW && Math.abs(c.y - camY) <= viewH) {
          visCreatures.push([c.id, Math.round(c.x), Math.round(c.y), Math.round(c.angle * 100) / 100, c.kind, c.color]);
        }
      }

      const visChests = [];
      for (const ch of this.chests.values()) {
        if (Math.abs(ch.x - camX) <= viewW && Math.abs(ch.y - camY) <= viewH) {
          visChests.push([ch.id, Math.round(ch.x), Math.round(ch.y)]);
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

        const segStep = w.segments.length > 140 ? 2 : 1;
        const segs = [];
        for (let i = 0; i < w.segments.length; i += segStep) {
          segs.push(Math.round(w.segments[i].x), Math.round(w.segments[i].y));
        }
        if (segStep > 1 && (w.segments.length - 1) % segStep !== 0) {
          const last = w.segments[w.segments.length - 1];
          segs.push(Math.round(last.x), Math.round(last.y));
        }

        const isBoosting = w.boosting && (w.score > 24 || w.effects.speed > 0 || w.effects.fever > 0);
        const f =
          (isBoosting ? 1 : 0) |
          (w.dashTimer > 0 ? 2 : 0) |
          (w.invulnTimer > 0 ? 4 : 0) |
          (w.id === leaderId ? 8 : 0) |
          (w.id === this.bountyWormId ? 16 : 0) |
          (w.effects.magnet > 0 ? 32 : 0) |
          (w.effects.speed > 0 ? 64 : 0) |
          (w.effects.x2 > 0 ? 128 : 0) |
          (w.effects.ghost > 0 ? 256 : 0) |
          (w.effects.freeze > 0 ? 512 : 0) |
          (w.effects.shield > 0 ? 1024 : 0) |
          (w.slowed ? 2048 : 0);

        visWorms.push({
          id: w.id, pid: w.playerId || '', name: w.name, ct: w.clanTag || '', cc: w.clanColor || '', skin: w.skin, trail: w.trail, hat: w.hat || 'none', team: w.team,
          angle: Math.round(w.angle * 1000) / 1000,
          radius: Math.round(w.radius * 10) / 10,
          score: Math.floor(w.score),
          f,
          emote: w.emote,
          segs
        });
      }

      let me = null;
      if (myWorm) {
        const rank = sortedWorms.findIndex(w => w.id === myWorm.id) + 1;
        let activeMult = 1;
        if (myWorm.effects.x2 > 0) activeMult *= 2;
        if (myWorm.effects.x5 > 0) activeMult *= 5;
        if (myWorm.effects.x10 > 0) activeMult *= 10;
        if (myWorm.effects.fever > 0) activeMult *= 2;
        me = {
          id: myWorm.id,
          score: Math.floor(myWorm.score),
          length: myWorm.segments.length,
          kills: myWorm.kills,
          rank,
          totalWorms: sortedWorms.length,
          activeMult,
          dashCooldown: Math.round(myWorm.dashCooldown * 10) / 10,
          ultCharge: Math.floor(myWorm.ultCharge || 0),
          ultType: myWorm.ultType || 'shockwave',
          effects: {
            magnet: Math.round(myWorm.effects.magnet * 10) / 10,
            x2: Math.round(myWorm.effects.x2 * 10) / 10,
            x5: Math.round(myWorm.effects.x5 * 10) / 10,
            x10: Math.round(myWorm.effects.x10 * 10) / 10,
            fever: Math.round(myWorm.effects.fever * 10) / 10,
            speed: Math.round(myWorm.effects.speed * 10) / 10,
            radar: Math.round(myWorm.effects.radar * 10) / 10,
            ghost: Math.round(myWorm.effects.ghost * 10) / 10,
            freeze: Math.round(myWorm.effects.freeze * 10) / 10,
            shield: Math.round(myWorm.effects.shield * 10) / 10
          }
        };
      }

      ws.send(JSON.stringify({
        type: 'state',
        t: serverTimeMs,
        room: this.code,
        mode: this.mode,
        teamScores,
        portals: this.portals,
        worldEvent: this.worldEvent ? { type: this.worldEvent.type, label: this.worldEvent.label, left: Math.ceil(this.worldEvent.timer) } : null,
        worldRadius: Math.round(this.worldRadius),
        onlinePlayers,
        aliveCount: sortedWorms.length,
        camX: Math.round(camX),
        camY: Math.round(camY),
        goldenCake: this.goldenCake ? { x: Math.round(this.goldenCake.x), y: Math.round(this.goldenCake.y), r: this.goldenCake.radius } : null,
        bountyPos,
        me,
        worms: visWorms,
        foods: visFoods,
        powerups: visPowerups,
        creatures: visCreatures,
        chests: visChests,
        leaderboard,
        minimap: minimapPayload,
        eaten: myWorm ? (eatenEvents.get(myWorm.id) || []) : [],
        events: this.tickEvents
      }));
    }
  }
}

function getOrCreateRoom(code, mode) {
  const cleanCode = (typeof code === 'string' && code.trim())
    ? code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10) || 'PUBLIC'
    : 'PUBLIC';
  const cleanMode = (mode === 'royale' || mode === 'team') ? mode : 'classic';
  const key = `${cleanMode}:${cleanCode}`;
  if (!rooms.has(key)) rooms.set(key, new GameRoom(cleanCode, cleanMode));
  return { key, room: rooms.get(key) };
}

function moveClientToRoom(ws, key, room) {
  const client = clients.get(ws);
  if (!client) return;
  if (client.roomKey && rooms.has(client.roomKey)) {
    const oldRoom = rooms.get(client.roomKey);
    if (client.wormId && oldRoom.worms.has(client.wormId)) {
      oldRoom.killWorm(oldRoom.worms.get(client.wormId), null, 'switch');
    }
    oldRoom.clients.delete(ws);
    if (oldRoom.clients.size === 0 && client.roomKey !== 'classic:PUBLIC') rooms.delete(client.roomKey);
  }
  client.roomKey = key;
  client.wormId = null;
  room.clients.add(ws);
}

getOrCreateRoom('PUBLIC', 'classic');

const app = express();
app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// USER ACCOUNTS & CLOUD SAVE API (Salted scrypt + HMAC Tokens)
// ============================================================
const USERS_FILE = path.join(__dirname, 'users-db.json');
const SECRET_FILE = path.join(__dirname, '.auth-secret');

function loadAuthSecret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const s = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (s.length >= 32) return s;
    }
  } catch {}
  const fresh = crypto.randomBytes(32).toString('hex');
  try { fs.writeFileSync(SECRET_FILE, fresh, { mode: 0o600 }); } catch {}
  return fresh;
}
const AUTH_SECRET = loadAuthSecret();

let usersDb = {};
try {
  if (fs.existsSync(USERS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') usersDb = parsed;
  }
} catch {}

function persistUsersDb() {
  try {
    const tmp = USERS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(usersDb, null, 2));
    fs.renameSync(tmp, USERS_FILE);
  } catch {}
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 64).toString('hex');
}

function verifyPassword(password, salt, storedHash) {
  const derived = crypto.scryptSync(String(password), String(salt), 64);
  const stored = Buffer.from(String(storedHash || ''), 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signToken(usernameKey) {
  const payload = Buffer.from(JSON.stringify({
    u: usernameKey,
    exp: Date.now() + 90 * 24 * 3600 * 1000
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.u || !data.exp || Date.now() > data.exp) return null;
    return data.u;
  } catch {
    return null;
  }
}

function getAuthedUser(req) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const key = verifyToken(token);
  if (!key || !usersDb[key]) return null;
  return { key, record: usersDb[key] };
}

function sanitizeCloudProfile(raw, fallbackPlayerId) {
  if (!raw || typeof raw !== 'object') return null;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || 0)));
  const strArr = (arr, maxLen = 60) => Array.isArray(arr) ? arr.filter(x => typeof x === 'string').slice(0, maxLen) : [];
  const friends = Array.isArray(raw.friends)
    ? raw.friends.slice(0, 150).filter(f => f && typeof f.id === 'string').map(f => ({
        id: f.id.slice(0, 12),
        name: String(f.name || f.id).slice(0, 16),
        level: clamp(f.level || 1, 1, 999)
      }))
    : [];
  const skills = {};
  if (raw.skills && typeof raw.skills === 'object') {
    for (const k of ['magnet', 'boost', 'greed', 'vision', 'potion', 'startmass', 'startshield', 'agility']) {
      skills[k] = clamp(raw.skills[k] || 1, 1, 5);
    }
  }
  return {
    coins: clamp(raw.coins, 0, 500000),
    rubies: clamp(raw.rubies, 0, 50000),
    trophies: clamp(raw.trophies, 0, 500000),
    xp: clamp(raw.xp, 0, 100000),
    level: clamp(raw.level || 1, 1, 999),
    unlockedSkins: strArr(raw.unlockedSkins, 80),
    unlockedTrails: strArr(raw.unlockedTrails, 30),
    selectedTrail: typeof raw.selectedTrail === 'string' ? raw.selectedTrail.slice(0, 20) : 'default',
    unlockedHats: strArr(raw.unlockedHats, 30),
    selectedHat: typeof raw.selectedHat === 'string' ? raw.selectedHat.slice(0, 20) : 'none',
    unlockedKillFx: strArr(raw.unlockedKillFx, 20),
    selectedKillFx: typeof raw.selectedKillFx === 'string' ? raw.selectedKillFx.slice(0, 20) : 'default',
    achievements: strArr(raw.achievements, 40),
    lastFreeSpinDay: typeof raw.lastFreeSpinDay === 'string' ? raw.lastFreeSpinDay.slice(0, 16) : '',
    customSkin: (raw.customSkin && typeof raw.customSkin === 'object') ? {
      edge: String(raw.customSkin.edge || '#1a0b38').slice(0, 16),
      mid: String(raw.customSkin.mid || '#7b2cbf').slice(0, 16),
      ridge: String(raw.customSkin.ridge || '#00f5d4').slice(0, 16),
      aura: String(raw.customSkin.aura || '#ff007f').slice(0, 16),
      accessory: String(raw.customSkin.accessory || 'dragon').slice(0, 20),
      pattern: String(raw.customSkin.pattern || 'solid').slice(0, 16)
    } : undefined,
    skills,
    bestScore: clamp(raw.bestScore, 0, 9999999),
    bestLength: clamp(raw.bestLength, 0, 99999),
    bestKills: clamp(raw.bestKills, 0, 9999),
    gamesPlayed: clamp(raw.gamesPlayed, 0, 999999),
    totalScore: clamp(raw.totalScore, 0, 999999999),
    totalKills: clamp(raw.totalKills, 0, 999999),
    bestSurvivalSec: clamp(raw.bestSurvivalSec, 0, 999999),
    bpXp: clamp(raw.bpXp, 0, 9999999),
    bpClaimed: Array.isArray(raw.bpClaimed) ? raw.bpClaimed.slice(0, 20).map(n => clamp(n, 1, 20)) : [],
    dailyStreak: clamp(raw.dailyStreak, 0, 999),
    lastDailyClaimDay: typeof raw.lastDailyClaimDay === 'string' ? raw.lastDailyClaimDay.slice(0, 16) : '',
    playerId: fallbackPlayerId,
    friends
  };
}

const authRateLimits = new Map();
function checkAuthRateLimit(ip) {
  const now = Date.now();
  let entry = authRateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + 5 * 60 * 1000 };
    authRateLimits.set(ip, entry);
  }
  entry.count++;
  return entry.count <= 25;
}

app.post('/api/auth/register', (req, res) => {
  if (!checkAuthRateLimit(req.ip || 'local')) {
    return res.status(429).json({ ok: false, error: 'Pārāk daudz mēģinājumu. Uzgaidi brīdi!' });
  }
  const rawName = String((req.body && req.body.username) || '').trim();
  const password = String((req.body && req.body.password) || '');
  if (!/^[a-zA-Z0-9_.-]{3,16}$/.test(rawName)) {
    return res.status(400).json({ ok: false, error: 'Lietotājvārdam jābūt 3–16 simboliem (burti, cipari, _ - .)' });
  }
  if (password.length < 4 || password.length > 64) {
    return res.status(400).json({ ok: false, error: 'Parolei jābūt vismaz 4 simboliem!' });
  }
  const key = rawName.toLowerCase();
  if (usersDb[key]) {
    return res.status(409).json({ ok: false, error: 'Šāds lietotājvārds jau ir aizņemts!' });
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const passHash = hashPassword(password, salt);
  const incomingId = req.body && req.body.profile && typeof req.body.profile.playerId === 'string' && /^#\d{8}$/.test(req.body.profile.playerId)
    ? req.body.profile.playerId
    : ('#' + String(Math.floor(10000000 + Math.random() * 89999999)));
  const cleanProfile = sanitizeCloudProfile(req.body && req.body.profile, incomingId);

  usersDb[key] = {
    username: rawName,
    salt,
    passHash,
    playerId: incomingId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    profile: cleanProfile
  };
  persistUsersDb();
  const token = signToken(key);
  res.json({ ok: true, token, user: { username: rawName, playerId: incomingId }, profile: cleanProfile });
});

app.post('/api/auth/login', (req, res) => {
  if (!checkAuthRateLimit(req.ip || 'local')) {
    return res.status(429).json({ ok: false, error: 'Pārāk daudz mēģinājumu. Uzgaidi brīdi!' });
  }
  const rawName = String((req.body && req.body.username) || '').trim();
  const password = String((req.body && req.body.password) || '');
  const key = rawName.toLowerCase();
  const rec = usersDb[key];
  if (!rec || !verifyPassword(password, rec.salt, rec.passHash)) {
    return res.status(401).json({ ok: false, error: 'Nepareizs lietotājvārds vai parole!' });
  }
  const token = signToken(key);
  res.json({ ok: true, token, user: { username: rec.username, playerId: rec.playerId }, profile: rec.profile || null });
});

app.get('/api/auth/me', (req, res) => {
  const authed = getAuthedUser(req);
  if (!authed) return res.status(401).json({ ok: false });
  const rec = authed.record;
  res.json({ ok: true, user: { username: rec.username, playerId: rec.playerId }, profile: rec.profile || null });
});

app.post('/api/auth/save', (req, res) => {
  const authed = getAuthedUser(req);
  if (!authed) return res.status(401).json({ ok: false });
  const clean = sanitizeCloudProfile(req.body && req.body.profile, authed.record.playerId);
  if (!clean) return res.status(400).json({ ok: false });
  authed.record.profile = clean;
  authed.record.updatedAt = Date.now();
  persistUsersDb();
  res.json({ ok: true });
});

// Live Active Rooms Browser API
app.get('/api/rooms', (req, res) => {
  const list = [];
  for (const [, rm] of rooms) {
    let humans = 0;
    let topWorm = null;
    for (const w of rm.worms.values()) {
      if (!w.isBot) humans++;
      if (!topWorm || w.score > topWorm.score) topWorm = w;
    }
    list.push({
      code: rm.code,
      mode: rm.mode,
      players: humans,
      totalWorms: rm.worms.size,
      leaderName: topWorm ? topWorm.name : null,
      leaderScore: topWorm ? Math.floor(topWorm.score) : 0
    });
  }
  list.sort((a, b) => (b.players - a.players) || (a.code === 'PUBLIC' ? -1 : b.code === 'PUBLIC' ? 1 : 0));
  res.json({ ok: true, totalOnline: clients.size, rooms: list });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, perMessageDeflate: false });

function broadcastPresence() {
  const online = [];
  for (const [, cl] of clients) {
    if (!cl.playerId) continue;
    const activeRoom = cl.roomKey ? rooms.get(cl.roomKey) : null;
    const isPlaying = Boolean(activeRoom && cl.wormId && activeRoom.worms.has(cl.wormId));
    online.push({
      id: cl.playerId,
      name: cl.name || 'Spēlētājs',
      level: cl.level || 1,
      room: activeRoom ? activeRoom.code : 'PUBLIC',
      mode: activeRoom ? activeRoom.mode : 'classic',
      playing: isPlaying
    });
  }
  const payload = JSON.stringify({ type: 'presence', online });
  for (const ws of clients.keys()) {
    if (ws.readyState === 1) ws.send(payload);
  }
}

wss.on('connection', (ws) => {
  const { key, room } = getOrCreateRoom('PUBLIC', 'classic');
  const client = { id: nextId++, roomKey: key, wormId: null, playerId: null, name: 'Spēlētājs', level: 1 };
  clients.set(ws, client);
  room.clients.add(ws);

  ws.send(JSON.stringify({ type: 'welcome', worldRadius: BASE_WORLD_RADIUS, skins: SKIN_IDS }));
  ws.send(JSON.stringify({ type: 'hof', list: hallOfFame }));

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'ping') {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({
          type: 'pong',
          t: msg.t,
          region: process.env.SERVER_REGION || 'eu_Frankfurt',
          online: clients.size
        }));
      }
      return;
    }

    if (msg.type === 'identify') {
      if (typeof msg.playerId === 'string' && msg.playerId.startsWith('#')) {
        client.playerId = msg.playerId.slice(0, 12);
      }
      if (typeof msg.name === 'string' && msg.name.trim()) client.name = msg.name.trim().slice(0, 16);
      if (typeof msg.level === 'number') client.level = Math.max(1, Math.floor(msg.level));
      broadcastPresence();
    } else if (msg.type === 'friend_request') {
      const targetQuery = typeof msg.target === 'string' ? msg.target.trim() : '';
      if (!targetQuery || !client.playerId) return;
      let targetWs = null, targetClient = null;
      for (const [ows, ocl] of clients) {
        if (ows === ws || !ocl.playerId) continue;
        if (ocl.playerId.toLowerCase() === targetQuery.toLowerCase() ||
            ('#' + targetQuery).toLowerCase() === ocl.playerId.toLowerCase() ||
            (ocl.name && ocl.name.toLowerCase() === targetQuery.toLowerCase())) {
          targetWs = ows;
          targetClient = ocl;
          break;
        }
      }
      if (targetWs && targetWs.readyState === 1) {
        targetWs.send(JSON.stringify({
          type: 'friend_request',
          fromId: client.playerId,
          fromName: client.name || 'Spēlētājs',
          fromLevel: client.level || 1
        }));
        ws.send(JSON.stringify({ type: 'friend_req_sent', toName: targetClient.name, toId: targetClient.playerId }));
      } else {
        ws.send(JSON.stringify({ type: 'friend_req_offline', target: targetQuery }));
      }
    } else if (msg.type === 'friend_accept') {
      const targetId = typeof msg.toId === 'string' ? msg.toId : '';
      if (!targetId || !client.playerId) return;
      for (const [ows, ocl] of clients) {
        if (ocl.playerId === targetId && ows.readyState === 1) {
          ows.send(JSON.stringify({
            type: 'friend_accepted',
            byId: client.playerId,
            byName: client.name || 'Spēlētājs',
            byLevel: client.level || 1
          }));
          break;
        }
      }
    } else if (msg.type === 'join') {
      const target = getOrCreateRoom(msg.room, msg.mode);
      if (client.roomKey !== target.key) moveClientToRoom(ws, target.key, target.room);
      const activeRoom = target.room;
      if (client.wormId && activeRoom.worms.has(client.wormId)) return;

      const name = typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim().slice(0, 16) : 'Spēlētājs';
      const skin = typeof msg.skin === 'string' ? msg.skin : 'cobra';
      const trail = typeof msg.trail === 'string' ? msg.trail : 'default';
      const hat = typeof msg.hat === 'string' ? msg.hat : 'none';
      const clanTag = typeof msg.clanTag === 'string' ? msg.clanTag : '';
      const clanColor = typeof msg.clanColor === 'string' ? msg.clanColor : '#00f5d4';
      const startBoost = ['magnet', 'x2', 'speed', 'shield'].includes(msg.startBoost) ? msg.startBoost : 'none';
      const ultType = ['shockwave', 'cloak', 'feast'].includes(msg.ultType) ? msg.ultType : 'shockwave';
      const playerId = typeof msg.playerId === 'string' ? msg.playerId.slice(0, 12) : (client.playerId || '');
      const friendIds = Array.isArray(msg.friendIds) ? msg.friendIds : [];
      const killFx = typeof msg.killFx === 'string' ? msg.killFx : 'default';
      const worm = activeRoom.createWorm({ name, skin, trail, hat, clanTag, clanColor, startBoost, ultType, playerId, friendIds, killFx, isBot: false, ws, skills: msg.skills });
      client.wormId = worm.id;
      client.name = name;
      ws.send(JSON.stringify({ type: 'joined', wormId: worm.id, room: activeRoom.code, mode: activeRoom.mode }));
      broadcastPresence();
    } else if (msg.type === 'input') {
      if (!client.wormId || !client.roomKey) return;
      const activeRoom = rooms.get(client.roomKey);
      const worm = activeRoom && activeRoom.worms.get(client.wormId);
      if (!worm) return;
      if (typeof msg.angle === 'number' && Number.isFinite(msg.angle)) worm.targetAngle = normalizeAngle(msg.angle);
      if (typeof msg.boosting === 'boolean') worm.boosting = msg.boosting;
    } else if (msg.type === 'dash') {
      if (!client.wormId || !client.roomKey) return;
      const activeRoom = rooms.get(client.roomKey);
      const worm = activeRoom && activeRoom.worms.get(client.wormId);
      if (!worm || worm.dashCooldown > 0) return;
      worm.dashTimer = 0.75;
      worm.dashCooldown = 5.0;
      activeRoom.tickEvents.push({ type: 'dash_burst', byId: worm.id, x: Math.round(worm.x), y: Math.round(worm.y) });
    } else if (msg.type === 'ultimate') {
      if (!client.wormId || !client.roomKey) return;
      const activeRoom = rooms.get(client.roomKey);
      const worm = activeRoom && activeRoom.worms.get(client.wormId);
      if (worm) activeRoom.triggerUltimate(worm);
    } else if (msg.type === 'emote') {
      if (!client.wormId || !client.roomKey) return;
      const activeRoom = rooms.get(client.roomKey);
      const worm = activeRoom && activeRoom.worms.get(client.wormId);
      if (!worm) return;
      if (ALLOWED_EMOTES.includes(msg.icon)) { worm.emote = msg.icon; worm.emoteTimer = 2.6; }
    }
  });

  ws.on('close', () => {
    if (client.roomKey && rooms.has(client.roomKey)) {
      const activeRoom = rooms.get(client.roomKey);
      if (client.wormId && activeRoom.worms.has(client.wormId)) {
        activeRoom.killWorm(activeRoom.worms.get(client.wormId), null, 'disconnect');
      }
      activeRoom.clients.delete(ws);
      if (activeRoom.clients.size === 0 && client.roomKey !== 'classic:PUBLIC') rooms.delete(client.roomKey);
    }
    clients.delete(ws);
    broadcastPresence();
  });
});

const serverStartNs = process.hrtime.bigint();
let lastServerTickNs = serverStartNs;
setInterval(() => {
  const nowNs = process.hrtime.bigint();
  DT = Math.min(0.05, Math.max(0.004, Number(nowNs - lastServerTickNs) / 1e9));
  lastServerTickNs = nowNs;
  for (const room of rooms.values()) room.tick();
}, 16);

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🐍 Little Big Snake 3D Pro serveris palaists!`);
  console.log(`   Lokāli:  http://localhost:${PORT}`);
  for (const ip of getLocalIPs()) {
    console.log(`   Tīklā:   http://${ip}:${PORT}  (draugi var pievienoties!)`);
  }
  console.log('');
});
