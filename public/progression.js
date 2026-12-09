// Little Big Snake-style Progression: XP Levels, Coins, Rubies, Daily Missions, Shop & 4 Permanent Skills
window.GameProgression = (() => {
  const STORAGE_KEY = 'wormate_lbs_profile_v3';

  const SKILLS_META = [
    { id: 'magnet', icon: '🧲', name: 'Magnēts', desc: '+18% saldumu pievilkšana', baseCost: 60 },
    { id: 'boost', icon: '⚡', name: 'Turbo', desc: '-12% masas patēriņš & ātrums', baseCost: 70 },
    { id: 'greed', icon: '💰', name: 'Alķīmija', desc: '+15% punkti un monētas', baseCost: 85 },
    { id: 'vision', icon: '🔭', name: 'Redze', desc: '+5% plašāks skats', baseCost: 75 },
    { id: 'potion', icon: '⏱️', name: 'Dziru Meistars', desc: '+20% dziru un x2/x5/x10 ilgums', baseCost: 110 },
    { id: 'startmass', icon: '🚀', name: 'Starta Masa', desc: '+60 starta punkti par līmeni', baseCost: 95 },
    { id: 'startshield', icon: '🛡️', name: 'Starta Vairogs', desc: 'Sāc spēli ar Burbuļa vairogu', baseCost: 130 },
    { id: 'agility', icon: '🎯', name: 'Veiklība', desc: '+8% ātrāka pagriešanās', baseCost: 90 }
  ];
  const MAX_SKILL_LVL = 5;

  const TRAILS_META = [
    { id: 'default', icon: '✨', name: 'Klasiskās', price: 0, colors: ['#ffbe0b', '#ffe066'] },
    { id: 'fire', icon: '🔥', name: 'Uguns pēdas', price: 4, colors: ['#ff3c00', '#ff9e00', '#fff275'] },
    { id: 'lightning', icon: '⚡', name: 'Zibens', price: 6, colors: ['#00f5d4', '#3a86ff', '#ffff99'] },
    { id: 'rainbow', icon: '🌈', name: 'Zvaigžņu putekļi', price: 8, colors: ['#ff4d6d', '#ffbe0b', '#06d6a0', '#3a86ff', '#c77dff'] },
    { id: 'frost', icon: '❄️', name: 'Ledus kristāli', price: 10, colors: ['#ffffff', '#90e0ef', '#00b4d8'] },
    { id: 'diamond', icon: '💎', name: 'Dimanta šļakatas', price: 15, colors: ['#e0fbfc', '#00f5d4', '#ff70a6', '#ffe066'] }
  ];

  const ACHIEVEMENTS_META = [
    { id: 'first_kill', icon: '⚔️', name: 'Pirmā uzvara', desc: 'Pieveic savu pirmo čūsku', rewardRubies: 2 },
    { id: 'killer5', icon: '🔥', name: 'Mednieks', desc: '5 eliminācijas vienā spēlē', rewardRubies: 5 },
    { id: 'mult20', icon: '💥', name: 'Combo Meistars', desc: 'Sasniedz x20+ reizinātāju', rewardRubies: 4 },
    { id: 'boss_slayer', icon: '💀', name: 'Bosa slepkava', desc: 'Pieveic Meklēto Bosu', rewardRubies: 5 },
    { id: 'revenge_ok', icon: '💢', name: 'Salda atriebība', desc: 'Atriebies savam pieveicējam', rewardRubies: 4 },
    { id: 'giant12k', icon: '👑', name: 'Īsts Milzis', desc: 'Sasniedz 12 000 punktus', rewardRubies: 8 }
  ];

  const WHEEL_PRIZES = [
    { label: '+30 🪙', coins: 30, rubies: 0, color: '#2ec4b6' },
    { label: '+3 💎', coins: 0, rubies: 3, color: '#ff4d6d' },
    { label: '+80 🪙', coins: 80, rubies: 0, color: '#3a86ff' },
    { label: '+5 💎', coins: 0, rubies: 5, color: '#8338ec' },
    { label: '+150 🪙', coins: 150, rubies: 0, color: '#ff9f1c' },
    { label: '👑 JACKPOT!', coins: 300, rubies: 10, color: '#ffbe0b' }
  ];

  const HATS_META = [
    { id: 'none', icon: '🚫', name: 'Nav', price: 0, currency: 'coins' },
    { id: 'shades', icon: '🕶️', name: 'Saulesbrilles', price: 0, currency: 'coins' },
    { id: 'pixel', icon: '👾', name: '8-bit MLG', price: 0, currency: 'coins' },
    { id: 'laser', icon: '🔴', name: 'Lāzera brilles', price: 0, currency: 'coins' },
    { id: 'heart', icon: '💖', name: 'Sirds brilles', price: 0, currency: 'coins' },
    { id: 'aviator', icon: '✈️', name: 'Aviatora brilles', price: 0, currency: 'coins' },
    { id: 'bow', icon: '🎀', name: 'Bante', price: 110, currency: 'coins' },
    { id: 'cowboy', icon: '🤠', name: 'Kovboja cepure', price: 180, currency: 'coins' },
    { id: 'headphones', icon: '🎧', name: 'Austiņas', price: 240, currency: 'coins' },
    { id: 'tophat', icon: '🎩', name: 'Cilindrs', price: 5, currency: 'rubies' },
    { id: 'horns', icon: '😈', name: 'Velna radziņi', price: 7, currency: 'rubies' },
    { id: 'bp_crown', icon: '👑', name: 'Imperatora Kronis', price: 9999, currency: 'rubies', bpExclusive: true }
  ];

  const BATTLE_PASS_TIERS = [
    { tier: 1,  xpReq: 60,   icon: '🪙', label: '+80 🪙',          coins: 80,  rubies: 0 },
    { tier: 2,  xpReq: 150,  icon: '💎', label: '+2 💎',           coins: 0,   rubies: 2 },
    { tier: 3,  xpReq: 280,  icon: '🪙', label: '+140 🪙',         coins: 140, rubies: 0 },
    { tier: 4,  xpReq: 450,  icon: '💎', label: '+4 💎',           coins: 0,   rubies: 4 },
    { tier: 5,  xpReq: 680,  icon: '🎁', label: '+220 🪙 & +3 💎', coins: 220, rubies: 3 },
    { tier: 6,  xpReq: 950,  icon: '🪙', label: '+300 🪙',         coins: 300, rubies: 0 },
    { tier: 7,  xpReq: 1280, icon: '💎', label: '+6 💎',           coins: 0,   rubies: 6 },
    { tier: 8,  xpReq: 1650, icon: '🪙', label: '+400 🪙',         coins: 400, rubies: 0 },
    { tier: 9,  xpReq: 2050, icon: '💎', label: '+8 💎',           coins: 0,   rubies: 8 },
    { tier: 10, xpReq: 2500, icon: '👑', label: '👑 Kronis +500🪙 +15💎', coins: 500, rubies: 15, unlockHat: 'bp_crown' }
  ];

  const DAILY_REWARDS = [
    { day: 1, icon: '🪙', label: '+60 🪙',           coins: 60,  rubies: 0 },
    { day: 2, icon: '🪙', label: '+100 🪙',          coins: 100, rubies: 0 },
    { day: 3, icon: '💎', label: '+3 💎',            coins: 0,   rubies: 3 },
    { day: 4, icon: '🪙', label: '+160 🪙',          coins: 160, rubies: 0 },
    { day: 5, icon: '💎', label: '+5 💎',            coins: 0,   rubies: 5 },
    { day: 6, icon: '🪙', label: '+250 🪙',          coins: 250, rubies: 0 },
    { day: 7, icon: '👑', label: '+350 🪙 & +10 💎', coins: 350, rubies: 10 }
  ];

  const START_BOOSTS_META = [
    { id: 'none', icon: '🚫', name: 'Nav', price: 0 },
    { id: 'magnet', icon: '🧲', name: 'Magnēts 20s', price: 35 },
    { id: 'x2', icon: '⭐', name: 'x2 Punkti 20s', price: 45 },
    { id: 'speed', icon: '⚡', name: 'Turbo 20s', price: 35 },
    { id: 'shield', icon: '🛡️', name: 'Vairogs 20s', price: 50 }
  ];

  const LEAGUES = [
    { icon: '🥉', name: 'Bronza', min: 0, color: '#cd7f32' },
    { icon: '🥈', name: 'Sudrabs', min: 150, color: '#cbd5e1' },
    { icon: '🥇', name: 'Zelts', min: 450, color: '#ffdf5e' },
    { icon: '💎', name: 'Dimants', min: 1000, color: '#72efdd' },
    { icon: '👑', name: 'Čempions', min: 2200, color: '#ff70a6' }
  ];

  function defaultSkills() {
    return { magnet: 1, boost: 1, greed: 1, vision: 1, potion: 1, startmass: 1, startshield: 1, agility: 1 };
  }

  function defaultCustomSkin() {
    return { edge: '#1a0b38', mid: '#7b2cbf', ridge: '#00f5d4', aura: '#ff007f', accessory: 'dragon', pattern: 'solid' };
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function createDailyMissions() {
    return [
      { id: 'eat40', label: 'Savāc 40 nektārus', target: 40, progress: 0, reward: 50, claimed: false },
      { id: 'bugs3', label: 'Noķer 3 vaboles / spāres', target: 3, progress: 0, reward: 70, claimed: false },
      { id: 'kill2', label: 'Pieveic 2 čūskas', target: 2, progress: 0, reward: 80, claimed: false }
    ];
  }

  const KILL_FX_META = [
    { id: 'default', name: 'Klasisks Sprādziens', icon: '💥', desc: 'Parastais krāsainais sprādziens', price: 0, currency: 'coins' },
    { id: 'confetti', name: 'Konfeti Salūts', icon: '🎉', desc: 'Krāsainas griezošas konfeti lentes!', price: 60, currency: 'coins' },
    { id: 'hearts', name: 'Sirsniņu Lietus', icon: '💖', desc: 'Rozā un sarkanas sirsniņas gaisā!', price: 85, currency: 'coins' },
    { id: 'lightning', name: 'Zibens Spēriens', icon: '⚡', desc: 'Elektrisks zibens uzliesmojums!', price: 110, currency: 'coins' },
    { id: 'supernova', name: 'Kosmiskā Supernova', icon: '🌌', desc: 'Dubultais plazmas vilnis + zvaigznes!', price: 3, currency: 'rubies' }
  ];

  function generatePlayerId() {
    return '#' + String(Math.floor(10000000 + Math.random() * 89999999));
  }

  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
    const today = getTodayKey();
    if (!data || typeof data !== 'object') {
      data = {
        coins: 120,
        rubies: 5,
        trophies: 0,
        xp: 0,
        level: 1,
        unlockedSkins: [],
        unlockedTrails: ['default'],
        selectedTrail: 'default',
        unlockedHats: ['none'],
        selectedHat: 'none',
        unlockedKillFx: ['default'],
        selectedKillFx: 'default',
        achievements: [],
        lastFreeSpinDay: '',
        customSkin: defaultCustomSkin(),
        skills: defaultSkills(),
        bestScore: 0,
        bestLength: 0,
        bestKills: 0,
        gamesPlayed: 0,
        totalScore: 0,
        totalKills: 0,
        bestSurvivalSec: 0,
        bpXp: 0,
        bpClaimed: [],
        dailyStreak: 0,
        lastDailyClaimDay: '',
        playerId: generatePlayerId(),
        friends: [],
        missionDay: today,
        missions: createDailyMissions()
      };
    }
    data.skills = Object.assign(defaultSkills(), data.skills || {});
    data.customSkin = Object.assign(defaultCustomSkin(), data.customSkin || {});
    if (!Array.isArray(data.unlockedTrails)) data.unlockedTrails = ['default'];
    if (!Array.isArray(data.unlockedHats)) data.unlockedHats = ['none'];
    if (!Array.isArray(data.unlockedKillFx)) data.unlockedKillFx = ['default'];
    if (!data.selectedKillFx) data.selectedKillFx = 'default';
    if (!Array.isArray(data.achievements)) data.achievements = [];
    if (!data.selectedTrail) data.selectedTrail = 'default';
    if (!data.selectedHat) data.selectedHat = 'none';
    if (typeof data.gamesPlayed !== 'number') data.gamesPlayed = 0;
    if (typeof data.totalScore !== 'number') data.totalScore = 0;
    if (typeof data.totalKills !== 'number') data.totalKills = 0;
    if (typeof data.bestSurvivalSec !== 'number') data.bestSurvivalSec = 0;
    if (typeof data.bpXp !== 'number') data.bpXp = 0;
    if (!Array.isArray(data.bpClaimed)) data.bpClaimed = [];
    if (typeof data.dailyStreak !== 'number') data.dailyStreak = 0;
    if (typeof data.lastDailyClaimDay !== 'string') data.lastDailyClaimDay = '';
    if (typeof data.playerId !== 'string' || !data.playerId.startsWith('#')) data.playerId = generatePlayerId();
    if (!Array.isArray(data.friends)) data.friends = [];
    if (typeof data.lastFreeSpinDay !== 'string') data.lastFreeSpinDay = '';
    if (typeof data.rubies !== 'number') data.rubies = 5;
    if (typeof data.trophies !== 'number') data.trophies = 0;
    if (typeof data.xp !== 'number') data.xp = 0;
    if (typeof data.level !== 'number') data.level = 1;
    if (data.missionDay !== today || !Array.isArray(data.missions)) {
      data.missionDay = today;
      data.missions = createDailyMissions();
    }
    return data;
  }

  let profile = load();
  let saveTimer = null;
  let cloudSyncHandler = null;
  let cloudSyncTimer = null;

  function setCloudSyncHandler(fn) {
    cloudSyncHandler = typeof fn === 'function' ? fn : null;
  }

  function scheduleCloudSync() {
    if (!cloudSyncHandler) return;
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      cloudSyncTimer = null;
      if (cloudSyncHandler) cloudSyncHandler(profile);
    }, 1200);
  }

  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch {}
    scheduleCloudSync();
  }

  function applyCloudProfile(cloudData) {
    if (!cloudData || typeof cloudData !== 'object') return;
    const today = getTodayKey();
    profile = Object.assign({}, profile, cloudData);
    profile.skills = Object.assign(defaultSkills(), cloudData.skills || {});
    profile.customSkin = Object.assign(defaultCustomSkin(), cloudData.customSkin || {});
    if (!Array.isArray(profile.unlockedSkins)) profile.unlockedSkins = [];
    if (!Array.isArray(profile.unlockedTrails)) profile.unlockedTrails = ['default'];
    if (!Array.isArray(profile.unlockedHats)) profile.unlockedHats = ['none'];
    if (!Array.isArray(profile.unlockedKillFx)) profile.unlockedKillFx = ['default'];
    if (!Array.isArray(profile.achievements)) profile.achievements = [];
    if (!Array.isArray(profile.bpClaimed)) profile.bpClaimed = [];
    if (!Array.isArray(profile.friends)) profile.friends = [];
    if (profile.missionDay !== today || !Array.isArray(profile.missions)) {
      profile.missionDay = today;
      profile.missions = createDailyMissions();
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch {}
  }

  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 1500);
  }

  function xpForNextLevel(lvl) {
    return 100 + (lvl - 1) * 75;
  }

  function addXP(amount) {
    if (!amount || amount <= 0) return false;
    const pts = Math.floor(amount);
    profile.xp += pts;
    profile.bpXp = (profile.bpXp || 0) + pts;
    let leveledUp = false;
    while (profile.xp >= xpForNextLevel(profile.level)) {
      profile.xp -= xpForNextLevel(profile.level);
      profile.level += 1;
      profile.coins += 40;
      profile.rubies += 2;
      leveledUp = true;
    }
    save();
    return leveledUp;
  }

  function addCoins(amount) {
    if (!amount || amount <= 0) return;
    const greedMult = 1 + ((profile.skills.greed || 1) - 1) * 0.12;
    profile.coins += Math.floor(amount * greedMult);
    save();
  }

  function spendCoins(amount) {
    if (!amount || amount <= 0) return true;
    if (profile.coins < amount) return false;
    profile.coins -= amount;
    saveNow();
    return true;
  }

  function addRubies(amount) {
    if (!amount || amount <= 0) return;
    profile.rubies += Math.floor(amount);
    save();
  }

  function getSkillCost(skillId) {
    const meta = SKILLS_META.find(s => s.id === skillId);
    const lvl = profile.skills[skillId] || 1;
    if (!meta || lvl >= MAX_SKILL_LVL) return null;
    return Math.round(meta.baseCost * Math.pow(1.65, lvl - 1));
  }

  function upgradeSkill(skillId) {
    const cost = getSkillCost(skillId);
    if (!cost || profile.coins < cost) return false;
    profile.coins -= cost;
    profile.skills[skillId] = (profile.skills[skillId] || 1) + 1;
    saveNow();
    return true;
  }

  function isSkinUnlocked(skin) {
    if (!skin || !skin.price) return true;
    return profile.unlockedSkins.includes(skin.id);
  }

  function unlockSkin(skin) {
    if (!skin || !skin.price) return true;
    if (isSkinUnlocked(skin)) return true;
    if (profile.coins < skin.price) return false;
    profile.coins -= skin.price;
    profile.unlockedSkins.push(skin.id);
    saveNow();
    return true;
  }

  function updateMission(id, amount, isMax = false) {
    const m = profile.missions.find(x => x.id === id);
    if (!m || m.claimed) return null;
    const nextVal = isMax ? Math.max(m.progress, amount) : (m.progress + amount);
    if (nextVal === m.progress) return null;
    m.progress = nextVal;
    if (m.progress >= m.target) {
      m.progress = m.target;
      m.claimed = true;
      profile.coins += m.reward;
      profile.rubies += 2;
      saveNow();
      return m;
    }
    save();
    return null;
  }

  function recordEat(count = 1) { return updateMission('eat40', count, false); }
  function recordBugCatch() { return updateMission('bugs3', 1, false); }
  function recordScore(score, length) {
    if (score > profile.bestScore) profile.bestScore = Math.floor(score);
    if (length > profile.bestLength) profile.bestLength = Math.floor(length);
    return null;
  }
  function recordKill(totalKillsInRun) {
    if (totalKillsInRun > profile.bestKills) profile.bestKills = totalKillsInRun;
    return updateMission('kill2', 1, false);
  }

  function getLeague(trophiesVal = null) {
    const t = trophiesVal !== null ? trophiesVal : (profile.trophies || 0);
    let cur = LEAGUES[0];
    for (const l of LEAGUES) {
      if (t >= l.min) cur = l;
    }
    return cur;
  }

  function getLeagueInfo() {
    const t = profile.trophies || 0;
    let idx = 0;
    for (let i = 0; i < LEAGUES.length; i++) {
      if (t >= LEAGUES[i].min) idx = i;
    }
    const current = LEAGUES[idx];
    const next = LEAGUES[idx + 1] || null;
    const pct = next ? Math.min(100, Math.round(((t - current.min) / (next.min - current.min)) * 100)) : 100;
    return { current, next, trophies: t, pct };
  }

  function recordRunFinish({ score, length, kills, survivalSec = 0, wonBR = false }) {
    const isNewRecord = score > profile.bestScore && score > 30;
    if (score > profile.bestScore) profile.bestScore = score;
    if (length > profile.bestLength) profile.bestLength = length;
    if (kills > profile.bestKills) profile.bestKills = kills;
    if (survivalSec > (profile.bestSurvivalSec || 0)) profile.bestSurvivalSec = survivalSec;
    profile.gamesPlayed = (profile.gamesPlayed || 0) + 1;
    profile.totalScore = (profile.totalScore || 0) + Math.max(0, Math.floor(score));
    profile.totalKills = (profile.totalKills || 0) + Math.max(0, Math.floor(kills));

    const greedMult = 1 + ((profile.skills.greed || 1) - 1) * 0.12;
    const earned = Math.min(2500, Math.round((Math.max(8, Math.floor(score / 25)) + kills * 22 + (wonBR ? 120 : 0)) * greedMult));
    profile.coins += earned;
    const trophiesGained = Math.min(220, Math.max(5, Math.floor(score / 80) + kills * 12 + (wonBR ? 60 : 0)));
    profile.trophies = (profile.trophies || 0) + trophiesGained;
    const xpGained = Math.min(1200, Math.max(12, Math.floor(score / 10) + kills * 30 + (wonBR ? 100 : 0)));
    const leveledUp = addXP(xpGained);
    saveNow();
    return { earned, xpGained, trophiesGained, leveledUp, isNewRecord };
  }

  function addFriendEntry({ id, name, level = 1 }) {
    if (!id || id === profile.playerId) return false;
    const cleanId = id.startsWith('#') ? id.slice(0, 12) : ('#' + id.slice(0, 11));
    const existing = profile.friends.find(f => f.id === cleanId);
    if (existing) {
      if (name) existing.name = name;
      if (level) existing.level = level;
      saveNow();
      return false;
    }
    if (profile.friends.length >= 150) return false;
    profile.friends.push({
      id: cleanId,
      name: (name || cleanId).slice(0, 16),
      level: level || 1,
      lastSeen: Date.now()
    });
    saveNow();
    return true;
  }

  function isKillFxUnlocked(fxId) {
    if (!fxId || fxId === 'default') return true;
    return Array.isArray(profile.unlockedKillFx) && profile.unlockedKillFx.includes(fxId);
  }

  function buyOrSelectKillFx(fxId) {
    const meta = KILL_FX_META.find(f => f.id === fxId);
    if (!meta) return { ok: false };
    if (isKillFxUnlocked(fxId)) {
      profile.selectedKillFx = fxId;
      saveNow();
      return { ok: true, bought: false, fx: meta };
    }
    const curr = meta.currency || 'coins';
    if (curr === 'rubies') {
      if (profile.rubies < meta.price) return { ok: false, need: meta.price, currency: 'rubies' };
      profile.rubies -= meta.price;
    } else {
      if (profile.coins < meta.price) return { ok: false, need: meta.price, currency: 'coins' };
      profile.coins -= meta.price;
    }
    profile.unlockedKillFx.push(fxId);
    profile.selectedKillFx = fxId;
    saveNow();
    return { ok: true, bought: true, fx: meta };
  }

  function removeFriendEntry(id) {
    const before = profile.friends.length;
    profile.friends = profile.friends.filter(f => f.id !== id);
    if (profile.friends.length !== before) saveNow();
    return profile.friends.length !== before;
  }

  function resetProfile() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    profile = load();
    saveNow();
    return profile;
  }

  function isTrailUnlocked(trailId) {
    const t = TRAILS_META.find(x => x.id === trailId);
    if (!t || !t.price) return true;
    return profile.unlockedTrails.includes(trailId);
  }

  function buyOrSelectTrail(trailId) {
    const t = TRAILS_META.find(x => x.id === trailId);
    if (!t) return { ok: false };
    if (isTrailUnlocked(trailId)) {
      profile.selectedTrail = trailId;
      saveNow();
      return { ok: true, bought: false, trail: t };
    }
    if (profile.rubies < t.price) return { ok: false, need: t.price };
    profile.rubies -= t.price;
    profile.unlockedTrails.push(trailId);
    profile.selectedTrail = trailId;
    saveNow();
    return { ok: true, bought: true, trail: t };
  }

  function isHatUnlocked(hatId) {
    const h = HATS_META.find(x => x.id === hatId);
    if (!h) return false;
    if (h.bpExclusive) return profile.unlockedHats.includes(hatId);
    if (!h.price) return true;
    return profile.unlockedHats.includes(hatId);
  }

  function buyOrSelectHat(hatId) {
    const h = HATS_META.find(x => x.id === hatId);
    if (!h) return { ok: false };
    if (isHatUnlocked(hatId)) {
      profile.selectedHat = hatId;
      saveNow();
      return { ok: true, bought: false, hat: h };
    }
    if (h.bpExclusive) return { ok: false, bpExclusive: true };
    if (h.currency === 'rubies') {
      if (profile.rubies < h.price) return { ok: false, need: h.price, currency: 'rubies' };
      profile.rubies -= h.price;
    } else {
      if (profile.coins < h.price) return { ok: false, need: h.price, currency: 'coins' };
      profile.coins -= h.price;
    }
    profile.unlockedHats.push(hatId);
    profile.selectedHat = hatId;
    saveNow();
    return { ok: true, bought: true, hat: h };
  }

  function getSelectedTrailObj() {
    return TRAILS_META.find(x => x.id === profile.selectedTrail) || TRAILS_META[0];
  }

  function unlockAchievement(id) {
    if (profile.achievements.includes(id)) return null;
    const meta = ACHIEVEMENTS_META.find(a => a.id === id);
    if (!meta) return null;
    profile.achievements.push(id);
    profile.rubies += meta.rewardRubies;
    saveNow();
    return meta;
  }

  function canFreeSpin() {
    return profile.lastFreeSpinDay !== getTodayKey();
  }

  function spinWheel() {
    const isFree = canFreeSpin();
    const cost = isFree ? 0 : 40;
    if (profile.coins < cost) return { ok: false, need: cost };
    profile.coins -= cost;
    if (isFree) profile.lastFreeSpinDay = getTodayKey();

    // Weighted pick so Jackpot is exciting (10% chance)
    const weights = [26, 22, 20, 14, 10, 8];
    let r = Math.random() * 100;
    let idx = 0;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) { idx = i; break; }
    }
    const prize = WHEEL_PRIZES[idx];
    profile.coins += prize.coins;
    profile.rubies += prize.rubies;
    saveNow();
    return { ok: true, idx, prize, wasFree: isFree };
  }

  function claimBattlePassTier(tierNum) {
    const t = BATTLE_PASS_TIERS.find(x => x.tier === tierNum);
    if (!t) return { ok: false };
    if ((profile.bpXp || 0) < t.xpReq) return { ok: false };
    if (profile.bpClaimed.includes(tierNum)) return { ok: false };
    profile.bpClaimed.push(tierNum);
    if (t.coins) profile.coins += t.coins;
    if (t.rubies) profile.rubies += t.rubies;
    if (t.unlockHat && !profile.unlockedHats.includes(t.unlockHat)) {
      profile.unlockedHats.push(t.unlockHat);
      profile.selectedHat = t.unlockHat;
    }
    saveNow();
    return { ok: true, tier: t };
  }

  function hasUnclaimedBattlePass() {
    const xp = profile.bpXp || 0;
    return BATTLE_PASS_TIERS.some(t => xp >= t.xpReq && !profile.bpClaimed.includes(t.tier));
  }

  function canClaimDaily() {
    return profile.lastDailyClaimDay !== getTodayKey();
  }

  function claimDailyReward() {
    if (!canClaimDaily()) return { ok: false };
    const nextDay = ((profile.dailyStreak || 0) % DAILY_REWARDS.length) + 1;
    const reward = DAILY_REWARDS[nextDay - 1];
    profile.dailyStreak = nextDay;
    profile.lastDailyClaimDay = getTodayKey();
    if (reward.coins) profile.coins += reward.coins;
    if (reward.rubies) profile.rubies += reward.rubies;
    saveNow();
    return { ok: true, reward, day: nextDay };
  }

  function saveCustomSkin(cfg) {
    profile.customSkin = Object.assign(defaultCustomSkin(), cfg || {});
    saveNow();
    return profile.customSkin;
  }

  return {
    SKILLS_META,
    TRAILS_META,
    HATS_META,
    KILL_FX_META,
    isKillFxUnlocked,
    buyOrSelectKillFx,
    ACHIEVEMENTS_META,
    WHEEL_PRIZES,
    BATTLE_PASS_TIERS,
    DAILY_REWARDS,
    START_BOOSTS_META,
    LEAGUES,
    MAX_SKILL_LVL,
    getProfile: () => profile,
    getLeague,
    getLeagueInfo,
    isHatUnlocked,
    buyOrSelectHat,
    claimBattlePassTier,
    hasUnclaimedBattlePass,
    canClaimDaily,
    claimDailyReward,
    xpForNextLevel,
    getSkillCost,
    upgradeSkill,
    isTrailUnlocked,
    buyOrSelectTrail,
    getSelectedTrailObj,
    unlockAchievement,
    canFreeSpin,
    spinWheel,
    saveCustomSkin,
    addCoins,
    spendCoins,
    addRubies,
    addXP,
    isSkinUnlocked,
    unlockSkin,
    recordEat,
    recordBugCatch,
    recordScore,
    recordKill,
    recordRunFinish,
    resetProfile,
    addFriendEntry,
    removeFriendEntry,
    setCloudSyncHandler,
    applyCloudProfile
  };
})();
