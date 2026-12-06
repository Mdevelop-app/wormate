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

  function defaultSkills() {
    return { magnet: 1, boost: 1, greed: 1, vision: 1, potion: 1, startmass: 1, startshield: 1, agility: 1 };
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

  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
    const today = getTodayKey();
    if (!data || typeof data !== 'object') {
      data = {
        coins: 120,
        rubies: 5,
        xp: 0,
        level: 1,
        unlockedSkins: [],
        unlockedTrails: ['default'],
        selectedTrail: 'default',
        skills: defaultSkills(),
        bestScore: 0,
        bestLength: 0,
        bestKills: 0,
        missionDay: today,
        missions: createDailyMissions()
      };
    }
    data.skills = Object.assign(defaultSkills(), data.skills || {});
    if (!Array.isArray(data.unlockedTrails)) data.unlockedTrails = ['default'];
    if (!data.selectedTrail) data.selectedTrail = 'default';
    if (typeof data.rubies !== 'number') data.rubies = 5;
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

  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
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
    profile.xp += Math.floor(amount);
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

  function recordRunFinish({ score, length, kills, wonBR = false }) {
    if (score > profile.bestScore) profile.bestScore = score;
    if (length > profile.bestLength) profile.bestLength = length;
    if (kills > profile.bestKills) profile.bestKills = kills;

    const greedMult = 1 + ((profile.skills.greed || 1) - 1) * 0.12;
    const earned = Math.round((Math.max(8, Math.floor(score / 20)) + kills * 22 + (wonBR ? 120 : 0)) * greedMult);
    profile.coins += earned;
    const xpGained = Math.max(12, Math.floor(score / 6) + kills * 30 + (wonBR ? 100 : 0));
    const leveledUp = addXP(xpGained);
    saveNow();
    return { earned, xpGained, leveledUp };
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

  function getSelectedTrailObj() {
    return TRAILS_META.find(x => x.id === profile.selectedTrail) || TRAILS_META[0];
  }

  return {
    SKILLS_META,
    TRAILS_META,
    MAX_SKILL_LVL,
    getProfile: () => profile,
    xpForNextLevel,
    getSkillCost,
    upgradeSkill,
    isTrailUnlocked,
    buyOrSelectTrail,
    getSelectedTrailObj,
    addCoins,
    addRubies,
    addXP,
    isSkinUnlocked,
    unlockSkin,
    recordEat,
    recordBugCatch,
    recordScore,
    recordKill,
    recordRunFinish
  };
})();
