(() => {
  const R = window.GameRenderer;
  const Audio = window.GameAudio;
  const Prog = window.GameProgression;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
  const canvas3d = document.getElementById('gameCanvas3d');
  const overlayCanvas = document.getElementById('overlayCanvas');
  const minimapCanvas = document.getElementById('minimapCanvas');
  const minimapCtx = minimapCanvas.getContext('2d');
  const skinPreviewCanvas = document.getElementById('skinPreviewCanvas');
  const skinPreviewCtx = skinPreviewCanvas.getContext('2d');
  const creatorPreviewCanvas = document.getElementById('creatorPreviewCanvas');
  const creatorPreviewCtx = creatorPreviewCanvas ? creatorPreviewCanvas.getContext('2d') : null;

  // UI elements
  const menuOverlay = document.getElementById('menuOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const hud = document.getElementById('hud');
  const connBanner = document.getElementById('connBanner');
  const eventBanner = document.getElementById('eventBanner');
  const worldEventPill = document.getElementById('worldEventPill');
  const killstreakBanner = document.getElementById('killstreakBanner');
  const powerupToast = document.getElementById('powerupToast');
  const modeBadge = document.getElementById('modeBadge');
  const levelBadge = document.getElementById('levelBadge');
  const leagueBadge = document.getElementById('leagueBadge');
  const coinsBadge = document.getElementById('coinsBadge');
  const rubiesBadge = document.getElementById('rubiesBadge');
  const fpsBadge = document.getElementById('fpsBadge');
  const killFeed = document.getElementById('killFeed');
  const recordsStrip = document.getElementById('recordsStrip');
  const skillsPanel = document.getElementById('skillsPanel');
  const hatsPanel = document.getElementById('hatsPanel');
  const trailsPanel = document.getElementById('trailsPanel');
  const missionsList = document.getElementById('missionsList');
  const tabSkillsBtn = document.getElementById('tabSkillsBtn');
  const tabHatsBtn = document.getElementById('tabHatsBtn');
  const tabTrailsBtn = document.getElementById('tabTrailsBtn');
  const tabMissionsBtn = document.getElementById('tabMissionsBtn');
  const openProfileBtn = document.getElementById('openProfileBtn');
  const profileModal = document.getElementById('profileModal');
  const profileLeagueBox = document.getElementById('profileLeagueBox');
  const profileStatsGrid = document.getElementById('profileStatsGrid');
  const profileAchList = document.getElementById('profileAchList');
  const closeProfileBtn = document.getElementById('closeProfileBtn');
  const openBattlePassBtn = document.getElementById('openBattlePassBtn');
  const bpNotifDot = document.getElementById('bpNotifDot');
  const battlePassModal = document.getElementById('battlePassModal');
  const bpProgressHeader = document.getElementById('bpProgressHeader');
  const bpTiersList = document.getElementById('bpTiersList');
  const closeBattlePassBtn = document.getElementById('closeBattlePassBtn');
  const openDailyBtn = document.getElementById('openDailyBtn');
  const dailyNotifDot = document.getElementById('dailyNotifDot');
  const dailyModal = document.getElementById('dailyModal');
  const dailyStreakSub = document.getElementById('dailyStreakSub');
  const dailyCalendarGrid = document.getElementById('dailyCalendarGrid');
  const claimDailyBtn = document.getElementById('claimDailyBtn');
  const closeDailyBtn = document.getElementById('closeDailyBtn');
  const openHofBtn = document.getElementById('openHofBtn');
  const hofModal = document.getElementById('hofModal');
  const hofSub = document.getElementById('hofSub');
  const hofList = document.getElementById('hofList');
  const closeHofBtn = document.getElementById('closeHofBtn');
  const inviteRoomBtn = document.getElementById('inviteRoomBtn');
  const dashHudBtn = document.getElementById('dashHudBtn');
  const ultHudBtn = document.getElementById('ultHudBtn');
  const mobileControls = document.getElementById('mobileControls');
  const joyBase = document.getElementById('joyBase');
  const joyKnob = document.getElementById('joyKnob');
  const mobBoostBtn = document.getElementById('mobBoostBtn');
  const mobDashBtn = document.getElementById('mobDashBtn');
  const mobUltBtn = document.getElementById('mobUltBtn');
  const openWheelBtn = document.getElementById('openWheelBtn');
  const wheelModal = document.getElementById('wheelModal');
  const wheelCanvas = document.getElementById('wheelCanvas');
  const wheelCtx = wheelCanvas ? wheelCanvas.getContext('2d') : null;
  const spinWheelBtn = document.getElementById('spinWheelBtn');
  const closeWheelBtn = document.getElementById('closeWheelBtn');
  const wheelResultText = document.getElementById('wheelResultText');
  const openCreatorBtn = document.getElementById('openCreatorBtn');
  const creatorModal = document.getElementById('creatorModal');
  const custEdge = document.getElementById('custEdge');
  const custMid = document.getElementById('custMid');
  const custRidge = document.getElementById('custRidge');
  const custAura = document.getElementById('custAura');
  const custAcc = document.getElementById('custAcc');
  const saveCreatorBtn = document.getElementById('saveCreatorBtn');
  const closeCreatorBtn = document.getElementById('closeCreatorBtn');
  const randomCreatorBtn = document.getElementById('randomCreatorBtn');
  const creatorPresets = document.getElementById('creatorPresets');
  const creatorPatternGroup = document.getElementById('creatorPatternGroup');
  const creatorHatsGrid = document.getElementById('creatorHatsGrid');
  const spectateBtn = document.getElementById('spectateBtn');
  const spectateBar = document.getElementById('spectateBar');
  const exitSpectateBtn = document.getElementById('exitSpectateBtn');
  const teamBar = document.getElementById('teamBar');
  const teamRedScore = document.getElementById('teamRedScore');
  const teamBlueScore = document.getElementById('teamBlueScore');
  const teamRedFill = document.getElementById('teamRedFill');
  const nicknameInput = document.getElementById('nicknameInput');
  const clanTagInput = document.getElementById('clanTagInput');
  const clanColorInput = document.getElementById('clanColorInput');
  const startBoostSelector = document.getElementById('startBoostSelector');
  const roomInput = document.getElementById('roomInput');
  const playBtn = document.getElementById('playBtn');
  const respawnBtn = document.getElementById('respawnBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const prevSkinBtn = document.getElementById('prevSkinBtn');
  const nextSkinBtn = document.getElementById('nextSkinBtn');
  const unlockSkinBtn = document.getElementById('unlockSkinBtn');
  const skinNameLabel = document.getElementById('skinNameLabel');
  const soundToggle = document.getElementById('soundToggle');
  const musicToggle = document.getElementById('musicToggle');
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const qualitySelector = document.getElementById('qualitySelector');
  const trackSelect = document.getElementById('trackSelect');
  const shakeToggle = document.getElementById('shakeToggle');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const resetProfileBtn = document.getElementById('resetProfileBtn');
  const openFriendsBtn = document.getElementById('openFriendsBtn');
  const friendsNotifDot = document.getElementById('friendsNotifDot');
  const friendsModal = document.getElementById('friendsModal');
  const closeFriendsBtn = document.getElementById('closeFriendsBtn');
  const friendsPlayerHeader = document.getElementById('friendsPlayerHeader');
  const myPlayerIdBadge = document.getElementById('myPlayerIdBadge');
  const copyMyIdBtn = document.getElementById('copyMyIdBtn');
  const friendsCountText = document.getElementById('friendsCountText');
  const friendsListEl = document.getElementById('friendsList');
  const addFriendInput = document.getElementById('addFriendInput');
  const addFriendBtn = document.getElementById('addFriendBtn');
  const inviteFriendModalBtn = document.getElementById('inviteFriendModalBtn');
  const friendRequestsListEl = document.getElementById('friendRequestsList');
  const onlinePlayersListEl = document.getElementById('onlinePlayersList');
  const openSkinGalleryBtn = document.getElementById('openSkinGalleryBtn');
  const skinGalleryModal = document.getElementById('skinGalleryModal');
  const skinGalleryCount = document.getElementById('skinGalleryCount');
  const skinGalleryFilters = document.getElementById('skinGalleryFilters');
  const skinGalleryGrid = document.getElementById('skinGalleryGrid');
  const randomGallerySkinBtn = document.getElementById('randomGallerySkinBtn');
  const closeSkinGalleryBtn = document.getElementById('closeSkinGalleryBtn');
  const authBtn = document.getElementById('authBtn');
  const authModal = document.getElementById('authModal');
  const authGuestPane = document.getElementById('authGuestPane');
  const authLoggedPane = document.getElementById('authLoggedPane');
  const authTabLogin = document.getElementById('authTabLogin');
  const authTabRegister = document.getElementById('authTabRegister');
  const authUserInput = document.getElementById('authUserInput');
  const authPassInput = document.getElementById('authPassInput');
  const authErrorBox = document.getElementById('authErrorBox');
  const authHintBox = document.getElementById('authHintBox');
  const authSubmitBtn = document.getElementById('authSubmitBtn');
  const authLoggedName = document.getElementById('authLoggedName');
  const authLoggedId = document.getElementById('authLoggedId');
  const authSyncNowBtn = document.getElementById('authSyncNowBtn');
  const authLogoutBtn = document.getElementById('authLogoutBtn');
  const closeAuthBtn = document.getElementById('closeAuthBtn');
  const openRoomsBtn = document.getElementById('openRoomsBtn');
  const roomsModal = document.getElementById('roomsModal');
  const roomsSummarySub = document.getElementById('roomsSummarySub');
  const roomsListEl = document.getElementById('roomsList');
  const refreshRoomsBtn = document.getElementById('refreshRoomsBtn');
  const createPrivateRoomBtn = document.getElementById('createPrivateRoomBtn');
  const closeRoomsBtn = document.getElementById('closeRoomsBtn');
  const pingWidget = document.getElementById('pingWidget');
  const pingBadge = document.getElementById('pingBadge');
  const pingBars = document.getElementById('pingBars');
  const pingValue = document.getElementById('pingValue');
  const serverPopover = document.getElementById('serverPopover');
  const serverActiveLabel = document.getElementById('serverActiveLabel');
  const serverPopMeta = document.getElementById('serverPopMeta');
  const serverOptionsList = document.getElementById('serverOptionsList');
  const serverPopFoot = document.getElementById('serverPopFoot');
  const graphicsToggle = document.getElementById('graphicsToggle');
  const modeSelector = document.getElementById('modeSelector');
  const themeSelector = document.getElementById('themeSelector');
  const modeSelect = document.getElementById('modeSelect');
  const themeSelect = document.getElementById('themeSelect');
  const loadoutToggleBtn = document.getElementById('loadoutToggleBtn');
  const loadoutDrawer = document.getElementById('loadoutDrawer');
  const loadoutSummary = document.getElementById('loadoutSummary');
  const ultSelector = document.getElementById('ultSelector');
  const ultDescBox = document.getElementById('ultDescBox');

  const lbTitle = document.getElementById('lbTitle');
  const leaderboardList = document.getElementById('leaderboardList');
  const hudScore = document.getElementById('hudScore');
  const hudLength = document.getElementById('hudLength');
  const hudTier = document.getElementById('hudTier');
  const growthBarFill = document.getElementById('growthBarFill');
  const hudRank = document.getElementById('hudRank');
  const hudKills = document.getElementById('hudKills');
  const activeEffectsEl = document.getElementById('activeEffects');

  const killedByText = document.getElementById('killedByText');
  const newRecordBanner = document.getElementById('newRecordBanner');
  const shareResultBtn = document.getElementById('shareResultBtn');
  const coinsEarnedPill = document.getElementById('coinsEarnedPill');
  const finalScore = document.getElementById('finalScore');
  const finalLength = document.getElementById('finalLength');
  const finalKills = document.getElementById('finalKills');
  const finalTime = document.getElementById('finalTime');

  // Pure Painterly 2.5D Renderer (Little Big Snake style, 240 FPS)
  const renderer3d = null;
  const use3D = false;
  if (canvas) canvas.classList.remove('hidden');

  // Audio buttons
  soundToggle.textContent = Audio.isSfxEnabled() ? '🔊' : '🔇';
  musicToggle.style.opacity = Audio.isMusicEnabled() ? '1' : '0.45';

  soundToggle.addEventListener('click', () => {
    soundToggle.textContent = Audio.toggleSfx() ? '🔊' : '🔇';
  });

  musicToggle.addEventListener('click', () => {
    musicToggle.style.opacity = Audio.toggleMusic() ? '1' : '0.45';
  });

  // Settings: Graphics Quality (Low/Medium/Ultra), Music Track & Camera Shake
  let graphicsQuality = localStorage.getItem('wormate_quality') || 'ultra';
  let shakeEnabled = localStorage.getItem('wormate_shake') !== '0';

  function applyQualitySettings() {
    R.setQuality(graphicsQuality);
    if (qualitySelector) {
      qualitySelector.querySelectorAll('.seg-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.q === graphicsQuality);
      });
    }
    resize();
  }

  if (settingsBtn && settingsModal) {
    settingsBtn.addEventListener('click', () => {
      if (trackSelect) trackSelect.value = Audio.getTrack();
      if (shakeToggle) shakeToggle.checked = shakeEnabled;
      settingsModal.classList.remove('hidden');
    });
  }
  if (closeSettingsBtn && settingsModal) {
    closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  }
  if (resetProfileBtn) {
    resetProfileBtn.addEventListener('click', () => {
      if (!confirm('Vai tiešām vēlies atiestatīt monētas, rubīnus, līmeni un rekordus uz sākumu?')) return;
      if (Prog.resetProfile) Prog.resetProfile();
      refreshProfileUI();
      if (settingsModal) settingsModal.classList.add('hidden');
      showEventBanner('🔄 Profils atiestatīts! Sāc no tīras lapas!');
    });
  }
  if (qualitySelector) {
    qualitySelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      graphicsQuality = btn.dataset.q;
      localStorage.setItem('wormate_quality', graphicsQuality);
      applyQualitySettings();
    });
  }
  if (trackSelect) {
    trackSelect.value = Audio.getTrack();
    trackSelect.addEventListener('change', () => Audio.setTrack(trackSelect.value));
  }
  if (shakeToggle) {
    shakeToggle.checked = shakeEnabled;
    shakeToggle.addEventListener('change', () => {
      shakeEnabled = shakeToggle.checked;
      localStorage.setItem('wormate_shake', shakeEnabled ? '1' : '0');
    });
  }

  // Preferences
  let selectedSkinIdx = Number(localStorage.getItem('wormate_skin_idx') || 0) % window.WORM_SKINS.length;
  let selectedMode = localStorage.getItem('wormate_mode') || 'classic';
  let selectedTheme = localStorage.getItem('wormate_theme') || 'meadow';
  let selectedUlt = localStorage.getItem('wormate_ult') || 'shockwave';
  let selectedStartBoost = 'none';
  let lastRunStats = { score: 0, length: 0, kills: 0, time: '0s' };
  nicknameInput.value = localStorage.getItem('wormate_nick') || '';
  if (clanTagInput) clanTagInput.value = localStorage.getItem('wormate_clan') || '';
  if (clanColorInput) {
    clanColorInput.value = localStorage.getItem('wormate_clan_col') || '#00f5d4';
    if (clanTagInput) clanTagInput.style.color = clanColorInput.value;
    clanColorInput.addEventListener('input', () => {
      if (clanTagInput) clanTagInput.style.color = clanColorInput.value;
      localStorage.setItem('wormate_clan_col', clanColorInput.value);
    });
  }
  const ULT_SHORT = { shockwave: '💣 Šoka vilnis', cloak: '👻 Ēnu režīms', feast: '🔥 Eksplozija' };
  const BOOST_SHORT = { none: '🧪 Bez bonusa', magnet: '🧲 Magnēts 20s', x2: '⭐ x2 20s', speed: '⚡ Turbo 20s', shield: '🛡️ Vairogs 20s' };

  function updateLoadoutSummary() {
    if (loadoutSummary) {
      loadoutSummary.textContent = `${ULT_SHORT[selectedUlt] || '💣 Šoka vilnis'}  •  ${BOOST_SHORT[selectedStartBoost] || '🧪 Bez bonusa'}`;
    }
  }

  if (loadoutToggleBtn && loadoutDrawer) {
    loadoutToggleBtn.addEventListener('click', () => {
      const opening = loadoutDrawer.classList.contains('hidden');
      loadoutDrawer.classList.toggle('hidden', !opening);
      loadoutToggleBtn.classList.toggle('open', opening);
    });
  }

  if (startBoostSelector) {
    startBoostSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.boost-chip');
      if (!btn) return;
      selectedStartBoost = btn.dataset.boost || 'none';
      startBoostSelector.querySelectorAll('.boost-chip').forEach(b => {
        b.classList.toggle('active', b.dataset.boost === selectedStartBoost);
      });
      updateLoadoutSummary();
      Audio.playEmote();
    });
  }
  roomInput.value = localStorage.getItem('wormate_room') || '';

  // Auto-join friend's room & mode from URL invite link (?room=KODS&mode=classic&addFriend=#ID)
  const urlParams = new URLSearchParams(location.search);
  const urlRoom = urlParams.get('room');
  const urlMode = urlParams.get('mode');
  const urlAddFriend = urlParams.get('addFriend');
  const urlAddName = urlParams.get('addName');
  if (urlAddFriend && /^#\d{6,10}$/.test(urlAddFriend.trim())) {
    const fId = urlAddFriend.trim();
    const myId = Prog.getProfile().playerId;
    if (fId !== myId && Prog.addFriendEntry) {
      const fName = (urlAddName || fId).trim().slice(0, 16);
      Prog.addFriendEntry({ id: fId, name: fName, level: 1 });
      setTimeout(() => showEventBanner(`👥 ${fName} (${fId}) pievienots taviem draugiem!`), 900);
    }
  }
  if (urlRoom) {
    const cleanR = urlRoom.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10);
    if (cleanR) {
      roomInput.value = cleanR;
      setTimeout(() => showEventBanner(`🔗 Drauga istaba ielādēta: ${cleanR}! Spied SPĒLĒT!`), 450);
    }
  }
  if (urlMode && ['classic', 'team', 'royale'].includes(urlMode)) {
    selectedMode = urlMode;
  }

  if (inviteRoomBtn) {
    inviteRoomBtn.addEventListener('click', () => {
      let code = roomInput.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10);
      if (!code || code === 'PUBLIC') {
        code = 'LV' + Math.floor(100 + Math.random() * 900);
        roomInput.value = code;
      }
      const inviteUrl = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}&mode=${encodeURIComponent(selectedMode)}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inviteUrl).then(() => {
          showEventBanner(`🔗 Uzaicinājuma saite istabai "${code}" nokopēta! Nosūti draugam!`);
        }).catch(() => {
          showEventBanner(`🔗 Istabas kods: ${code}`);
        });
      } else {
        showEventBanner(`🔗 Istabas kods: ${code}`);
      }
      Audio.playEmote();
    });
  }

  const ULT_DESCRIPTIONS = {
    shockwave: '💣 Šoka vilnis: atgrūž tuvākos pretiniekus un ieslēdz 5s Magnētu saldumu savākšanai.',
    cloak: '👻 Ēnu režīms: uz 4.5s kļūsti caurspīdīgs (nevari ietriekties čūskās) + Turbo ātrums.',
    feast: '🔥 Eksplozija: uz 5s ieslēdz Turbo ātrumu un priekšā izmet 12 mega kūkas & virtuļus.'
  };

  // Sync mode, theme & ultimate selector controls
  function syncSelectorUI() {
    if (modeSelector) {
      modeSelector.querySelectorAll('.seg-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === selectedMode);
      });
    }
    if (themeSelector) {
      themeSelector.querySelectorAll('.seg-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === selectedTheme);
      });
    }
    if (modeSelect) modeSelect.value = selectedMode;
    if (themeSelect) themeSelect.value = selectedTheme;
    if (ultSelector) {
      ultSelector.querySelectorAll('.seg-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.ult === selectedUlt);
      });
    }
    if (ultDescBox) {
      ultDescBox.textContent = ULT_DESCRIPTIONS[selectedUlt] || ULT_DESCRIPTIONS.shockwave;
    }
    updateLoadoutSummary();
    R.setTheme(selectedTheme);
    if (renderer3d) renderer3d.setTheme(selectedTheme);
  }
  syncSelectorUI();

  if (modeSelect) {
    modeSelect.addEventListener('change', () => {
      selectedMode = modeSelect.value;
      localStorage.setItem('wormate_mode', selectedMode);
      syncSelectorUI();
    });
  }

  if (themeSelect) {
    themeSelect.addEventListener('change', () => {
      selectedTheme = themeSelect.value;
      localStorage.setItem('wormate_theme', selectedTheme);
      syncSelectorUI();
    });
  }

  if (modeSelector) {
    modeSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      selectedMode = btn.dataset.mode;
      localStorage.setItem('wormate_mode', selectedMode);
      syncSelectorUI();
    });
  }

  if (themeSelector) {
    themeSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      selectedTheme = btn.dataset.theme;
      localStorage.setItem('wormate_theme', selectedTheme);
      syncSelectorUI();
    });
  }

  if (ultSelector) {
    ultSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      selectedUlt = btn.dataset.ult;
      localStorage.setItem('wormate_ult', selectedUlt);
      syncSelectorUI();
    });
  }

  // Side panel tabs (Clean 2-tab: Skills & Daily Missions)
  function selectSideTab(tab) {
    tabSkillsBtn.classList.toggle('active', tab === 'skills');
    tabMissionsBtn.classList.toggle('active', tab === 'missions');
    skillsPanel.classList.toggle('hidden', tab !== 'skills');
    missionsList.classList.toggle('hidden', tab !== 'missions');
  }
  tabSkillsBtn.addEventListener('click', () => selectSideTab('skills'));
  tabMissionsBtn.addEventListener('click', () => selectSideTab('missions'));

  // Workshop modal 4-tab switcher (Skins, Hats & Glasses, Ruby Trails, Kill FX)
  const tabCreatorSkinBtn = document.getElementById('tabCreatorSkinBtn');
  const tabKillFxBtn = document.getElementById('tabKillFxBtn');
  const creatorSkinPane = document.getElementById('creatorSkinPane');
  const creatorHatsPane = document.getElementById('creatorHatsPane');
  const killFxPanel = document.getElementById('killFxPanel');
  function selectWorkshopTab(tab) {
    if (tabCreatorSkinBtn) tabCreatorSkinBtn.classList.toggle('active', tab === 'skin');
    if (tabHatsBtn) tabHatsBtn.classList.toggle('active', tab === 'hats');
    if (tabTrailsBtn) tabTrailsBtn.classList.toggle('active', tab === 'trails');
    if (tabKillFxBtn) tabKillFxBtn.classList.toggle('active', tab === 'killfx');
    if (creatorSkinPane) creatorSkinPane.classList.toggle('hidden', tab !== 'skin');
    if (creatorHatsPane) creatorHatsPane.classList.toggle('hidden', tab !== 'hats');
    if (trailsPanel) trailsPanel.classList.toggle('hidden', tab !== 'trails');
    if (killFxPanel) killFxPanel.classList.toggle('hidden', tab !== 'killfx');
  }
  if (tabCreatorSkinBtn) tabCreatorSkinBtn.addEventListener('click', () => selectWorkshopTab('skin'));
  if (tabHatsBtn) tabHatsBtn.addEventListener('click', () => selectWorkshopTab('hats'));
  if (tabTrailsBtn) tabTrailsBtn.addEventListener('click', () => selectWorkshopTab('trails'));
  if (tabKillFxBtn) tabKillFxBtn.addEventListener('click', () => selectWorkshopTab('killfx'));

  // Profile, Level, Coins, Rubies, Evolution Skills, Ruby Trails & Missions UI
  function refreshProfileUI() {
    const p = Prog.getProfile();
    const lvlNumEl = document.getElementById('levelNumText');
    const lvlXpEl = document.getElementById('levelXpText');
    const lvlFillEl = document.getElementById('levelXpFill');
    const needXp = Prog.xpForNextLevel ? Prog.xpForNextLevel(p.level) : 100;
    const curXp = Math.max(0, Math.floor(p.xp || 0));
    const xpPct = Math.min(100, Math.round((curXp / Math.max(1, needXp)) * 100));
    if (lvlNumEl) lvlNumEl.textContent = p.level;
    if (lvlXpEl) lvlXpEl.textContent = `${curXp}/${needXp}`;
    if (lvlFillEl) lvlFillEl.style.width = `${xpPct}%`;
    if (leagueBadge && Prog.getLeague) {
      const lg = Prog.getLeague(p.trophies || 0);
      leagueBadge.textContent = `${lg.icon} ${lg.name} • ${p.trophies || 0} 🏆`;
    }
    coinsBadge.textContent = `🪙 ${p.coins}`;
    rubiesBadge.textContent = `💎 ${p.rubies}`;
    if (bpNotifDot && Prog.hasUnclaimedBattlePass) {
      bpNotifDot.classList.toggle('hidden', !Prog.hasUnclaimedBattlePass());
    }
    if (dailyNotifDot && Prog.canClaimDaily) {
      dailyNotifDot.classList.toggle('hidden', !Prog.canClaimDaily());
    }
    recordsStrip.textContent = `🏆 Rekords: ${p.bestScore} • 📏 ${p.bestLength} • ⚔️ ${p.bestKills}`;

    skillsPanel.innerHTML = Prog.SKILLS_META.map(sk => {
      const lvl = p.skills[sk.id] || 1;
      const cost = Prog.getSkillCost(sk.id);
      let pips = '';
      for (let i = 1; i <= Prog.MAX_SKILL_LVL; i++) {
        pips += `<span class="skill-pip ${i <= lvl ? 'filled' : ''}"></span>`;
      }
      const btnHtml = cost
        ? `<button class="skill-buy-btn" data-skill="${sk.id}" ${p.coins < cost ? 'disabled' : ''}>+${cost} 🪙</button>`
        : `<button class="skill-buy-btn" disabled>MAX</button>`;
      return `
        <div class="skill-item">
          <div class="skill-head"><span>${sk.icon} ${sk.name}</span><span>Lvl ${lvl}</span></div>
          <div class="skill-desc">${sk.desc}</div>
          <div class="skill-foot"><div class="skill-pips">${pips}</div>${btnHtml}</div>
        </div>
      `;
    }).join('');

    // Render Hats & Glasses Shop
    if (hatsPanel && Prog.HATS_META) {
      hatsPanel.innerHTML = Prog.HATS_META.map(h => {
        const unlocked = Prog.isHatUnlocked(h.id);
        const active = (p.selectedHat || 'none') === h.id;
        const currIcon = h.currency === 'rubies' ? '💎' : '🪙';
        const btnText = active ? '✓ Uzlikta' : unlocked ? 'Uzlikt' : (h.bpExclusive ? '🎖️ Pass 10' : `${h.price} ${currIcon}`);
        const canAfford = !h.bpExclusive && (h.currency === 'rubies' ? p.rubies >= h.price : p.coins >= h.price);
        const disabled = !unlocked && !canAfford;
        return `
          <div class="skill-item">
            <div class="skill-head"><span>${h.icon} ${h.name}</span></div>
            <div class="skill-foot" style="margin-top:6px">
              <span class="skill-desc" style="margin:0">${h.id === 'none' ? 'Klasisks izskats' : 'Der jebkuram skinam'}</span>
              <button class="skill-buy-btn ${active ? 'trail-btn-active' : ''}" data-hat="${h.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
            </div>
          </div>
        `;
      }).join('');
    }

    // Render Ruby Trails Shop
    trailsPanel.innerHTML = Prog.TRAILS_META.map(tr => {
      const unlocked = Prog.isTrailUnlocked(tr.id);
      const active = p.selectedTrail === tr.id;
      const dots = tr.colors.map(c => `<span class="trail-dot" style="background:${c}"></span>`).join('');
      const btnText = active ? '✓ Aktīva' : unlocked ? 'Izvēlēties' : `${tr.price} 💎`;
      const disabled = !unlocked && p.rubies < tr.price;
      return `
        <div class="skill-item">
          <div class="skill-head"><span>${tr.icon} ${tr.name}</span></div>
          <div class="skill-foot" style="margin-top:6px">
            <div class="trail-dots">${dots}</div>
            <button class="skill-buy-btn ${active ? 'trail-btn-active' : ''}" data-trail="${tr.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
          </div>
        </div>
      `;
    }).join('');

    if (killFxPanel && Prog.KILL_FX_META) {
      killFxPanel.innerHTML = Prog.KILL_FX_META.map(fx => {
        const unlocked = Prog.isKillFxUnlocked(fx.id);
        const active = (p.selectedKillFx || 'default') === fx.id;
        const currIcon = fx.currency === 'rubies' ? '💎' : '🪙';
        const btnText = active ? '✓ Aktīvs' : unlocked ? 'Izvēlēties' : `${fx.price} ${currIcon}`;
        const canAfford = fx.currency === 'rubies' ? (p.rubies >= fx.price) : (p.coins >= fx.price);
        const disabled = !unlocked && !canAfford;
        return `
          <div class="skill-item">
            <div class="skill-head"><span>${fx.icon} ${fx.name}</span></div>
            <div class="skill-desc">${fx.desc}</div>
            <div class="skill-foot" style="margin-top:6px">
              <span style="font-size:11px;color:#94a3b8;font-weight:700">Nāves animācija</span>
              <button class="skill-buy-btn ${active ? 'trail-btn-active' : ''}" data-killfx="${fx.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
            </div>
          </div>
        `;
      }).join('');
    }

    const missionsHtml = p.missions.map(m => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      return `
        <div class="mission-item ${m.claimed ? 'done' : ''}">
          <div class="mission-top">
            <span>${m.claimed ? '✅ ' : ''}${m.label}</span>
            <span class="mission-reward">+${m.reward} 🪙</span>
          </div>
          <div class="mission-bar-bg">
            <div class="mission-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');

    const achHtml = `<div class="ach-heading">🏆 Sasniegumi</div>` + Prog.ACHIEVEMENTS_META.map(a => {
      const done = p.achievements.includes(a.id);
      return `
        <div class="mission-item ${done ? 'done' : ''}">
          <div class="mission-top">
            <span>${done ? '✅' : a.icon} ${a.name}</span>
            <span class="mission-reward">+${a.rewardRubies} 💎</span>
          </div>
          <div class="skill-desc" style="margin:2px 0 0">${a.desc}</div>
        </div>
      `;
    }).join('');

    missionsList.innerHTML = missionsHtml + achHtml;

    if (spinWheelBtn) {
      spinWheelBtn.textContent = Prog.canFreeSpin() ? 'GRIEZT BEZ MAKSAS!' : 'GRIEZT PAR 40 🪙';
    }

    updateSkinLabel();
  }

  function checkAchievement(id) {
    const unlocked = Prog.unlockAchievement(id);
    if (unlocked) {
      Audio.playGoldenCake();
      showEventBanner(`🏆 Sasniegums: ${unlocked.icon} ${unlocked.name}! (+${unlocked.rewardRubies} 💎)`);
      refreshProfileUI();
    }
  }

  // Lucky Spin Wheel UI & Animation
  let wheelAngle = 0;
  let wheelSpinning = false;

  function drawWheel(rot) {
    if (!wheelCtx) return;
    const prizes = Prog.WHEEL_PRIZES;
    const n = prizes.length;
    const cx = wheelCanvas.width / 2;
    const cy = wheelCanvas.height / 2;
    const r = cx - 4;
    const arc = (Math.PI * 2) / n;

    wheelCtx.clearRect(0, 0, wheelCanvas.width, wheelCanvas.height);
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * arc;
      const a1 = a0 + arc;
      wheelCtx.beginPath();
      wheelCtx.moveTo(cx, cy);
      wheelCtx.arc(cx, cy, r, a0, a1);
      wheelCtx.closePath();
      wheelCtx.fillStyle = prizes[i].color;
      wheelCtx.fill();
      wheelCtx.lineWidth = 2;
      wheelCtx.strokeStyle = '#181c22';
      wheelCtx.stroke();

      wheelCtx.save();
      wheelCtx.translate(cx, cy);
      wheelCtx.rotate(a0 + arc / 2);
      wheelCtx.fillStyle = '#ffffff';
      wheelCtx.font = '700 13px Fredoka, sans-serif';
      wheelCtx.textAlign = 'right';
      wheelCtx.textBaseline = 'middle';
      wheelCtx.fillText(prizes[i].label, r - 12, 0);
      wheelCtx.restore();
    }
    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, 18, 0, Math.PI * 2);
    wheelCtx.fillStyle = '#181c22';
    wheelCtx.fill();
    wheelCtx.strokeStyle = '#ffdf70';
    wheelCtx.lineWidth = 3;
    wheelCtx.stroke();
  }
  drawWheel(0);

  if (openWheelBtn) {
    openWheelBtn.addEventListener('click', () => {
      wheelResultText.textContent = '';
      refreshProfileUI();
      wheelModal.classList.remove('hidden');
      drawWheel(wheelAngle);
    });
  }
  if (closeWheelBtn) {
    closeWheelBtn.addEventListener('click', () => { if (!wheelSpinning) wheelModal.classList.add('hidden'); });
  }
  if (spinWheelBtn) {
    spinWheelBtn.addEventListener('click', () => {
      if (wheelSpinning) return;
      Audio.unlock();
      const res = Prog.spinWheel();
      if (!res.ok) {
        wheelResultText.textContent = `Nepietiek monētu! Vajag ${res.need} 🪙`;
        return;
      }
      wheelSpinning = true;
      wheelResultText.textContent = 'Griežas...';
      const n = Prog.WHEEL_PRIZES.length;
      const arc = (Math.PI * 2) / n;
      // Top pointer is at -PI/2; align winning slice center to -PI/2
      const targetSliceCenter = res.idx * arc + arc / 2;
      const targetAngle = (Math.PI * 2 * 5) + (-Math.PI / 2 - targetSliceCenter);
      const startAngle = wheelAngle % (Math.PI * 2);
      const startT = performance.now();
      const duration = 2600;

      const anim = (now) => {
        const t = Math.min(1, (now - startT) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        wheelAngle = startAngle + (targetAngle - startAngle) * ease;
        drawWheel(wheelAngle);
        if (t < 1) {
          requestAnimationFrame(anim);
        } else {
          wheelSpinning = false;
          Audio.playGoldenCake();
          wheelResultText.textContent = `🎉 Laimēji: ${res.prize.label}!`;
          refreshProfileUI();
        }
      };
      requestAnimationFrame(anim);
    });
  }

  // Pro Custom Snake Creator Modal (Presets, Patterns, All Glasses/Hats & Random Generator!)
  let creatorPattern = 'solid';
  let creatorHat = 'none';

  const CREATOR_PRESETS = {
    cyber:  { edge: '#0b1026', mid: '#3a0ca3', ridge: '#00f5d4', aura: '#ff007f', acc: 'cyber',  pat: 'striped', hat: 'laser' },
    magma:  { edge: '#3b0800', mid: '#d00000', ridge: '#ffba08', aura: '#ff5400', acc: 'magma',  pat: 'pulse',   hat: 'shades' },
    frost:  { edge: '#031d44', mid: '#0077b6', ridge: '#caf0f8', aura: '#00f5d4', acc: 'dragon', pat: 'solid',   hat: 'aviator' },
    royal:  { edge: '#2b1a00', mid: '#b8860b', ridge: '#fff275', aura: '#ffbe0b', acc: 'latvia', pat: 'striped', hat: 'shades' },
    toxic:  { edge: '#081c15', mid: '#2d6a4f', ridge: '#70ff4d', aura: '#52b788', acc: 'dragon', pat: 'pulse',   hat: 'pixel' },
    candy:  { edge: '#4a0d36', mid: '#ff4d94', ridge: '#72efdd', aura: '#ffbe0b', acc: 'unicorn',pat: 'rainbow', hat: 'heart' }
  };

  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
  }

  function syncCreatorPatternUI() {
    if (!creatorPatternGroup) return;
    creatorPatternGroup.querySelectorAll('.seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.pat === creatorPattern);
    });
  }

  function renderCreatorHatsGrid() {
    if (!creatorHatsGrid || !Prog.HATS_META) return;
    creatorHatsGrid.innerHTML = Prog.HATS_META.map(h => {
      const unlocked = Prog.isHatUnlocked(h.id);
      const active = creatorHat === h.id;
      const priceStr = unlocked ? (active ? '✓' : 'Brīvs') : `${h.price}${h.currency === 'rubies' ? '💎' : '🪙'}`;
      return `
        <button class="hat-tile-btn ${active ? 'active' : ''}" data-hat="${h.id}" title="${h.name}">
          <span class="hat-ic">${h.icon}</span>
          <span>${h.name}</span>
          <span class="hat-price">${priceStr}</span>
        </button>
      `;
    }).join('');
  }

  if (creatorPatternGroup) {
    creatorPatternGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      creatorPattern = btn.dataset.pat;
      syncCreatorPatternUI();
    });
  }

  if (creatorPresets) {
    creatorPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-chip');
      if (!btn) return;
      const pr = CREATOR_PRESETS[btn.dataset.preset];
      if (!pr) return;
      custEdge.value = pr.edge;
      custMid.value = pr.mid;
      custRidge.value = pr.ridge;
      custAura.value = pr.aura;
      custAcc.value = pr.acc;
      creatorPattern = pr.pat;
      creatorHat = pr.hat;
      syncCreatorPatternUI();
      renderCreatorHatsGrid();
      Audio.playEmote();
    });
  }

  if (creatorHatsGrid) {
    creatorHatsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.hat-tile-btn');
      if (!btn) return;
      creatorHat = btn.dataset.hat;
      renderCreatorHatsGrid();
      Audio.playEmote();
    });
  }

  if (randomCreatorBtn) {
    randomCreatorBtn.addEventListener('click', () => {
      const baseH = Math.floor(Math.random() * 360);
      const compH = (baseH + 120 + Math.floor(Math.random() * 120)) % 360;
      const auraH = (baseH + 60 + Math.floor(Math.random() * 180)) % 360;
      custEdge.value = hslToHex(baseH, 68, 16);
      custMid.value = hslToHex(baseH, 82, 46);
      custRidge.value = hslToHex(compH, 92, 62);
      custAura.value = hslToHex(auraH, 95, 56);
      const accs = ['dragon', 'magma', 'cyber', 'unicorn', 'galaxy', 'bee', 'latvia', 'none'];
      custAcc.value = accs[Math.floor(Math.random() * accs.length)];
      const pats = ['solid', 'striped', 'rainbow', 'pulse'];
      creatorPattern = pats[Math.floor(Math.random() * pats.length)];
      const unlockedHats = Prog.HATS_META.filter(h => Prog.isHatUnlocked(h.id));
      const pickHat = unlockedHats[Math.floor(Math.random() * unlockedHats.length)];
      creatorHat = pickHat ? pickHat.id : 'shades';
      syncCreatorPatternUI();
      renderCreatorHatsGrid();
      Audio.playPowerup();
    });
  }

  if (openCreatorBtn) {
    openCreatorBtn.addEventListener('click', () => {
      const p = Prog.getProfile();
      const c = p.customSkin;
      custEdge.value = c.edge;
      custMid.value = c.mid;
      custRidge.value = c.ridge;
      custAura.value = c.aura;
      custAcc.value = c.accessory;
      creatorPattern = c.pattern || 'solid';
      creatorHat = p.selectedHat || 'none';
      syncCreatorPatternUI();
      renderCreatorHatsGrid();
      selectWorkshopTab('skin');
      creatorModal.classList.remove('hidden');
    });
  }
  if (closeCreatorBtn) {
    closeCreatorBtn.addEventListener('click', () => creatorModal.classList.add('hidden'));
  }
  if (saveCreatorBtn) {
    saveCreatorBtn.addEventListener('click', () => {
      Prog.saveCustomSkin({
        edge: custEdge.value,
        mid: custMid.value,
        ridge: custRidge.value,
        aura: custAura.value,
        accessory: custAcc.value,
        pattern: creatorPattern
      });
      if (creatorHat) {
        const hRes = Prog.buyOrSelectHat(creatorHat);
        if (!hRes.ok) {
          showEventBanner(`🔒 Šī cepure maksā ${hRes.need} ${hRes.currency === 'rubies' ? '💎' : '🪙'} — skins saglabāts!`);
        }
      }
      selectedSkinIdx = 0; // 'custom' skin
      updateSkinLabel();
      refreshProfileUI();
      Audio.playLevelUp();
      creatorModal.classList.add('hidden');
      showEventBanner('🎨 Tavs Pro čūskas dizains saglabāts!');
    });
  }

  if (hatsPanel) {
    hatsPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('.skill-buy-btn');
      if (!btn || btn.disabled) return;
      const res = Prog.buyOrSelectHat(btn.dataset.hat);
      if (res.ok) {
        if (res.bought) {
          Audio.playGoldenCake();
          showEventBanner(`🎩 Nopirkts aksesuārs: ${res.hat.icon} ${res.hat.name}!`);
        } else {
          Audio.playEmote();
        }
        refreshProfileUI();
      }
    });
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}m ${r}s` : `${r}s`;
  }

  function openProfileModal() {
    if (!profileModal) return;
    const p = Prog.getProfile();
    const lgInfo = Prog.getLeagueInfo ? Prog.getLeagueInfo() : { current: Prog.getLeague(), next: null, trophies: p.trophies || 0, pct: 100 };
    const games = p.gamesPlayed || 0;
    const avgScore = games > 0 ? Math.round((p.totalScore || 0) / games) : 0;

    if (profileLeagueBox) {
      const nextText = lgInfo.next
        ? `Līdz ${lgInfo.next.icon} ${lgInfo.next.name}: vēl ${Math.max(0, lgInfo.next.min - lgInfo.trophies)} 🏆`
        : '👑 Augstākā līga sasniegta!';
      profileLeagueBox.innerHTML = `
        <div class="profile-league-head">
          <span>${lgInfo.current.icon} ${lgInfo.current.name} Līga • ⭐ Lvl ${p.level}</span>
          <span>${lgInfo.trophies} 🏆</span>
        </div>
        <div class="mission-bar-bg"><div class="mission-bar-fill" style="width:${lgInfo.pct}%"></div></div>
        <div class="profile-league-sub">${nextText} • XP: ${p.xp} / ${Prog.xpForNextLevel(p.level)}</div>
      `;
    }

    if (profileStatsGrid) {
      const stats = [
        ['🎮 Spēles', games],
        ['🏆 Rekords', p.bestScore || 0],
        ['📈 Vidēji', avgScore],
        ['🍬 Kopā punkti', p.totalScore || 0],
        ['⚔️ Kopā eliminēti', p.totalKills || 0],
        ['⏱️ Ilgākā spēle', formatDuration(p.bestSurvivalSec || 0)]
      ];
      profileStatsGrid.innerHTML = stats.map(([label, val]) => `
        <div class="stat-box">
          <div class="stat-label">${label}</div>
          <div class="stat-val" style="font-size:19px">${val}</div>
        </div>
      `).join('');
    }

    if (profileAchList) {
      const unlockedCount = (p.achievements || []).length;
      profileAchList.innerHTML = `<div class="ach-heading" style="margin-top:0">🏆 Sasniegumi (${unlockedCount}/${Prog.ACHIEVEMENTS_META.length})</div>` + Prog.ACHIEVEMENTS_META.map(a => {
        const done = (p.achievements || []).includes(a.id);
        return `
          <div class="mission-item ${done ? 'done' : ''}">
            <div class="mission-top">
              <span>${done ? '✅' : a.icon} ${a.name}</span>
              <span class="mission-reward">+${a.rewardRubies} 💎</span>
            </div>
            <div class="skill-desc" style="margin:2px 0 0">${a.desc}</div>
          </div>
        `;
      }).join('');
    }

    profileModal.classList.remove('hidden');
  }

  if (openProfileBtn) openProfileBtn.addEventListener('click', openProfileModal);
  if (leagueBadge) leagueBadge.addEventListener('click', openProfileModal);
  if (levelBadge) levelBadge.addEventListener('click', openProfileModal);
  if (closeProfileBtn) closeProfileBtn.addEventListener('click', () => profileModal.classList.add('hidden'));

  // 10-Tier Battle Pass Modal
  function renderBattlePassModal() {
    if (!battlePassModal || !Prog.BATTLE_PASS_TIERS) return;
    const p = Prog.getProfile();
    const xp = p.bpXp || 0;
    const maxXp = Prog.BATTLE_PASS_TIERS[Prog.BATTLE_PASS_TIERS.length - 1].xpReq;
    const pct = Math.min(100, Math.round((xp / maxXp) * 100));
    if (bpProgressHeader) {
      bpProgressHeader.innerHTML = `
        <div class="profile-league-head">
          <span>🎖️ Sezonas XP Progress</span>
          <span>${xp} / ${maxXp} XP</span>
        </div>
        <div class="mission-bar-bg"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
      `;
    }
    if (bpTiersList) {
      bpTiersList.innerHTML = Prog.BATTLE_PASS_TIERS.map(t => {
        const claimed = (p.bpClaimed || []).includes(t.tier);
        const unlocked = xp >= t.xpReq;
        const cls = `${t.tier === 10 ? 'legendary' : ''} ${claimed ? 'claimed' : unlocked ? 'unlocked' : ''}`;
        const btnHtml = claimed
          ? `<button class="skill-buy-btn trail-btn-active" disabled>✓ Saņemts</button>`
          : unlocked
          ? `<button class="skill-buy-btn" data-bp-tier="${t.tier}">SAŅEMT!</button>`
          : `<button class="skill-buy-btn" disabled>🔒 ${t.xpReq} XP</button>`;
        return `
          <div class="bp-tier-row ${cls}">
            <div class="bp-tier-left">
              <div class="bp-tier-num">${t.tier}</div>
              <div>
                <div class="bp-tier-title">${t.icon} ${t.label}</div>
                <div class="bp-tier-xp">Nepieciešams: ${t.xpReq} XP</div>
              </div>
            </div>
            ${btnHtml}
          </div>
        `;
      }).join('');
    }
  }

  if (openBattlePassBtn) {
    openBattlePassBtn.addEventListener('click', () => {
      renderBattlePassModal();
      battlePassModal.classList.remove('hidden');
    });
  }
  if (closeBattlePassBtn) {
    closeBattlePassBtn.addEventListener('click', () => battlePassModal.classList.add('hidden'));
  }
  if (bpTiersList) {
    bpTiersList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bp-tier]');
      if (!btn || btn.disabled) return;
      const res = Prog.claimBattlePassTier(Number(btn.dataset.bpTier));
      if (res.ok) {
        Audio.playGoldenCake();
        showEventBanner(`🎖️ Battle Pass ${res.tier.tier}. līmenis: ${res.tier.label}!`);
        refreshProfileUI();
        renderBattlePassModal();
      }
    });
  }

  // 7-Day Daily Login Streak Modal
  function renderDailyModal() {
    if (!dailyModal || !Prog.DAILY_REWARDS) return;
    const p = Prog.getProfile();
    const canClaim = Prog.canClaimDaily();
    const streak = p.dailyStreak || 0;
    const nextDay = (streak % Prog.DAILY_REWARDS.length) + 1;
    if (dailyStreakSub) {
      dailyStreakSub.textContent = canClaim
        ? `Šodienas balva (Diena ${nextDay}/7) ir gatava saņemšanai!`
        : `Šodienas balva jau saņemta! Atgriezies rīt (Sērija: ${streak} dienas).`;
    }
    if (dailyCalendarGrid) {
      dailyCalendarGrid.innerHTML = Prog.DAILY_REWARDS.map(r => {
        const isClaimed = canClaim ? (r.day < nextDay) : (r.day <= streak);
        const isToday = canClaim && r.day === nextDay;
        const cls = `${r.day === 7 ? 'day-7' : ''} ${isClaimed ? 'claimed' : ''} ${isToday ? 'today' : ''}`;
        return `
          <div class="daily-card ${cls}">
            <div class="daily-day-label">${r.day}. diena</div>
            <div class="daily-icon">${isClaimed ? '✅' : r.icon}</div>
            <div>${r.label}</div>
          </div>
        `;
      }).join('');
    }
    if (claimDailyBtn) {
      claimDailyBtn.disabled = !canClaim;
      claimDailyBtn.style.opacity = canClaim ? '1' : '0.5';
      claimDailyBtn.textContent = canClaim ? `SAŅEMT ${nextDay}. DIENAS BALVU!` : '✓ ŠODIEN JAU SAŅEMTS';
    }
  }

  if (openDailyBtn) {
    openDailyBtn.addEventListener('click', () => {
      renderDailyModal();
      dailyModal.classList.remove('hidden');
    });
  }
  if (closeDailyBtn) {
    closeDailyBtn.addEventListener('click', () => dailyModal.classList.add('hidden'));
  }
  // All-Time Hall of Fame Top-10 (Server-synced + Local fallback)
  let serverHofList = null;
  function getLocalHof() {
    try { return JSON.parse(localStorage.getItem('wormate_local_hof') || '[]'); } catch { return []; }
  }
  function recordLocalHof(entry) {
    if (!entry || entry.score < 50) return;
    const list = getLocalHof();
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    try { localStorage.setItem('wormate_local_hof', JSON.stringify(list.slice(0, 10))); } catch {}
  }
  function renderHofModal() {
    if (!hofList) return;
    const list = (serverHofList && serverHofList.length > 0) ? serverHofList : getLocalHof();
    if (hofSub) {
      hofSub.textContent = serverHofList
        ? '🏆 Visu laiku labākie spēlētāji šajā serverī!'
        : '🏆 Tavi visu laiku labākie rezultāti!';
    }
    if (!list || list.length === 0) {
      hofList.innerHTML = `<div class="bp-tier-row"><div class="bp-tier-title" style="color:#a8b5a0">Vēl nav neviena rekorda — uzspēlē pirmo spēli!</div></div>`;
      return;
    }
    hofList.innerHTML = list.map((row, idx) => {
      const rank = idx + 1;
      const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;
      const clanHtml = row.ct ? `<span class="lb-clan" style="color:${escapeHtml(row.cc || '#00f5d4')}">[${escapeHtml(row.ct)}]</span>` : '';
      return `
        <div class="bp-tier-row ${rank === 1 ? 'legendary' : rank <= 3 ? 'unlocked' : ''}">
          <div class="bp-tier-left">
            <div class="bp-tier-num">${medal}</div>
            <div>
              <div class="bp-tier-title">${clanHtml}${escapeHtml(row.name)}</div>
              <div class="bp-tier-xp">⚔️ ${row.kills || 0} eliminēti • ${escapeHtml(row.date || '')}</div>
            </div>
          </div>
          <div class="lb-score" style="font-size:16px">${row.score}</div>
        </div>
      `;
    }).join('');
  }
  if (openHofBtn) {
    openHofBtn.addEventListener('click', () => {
      renderHofModal();
      if (hofModal) hofModal.classList.remove('hidden');
    });
  }
  if (closeHofBtn && hofModal) {
    closeHofBtn.addEventListener('click', () => hofModal.classList.add('hidden'));
  }

  // Server Ping & Region Indicator (Real WebSocket RTT — Single Frankfurt Server)
  let currentPingMs = null;
  let pingSamples = [];
  let serverRegionName = 'eu_Frankfurt';
  let serverOnlineCount = 0;
  let pingIntervalId = null;

  function getPingClass(ms) {
    if (ms === null || ms === undefined) return 'sig-4';
    if (ms < 50) return 'sig-4';
    if (ms < 95) return 'sig-3';
    if (ms < 155) return 'sig-2';
    return 'sig-1';
  }

  function getPingColor(ms) {
    if (ms === null || ms === undefined) return '#a8b5a0';
    if (ms < 50) return '#4ade80';
    if (ms < 95) return '#facc15';
    if (ms < 155) return '#fb923c';
    return '#f87171';
  }

  function updatePingUI() {
    if (!pingValue || !pingBars) return;
    if (localEngine) {
      pingBars.className = 'sig-bars sig-4';
      pingValue.textContent = '0ms';
      pingValue.style.color = '#4ade80';
    } else if (currentPingMs !== null) {
      pingBars.className = `sig-bars ${getPingClass(currentPingMs)}`;
      pingValue.textContent = `${currentPingMs}ms`;
      pingValue.style.color = getPingColor(currentPingMs);
    } else {
      pingBars.className = 'sig-bars sig-2';
      pingValue.textContent = '-- ms';
      pingValue.style.color = '#a8b5a0';
    }
    if (serverPopover && !serverPopover.classList.contains('hidden')) {
      renderServerPopover();
    }
  }

  function renderServerPopover() {
    if (!serverOptionsList) return;
    const avgPing = pingSamples.length > 0
      ? Math.round(pingSamples.reduce((a, b) => a + b, 0) / pingSamples.length)
      : currentPingMs;
    const label = localEngine ? 'Lokāli' : (serverRegionName || 'eu_Frankfurt');
    if (serverActiveLabel) serverActiveLabel.textContent = label;
    if (serverPopMeta) {
      if (localEngine) {
        serverPopMeta.textContent = '0ms';
        serverPopMeta.style.color = '#4ade80';
      } else if (currentPingMs !== null) {
        serverPopMeta.textContent = `${currentPingMs}ms`;
        serverPopMeta.style.color = getPingColor(currentPingMs);
      } else {
        serverPopMeta.textContent = '-- ms';
        serverPopMeta.style.color = '#a8b5a0';
      }
    }

    const baseMs = localEngine ? 0 : currentPingMs;
    const sigCls = getPingClass(baseMs);
    const msText = baseMs !== null ? `${baseMs}ms` : '--';
    const msCol = getPingColor(baseMs);

    serverOptionsList.innerHTML = `
      <button class="server-opt active" type="button" data-refresh-ping="1">
        <span>• ${escapeHtml(label)}</span>
        <span class="server-opt-right"><span class="sig-bars ${sigCls}"><i></i><i></i><i></i><i></i></span><span style="color:${msCol}">${msText}</span></span>
      </button>
    `;

    if (serverPopFoot) {
      if (localEngine) {
        serverPopFoot.textContent = 'Lokālais režīms (bez servera) • 0ms aizture';
      } else {
        const hostTxt = location.host || 'localhost';
        serverPopFoot.textContent = `Serveris: ${hostTxt} • Vid. pings: ${avgPing !== null ? avgPing + 'ms' : '--'} • Tiešsaistē: ${serverOnlineCount}`;
      }
    }
  }

  function sendPing() {
    if (localEngine || !ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify({ type: 'ping', t: performance.now() }));
  }

  function startPingLoop() {
    if (pingIntervalId) clearInterval(pingIntervalId);
    sendPing();
    pingIntervalId = setInterval(sendPing, 2000);
  }

  if (pingBadge && serverPopover) {
    pingBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      const opening = serverPopover.classList.contains('hidden');
      serverPopover.classList.toggle('hidden', !opening);
      if (opening) {
        sendPing();
        renderServerPopover();
      }
    });
    document.addEventListener('click', (e) => {
      if (pingWidget && !pingWidget.contains(e.target)) {
        serverPopover.classList.add('hidden');
      }
    });
  }

  if (serverOptionsList) {
    serverOptionsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-refresh-ping]');
      if (!btn) return;
      sendPing();
      renderServerPopover();
    });
  }

  // User Accounts & Automatic Cloud Save
  const AUTH_TOKEN_KEY = 'wormate_auth_token';
  let authToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
  let authUser = null;
  let authMode = 'login';

  function updateAuthUI() {
    if (authBtn) {
      if (authUser) {
        authBtn.textContent = `☁️ ${authUser.username}`;
        authBtn.classList.add('logged-in');
      } else {
        authBtn.textContent = '👤 Ienākt';
        authBtn.classList.remove('logged-in');
      }
    }
    if (authGuestPane && authLoggedPane) {
      authGuestPane.classList.toggle('hidden', Boolean(authUser));
      authLoggedPane.classList.toggle('hidden', !authUser);
    }
    if (authUser) {
      if (authLoggedName) authLoggedName.textContent = authUser.username;
      if (authLoggedId) authLoggedId.textContent = authUser.playerId || Prog.getProfile().playerId;
    }
  }

  function setAuthMode(mode) {
    authMode = mode === 'register' ? 'register' : 'login';
    if (authTabLogin) authTabLogin.classList.toggle('active', authMode === 'login');
    if (authTabRegister) authTabRegister.classList.toggle('active', authMode === 'register');
    if (authSubmitBtn) authSubmitBtn.textContent = authMode === 'register' ? 'IZVEIDOT KONTU' : 'IENĀKT';
    if (authHintBox) {
      authHintBox.textContent = authMode === 'register'
        ? 'Reģistrējoties tavs pašreizējais progress automātiski saglabāsies kontā!'
        : 'Ienāc ar savu kontu, lai ielādētu saglabātās monētas, skinus un draugus.';
    }
    if (authErrorBox) authErrorBox.classList.add('hidden');
  }

  async function syncProfileToCloud(prof, showToast = false) {
    if (!authToken || location.protocol === 'file:') return false;
    try {
      const resp = await fetch('/api/auth/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ profile: prof || Prog.getProfile() })
      });
      if (resp.ok) {
        if (showToast) showEventBanner('☁️ Profils veiksmīgi saglabāts mākonī!');
        return true;
      }
    } catch {}
    return false;
  }

  if (Prog.setCloudSyncHandler) {
    Prog.setCloudSyncHandler((prof) => {
      if (authToken && authUser) syncProfileToCloud(prof, false);
    });
  }

  async function restoreAuthSession() {
    if (!authToken || location.protocol === 'file:') {
      updateAuthUI();
      return;
    }
    try {
      const resp = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (!resp.ok) {
        authToken = '';
        authUser = null;
        localStorage.removeItem(AUTH_TOKEN_KEY);
        updateAuthUI();
        return;
      }
      const data = await resp.json();
      if (data.ok && data.user) {
        authUser = data.user;
        if (data.profile && Prog.applyCloudProfile) {
          Prog.applyCloudProfile(data.profile);
          refreshProfileUI();
        }
        if (nicknameInput && !nicknameInput.value.trim()) {
          nicknameInput.value = authUser.username;
        }
        updateAuthUI();
        sendIdentify();
      }
    } catch {
      updateAuthUI();
    }
  }

  async function submitAuthForm() {
    if (!authUserInput || !authPassInput) return;
    const username = authUserInput.value.trim();
    const password = authPassInput.value;
    if (authErrorBox) authErrorBox.classList.add('hidden');
    if (authSubmitBtn) authSubmitBtn.disabled = true;

    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body = authMode === 'register'
        ? { username, password, profile: Prog.getProfile() }
        : { username, password };
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await resp.json().catch(() => ({ ok: false, error: 'Servera kļūda!' }));
      if (!resp.ok || !data.ok) {
        if (authErrorBox) {
          authErrorBox.textContent = data.error || 'Neizdevās pieslēgties!';
          authErrorBox.classList.remove('hidden');
        }
      } else {
        authToken = data.token;
        authUser = data.user;
        localStorage.setItem(AUTH_TOKEN_KEY, authToken);
        if (data.profile && Prog.applyCloudProfile) {
          Prog.applyCloudProfile(data.profile);
        }
        if (nicknameInput) {
          nicknameInput.value = authUser.username;
          localStorage.setItem('wormate_nick', authUser.username);
        }
        refreshProfileUI();
        updateAuthUI();
        sendIdentify();
        Audio.playLevelUp();
        if (authModal) authModal.classList.add('hidden');
        authPassInput.value = '';
        showEventBanner(authMode === 'register'
          ? `✨ Konts "${authUser.username}" izveidots un saglabāts mākonī!`
          : `☁️ Laipni atpakaļ, ${authUser.username}! Progress ielādēts!`);
      }
    } catch {
      if (authErrorBox) {
        authErrorBox.textContent = 'Nevar sasniegt serveri (konti darbojas tiešsaistes serverī)!';
        authErrorBox.classList.remove('hidden');
      }
    } finally {
      if (authSubmitBtn) authSubmitBtn.disabled = false;
    }
  }

  if (authBtn && authModal) {
    authBtn.addEventListener('click', () => {
      updateAuthUI();
      if (authErrorBox) authErrorBox.classList.add('hidden');
      authModal.classList.remove('hidden');
    });
  }
  if (closeAuthBtn && authModal) {
    closeAuthBtn.addEventListener('click', () => authModal.classList.add('hidden'));
  }
  if (authTabLogin) authTabLogin.addEventListener('click', () => setAuthMode('login'));
  if (authTabRegister) authTabRegister.addEventListener('click', () => setAuthMode('register'));
  if (authSubmitBtn) authSubmitBtn.addEventListener('click', submitAuthForm);
  if (authPassInput) {
    authPassInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitAuthForm();
    });
  }
  if (authSyncNowBtn) {
    authSyncNowBtn.addEventListener('click', () => syncProfileToCloud(Prog.getProfile(), true));
  }
  if (authLogoutBtn) {
    authLogoutBtn.addEventListener('click', () => {
      authToken = '';
      authUser = null;
      localStorage.removeItem(AUTH_TOKEN_KEY);
      updateAuthUI();
      if (authModal) authModal.classList.add('hidden');
      showEventBanner('🚪 Tu izgāji no konta (viesa režīms).');
    });
  }
  setAuthMode('login');
  restoreAuthSession();

  // Live Active Rooms Browser
  const MODE_LABELS_LV = { classic: '🍬 Klasiskais', team: '⚔️ Komandas', royale: '🔥 Royale' };

  async function loadLiveRooms() {
    if (!roomsListEl) return;
    if (localEngine || location.protocol === 'file:') {
      if (roomsSummarySub) roomsSummarySub.textContent = 'Lokālais režīms (bez tiešsaistes servera)';
      roomsListEl.innerHTML = `<div class="friends-empty">Lokālajā režīmā ir tikai tava arēna.<br>Savienojies ar tiešsaistes serveri, lai redzētu publiskās istabas!</div>`;
      return;
    }
    roomsListEl.innerHTML = `<div class="friends-empty">Ielādē aktīvās istabas...</div>`;
    try {
      const resp = await fetch('/api/rooms');
      const data = await resp.json();
      if (!data || !data.ok || !Array.isArray(data.rooms)) throw new Error('bad');
      if (roomsSummarySub) {
        roomsSummarySub.textContent = `Kopā serverī tiešsaistē: ${data.totalOnline || 0} • Aktīvas istabas: ${data.rooms.length}`;
      }
      if (data.rooms.length === 0) {
        roomsListEl.innerHTML = `<div class="friends-empty">Pašlaik nav aktīvu istabu.</div>`;
        return;
      }
      roomsListEl.innerHTML = data.rooms.map(rm => {
        const modeLabel = MODE_LABELS_LV[rm.mode] || rm.mode;
        const playersTxt = rm.players > 0
          ? `<span class="room-players-live">🟢 ${rm.players} ${rm.players === 1 ? 'spēlētājs' : 'spēlētāji'}</span>`
          : `⚪ 0 spēlētāji (tikai boti)`;
        const leaderTxt = rm.leaderName ? ` • 👑 ${escapeHtml(rm.leaderName)} (${rm.leaderScore})` : '';
        return `
          <div class="room-browser-row ${rm.players > 0 ? 'has-players' : ''}">
            <div>
              <div class="room-browser-code">
                <span>${escapeHtml(rm.code)}</span>
                <span class="room-mode-chip">${modeLabel}</span>
              </div>
              <div class="room-browser-meta">${playersTxt}${leaderTxt}</div>
            </div>
            <button class="friend-action-btn join" type="button" data-browser-room="${escapeHtml(rm.code)}" data-browser-mode="${escapeHtml(rm.mode)}">🎮 Pievienoties</button>
          </div>
        `;
      }).join('');
    } catch {
      roomsListEl.innerHTML = `<div class="friends-empty">Neizdevās ielādēt istabu sarakstu.</div>`;
    }
  }

  function openRoomsBrowser() {
    if (!roomsModal) return;
    roomsModal.classList.remove('hidden');
    loadLiveRooms();
  }

  if (openRoomsBtn) openRoomsBtn.addEventListener('click', openRoomsBrowser);
  if (modeBadge) modeBadge.addEventListener('click', openRoomsBrowser);
  if (refreshRoomsBtn) refreshRoomsBtn.addEventListener('click', loadLiveRooms);
  if (closeRoomsBtn && roomsModal) closeRoomsBtn.addEventListener('click', () => roomsModal.classList.add('hidden'));
  if (roomsListEl) {
    roomsListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-browser-room]');
      if (!btn) return;
      const code = btn.dataset.browserRoom || 'PUBLIC';
      const mode = btn.dataset.browserMode || 'classic';
      if (roomInput) roomInput.value = code === 'PUBLIC' ? '' : code;
      if (['classic', 'team', 'royale'].includes(mode)) {
        selectedMode = mode;
        syncSelectorUI();
      }
      if (roomsModal) roomsModal.classList.add('hidden');
      joinGame();
    });
  }
  if (createPrivateRoomBtn) {
    createPrivateRoomBtn.addEventListener('click', () => {
      const code = 'LV' + Math.floor(100 + Math.random() * 900);
      if (roomInput) roomInput.value = code;
      const p = Prog.getProfile();
      const nick = (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16);
      const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}&mode=${encodeURIComponent(selectedMode)}&addFriend=${encodeURIComponent(p.playerId)}&addName=${encodeURIComponent(nick)}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      if (roomsModal) roomsModal.classList.add('hidden');
      showEventBanner(`✨ Privātā istaba "${code}" izveidota! Uzaicinājuma saite nokopēta!`);
      joinGame();
    });
  }

  // Friends & Online Social Hub
  let onlinePlayersList = [];
  const incomingFriendReqs = [];

  function sendIdentify() {
    if (localEngine || !ws || ws.readyState !== 1) return;
    const p = Prog.getProfile();
    const nick = (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16);
    sendMsg({ type: 'identify', playerId: p.playerId, name: nick, level: p.level || 1 });
  }

  if (nicknameInput) {
    nicknameInput.addEventListener('blur', () => {
      localStorage.setItem('wormate_nick', nicknameInput.value.trim().slice(0, 16));
      sendIdentify();
    });
  }

  function updateFriendsNotifDot() {
    if (friendsNotifDot) {
      friendsNotifDot.classList.toggle('hidden', incomingFriendReqs.length === 0);
    }
  }

  function renderFriendsModal() {
    if (!friendsModal) return;
    const p = Prog.getProfile();
    const myNick = (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16);
    if (friendsPlayerHeader) friendsPlayerHeader.textContent = `${myNick} • Lvl ${p.level || 1}`;
    if (myPlayerIdBadge) myPlayerIdBadge.textContent = p.playerId || '#00000000';

    const friends = Array.isArray(p.friends) ? p.friends : [];
    if (friendsCountText) friendsCountText.textContent = `${friends.length} / 150`;

    const onlineById = new Map();
    for (const op of onlinePlayersList) onlineById.set(op.id, op);

    // 1. Friends list
    if (friendsListEl) {
      if (friends.length === 0) {
        friendsListEl.innerHTML = `<div class="friends-empty">Vēl nav pievienotu draugu.<br>Ievadi drauga #ID vai uzaicini ar saiti!</div>`;
      } else {
        const sorted = [...friends].sort((a, b) => (onlineById.has(b.id) ? 1 : 0) - (onlineById.has(a.id) ? 1 : 0));
        friendsListEl.innerHTML = sorted.map(f => {
          const on = onlineById.get(f.id);
          const displayName = (on && on.name) ? on.name : (f.name || f.id);
          const displayLvl = (on && on.level) ? on.level : (f.level || 1);
          let statusHtml = `<span class="friend-status offline">⚪ Bezsaistē</span>`;
          let joinBtnHtml = '';
          if (on) {
            if (on.playing && on.room) {
              statusHtml = `<span class="friend-status online">🟢 Spēlē (${escapeHtml(on.room)})</span>`;
              joinBtnHtml = `<button class="friend-action-btn join" data-join-room="${escapeHtml(on.room)}" data-join-mode="${escapeHtml(on.mode || 'classic')}">🎮 Pievienoties</button>`;
            } else {
              statusHtml = `<span class="friend-status online">🟢 Tiešsaistē</span>`;
            }
          }
          return `
            <div class="friend-row ${on ? 'online' : ''}">
              <div class="friend-info">
                <div class="friend-name">${escapeHtml(displayName)}</div>
                <div class="friend-meta">
                  <span>Lvl ${displayLvl}</span>
                  <span>• ${escapeHtml(f.id)}</span>
                  <span>• ${statusHtml}</span>
                </div>
              </div>
              <div class="friend-actions">
                ${joinBtnHtml}
                <button class="friend-action-btn del" data-del-friend="${escapeHtml(f.id)}" title="Dzēst draugu">🗑️</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    // 2. Incoming requests
    if (friendRequestsListEl) {
      if (incomingFriendReqs.length === 0) {
        friendRequestsListEl.innerHTML = `<div class="friends-empty">Draudzības uzaicinājumi parādīsies šeit</div>`;
      } else {
        friendRequestsListEl.innerHTML = incomingFriendReqs.map(req => `
          <div class="friend-row online">
            <div class="friend-info">
              <div class="friend-name">${escapeHtml(req.fromName)}</div>
              <div class="friend-meta">Lvl ${req.fromLevel || 1} • ${escapeHtml(req.fromId)}</div>
            </div>
            <div class="friend-actions">
              <button class="friend-action-btn join" data-accept-id="${escapeHtml(req.fromId)}" data-accept-name="${escapeHtml(req.fromName)}" data-accept-lvl="${req.fromLevel || 1}">✅</button>
              <button class="friend-action-btn decline" data-decline-id="${escapeHtml(req.fromId)}">✖️</button>
            </div>
          </div>
        `).join('');
      }
    }

    // 3. Online players (excluding self and existing friends)
    if (onlinePlayersListEl) {
      const friendIds = new Set(friends.map(f => f.id));
      const others = onlinePlayersList.filter(op => op.id !== p.playerId && !friendIds.has(op.id));
      if (localEngine) {
        onlinePlayersListEl.innerHTML = `<div class="friends-empty">Lokālajā režīmā tiešsaistes spēlētāji nav pieejami.<br>Uzaicini draugus serverī!</div>`;
      } else if (others.length === 0) {
        onlinePlayersListEl.innerHTML = `<div class="friends-empty">Uzaicini draugus spēlēt kopā!</div>`;
      } else {
        onlinePlayersListEl.innerHTML = others.map(op => `
          <div class="friend-row">
            <div class="friend-info">
              <div class="friend-name">${escapeHtml(op.name)}</div>
              <div class="friend-meta">Lvl ${op.level || 1} • ${op.playing && op.room ? `🟢 ${escapeHtml(op.room)}` : '🟢 Tiešsaistē'}</div>
            </div>
            <div class="friend-actions">
              <button class="friend-action-btn add" data-send-req="${escapeHtml(op.id)}">+ Pievienot</button>
            </div>
          </div>
        `).join('');
      }
    }
    updateFriendsNotifDot();
  }

  function submitAddFriend(rawTarget) {
    const target = String(rawTarget || '').trim();
    if (!target) return;
    const p = Prog.getProfile();
    if (target.toUpperCase() === (p.playerId || '').toUpperCase()) {
      showEventBanner('😄 Nevari pievienot pats sevi!');
      return;
    }
    if (!localEngine && ws && ws.readyState === 1) {
      sendMsg({ type: 'friend_request', target });
    } else if (/^#\d{6,10}$/.test(target)) {
      Prog.addFriendEntry({ id: target, name: target, level: 1 });
      showEventBanner(`👥 ${target} pievienots draugu sarakstam!`);
      renderFriendsModal();
    } else {
      showEventBanner('⚠️ Ievadi drauga 8-ciparu #ID (piem., #12345678)!');
    }
  }

  if (openFriendsBtn && friendsModal) {
    openFriendsBtn.addEventListener('click', () => {
      sendIdentify();
      renderFriendsModal();
      friendsModal.classList.remove('hidden');
    });
  }
  if (closeFriendsBtn && friendsModal) {
    closeFriendsBtn.addEventListener('click', () => friendsModal.classList.add('hidden'));
  }
  if (copyMyIdBtn) {
    copyMyIdBtn.addEventListener('click', () => {
      const id = Prog.getProfile().playerId || '#00000000';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(id).then(() => showEventBanner(`📋 Tavs ID ${id} nokopēts!`)).catch(() => showEventBanner(`📋 Tavs ID: ${id}`));
      } else {
        showEventBanner(`📋 Tavs ID: ${id}`);
      }
    });
  }
  if (addFriendBtn && addFriendInput) {
    addFriendBtn.addEventListener('click', () => {
      submitAddFriend(addFriendInput.value);
      addFriendInput.value = '';
    });
    addFriendInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        submitAddFriend(addFriendInput.value);
        addFriendInput.value = '';
      }
    });
  }
  if (inviteFriendModalBtn) {
    inviteFriendModalBtn.addEventListener('click', () => {
      let code = roomInput.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10);
      if (!code || code === 'PUBLIC') {
        code = 'LV' + Math.floor(100 + Math.random() * 900);
        roomInput.value = code;
      }
      const p = Prog.getProfile();
      const nick = (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16);
      const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}&mode=${encodeURIComponent(selectedMode)}&addFriend=${encodeURIComponent(p.playerId)}&addName=${encodeURIComponent(nick)}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showEventBanner(`🔗 Drauga uzaicinājuma saite (istaba "${code}" + tavs ID) nokopēta!`);
        }).catch(() => showEventBanner(`🔗 Istaba: ${code} • ID: ${p.playerId}`));
      } else {
        showEventBanner(`🔗 Istaba: ${code} • ID: ${p.playerId}`);
      }
    });
  }
  if (friendsListEl) {
    friendsListEl.addEventListener('click', (e) => {
      const joinBtn = e.target.closest('[data-join-room]');
      if (joinBtn) {
        roomInput.value = joinBtn.dataset.joinRoom || '';
        const mode = joinBtn.dataset.joinMode;
        if (mode && ['classic', 'team', 'royale'].includes(mode)) {
          selectedMode = mode;
          syncSelectorUI();
        }
        friendsModal.classList.add('hidden');
        joinGame();
        return;
      }
      const delBtn = e.target.closest('[data-del-friend]');
      if (delBtn) {
        Prog.removeFriendEntry(delBtn.dataset.delFriend);
        renderFriendsModal();
      }
    });
  }
  if (friendRequestsListEl) {
    friendRequestsListEl.addEventListener('click', (e) => {
      const accBtn = e.target.closest('[data-accept-id]');
      if (accBtn) {
        const id = accBtn.dataset.acceptId;
        const name = accBtn.dataset.acceptName || id;
        const lvl = Number(accBtn.dataset.acceptLvl || 1);
        Prog.addFriendEntry({ id, name, level: lvl });
        sendMsg({ type: 'friend_accept', toId: id });
        const idx = incomingFriendReqs.findIndex(r => r.fromId === id);
        if (idx !== -1) incomingFriendReqs.splice(idx, 1);
        Audio.playLevelUp();
        showEventBanner(`🎉 ${name} pievienots taviem draugiem!`);
        renderFriendsModal();
        return;
      }
      const decBtn = e.target.closest('[data-decline-id]');
      if (decBtn) {
        const id = decBtn.dataset.declineId;
        const idx = incomingFriendReqs.findIndex(r => r.fromId === id);
        if (idx !== -1) incomingFriendReqs.splice(idx, 1);
        renderFriendsModal();
      }
    });
  }
  if (onlinePlayersListEl) {
    onlinePlayersListEl.addEventListener('click', (e) => {
      const reqBtn = e.target.closest('[data-send-req]');
      if (reqBtn) {
        submitAddFriend(reqBtn.dataset.sendReq);
        reqBtn.disabled = true;
        reqBtn.textContent = 'Nosūtīts ✓';
      }
    });
  }

  if (claimDailyBtn) {
    claimDailyBtn.addEventListener('click', () => {
      Audio.unlock();
      const res = Prog.claimDailyReward();
      if (res.ok) {
        Audio.playGoldenCake();
        showEventBanner(`🎁 ${res.day}. dienas bonuss saņemts: ${res.reward.label}!`);
        refreshProfileUI();
        renderDailyModal();
      }
    });
  }

  let hoverTrailId = null;

  trailsPanel.addEventListener('mouseover', (e) => {
    const item = e.target.closest('.skill-item');
    if (!item) return;
    const btn = item.querySelector('[data-trail]');
    if (btn && btn.dataset.trail) hoverTrailId = btn.dataset.trail;
  });
  trailsPanel.addEventListener('mouseleave', () => {
    hoverTrailId = null;
  });

  trailsPanel.addEventListener('click', (e) => {
    const item = e.target.closest('.skill-item');
    const btn = e.target.closest('.skill-buy-btn');
    if (!btn) {
      if (item) {
        const b = item.querySelector('[data-trail]');
        if (b && b.dataset.trail) hoverTrailId = b.dataset.trail;
      }
      return;
    }
    if (btn.disabled) return;
    const res = Prog.buyOrSelectTrail(btn.dataset.trail);
    if (res.ok) {
      hoverTrailId = null;
      if (res.bought) {
        Audio.playGoldenCake();
        showEventBanner(`💎 Nopirkta aste: ${res.trail.icon} ${res.trail.name}!`);
      } else {
        Audio.playEmote();
      }
      refreshProfileUI();
    }
  });

  if (killFxPanel) {
    killFxPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-killfx]');
      if (!btn || btn.disabled) return;
      const res = Prog.buyOrSelectKillFx(btn.dataset.killfx);
      if (res.ok) {
        if (res.bought) {
          Audio.playGoldenCake();
          showEventBanner(`💥 Nopirkta nāves animācija: ${res.fx.icon} ${res.fx.name}!`);
        } else {
          Audio.playEmote();
          showEventBanner(`💥 Izvēlēts efekts: ${res.fx.icon} ${res.fx.name}`);
        }
        refreshProfileUI();
      }
    });
  }

  skillsPanel.addEventListener('click', (e) => {
    const btn = e.target.closest('.skill-buy-btn');
    if (!btn || btn.disabled) return;
    if (Prog.upgradeSkill(btn.dataset.skill)) {
      Audio.playLevelUp();
      showEventBanner('⚡ Prasme uzlabota!');
      refreshProfileUI();
    }
  });

  let bannerTimer = null;
  function showEventBanner(text) {
    eventBanner.textContent = text;
    eventBanner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => eventBanner.classList.add('hidden'), 3600);
  }

  let powerupToastTimer = null;
  function showPowerupToast(text, color = '#ffbe0b') {
    if (!powerupToast) return;
    powerupToast.textContent = text;
    powerupToast.style.setProperty('--pu-col', color);
    powerupToast.classList.remove('hidden');
    clearTimeout(powerupToastTimer);
    powerupToastTimer = setTimeout(() => powerupToast.classList.add('hidden'), 2400);
  }

  // Skin selector & shop unlock
  function updateSkinLabel() {
    const skin = window.WORM_SKINS[selectedSkinIdx];
    const unlocked = Prog.isSkinUnlocked(skin);
    skinNameLabel.textContent = unlocked ? skin.label : `🔒 ${skin.label}`;
    localStorage.setItem('wormate_skin_idx', String(selectedSkinIdx));

    if (unlocked) {
      unlockSkinBtn.classList.add('hidden');
      playBtn.disabled = false;
      playBtn.textContent = 'SPĒLĒT!';
      playBtn.style.opacity = '1';
    } else {
      unlockSkinBtn.classList.remove('hidden');
      unlockSkinBtn.textContent = `🔓 ${skin.price} 🪙`;
      playBtn.disabled = true;
      playBtn.textContent = '🔒 ATBLOĶĒ SKINU';
      playBtn.style.opacity = '0.72';
    }
  }

  unlockSkinBtn.addEventListener('click', () => {
    const skin = window.WORM_SKINS[selectedSkinIdx];
    if (Prog.unlockSkin(skin)) {
      Audio.playLevelUp();
      showEventBanner(`✨ Atbloķēts skins: ${skin.label}!`);
      refreshProfileUI();
    } else {
      showEventBanner(`🪙 Nepietiek monētu! Vajag ${skin.price} 🪙`);
    }
  });

  prevSkinBtn.addEventListener('click', () => {
    selectedSkinIdx = (selectedSkinIdx - 1 + window.WORM_SKINS.length) % window.WORM_SKINS.length;
    updateSkinLabel();
  });

  nextSkinBtn.addEventListener('click', () => {
    selectedSkinIdx = (selectedSkinIdx + 1) % window.WORM_SKINS.length;
    updateSkinLabel();
  });

  refreshProfileUI();

  // HiDPI resize
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  function resize() {
    const maxDpr = graphicsQuality === 'low' ? 1 : graphicsQuality === 'medium' ? 1.25 : 1.5;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (renderer3d) renderer3d.resize(width, height);
  }
  window.addEventListener('resize', resize);
  applyQualitySettings();

  // Game state
  let ws = null;
  let localEngine = null;
  let connected = false;
  let everConnectedWS = false;
  let worldRadius = 2600;
  let myWormId = null;
  let isPlaying = false;
  let revengeName = null;
  let lastTierName = 'Mazulis';
  let lastKillsCount = 0;

  let prevState = null;
  let currState = null;
  let lastStateTime = performance.now();
  let avgTickMs = 1000 / 30;
  const stateBuffer = [];
  let serverClockOffset = null;
  const RENDER_DELAY_MS = 85;

  let camX = 0;
  let camY = 0;
  let camZoom = 1;

  // Controls
  let inputAngle = 0;
  let mouseBoost = false;
  let keyBoost = false;
  let lastInputSent = 0;

  // FX (Zero-GC Object Pool + Swap-and-Pop)
  const particles = [];
  const particlePool = [];
  const MAX_PARTICLES = 320;
  const shockwaves = [];
  const floatingTexts = [];
  const reusablePrevMap = new Map();
  let lastLeaderboard = [];
  let lastMinimap = null;
  const BURST_COLORS = ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'];

  function spawnParticles(x, y, color, count = 6, speedMax = 140) {
    if (graphicsQuality === 'low') return;
    const adjCount = graphicsQuality === 'medium' ? Math.max(1, Math.ceil(count * 0.5)) : count;
    if (use3D && renderer3d) {
      renderer3d.spawnParticles(x, y, color, adjCount, speedMax);
      return;
    }
    for (let i = 0; i < adjCount; i++) {
      if (particles.length >= MAX_PARTICLES) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * speedMax;
      const pt = particlePool.length > 0 ? particlePool.pop() : {};
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd;
      pt.r = 2.5 + Math.random() * 4;
      pt.color = color || BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
      pt.life = 0.45 + Math.random() * 0.28;
      pt.maxLife = 0.73;
      particles.push(pt);
    }
  }

  function spawnDeathBurst(x, y, fx = 'default') {
    if (fx === 'confetti') {
      const cols = ['#ff4d6d', '#ffbe0b', '#00f5d4', '#38bdf8', '#a855f7', '#4ade80'];
      for (let i = 0; i < 36; i++) {
        if (particles.length >= MAX_PARTICLES) break;
        const a = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 260;
        const pt = particlePool.length > 0 ? particlePool.pop() : {};
        pt.x = x; pt.y = y;
        pt.vx = Math.cos(a) * spd; pt.vy = Math.sin(a) * spd;
        pt.r = 4 + Math.random() * 4;
        pt.color = cols[i % cols.length];
        pt.shape = 'confetti';
        pt.rot = Math.random() * Math.PI * 2;
        pt.vrot = (Math.random() - 0.5) * 14;
        pt.life = 0.75 + Math.random() * 0.4;
        pt.maxLife = 1.15;
        particles.push(pt);
      }
      if (graphicsQuality !== 'low') shockwaves.push({ x, y, r: 16, maxR: 155, color: 'rgba(255, 224, 102, ', life: 0.5, maxLife: 0.5 });
      return;
    }
    if (fx === 'hearts') {
      const cols = ['#ff2a6d', '#ff70a6', '#ff4d8d', '#ff99c8', '#ffffff'];
      for (let i = 0; i < 24; i++) {
        if (particles.length >= MAX_PARTICLES) break;
        const a = Math.random() * Math.PI * 2;
        const spd = 50 + Math.random() * 210;
        const pt = particlePool.length > 0 ? particlePool.pop() : {};
        pt.x = x; pt.y = y;
        pt.vx = Math.cos(a) * spd; pt.vy = Math.sin(a) * spd - 55;
        pt.r = 6 + Math.random() * 5;
        pt.color = cols[i % cols.length];
        pt.shape = 'heart';
        pt.life = 0.8 + Math.random() * 0.35;
        pt.maxLife = 1.15;
        particles.push(pt);
      }
      if (graphicsQuality !== 'low') shockwaves.push({ x, y, r: 16, maxR: 145, color: 'rgba(255, 77, 141, ', life: 0.52, maxLife: 0.52 });
      return;
    }
    if (fx === 'lightning') {
      spawnParticles(x, y, '#38bdf8', 18, 280);
      spawnParticles(x, y, '#ffffff', 12, 220);
      if (graphicsQuality !== 'low') {
        shockwaves.push({ x, y, r: 18, maxR: 185, color: 'rgba(56, 189, 248, ', bolt: true, life: 0.45, maxLife: 0.45 });
      }
      return;
    }
    if (fx === 'supernova') {
      spawnParticles(x, y, '#c084fc', 18, 280);
      spawnParticles(x, y, '#00f5d4', 14, 240);
      if (graphicsQuality !== 'low') {
        shockwaves.push({ x, y, r: 14, maxR: 210, color: 'rgba(168, 85, 247, ', life: 0.62, maxLife: 0.62 });
        shockwaves.push({ x, y, r: 10, maxR: 145, color: 'rgba(0, 245, 212, ', life: 0.48, maxLife: 0.48 });
      }
      return;
    }

    spawnParticles(x, y, null, 22, 240);
    if (graphicsQuality !== 'low') {
      shockwaves.push({ x, y, r: 16, maxR: 130, color: 'rgba(255, 190, 11, ', life: 0.48, maxLife: 0.48 });
    }
  }

  function spawnFloatingText(x, y, text, color = '#248249') {
    floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  let killStreakCount = 0;
  let lastMyKillTime = 0;
  let killstreakTimer = null;
  let speedLineAlpha = 0;

  function recordMyKillStreak() {
    const nowMs = performance.now();
    if (nowMs - lastMyKillTime <= 12000) {
      killStreakCount++;
    } else {
      killStreakCount = 1;
    }
    lastMyKillTime = nowMs;
    if (killStreakCount < 2 || !killstreakBanner) return;

    let title = '🔥 DOUBLE KILL!';
    let bonus = 25;
    if (killStreakCount === 3) { title = '⚡ TRIPLE KILL!'; bonus = 50; }
    else if (killStreakCount === 4) { title = '💥 MEGA KILL!'; bonus = 80; }
    else if (killStreakCount >= 5) { title = `👑 UNSTOPPABLE! (${killStreakCount}×)`; bonus = 120; }

    Prog.addCoins(bonus);
    Prog.addXP(bonus);
    refreshProfileUI();
    Audio.playLevelUp();

    killstreakBanner.innerHTML = `${title}<small>+${bonus} 🪙  •  +${bonus} XP</small>`;
    killstreakBanner.classList.remove('hidden');
    killstreakBanner.style.animation = 'none';
    void killstreakBanner.offsetWidth;
    killstreakBanner.style.animation = '';
    if (killstreakTimer) clearTimeout(killstreakTimer);
    killstreakTimer = setTimeout(() => killstreakBanner.classList.add('hidden'), 2400);
  }

  function pushKillToast(killer, victim) {
    if (!isPlaying) return;
    const el = document.createElement('div');
    el.className = 'kill-toast';
    el.innerHTML = `<span class="killer">${escapeHtml(killer)}</span> pieveica <span class="victim">${escapeHtml(victim)}</span>!`;
    killFeed.appendChild(el);
    while (killFeed.children.length > 3) killFeed.removeChild(killFeed.firstChild);
    setTimeout(() => el.remove(), 3600);
  }

  function drawPreviewTrail(pctx, tailX, tailY, trailId, t, runwayLen) {
    const meta = (Prog.TRAILS_META || []).find(tr => tr.id === trailId) || (Prog.getSelectedTrailObj ? Prog.getSelectedTrailObj() : null);
    if (!meta || !meta.colors || meta.colors.length === 0) return;
    const cols = meta.colors;
    const tSec = t * 0.001;
    const count = 24;

    pctx.save();
    // Electric crackling lightning arcs for lightning/cyber trails
    if (meta.id === 'lightning' || meta.id === 'plasma') {
      pctx.beginPath();
      pctx.moveTo(tailX, tailY);
      const segs = 7;
      for (let s = 1; s <= segs; s++) {
        const frac = s / segs;
        const jx = tailX - frac * runwayLen * 0.92;
        const jy = tailY + Math.sin(tSec * 28 + s * 2.4) * (5 + frac * 11);
        pctx.lineTo(jx, jy);
      }
      pctx.strokeStyle = cols[0];
      pctx.lineWidth = 2.6;
      pctx.globalAlpha = 0.65 + 0.3 * Math.sin(tSec * 22);
      pctx.shadowColor = cols[0];
      pctx.shadowBlur = 10;
      pctx.stroke();
      pctx.shadowBlur = 0;
    }

    for (let i = 0; i < count; i++) {
      const life = (tSec * 1.15 + i / count) % 1; // 0 = at tail, 1 = faded far behind
      const inv = 1 - life;
      const spread = (Math.sin(i * 12.9898) * 0.5 + Math.cos(i * 4.13 + tSec * 3.5) * 0.5);
      const px = tailX - life * runwayLen - Math.sin(i * 3.1) * 4;
      const py = tailY + spread * (8 + life * 20) + (meta.id === 'fire' ? -life * 8 : 0);
      const col = cols[i % cols.length];
      const r = (3.0 + (i % 3) * 1.6) * (0.35 + inv * 0.95);

      // Soft outer glow
      pctx.globalAlpha = inv * inv * 0.42;
      pctx.fillStyle = col;
      pctx.beginPath();
      pctx.arc(px, py, r * 2.1, 0, Math.PI * 2);
      pctx.fill();

      // Crisp bright particle core (star for magic/rainbow/galaxy, orb for others)
      pctx.globalAlpha = inv * 0.92;
      if (meta.id === 'galaxy' || meta.id === 'rainbow' || meta.id === 'gold' || meta.id === 'ice') {
        const sr = r * 1.35;
        pctx.fillStyle = (i % 4 === 0) ? '#ffffff' : col;
        pctx.beginPath();
        pctx.moveTo(px, py - sr);
        pctx.quadraticCurveTo(px, py, px + sr, py);
        pctx.quadraticCurveTo(px, py, px, py + sr);
        pctx.quadraticCurveTo(px, py, px - sr, py);
        pctx.quadraticCurveTo(px, py, px, py - sr);
        pctx.fill();
      } else {
        pctx.fillStyle = col;
        pctx.beginPath();
        pctx.arc(px, py, r, 0, Math.PI * 2);
        pctx.fill();
        pctx.fillStyle = '#ffffff';
        pctx.globalAlpha = inv * 0.65;
        pctx.beginPath();
        pctx.arc(px, py, r * 0.45, 0, Math.PI * 2);
        pctx.fill();
      }
    }
    pctx.restore();
  }

  function drawPreviewSnake(pctx, targetCanvas, skin, t, overrideHat = null, overrideTrailId = null) {
    if (!pctx || !targetCanvas) return;
    const pw = targetCanvas.width;
    const ph = targetCanvas.height;
    pctx.clearRect(0, 0, pw, ph);

    const isWide = pw > 240;
    const segCount = isWide ? 14 : 15;
    const radius = isWide ? 16 : 14.5;
    const startX = isWide ? pw * 0.86 : pw * 0.82;
    const stepX = isWide ? 10.5 : 9.0;
    const baseY = ph / 2 + 2;

    const pts = [];
    for (let i = 0; i < segCount; i++) {
      pts.push({
        x: startX - i * stepX,
        y: baseY + Math.sin(t * 0.0055 - i * 0.45) * 9
      });
    }

    // Live animated trail streaming behind the snake's tail!
    if (overrideTrailId !== 'none') {
      const activeTrailId = overrideTrailId || (Prog.getProfile && Prog.getProfile().selectedTrail) || 'default';
      const tailPt = pts[segCount - 1];
      drawPreviewTrail(pctx, tailPt.x, tailPt.y, activeTrailId, t, Math.max(52, tailPt.x - 10));
    }

    for (let i = segCount - 1; i >= 0; i--) {
      const p = pts[i];
      const segR = i > segCount - 4 ? radius * (0.62 + (segCount - i) * 0.1) : radius;
      const segAngle = i === 0 ? 0 : Math.atan2(pts[i - 1].y - p.y, pts[i - 1].x - p.x);
      const pal = skin.scalePalette ? skin.scalePalette(i) : { edge: '#113b18', mid: skin.colorAt(i), ridge: '#d4f552' };

      pctx.save();
      pctx.translate(p.x, p.y);
      pctx.rotate(segAngle);

      if (i > 1 && i < segCount - 2) {
        if (i % 3 === 0 && (skin.accessory === 'dragon' || skin.accessory === 'magma')) {
          for (const side of [-1, 1]) {
            pctx.beginPath();
            pctx.moveTo(segR * 0.2, side * segR * 0.78);
            pctx.lineTo(-segR * 0.55, side * segR * 1.35);
            pctx.lineTo(-segR * 0.4, side * segR * 0.65);
            pctx.closePath();
            pctx.fillStyle = skin.accessory === 'magma' ? '#ff7b00' : pal.ridge;
            pctx.fill();
          }
        } else if (i % 2 === 0 && skin.accessory === 'cactus') {
          pctx.strokeStyle = '#fff3b0';
          pctx.lineWidth = 1.6;
          pctx.beginPath();
          pctx.moveTo(0, -segR * 0.85); pctx.lineTo(-segR * 0.15, -segR * 1.3);
          pctx.moveTo(0, segR * 0.85);  pctx.lineTo(-segR * 0.15, segR * 1.3);
          pctx.stroke();
        } else if (i % 2 === 0 && skin.accessory === 'leviathan') {
          for (const side of [-1, 1]) {
            pctx.beginPath();
            pctx.moveTo(segR * 0.15, side * segR * 0.72);
            pctx.lineTo(-segR * 0.62, side * segR * 1.32);
            pctx.lineTo(-segR * 0.35, side * segR * 0.65);
            pctx.closePath();
            pctx.fillStyle = '#f4d38c';
            pctx.fill();
          }
        } else if (i % 2 === 0 && skin.accessory === 'dune_worm') {
          for (const side of [-1, 1]) {
            pctx.beginPath();
            pctx.arc(0, side * segR * 0.96, segR * 0.18, 0, Math.PI * 2);
            pctx.fillStyle = '#ffbe0b';
            pctx.fill();
          }
        }
      }

      const texStyle = skin.texStyle || (
        (skin.accessory === 'giraffe') ? 'mosaic' :
        (skin.accessory === 'tank' || skin.accessory === 'formula' || skin.accessory === 'police' || skin.accessory === 'cyber_medic' || skin.accessory === 'dune_worm') ? 'armor' :
        'scales'
      );
      if (R.getScaleSprite) {
        const sprite = R.getScaleSprite(pal, false, texStyle);
        const drawSize = (segR / 44) * 128;
        pctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      } else {
        pctx.beginPath();
        pctx.ellipse(0, 0, segR * 0.88, segR * 0.98, 0, 0, Math.PI * 2);
        pctx.fillStyle = pal.edge;
        pctx.fill();
      }
      if (skin.accessory === 'cyber_medic' && i % 2 === 0 && i > 0) {
        const cs = segR * 0.36;
        pctx.fillStyle = '#0077b6';
        pctx.fillRect(-cs * 0.32, -cs, cs * 0.64, cs * 2);
        pctx.fillRect(-cs, -cs * 0.32, cs * 2, cs * 0.64);
      }
      pctx.restore();
    }

    const headPal = skin.scalePalette ? skin.scalePalette(0) : { edge: '#113b18', mid: skin.colorAt(0), ridge: '#d4f552' };
    if (R.drawSculptedHead) R.drawSculptedHead(pctx, pts[0].x, pts[0].y, 0, radius, skin, headPal);
    R.drawWormEyes(pctx, pts[0].x, pts[0].y, 0, radius, false, false);
    if (R.drawEpicHeadgear) R.drawEpicHeadgear(pctx, pts[0].x, pts[0].y, 0, radius, skin, t);
    const previewHat = overrideHat !== null ? overrideHat : Prog.getProfile().selectedHat;
    if (R.drawHat && previewHat && previewHat !== 'none') R.drawHat(pctx, pts[0].x, pts[0].y, 0, radius, previewHat, t);
  }

  function renderSkinPreview(t) {
    drawPreviewSnake(skinPreviewCtx, skinPreviewCanvas, window.WORM_SKINS[selectedSkinIdx], t);
  }

  // Full Skin Gallery Grid (Rarity Tiers + Cached Live Thumbnails + Filters + Random Skin!)
  const LEGENDARY_IDS = new Set(['custom', 'emerald_dragon', 'berry_beast', 'gold_emperor', 'diamond_king', 'cosmic_boss', 'void_nebula', 'phoenix', 'storm_dragon']);
  const EPIC_IDS = new Set(['frankenstein', 'pharaoh', 'giraffe', 'leviathan', 'cthulhu', 'dune_worm', 'dragon', 'cyber', 'magma', 'galaxy', 'lightning', 'pirate', 'formula']);
  const RARE_IDS = new Set(['cactus', 'tank', 'cyber_medic', 'cowboy_pro', 'bandit', 'ninja', 'police', 'cobra', 'latvia', 'rainbow', 'bumblebee']);
  const RARITY_LABELS = { common: 'Parasts', rare: 'Rets', epic: 'Episks', legendary: 'Leģendārs' };
  const skinThumbCache = new Map();
  let skinGalleryFilter = 'all';

  function getSkinRarity(skin) {
    if (!skin) return 'common';
    if (LEGENDARY_IDS.has(skin.id) || (skin.price && skin.price >= 240)) return 'legendary';
    if (EPIC_IDS.has(skin.id) || (skin.price && skin.price >= 140)) return 'epic';
    if (RARE_IDS.has(skin.id) || (skin.price && skin.price > 0)) return 'rare';
    return 'common';
  }

  function getSkinThumbUrl(skin) {
    if (skin.id !== 'custom' && skinThumbCache.has(skin.id)) return skinThumbCache.get(skin.id);
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 70;
    const tctx = c.getContext('2d');
    drawPreviewSnake(tctx, c, skin, 1200, 'none', 'none');
    const url = c.toDataURL();
    if (skin.id !== 'custom') skinThumbCache.set(skin.id, url);
    return url;
  }

  function renderSkinGallery() {
    if (!skinGalleryGrid) return;
    const skins = window.WORM_SKINS || [];
    const unlockedCount = skins.filter(s => Prog.isSkinUnlocked(s)).length;
    if (skinGalleryCount) skinGalleryCount.textContent = `Atbloķēti: ${unlockedCount} / ${skins.length} skini`;

    const items = [];
    for (let idx = 0; idx < skins.length; idx++) {
      const s = skins[idx];
      const rarity = getSkinRarity(s);
      const unlocked = Prog.isSkinUnlocked(s);
      if (skinGalleryFilter === 'unlocked' && !unlocked) continue;
      if (['common', 'rare', 'epic', 'legendary'].includes(skinGalleryFilter) && rarity !== skinGalleryFilter) continue;
      items.push({ s, idx, rarity, unlocked });
    }

    if (items.length === 0) {
      skinGalleryGrid.innerHTML = `<div class="friends-empty" style="grid-column:1/-1">Šajā kategorijā nav skinu.</div>`;
      return;
    }

    skinGalleryGrid.innerHTML = items.map(({ s, idx, rarity, unlocked }) => {
      const isSelected = idx === selectedSkinIdx;
      const thumb = getSkinThumbUrl(s);
      const footHtml = unlocked
        ? `<div class="skin-owned-tag">${isSelected ? '✓ Izvēlēts' : 'Pieejams'}</div>`
        : `<div class="skin-price-tag">🔒 ${s.price} 🪙</div>`;
      return `
        <button class="skin-card rarity-${rarity} ${isSelected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" type="button" data-skin-idx="${idx}">
          <span class="skin-rarity-tag">${RARITY_LABELS[rarity]}</span>
          ${isSelected ? '<span class="skin-active-check">✓</span>' : ''}
          <img class="skin-card-img" src="${thumb}" alt="${escapeHtml(s.label)}" />
          <div class="skin-card-name">${escapeHtml(s.label)}</div>
          ${footHtml}
        </button>
      `;
    }).join('');
  }

  if (openSkinGalleryBtn && skinGalleryModal) {
    openSkinGalleryBtn.addEventListener('click', () => {
      renderSkinGallery();
      skinGalleryModal.classList.remove('hidden');
    });
  }
  if (closeSkinGalleryBtn && skinGalleryModal) {
    closeSkinGalleryBtn.addEventListener('click', () => skinGalleryModal.classList.add('hidden'));
  }
  if (skinGalleryFilters) {
    skinGalleryFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      skinGalleryFilter = btn.dataset.filter || 'all';
      skinGalleryFilters.querySelectorAll('.gallery-filter-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.filter === skinGalleryFilter);
      });
      renderSkinGallery();
    });
  }
  if (skinGalleryGrid) {
    skinGalleryGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-skin-idx]');
      if (!card) return;
      const idx = Number(card.dataset.skinIdx);
      const skin = window.WORM_SKINS[idx];
      if (!skin) return;
      if (Prog.isSkinUnlocked(skin)) {
        selectedSkinIdx = idx;
        updateSkinLabel();
        Audio.playEmote();
        renderSkinGallery();
      } else {
        if (Prog.unlockSkin(skin)) {
          selectedSkinIdx = idx;
          Audio.playLevelUp();
          showEventBanner(`✨ Atbloķēts skins: ${skin.label}!`);
          refreshProfileUI();
          renderSkinGallery();
        } else {
          showEventBanner(`🪙 Nepieciešamas ${skin.price} monētas, lai atbloķētu ${skin.label}!`);
        }
      }
    });
  }
  if (randomGallerySkinBtn) {
    randomGallerySkinBtn.addEventListener('click', () => {
      const unlockedIndices = [];
      for (let i = 0; i < window.WORM_SKINS.length; i++) {
        if (Prog.isSkinUnlocked(window.WORM_SKINS[i])) unlockedIndices.push(i);
      }
      if (unlockedIndices.length === 0) return;
      const pick = unlockedIndices[Math.floor(Math.random() * unlockedIndices.length)];
      selectedSkinIdx = pick;
      updateSkinLabel();
      Audio.playPowerup();
      renderSkinGallery();
      showEventBanner(`🎲 Nejaušs skins: ${window.WORM_SKINS[pick].label}!`);
    });
  }

  function renderCreatorPreview(t) {
    if (!creatorPreviewCtx || !creatorPreviewCanvas) return;
    const edge = custEdge ? custEdge.value : '#1a0b38';
    const mid = custMid ? custMid.value : '#7b2cbf';
    const ridge = custRidge ? custRidge.value : '#00f5d4';
    const aura = custAura ? custAura.value : '#ff007f';
    const pat = creatorPattern || 'solid';
    const liveSkin = {
      id: 'custom',
      aura,
      accessory: custAcc ? custAcc.value : 'dragon',
      scalePalette: (i = 0) => {
        if (pat === 'striped') {
          const alt = (i % 4) < 2;
          return { edge, mid: alt ? mid : ridge, ridge: alt ? ridge : mid };
        }
        if (pat === 'rainbow') {
          const hue = (i * 22) % 360;
          return { edge, mid: `hsl(${hue}, 82%, 48%)`, ridge: `hsl(${(hue + 40) % 360}, 95%, 72%)` };
        }
        if (pat === 'pulse') {
          const hot = i % 3 === 0;
          return { edge, mid: hot ? aura : mid, ridge: hot ? '#ffffff' : ridge };
        }
        return { edge, mid, ridge };
      }
    };
    drawPreviewSnake(creatorPreviewCtx, creatorPreviewCanvas, liveSkin, t, creatorHat, hoverTrailId);
  }

  function setModeBadge(isOnline, onlineCount = 0, roomCode = 'PUBLIC') {
    if (isOnline) {
      modeBadge.className = 'mode-badge online';
      modeBadge.textContent = `🟢 Tiešsaistē (${roomCode}) • ${onlineCount}`;
    } else {
      modeBadge.className = 'mode-badge offline';
      modeBadge.textContent = '🤖 Lokālais režīms (AI)';
    }
  }

  function handleMissionCompleted(m) {
    if (!m) return;
    Audio.playLevelUp();
    showEventBanner(`🎯 Misija izpildīta: ${m.label} (+${m.reward} 🪙)!`);
    refreshProfileUI();
  }

  function handleMessage(msg) {
    if (msg.type === 'pong') {
      if (typeof msg.t === 'number') {
        const rtt = Math.max(1, Math.round(performance.now() - msg.t));
        currentPingMs = rtt;
        pingSamples.push(rtt);
        if (pingSamples.length > 10) pingSamples.shift();
      }
      if (msg.region) serverRegionName = msg.region;
      if (typeof msg.online === 'number') serverOnlineCount = msg.online;
      updatePingUI();
      return;
    }
    if (msg.type === 'welcome') {
      worldRadius = msg.worldRadius || 2600;
    } else if (msg.type === 'hof') {
      if (Array.isArray(msg.list)) {
        serverHofList = msg.list;
        if (hofModal && !hofModal.classList.contains('hidden')) renderHofModal();
      }
    } else if (msg.type === 'presence') {
      if (Array.isArray(msg.online)) {
        onlinePlayersList = msg.online;
        // Refresh cached names/levels of friends who are online
        const p = Prog.getProfile();
        if (Array.isArray(p.friends) && p.friends.length > 0) {
          for (const op of onlinePlayersList) {
            const existing = p.friends.find(f => f.id === op.id);
            if (existing && (existing.name !== op.name || existing.level !== op.level)) {
              Prog.addFriendEntry({ id: op.id, name: op.name, level: op.level });
            }
          }
        }
        if (friendsModal && !friendsModal.classList.contains('hidden')) renderFriendsModal();
      }
    } else if (msg.type === 'friend_request') {
      if (msg.fromId && !incomingFriendReqs.some(r => r.fromId === msg.fromId)) {
        incomingFriendReqs.push({ fromId: msg.fromId, fromName: msg.fromName || msg.fromId, fromLevel: msg.fromLevel || 1 });
        updateFriendsNotifDot();
        Audio.playEmote();
        showEventBanner(`📩 ${msg.fromName || msg.fromId} vēlas pievienot tevi draugos! (Atver 👥 Draugi)`);
        if (friendsModal && !friendsModal.classList.contains('hidden')) renderFriendsModal();
      }
    } else if (msg.type === 'friend_req_sent') {
      showEventBanner(`📨 Draudzības uzaicinājums nosūtīts: ${msg.toName}!`);
    } else if (msg.type === 'friend_req_offline') {
      const t = String(msg.target || '').trim();
      if (/^#\d{6,10}$/.test(t)) {
        Prog.addFriendEntry({ id: t, name: t, level: 1 });
        showEventBanner(`👤 ${t} pievienots sarakstam (pašlaik bezsaistē)`);
        if (friendsModal && !friendsModal.classList.contains('hidden')) renderFriendsModal();
      } else {
        showEventBanner(`⚠️ Spēlētājs "${t}" pašlaik nav tiešsaistē. Ievadi viņa #ID!`);
      }
    } else if (msg.type === 'friend_accepted') {
      if (msg.byId) {
        Prog.addFriendEntry({ id: msg.byId, name: msg.byName || msg.byId, level: msg.byLevel || 1 });
        Audio.playLevelUp();
        showEventBanner(`🎉 ${msg.byName || msg.byId} pieņēma tavu draudzības uzaicinājumu!`);
        if (friendsModal && !friendsModal.classList.contains('hidden')) renderFriendsModal();
      }
    } else if (msg.type === 'joined') {
      myWormId = msg.wormId;
      isPlaying = true;
      lastTierName = 'Mazulis';
      lastKillsCount = 0;
      menuOverlay.classList.add('hidden');
      gameOverOverlay.classList.add('hidden');
      if (spectateBar) spectateBar.classList.add('hidden');
      hud.classList.remove('hidden');
    } else if (msg.type === 'powerup') {
      Audio.playPowerup();
      const names = {
        magnet: '🧲 Magnēts!',
        x2: '⭐ x2 Punkti!',
        x5: '🔥 x5 MEGA Reizinātājs!',
        x10: '💎 x10 JACKPOT!',
        fever: '🍬 Saldumu drudzis!',
        speed: '⚡ Turbo ātrums!',
        radar: '🔭 Radars!',
        ghost: '👻 Spoka režīms!',
        freeze: '❄️ Ledus vilnis!',
        shield: '🛡️ Burbuļa vairogs!'
      };
      if (msg.effect === 'x10' || msg.effect === 'x5' || msg.effect === 'fever') {
        Audio.playGoldenCake();
        showEventBanner(names[msg.effect]);
      }
      const puMeta = R.EFFECT_META[msg.effect] || { color: '#ffbe0b' };
      const durStr = msg.duration ? ` • ${Math.round(msg.duration)}s` : '';
      showPowerupToast(`${names[msg.effect] || 'Power-Up!'}${durStr}`, puMeta.color);
      spawnFloatingText(camX, camY - 40, names[msg.effect] || 'Power-Up!', puMeta.color);
    } else if (msg.type === 'dead') {
      isPlaying = false;
      myWormId = null;
      Audio.playDeath();
      hud.classList.add('hidden');

      const res = Prog.recordRunFinish({ score: msg.score, length: msg.length, kills: msg.kills, survivalSec: msg.survivalSec || 0 });
      recordLocalHof({
        name: (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16),
        ct: clanTagInput ? clanTagInput.value.trim().toUpperCase().slice(0, 4) : '',
        cc: clanColorInput ? clanColorInput.value : '#00f5d4',
        score: msg.score,
        kills: msg.kills,
        date: new Date().toLocaleDateString('lv-LV')
      });
      refreshProfileUI();
      if (res.leveledUp) {
        Audio.playLevelUp();
        showEventBanner(`⭐ Jauns spēlētāja līmenis: Lvl ${Prog.getProfile().level}! (+40 🪙, +2 💎)`);
      }
      if (newRecordBanner) {
        newRecordBanner.classList.toggle('hidden', !res.isNewRecord);
        if (res.isNewRecord) Audio.playGoldenCake();
      }

      killedByText.textContent = `Tevi pieveica: ${msg.killedBy}`;
      if (msg.killedBy && msg.killedBy !== 'Arēnas robeža' && msg.killedBy !== 'Sadursme') {
        revengeName = msg.killedBy;
      }
      coinsEarnedPill.textContent = `+${res.earned} 🪙  •  +${res.xpGained} XP  •  +${res.trophiesGained || 0} 🏆`;
      finalScore.textContent = msg.score;
      finalLength.textContent = msg.length;
      finalKills.textContent = msg.kills;
      const mins = Math.floor(msg.survivalSec / 60);
      const secs = msg.survivalSec % 60;
      const timeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
      finalTime.textContent = timeStr;
      lastRunStats = { score: msg.score, length: msg.length, kills: msg.kills, time: timeStr };

      // Calculate AAA Match Grade Stamp (S+ / S / A / B / C)
      const gradeStamp = document.getElementById('goGradeStamp');
      const gradeLetter = document.getElementById('goGradeLetter');
      const gradeTitle = document.getElementById('goGradeTitle');
      let gCls = 'grade-c', gLet = 'C', gTxt = 'IESĀCĒJS';
      if (msg.score >= 15000 || msg.kills >= 8) { gCls = 'grade-sp'; gLet = 'S+'; gTxt = 'LEĢENDA'; }
      else if (msg.score >= 5000 || msg.kills >= 5) { gCls = 'grade-s'; gLet = 'S'; gTxt = 'MEISTARS'; }
      else if (msg.score >= 1800 || msg.kills >= 3) { gCls = 'grade-a'; gLet = 'A'; gTxt = 'PRO'; }
      else if (msg.score >= 500 || msg.kills >= 1) { gCls = 'grade-b'; gLet = 'B'; gTxt = 'LABS STARTS'; }
      if (gradeStamp) gradeStamp.className = `go-grade-stamp ${gCls}`;
      if (gradeLetter) gradeLetter.textContent = gLet;
      if (gradeTitle) gradeTitle.textContent = gTxt;

      // Biggest Victim Highlight
      const goBestVictim = document.getElementById('goBestVictim');
      if (goBestVictim) {
        if (msg.bestVictimName && msg.bestVictimScore > 0) {
          goBestVictim.textContent = `⚔️ Lielākais upuris: ${msg.bestVictimName} (${msg.bestVictimScore} pkt)`;
          goBestVictim.classList.remove('hidden');
        } else {
          goBestVictim.classList.add('hidden');
        }
      }

      // Live League Progress Bar
      if (Prog.getLeagueInfo) {
        const li = Prog.getLeagueInfo();
        const goLeagueLabel = document.getElementById('goLeagueLabel');
        const goLeagueNext = document.getElementById('goLeagueNext');
        const goLeagueFill = document.getElementById('goLeagueFill');
        if (goLeagueLabel) {
          goLeagueLabel.textContent = li.next
            ? `${li.current.icon} ${li.current.name} → ${li.next.icon} ${li.next.name}`
            : `${li.current.icon} ${li.current.name} (MAX!)`;
        }
        if (goLeagueNext) {
          goLeagueNext.textContent = li.next
            ? `${li.trophies} / ${li.next.min} 🏆 (+${res.trophiesGained || 0})`
            : `${li.trophies} 🏆`;
        }
        if (goLeagueFill) goLeagueFill.style.width = `${li.pct}%`;
      }

      if (shareResultBtn) shareResultBtn.textContent = '📋 Kopēt rezultātu';
      gameOverOverlay.classList.remove('hidden');
    } else if (msg.type === 'state') {
      const nowPerf = performance.now();
      if (!localEngine && currState) {
        const deltaMs = nowPerf - lastStateTime;
        if (deltaMs > 10 && deltaMs < 120) {
          avgTickMs = avgTickMs * 0.85 + deltaMs * 0.15;
        }
      }
      if (msg.worms) {
        for (let i = 0; i < msg.worms.length; i++) {
          const w = msg.worms[i];
          if (typeof w.f === 'number') {
            const f = w.f;
            w.boosting = (f & 1) !== 0;
            w.dashing = (f & 2) !== 0;
            w.invuln = (f & 4) !== 0;
            w.leader = (f & 8) !== 0;
            w.bounty = (f & 16) !== 0;
            w.magnet = (f & 32) !== 0;
            w.speed = (f & 64) !== 0;
            w.x2 = (f & 128) !== 0;
            w.ghost = (f & 256) !== 0;
            w.freeze = (f & 512) !== 0;
            w.shield = (f & 1024) !== 0;
            w.slowed = (f & 2048) !== 0;
          }
        }
      }

      if (msg.leaderboard) lastLeaderboard = msg.leaderboard;
      else msg.leaderboard = lastLeaderboard;
      if (msg.minimap) lastMinimap = msg.minimap;
      else msg.minimap = lastMinimap;

      prevState = currState;
      currState = msg;
      worldRadius = msg.worldRadius || worldRadius;
      lastStateTime = nowPerf;
      if (!localEngine) {
        const st = typeof msg.t === 'number' ? msg.t : nowPerf;
        const sampleOffset = st - nowPerf;
        if (serverClockOffset === null || Math.abs(sampleOffset - serverClockOffset) > 400) {
          serverClockOffset = sampleOffset;
        } else {
          serverClockOffset = serverClockOffset * 0.94 + sampleOffset * 0.06;
        }
        stateBuffer.push({ st, time: nowPerf, state: msg });
        while (stateBuffer.length > 10) stateBuffer.shift();
      }

      if (!localEngine) {
        setModeBadge(true, msg.onlinePlayers || 0, msg.room || 'PUBLIC');
      }

      if (msg.eaten && msg.eaten.length > 0) {
        if (use3D && renderer3d && myWormId) {
          renderer3d.triggerEatPulse(myWormId, performance.now());
        }
        handleMissionCompleted(Prog.recordEat(msg.eaten.length));
        for (const e of msg.eaten) {
          spawnParticles(e.x, e.y, e.c, e.v >= 100 ? 24 : e.v >= 10 ? 9 : 5, e.v >= 100 ? 240 : 110);
          if (e.v >= 6) spawnFloatingText(e.x, e.y - 8, `+${e.v}`, e.v >= 100 ? '#ffbe0b' : '#ff9f1c');
          Audio.playEat(e.v);
        }
      }

      if (msg.events && msg.events.length > 0) {
        for (const ev of msg.events) {
          if (ev.type === 'kill') {
            spawnDeathBurst(ev.x, ev.y, ev.fx || 'default');
            pushKillToast(ev.killer, ev.victim);
            const myNick = (nicknameInput.value.trim() || 'Spēlētājs').slice(0, 16);
            if ((ev.killerId && ev.killerId === myWormId) || (!ev.killerId && ev.killer === myNick)) {
              recordMyKillStreak();
            }
            if (revengeName && ev.victim === revengeName && ev.killer === myNick) {
              revengeName = null;
              Prog.addCoins(100);
              Audio.playGoldenCake();
              showEventBanner(`💢 SALDA ATRIEBĪBA pret ${ev.victim}! (+100 🪙)`);
              checkAchievement('revenge_ok');
              refreshProfileUI();
            }
          } else if (ev.type === 'burst') {
            spawnDeathBurst(ev.x, ev.y);
          } else if (ev.type === 'banner') {
            showEventBanner(ev.text);
          } else if (ev.type === 'golden_cake') {
            spawnDeathBurst(ev.x, ev.y);
            Audio.playGoldenCake();
            showEventBanner(`🎂 ${ev.by} apēda Zelta Torti (+${ev.value})!`);
            if (ev.byId === myWormId) {
              Prog.addCoins(35);
              refreshProfileUI();
            }
          } else if (ev.type === 'br_win') {
            Audio.playGoldenCake();
            showEventBanner(`🏆 Battle Royale uzvarētājs: ${ev.winner}!`);
            if (ev.winnerId === myWormId) {
              Prog.addCoins(100);
              refreshProfileUI();
            }
          } else if (ev.type === 'bug_catch') {
            spawnParticles(ev.x, ev.y, '#00f5d4', 12, 170);
            if (ev.byId === myWormId) {
              Audio.playPowerup();
              const isFly = ev.kind === 'dragonfly';
              Prog.addCoins(isFly ? 12 : 8);
              handleMissionCompleted(Prog.recordBugCatch());
              spawnFloatingText(ev.x, ev.y - 12, isFly ? `🦋 +${ev.value} & Turbo!` : `🐞 +${ev.value}!`, '#00f5d4');
              refreshProfileUI();
            }
          } else if (ev.type === 'chest_open') {
            spawnDeathBurst(ev.x, ev.y);
            if (ev.byId === myWormId) {
              Audio.playGoldenCake();
              Prog.addCoins(30);
              Prog.addRubies(1);
              showEventBanner('🧰 Dārgumu lāde atvērta! (+30 🪙, +1 💎)');
              refreshProfileUI();
            }
          } else if (ev.type === 'shield_pop') {
            spawnDeathBurst(ev.x, ev.y);
            if (ev.byId === myWormId) {
              Audio.playPowerup();
              showEventBanner('🛡️ Burbuļa vairogs tevi izglāba!');
            }
          } else if (ev.type === 'bounty_kill') {
            spawnDeathBurst(ev.x, ev.y, ev.fx || 'default');
            Audio.playGoldenCake();
            showEventBanner(`💀 ${ev.killer} pieveica Meklēto Bosu ${ev.victim}! (+150 🪙, +5 💎)`);
            if (ev.killerId === myWormId) {
              Prog.addCoins(150);
              Prog.addRubies(5);
              checkAchievement('boss_slayer');
              recordMyKillStreak();
              refreshProfileUI();
            }
          } else if (ev.type === 'king_kill') {
            spawnDeathBurst(ev.x, ev.y, ev.fx || 'default');
            Audio.playGoldenCake();
            showEventBanner(`👑 ${ev.killer} gāza Arēnas Karali ${ev.victim}! (+200 🪙, +3 💎)`);
            if (ev.killerId === myWormId) {
              Prog.addCoins(200);
              Prog.addRubies(3);
              if (revengeName && ev.victim === revengeName) {
                revengeName = null;
                Prog.addCoins(100);
                checkAchievement('revenge_ok');
              }
              recordMyKillStreak();
              refreshProfileUI();
            }
          } else if (ev.type === 'dash_burst') {
            spawnParticles(ev.x, ev.y, '#00f5d4', 14, 190);
            if (ev.byId === myWormId) Audio.playDash();
          } else if (ev.type === 'ult_burst') {
            spawnDeathBurst(ev.x, ev.y);
            spawnParticles(ev.x, ev.y, '#ffbe0b', 28, 280);
            if (ev.byId === myWormId) {
              Audio.playGoldenCake();
              const ultNames = {
                shockwave: '💣 ŠOKA VILNIS aktivizēts!',
                cloak: '👻 ĒNU REŽĪMS aktivizēts!',
                feast: '🔥 SALDUMU EKSPLOZIJA!'
              };
              showEventBanner(ultNames[ev.ultType] || '💥 SUPER-SPĒJA!');
            }
          }
        }
      }

      updateHUD(msg);
    }
  }

  function startLocalFallback() {
    if (localEngine) return;
    if (ws) { try { ws.close(); } catch {} ws = null; }
    connected = true;
    connBanner.classList.add('hidden');
    setModeBadge(false);
    localEngine = new window.LocalGameEngine(handleMessage);
    updatePingUI();
  }

  function sendMsg(obj) {
    if (localEngine) localEngine.send(obj);
    else if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
  }

  function connect() {
    if (location.protocol === 'file:') { startLocalFallback(); return; }

    const customServer = new URLSearchParams(location.search).get('server');
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = customServer || `${proto}//${location.host}`;

    try { ws = new WebSocket(wsUrl); } catch { startLocalFallback(); return; }

    connBanner.textContent = 'Savienojas ar serveri...';
    connBanner.classList.remove('hidden');

    const fallbackTimer = setTimeout(() => {
      if (!everConnectedWS && !localEngine) startLocalFallback();
    }, 1800);

    ws.addEventListener('open', () => {
      clearTimeout(fallbackTimer);
      connected = true;
      everConnectedWS = true;
      connBanner.classList.add('hidden');
      setModeBadge(true, 0, 'PUBLIC');
      sendIdentify();
      startPingLoop();
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      handleMessage(msg);
    });

    ws.addEventListener('error', () => {
      if (!everConnectedWS) { clearTimeout(fallbackTimer); startLocalFallback(); }
    });

    ws.addEventListener('close', () => {
      if (!everConnectedWS) { clearTimeout(fallbackTimer); startLocalFallback(); return; }
      connected = false;
      isPlaying = false;
      connBanner.textContent = 'Savienojums pārtrūka. Mēģina pieslēgties...';
      connBanner.classList.remove('hidden');
      setTimeout(connect, 1800);
    });
  }

  function joinGame() {
    if (!connected) return;
    sendIdentify();
    const skin = window.WORM_SKINS[selectedSkinIdx];
    if (!Prog.isSkinUnlocked(skin)) return;
    Audio.unlock();
    const nick = nicknameInput.value.trim() || 'Spēlētājs';
    const clanTag = clanTagInput ? clanTagInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) : '';
    const clanColor = clanColorInput ? clanColorInput.value : '#00f5d4';
    const room = roomInput.value.trim().toUpperCase() || 'PUBLIC';
    localStorage.setItem('wormate_nick', nick);
    localStorage.setItem('wormate_clan', clanTag);
    localStorage.setItem('wormate_clan_col', clanColor);
    localStorage.setItem('wormate_room', room === 'PUBLIC' ? '' : room);

    let boostToUse = 'none';
    if (selectedStartBoost && selectedStartBoost !== 'none' && Prog.START_BOOSTS_META) {
      const bMeta = Prog.START_BOOSTS_META.find(b => b.id === selectedStartBoost);
      if (bMeta && bMeta.price > 0) {
        if (Prog.spendCoins(bMeta.price)) {
          boostToUse = bMeta.id;
          refreshProfileUI();
        } else {
          showEventBanner(`🪙 Nepietiek monētu starta bonusam (${bMeta.price} 🪙) — sāc bez bonusa!`);
        }
      }
      selectedStartBoost = 'none';
      if (startBoostSelector) {
        startBoostSelector.querySelectorAll('.boost-chip').forEach(b => b.classList.toggle('active', b.dataset.boost === 'none'));
      }
    }

    const myProf = Prog.getProfile();
    sendMsg({
      type: 'join',
      name: nick,
      clanTag,
      clanColor,
      startBoost: boostToUse,
      skin: skin.id,
      trail: myProf.selectedTrail || 'default',
      hat: myProf.selectedHat || 'none',
      playerId: myProf.playerId || '',
      friendIds: Array.isArray(myProf.friends) ? myProf.friends.map(f => f.id) : [],
      killFx: myProf.selectedKillFx || 'default',
      ultType: selectedUlt,
      room,
      mode: selectedMode,
      skills: myProf.skills
    });
  }

  function triggerDash() {
    if (!isPlaying || !connected) return;
    sendMsg({ type: 'dash' });
  }
  dashHudBtn.addEventListener('click', triggerDash);

  function triggerUltimate() {
    if (!isPlaying || !connected) return;
    sendMsg({ type: 'ultimate' });
  }
  if (ultHudBtn) ultHudBtn.addEventListener('click', triggerUltimate);
  if (mobUltBtn) {
    mobUltBtn.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); triggerUltimate(); }, { passive: false });
  }

  // Mobile virtual joystick & thumb buttons (true multi-touch with independent IDs!)
  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouchDevice && mobileControls) {
    mobileControls.classList.remove('hidden');
  }

  let joyTouchId = null;
  let boostTouchId = null;
  let freeSteerTouchId = null;

  const updateJoy = (clientX, clientY) => {
    if (!joyBase || !joyKnob) return;
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxDist = rect.width * 0.42;
    const clamped = Math.min(dist, maxDist);
    const ang = Math.atan2(dy, dx);
    joyKnob.style.transform = `translate(${Math.cos(ang) * clamped}px, ${Math.sin(ang) * clamped}px)`;
    if (dist > 5) inputAngle = ang;
  };

  if (joyBase && joyKnob) {
    joyBase.addEventListener('touchstart', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      freeSteerTouchId = null;
      updateJoy(t.clientX, t.clientY);
    }, { passive: false });
  }

  if (mobBoostBtn) {
    mobBoostBtn.addEventListener('touchstart', (e) => {
      e.stopPropagation();
      e.preventDefault();
      boostTouchId = e.changedTouches[0].identifier;
      mouseBoost = true;
    }, { passive: false });
    const endBoost = (e) => {
      e.stopPropagation();
      for (const t of e.changedTouches) {
        if (t.identifier === boostTouchId) {
          boostTouchId = null;
          mouseBoost = false;
          break;
        }
      }
    };
    mobBoostBtn.addEventListener('touchend', endBoost);
    mobBoostBtn.addEventListener('touchcancel', endBoost);
  }
  if (mobDashBtn) {
    mobDashBtn.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); triggerDash(); }, { passive: false });
  }

  playBtn.addEventListener('click', joinGame);
  respawnBtn.addEventListener('click', joinGame);
  backToMenuBtn.addEventListener('click', () => {
    gameOverOverlay.classList.add('hidden');
    if (spectateBar) spectateBar.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    refreshProfileUI();
  });
  if (spectateBtn) {
    spectateBtn.addEventListener('click', () => {
      gameOverOverlay.classList.add('hidden');
      if (spectateBar) spectateBar.classList.remove('hidden');
    });
  }
  if (shareResultBtn) {
    shareResultBtn.addEventListener('click', () => {
      const lg = Prog.getLeague ? Prog.getLeague(Prog.getProfile().trophies || 0) : { icon: '🥉', name: 'Bronza' };
      const text = `🐍 Wormate 3D Pro — mans rezultāts: ${lastRunStats.score} punkti | 📏 ${lastRunStats.length} garums | ⚔️ ${lastRunStats.kills} eliminēti | ⏱️ ${lastRunStats.time} | ${lg.icon} ${lg.name} līga!`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          shareResultBtn.textContent = '✅ Nokopēts!';
        }).catch(() => {
          shareResultBtn.textContent = '✅ Gatavs!';
        });
      }
    });
  }
  if (exitSpectateBtn) {
    exitSpectateBtn.addEventListener('click', () => {
      if (spectateBar) spectateBar.classList.add('hidden');
      menuOverlay.classList.remove('hidden');
      refreshProfileUI();
    });
  }
  nicknameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinGame(); });
  roomInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinGame(); });

  // Emotes (keys 1-4 or buttons)
  const EMOTE_KEYS = { Digit1: '😎', Digit2: '😂', Digit3: '🔥', Digit4: '💀' };
  function triggerEmote(icon) {
    if (!isPlaying) return;
    Audio.playEmote();
    sendMsg({ type: 'emote', icon });
  }
  document.querySelectorAll('.emote-btn').forEach(btn => {
    btn.addEventListener('click', () => triggerEmote(btn.dataset.emote));
  });

  // Mouse, keyboard & touch controls
  window.addEventListener('mousemove', (e) => {
    inputAngle = Math.atan2(e.clientY - height / 2, e.clientX - width / 2);
  });
  window.addEventListener('mousedown', (e) => {
    if (!isPlaying) return;
    if (e.button === 0) mouseBoost = true;
    else if (e.button === 2) triggerDash();
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouseBoost = false; });
  window.addEventListener('contextmenu', (e) => { if (isPlaying) e.preventDefault(); });

  window.addEventListener('keydown', (e) => {
    if (!isPlaying) return;
    if (e.code === 'Space') {
      keyBoost = true;
      e.preventDefault();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      triggerDash();
      e.preventDefault();
    } else if (e.code === 'KeyE') {
      triggerUltimate();
      e.preventDefault();
    } else if (EMOTE_KEYS[e.code]) {
      triggerEmote(EMOTE_KEYS[e.code]);
    }
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') keyBoost = false; });

  window.addEventListener('touchstart', (e) => {
    if (!isPlaying) return;
    if (e.target && e.target.closest && (e.target.closest('#mobileControls') || e.target.closest('button') || e.target.closest('.overlay'))) return;
    if (joyTouchId === null && freeSteerTouchId === null) {
      const t = e.changedTouches[0];
      freeSteerTouchId = t.identifier;
      inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!isPlaying) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        updateJoy(t.clientX, t.clientY);
        e.preventDefault();
        return;
      }
      if (t.identifier === freeSteerTouchId && joyTouchId === null) {
        inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
        e.preventDefault();
        return;
      }
    }
  }, { passive: false });

  const handleGlobalTouchEnd = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
      }
      if (t.identifier === freeSteerTouchId) {
        freeSteerTouchId = null;
      }
      if (t.identifier === boostTouchId) {
        boostTouchId = null;
        mouseBoost = false;
      }
    }
  };
  window.addEventListener('touchend', handleGlobalTouchEnd, { passive: true });
  window.addEventListener('touchcancel', handleGlobalTouchEnd, { passive: true });

  function sendInput(now) {
    if (!isPlaying || !connected) return;
    if (!localEngine && now - lastInputSent < 25) return;
    lastInputSent = now;
    sendMsg({
      type: 'input',
      angle: Math.round(inputAngle * 1000) / 1000,
      boosting: mouseBoost || keyBoost
    });
  }

  const GROWTH_TIERS = [
    { name: 'Mazulis', min: 0, max: 250 },
    { name: 'Iesācējs', min: 250, max: 750 },
    { name: 'Mednieks', min: 750, max: 2000 },
    { name: 'Plēsējs', min: 2000, max: 5000 },
    { name: '🐍 Kobra', min: 5000, max: 12000 },
    { name: '🔥 Milzis', min: 12000, max: 28000 },
    { name: '⚔️ Titāns', min: 28000, max: 65000 },
    { name: '👑 Imperators', min: 65000, max: 150000 },
    { name: '💎 Leģenda', min: 150000, max: 350000 },
    { name: '⚡ Saldumu Dievs', min: 350000, max: 1000000 }
  ];

  let lastHudUpdate = 0;
  let lastEffHtml = '';
  let lastLbHtml = '';

  function updateHUD(state) {
    if (!state.me) return;
    const nowMs = performance.now();
    if (nowMs - lastHudUpdate < 160) return;
    lastHudUpdate = nowMs;

    hudScore.textContent = state.me.score;
    hudLength.textContent = state.me.length;
    hudRank.textContent = `#${state.me.rank}/${state.me.totalWorms}`;
    hudKills.textContent = state.me.kills;

    if (dashHudBtn) {
      const cd = state.me.dashCooldown || 0;
      if (cd > 0) {
        dashHudBtn.classList.add('cooling');
        dashHudBtn.innerHTML = `🚀 <span>${Math.ceil(cd)}s</span>`;
      } else {
        dashHudBtn.classList.remove('cooling');
        dashHudBtn.innerHTML = '🚀 <span>GATAVS</span>';
      }
    }

    if (ultHudBtn) {
      const ch = Math.min(100, Math.floor(state.me.ultCharge || 0));
      const icons = { shockwave: '💣', cloak: '👻', feast: '🔥' };
      const ic = icons[state.me.ultType || selectedUlt] || '💥';
      ultHudBtn.style.setProperty('--ult-pct', `${ch}%`);
      if (ch >= 100) {
        ultHudBtn.classList.add('ready');
        ultHudBtn.innerHTML = `${ic} <span>GATAVS (E)</span>`;
      } else {
        ultHudBtn.classList.remove('ready');
        ultHudBtn.innerHTML = `${ic} <span>${ch}%</span>`;
      }
    }

    lbTitle.textContent = state.mode === 'royale'
      ? `🔥 Dzīvi: ${state.aliveCount || state.me.totalWorms}`
      : '🏆 Līderi';

    // Team Battle Tug-of-War HUD
    if (teamBar) {
      if (state.teamScores) {
        teamBar.classList.remove('hidden');
        const rS = state.teamScores.red || 0;
        const bS = state.teamScores.blue || 0;
        teamRedScore.textContent = `🔴 ${rS}`;
        teamBlueScore.textContent = `${bS} 🔵`;
        const tot = Math.max(1, rS + bS);
        teamRedFill.style.width = `${Math.round((rS / tot) * 100)}%`;
      } else {
        teamBar.classList.add('hidden');
      }
    }

    // Track score, multiplier & kill missions + Achievements live
    handleMissionCompleted(Prog.recordScore(state.me.score, state.me.length));
    if (state.me.score >= 12000) checkAchievement('giant12k');
    if (state.me.activeMult >= 20) checkAchievement('mult20');
    if (state.me.kills > lastKillsCount) {
      lastKillsCount = state.me.kills;
      handleMissionCompleted(Prog.recordKill(state.me.kills));
      checkAchievement('first_kill');
      if (state.me.kills >= 5) checkAchievement('killer5');

      const STREAKS = {
        2: { text: '🔥 DOUBLE KILL! (+25 🪙)', coins: 25 },
        3: { text: '⚡ TRIPLE KILL! (+50 🪙)', coins: 50 },
        4: { text: '💀 UNSTOPPABLE! (+80 🪙)', coins: 80 },
        5: { text: '👑 GODLIKE! (+120 🪙)', coins: 120 }
      };
      const st = STREAKS[state.me.kills] || (state.me.kills > 5 ? { text: `👑 ${state.me.kills}x GODLIKE! (+120 🪙)`, coins: 120 } : null);
      if (st) {
        Audio.playKillstreak(state.me.kills);
        Prog.addCoins(st.coins);
        showEventBanner(st.text);
        refreshProfileUI();
      }
    }

    // Continuous eating growth indicator (gradual early curve -> MEGA Titan!)
    const curRadius = 11 + Math.min(68, Math.max(0, (Math.pow(Math.max(20, state.me.score) + 450, 0.38) - Math.pow(470, 0.38)) * 0.48));
    const sizeMult = (curRadius / 11).toFixed(1);
    const megaTag = curRadius >= 48 ? '🔥 MEGA TITĀNS' : curRadius >= 30 ? '🐉 MEGA' : '🐍 Izmērs';
    hudTier.textContent = `${megaTag} ${sizeMult}x`;
    const growthPct = Math.min(100, Math.max(4, ((curRadius - 11) / 68) * 100));
    growthBarFill.style.width = `${growthPct}%`;

    let effHtml = '';
    if (state.me.activeMult && state.me.activeMult > 1) {
      effHtml += `<div class="mult-total-badge">💥 KOPĒJAIS REIZINĀTĀJS: x${state.me.activeMult}</div>`;
    }
    for (const [key, secs] of Object.entries(state.me.effects)) {
      if (secs > 0) {
        const meta = R.EFFECT_META[key];
        if (!meta) continue;
        const epct = Math.min(100, (secs / meta.max) * 100);
        effHtml += `
          <div class="effect-badge" style="border-color:${meta.color}">
            <span>${meta.label}</span>
            <div class="effect-bar-bg">
              <div class="effect-bar-fill" style="width:${epct}%;background:${meta.color}"></div>
            </div>
            <span style="color:${meta.color}">${Math.ceil(secs)}s</span>
          </div>
        `;
      }
    }
    if (effHtml !== lastEffHtml) {
      lastEffHtml = effHtml;
      activeEffectsEl.innerHTML = effHtml;
    }

    let lbHtml = '';
    for (const row of state.leaderboard) {
      const isMe = row.id === myWormId;
      const medal = row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : `${row.rank}.`;
      const topCls = row.rank <= 3 ? `top-${row.rank}` : '';
      const clanHtml = row.ct ? `<span class="lb-clan" style="color:${escapeHtml(row.cc || '#00f5d4')}">[${escapeHtml(row.ct)}]</span>` : '';
      lbHtml += `
        <li class="lb-item ${topCls} ${isMe ? 'me' : ''}">
          <span class="lb-left">
            <span class="lb-rank">${medal}</span>
            <span class="lb-name">${clanHtml}${escapeHtml(row.name)}</span>
          </span>
          <span class="lb-score">${row.score}</span>
        </li>
      `;
    }
    if (lbHtml !== lastLbHtml) {
      lastLbHtml = lbHtml;
      leaderboardList.innerHTML = lbHtml;
    }

    if (worldEventPill) {
      if (state.worldEvent && state.worldEvent.left > 0) {
        worldEventPill.textContent = `${state.worldEvent.label}  •  ${state.worldEvent.left}s`;
        worldEventPill.className = 'world-event-pill' +
          (state.worldEvent.type === 'turbo_storm' ? ' ev-turbo' : state.worldEvent.type === 'candy_rain' ? ' ev-candy' : '');
      } else {
        worldEventPill.classList.add('hidden');
      }
    }

    const myFriendIds = new Set((Prog.getProfile().friends || []).map(f => f.id));
    R.drawMinimap(minimapCtx, minimapCanvas, state, worldRadius, myWormId, revengeName, myFriendIds);
  }

  // Main render loop
  let lastFrameTime = performance.now();
  let fpsFrames = 0;
  let fpsLastCheck = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (document.hidden) {
      requestAnimationFrame(frame);
      return;
    }

    fpsFrames++;
    if (now - fpsLastCheck >= 500) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsLastCheck));
      if (fpsBadge) fpsBadge.textContent = `${fps} FPS`;
      fpsFrames = 0;
      fpsLastCheck = now;
    }

    if (!menuOverlay.classList.contains('hidden')) {
      renderSkinPreview(now);
    }
    if (creatorModal && !creatorModal.classList.contains('hidden')) {
      renderCreatorPreview(now);
    }

    sendInput(now);

    // Step local engine synchronously with requestAnimationFrame (100% jitter-free!)
    if (localEngine) {
      localEngine.stepFrame(dt);
    }

    if (currState) {
      // Snapshot Interpolation Buffer in WebSocket mode (eliminates all network/timer stop-start jitter!)
      let drawState = currState;
      let drawPrevState = prevState;
      let interpT = 1.0;

      if (!localEngine && stateBuffer.length >= 2 && serverClockOffset !== null) {
        const perfNow = performance.now();
        const renderServerTime = perfNow + serverClockOffset - RENDER_DELAY_MS;
        let idx = -1;
        for (let i = stateBuffer.length - 2; i >= 0; i--) {
          if (stateBuffer[i].st <= renderServerTime) { idx = i; break; }
        }
        if (idx >= 0) {
          const a = stateBuffer[idx];
          const b = stateBuffer[idx + 1];
          drawPrevState = a.state;
          drawState = b.state;
          const span = Math.max(1, b.st - a.st);
          interpT = Math.min(1.0, Math.max(0, (renderServerTime - a.st) / span));
        } else {
          drawPrevState = stateBuffer[0].state;
          drawState = stateBuffer[1].state;
          interpT = 0;
        }
      } else if (!localEngine) {
        interpT = Math.min(1.0, Math.max(0, (performance.now() - lastStateTime) / Math.max(16, avgTickMs)));
      }

      reusablePrevMap.clear();
      const prevMap = reusablePrevMap;
      if (!localEngine && drawPrevState && drawPrevState.worms) {
        for (const pw of drawPrevState.worms) prevMap.set(pw.id, pw);
      }

      let targetCamX = drawState.camX;
      let targetCamY = drawState.camY;
      let myWormObj = null;

      if (myWormId) {
        myWormObj = drawState.worms.find(w => w.id === myWormId);
        if (myWormObj && myWormObj.segs.length >= 2) {
          const pw = prevMap.get(myWormId);
          if (pw && pw.segs.length >= 2) {
            targetCamX = R.lerp(pw.segs[0], myWormObj.segs[0], interpT);
            targetCamY = R.lerp(pw.segs[1], myWormObj.segs[1], interpT);
          } else {
            targetCamX = myWormObj.segs[0];
            targetCamY = myWormObj.segs[1];
          }
        }
      }

      if (myWormObj) {
        // Lock camera directly onto player's exact interpolated head -> zero head vibration!
        camX = targetCamX;
        camY = targetCamY;
      } else {
        const camFollow = Math.min(1, dt * 8);
        camX += (targetCamX - camX) * camFollow;
        camY += (targetCamY - camY) * camFollow;
      }

      let targetZoom = 1.0;
      if (myWormObj) {
        const visionLvl = (Prog.getProfile().skills && Prog.getProfile().skills.vision) || 1;
        const visionZoomMult = 1 - (visionLvl - 1) * 0.045;
        targetZoom = Math.max(0.28, (1.14 / (1 + (myWormObj.radius - 11.5) * 0.032)) * visionZoomMult);
        if (currState.me && currState.me.effects.radar > 0) targetZoom *= 0.72;
      } else {
        targetZoom = 0.85;
      }
      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4);

      if (use3D && renderer3d) {
        renderer3d.renderFrame({
          state: drawState,
          prevMap,
          interpT,
          now,
          dt,
          camX,
          camY,
          camZoom,
          worldRadius,
          myWormId,
          floatingTexts
        });
      } else {
        R.drawBackground(ctx, width, height, camX, camY, camZoom, worldRadius, now);
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-camX, -camY);

        const halfVW = (width / 2) / camZoom + 60;
        const halfVH = (height / 2) / camZoom + 60;
        const viewBounds = {
          minX: camX - halfVW,
          maxX: camX + halfVW,
          minY: camY - halfVH,
          maxY: camY + halfVH,
          zoom: camZoom
        };

        if (drawState.portals && R.drawPortals) R.drawPortals(ctx, drawState.portals, now);
        for (const f of drawState.foods) {
          if (f[1] < viewBounds.minX || f[1] > viewBounds.maxX || f[2] < viewBounds.minY || f[2] > viewBounds.maxY) continue;
          R.drawSweet(ctx, f, now, camZoom);
        }
        if (drawState.chests) {
          for (const ch of drawState.chests) R.drawChest(ctx, ch, now);
        }
        if (drawState.goldenCake) R.drawGoldenCake(ctx, drawState.goldenCake, now);
        for (const p of drawState.powerups) R.drawPowerup(ctx, p, now, camZoom);
        if (drawState.creatures) {
          for (const c of drawState.creatures) R.drawCreature(ctx, c, now);
        }

        // Live electromagnetic tractor beams pulling nearby sweets into magnetized snakes!
        if (R.drawMagnetPullBeams) {
          for (const w of drawState.worms) {
            if (w.magnet) R.drawMagnetPullBeams(ctx, w, prevMap.get(w.id), interpT, drawState.foods, now);
          }
        }

        const pickTrailColor = (w) => {
          const tObj = Prog.TRAILS_META.find(x => x.id === w.trail) || Prog.TRAILS_META[0];
          return tObj.colors[Math.floor(Math.random() * tObj.colors.length)];
        };

        const myFriendIdSet = new Set((Prog.getProfile().friends || []).map(f => f.id));
        for (const w of drawState.worms) {
          if (w.id === myWormId) continue;
          const tail = R.drawWorm(ctx, w, prevMap.get(w.id), interpT, now, myWormId, revengeName, viewBounds, myFriendIdSet);
          if ((w.boosting || w.dashing) && tail && Math.random() < (w.dashing ? 0.85 : 0.4)) {
            spawnParticles(tail.tailX, tail.tailY, w.dashing ? '#00f5d4' : pickTrailColor(w), w.dashing ? 2 : 1, 65);
          }
        }
        if (myWormObj) {
          const tail = R.drawWorm(ctx, myWormObj, prevMap.get(myWormId), interpT, now, myWormId, null, viewBounds, myFriendIdSet);
          if ((myWormObj.boosting || myWormObj.dashing || myWormObj.trail !== 'default') && tail) {
            const chance = myWormObj.dashing ? 0.95 : myWormObj.boosting ? 0.65 : 0.25;
            if (Math.random() < chance) {
              spawnParticles(tail.tailX, tail.tailY, myWormObj.dashing ? '#00f5d4' : pickTrailColor(myWormObj), myWormObj.dashing ? 2 : 1, 75);
            }
          }
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          if (sw.life <= 0) {
            shockwaves[i] = shockwaves[shockwaves.length - 1];
            shockwaves.pop();
            continue;
          }
          const progress = 1 - sw.life / sw.maxLife;
          const curR = R.lerp(16, sw.maxR, progress);
          const colPrefix = sw.color || 'rgba(255, 190, 11, ';
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
          ctx.strokeStyle = `${colPrefix}${((1 - progress) * 0.78).toFixed(2)})`;
          ctx.lineWidth = 6 * (1 - progress) + 1.5;
          ctx.stroke();

          if (sw.bolt) {
            ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - progress).toFixed(2)})`;
            ctx.lineWidth = 2.6 * (1 - progress) + 1;
            for (let b = 0; b < 6; b++) {
              const ba = b * (Math.PI / 3) + progress * 0.6;
              ctx.beginPath();
              ctx.moveTo(sw.x, sw.y);
              const mx = sw.x + Math.cos(ba + 0.2) * curR * 0.55;
              const my = sw.y + Math.sin(ba + 0.2) * curR * 0.55;
              ctx.lineTo(mx, my);
              ctx.lineTo(sw.x + Math.cos(ba) * curR * 1.08, sw.y + Math.sin(ba) * curR * 1.08);
              ctx.stroke();
            }
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            pt.shape = null;
            particles[i] = particles[particles.length - 1];
            particles.pop();
            particlePool.push(pt);
            continue;
          }
          pt.x += pt.vx * dt; pt.y += pt.vy * dt;
          pt.vx *= 0.92; pt.vy *= 0.92;
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          if (pt.shape === 'confetti') {
            pt.rot = (pt.rot || 0) + (pt.vrot || 6) * dt;
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            ctx.fillStyle = pt.color;
            ctx.fillRect(-pt.r, -pt.r * 0.45, pt.r * 2, pt.r * 0.9);
            ctx.restore();
          } else if (pt.shape === 'heart') {
            const s = pt.r;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y + s * 0.55);
            ctx.bezierCurveTo(pt.x - s, pt.y - s * 0.1, pt.x - s * 0.6, pt.y - s * 0.95, pt.x, pt.y - s * 0.35);
            ctx.bezierCurveTo(pt.x + s * 0.6, pt.y - s * 0.95, pt.x + s, pt.y - s * 0.1, pt.x, pt.y + s * 0.55);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fillStyle = pt.color;
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;

        const ftScale = camZoom < 0.9 ? Math.min(2.4, 0.9 / Math.max(0.32, camZoom)) : 1;
        ctx.font = `700 ${Math.round(16 * ftScale)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5 * ftScale;
        ctx.strokeStyle = '#ffffff';
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.life -= dt;
          if (ft.life <= 0) {
            floatingTexts[i] = floatingTexts[floatingTexts.length - 1];
            floatingTexts.pop();
            continue;
          }
          ft.y -= 38 * ftScale * dt;
          ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        if (R.drawDirectionalArrows) {
          let kingPos = null;
          let revengePos = null;
          const friendPositions = [];
          if (currState.minimap && currState.minimap.worms) {
            for (const mw of currState.minimap.worms) {
              if (mw.id === myWormId) continue;
              if (mw.leader && !mw.bounty) kingPos = mw;
              if (revengeName && mw.name === revengeName) revengePos = mw;
              if (mw.pid && myFriendIdSet.has(mw.pid)) friendPositions.push(mw);
            }
          }
          R.drawDirectionalArrows(ctx, width, height, camX, camY, camZoom, currState.goldenCake, currState.bountyPos, now, kingPos, revengePos, friendPositions);
        }

        // Dynamic Speed-Lines around screen edges when Boosting or Dashing!
        if (R.drawSpeedLines && isPlaying && myWormId) {
          const meW = currState.worms.find(w => w.id === myWormId);
          const wantLines = meW && (meW.dashing || meW.boosting || meW.speed);
          const targetA = wantLines ? (meW.dashing ? 1.0 : 0.62) : 0;
          speedLineAlpha += (targetA - speedLineAlpha) * Math.min(1, dt * 8);
          if (speedLineAlpha > 0.02) {
            R.drawSpeedLines(ctx, width, height, speedLineAlpha, Boolean(meW && meW.dashing), now);
          }
        }
      }
    } else if (use3D && renderer3d) {
      renderer3d.renderFrame({
        state: null, prevMap: new Map(), interpT: 0, now, dt,
        camX: 0, camY: 0, camZoom: 1, worldRadius, myWormId: null, floatingTexts
      });
    } else {
      R.drawBackground(ctx, width, height, 0, 0, 1, worldRadius, now);
    }

    requestAnimationFrame(frame);
  }

  connect();
  requestAnimationFrame(frame);
})();
