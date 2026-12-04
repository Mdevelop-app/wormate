// Coins, Personal Records, Daily Missions, and Legendary Skin Shop (persisted in localStorage)
window.GameProgression = (() => {
  const STORAGE_KEY = 'wormate_profile_v2';

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function createDailyMissions() {
    return [
      { id: 'eat40', label: 'Apēd 40 saldumus', target: 40, progress: 0, reward: 40, claimed: false },
      { id: 'kill2', label: 'Pieveic 2 pretiniekus', target: 2, progress: 0, reward: 60, claimed: false },
      { id: 'score300', label: 'Sasniedz 300 punktus', target: 300, progress: 0, reward: 50, claimed: false }
    ];
  }

  function load() {
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {}
    const today = getTodayKey();
    if (!data || typeof data !== 'object') {
      data = {
        coins: 80, // Welcome bonus coins
        unlockedSkins: [],
        bestScore: 0,
        bestLength: 0,
        bestKills: 0,
        missionDay: today,
        missions: createDailyMissions()
      };
    }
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {}
  }

  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 1500);
  }

  function addCoins(amount) {
    if (!amount || amount <= 0) return;
    profile.coins += Math.floor(amount);
    save();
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
      saveNow();
      return m;
    }
    save();
    return null;
  }

  function recordEat(count = 1) {
    return updateMission('eat40', count, false);
  }

  function recordScore(score, length) {
    if (score > profile.bestScore) profile.bestScore = Math.floor(score);
    if (length > profile.bestLength) profile.bestLength = Math.floor(length);
    return updateMission('score300', Math.floor(score), true);
  }

  function recordKill(totalKillsInRun) {
    if (totalKillsInRun > profile.bestKills) profile.bestKills = totalKillsInRun;
    return updateMission('kill2', 1, false);
  }

  function recordRunFinish({ score, length, kills, wonBR = false }) {
    if (score > profile.bestScore) profile.bestScore = score;
    if (length > profile.bestLength) profile.bestLength = length;
    if (kills > profile.bestKills) profile.bestKills = kills;

    const earned = Math.max(5, Math.floor(score / 22)) + kills * 20 + (wonBR ? 100 : 0);
    profile.coins += earned;
    save();
    return earned;
  }

  return {
    getProfile: () => profile,
    addCoins,
    isSkinUnlocked,
    unlockSkin,
    recordEat,
    recordScore,
    recordKill,
    recordRunFinish
  };
})();
