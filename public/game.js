(() => {
  const R = window.GameRenderer;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvas3d = document.getElementById('gameCanvas3d');
  const overlayCanvas = document.getElementById('overlayCanvas');
  const minimapCanvas = document.getElementById('minimapCanvas');
  const minimapCtx = minimapCanvas.getContext('2d');
  const skinPreviewCanvas = document.getElementById('skinPreviewCanvas');
  const skinPreviewCtx = skinPreviewCanvas.getContext('2d');

  // UI elements
  const menuOverlay = document.getElementById('menuOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const hud = document.getElementById('hud');
  const connBanner = document.getElementById('connBanner');
  const modeBadge = document.getElementById('modeBadge');
  const killFeed = document.getElementById('killFeed');
  const nicknameInput = document.getElementById('nicknameInput');
  const playBtn = document.getElementById('playBtn');
  const respawnBtn = document.getElementById('respawnBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const prevSkinBtn = document.getElementById('prevSkinBtn');
  const nextSkinBtn = document.getElementById('nextSkinBtn');
  const skinNameLabel = document.getElementById('skinNameLabel');
  const soundToggle = document.getElementById('soundToggle');
  const graphicsToggle = document.getElementById('graphicsToggle');

  // Initialize Pro 3D WebGL Renderer (default ON when supported)
  let renderer3d = null;
  let use3D = localStorage.getItem('wormate_3d') !== '0';
  if (window.THREE && window.GameRenderer3D) {
    try {
      renderer3d = new window.GameRenderer3D(canvas3d, overlayCanvas);
    } catch (e) {
      console.warn('WebGL 3D init failed, falling back to 2D:', e);
      use3D = false;
    }
  } else {
    use3D = false;
  }

  function applyGraphicsMode() {
    if (use3D && renderer3d) {
      canvas3d.classList.remove('hidden');
      overlayCanvas.classList.remove('hidden');
      canvas.classList.add('hidden');
      graphicsToggle.textContent = '3D';
    } else {
      canvas3d.classList.add('hidden');
      overlayCanvas.classList.add('hidden');
      canvas.classList.remove('hidden');
      graphicsToggle.textContent = '2D';
    }
  }
  applyGraphicsMode();

  graphicsToggle.addEventListener('click', () => {
    if (!renderer3d) return;
    use3D = !use3D;
    localStorage.setItem('wormate_3d', use3D ? '1' : '0');
    applyGraphicsMode();
  });

  const leaderboardList = document.getElementById('leaderboardList');
  const hudScore = document.getElementById('hudScore');
  const hudLength = document.getElementById('hudLength');
  const hudTier = document.getElementById('hudTier');
  const growthBarFill = document.getElementById('growthBarFill');
  const hudRank = document.getElementById('hudRank');
  const hudKills = document.getElementById('hudKills');
  const activeEffectsEl = document.getElementById('activeEffects');

  const killedByText = document.getElementById('killedByText');
  const finalScore = document.getElementById('finalScore');
  const finalLength = document.getElementById('finalLength');
  const finalKills = document.getElementById('finalKills');
  const finalTime = document.getElementById('finalTime');

  // User preferences
  let selectedSkinIdx = Number(localStorage.getItem('wormate_skin_idx') || 0) % window.WORM_SKINS.length;
  nicknameInput.value = localStorage.getItem('wormate_nick') || '';
  let soundEnabled = localStorage.getItem('wormate_sound') !== '0';
  soundToggle.textContent = soundEnabled ? '🔊' : '🔇';

  // Procedural Web Audio API sound engine
  let audioCtx = null;
  let lastEatSoundTime = 0;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playEatSound(value) {
    const nowMs = performance.now();
    if (nowMs - lastEatSoundTime < 55) return;
    lastEatSoundTime = nowMs;
    const ac = ensureAudio();
    if (!ac) return;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const baseFreq = value >= 10 ? 520 : 420;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 140, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, ac.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.09);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.095);
  }

  function playPowerupSound() {
    const ac = ensureAudio();
    if (!ac) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      const t = ac.currentTime + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  function playDeathSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(75, ac.currentTime + 0.42);
    gain.gain.setValueAtTime(0.11, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.44);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.45);
  }

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('wormate_sound', soundEnabled ? '1' : '0');
    soundToggle.textContent = soundEnabled ? '🔊' : '🔇';
  });

  // HiDPI canvas resize
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (renderer3d) renderer3d.resize(width, height);
  }
  window.addEventListener('resize', resize);
  resize();

  // State
  let ws = null;
  let localEngine = null;
  let connected = false;
  let everConnectedWS = false;
  let worldRadius = 2600;
  let myWormId = null;
  let isPlaying = false;

  let prevState = null;
  let currState = null;
  let lastStateTime = performance.now();
  const SERVER_TICK_MS = 1000 / 30;

  let camX = 0;
  let camY = 0;
  let camZoom = 1;

  // Controls
  let inputAngle = 0;
  let mouseBoost = false;
  let keyBoost = false;
  let lastInputSent = 0;

  // Visual FX
  const particles = [];
  const shockwaves = [];
  const floatingTexts = [];
  const BURST_COLORS = ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'];

  function spawnParticles(x, y, color, count = 6, speedMax = 140) {
    if (use3D && renderer3d) {
      renderer3d.spawnParticles(x, y, color, count, speedMax);
      return;
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * speedMax;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4,
        color: color || BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)],
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.73
      });
    }
  }

  function spawnDeathBurst(x, y) {
    spawnParticles(x, y, null, 22, 240);
    if (use3D && renderer3d) {
      renderer3d.spawnShockwave(x, y);
    } else {
      shockwaves.push({ x, y, r: 16, maxR: 130, life: 0.48, maxLife: 0.48 });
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

  function pushKillToast(killer, victim) {
    if (!isPlaying) return;
    const el = document.createElement('div');
    el.className = 'kill-toast';
    el.innerHTML = `<span class="killer">${escapeHtml(killer)}</span> pieveica <span class="victim">${escapeHtml(victim)}</span>!`;
    killFeed.appendChild(el);
    while (killFeed.children.length > 3) {
      killFeed.removeChild(killFeed.firstChild);
    }
    setTimeout(() => el.remove(), 3600);
  }

  // Skin selector preview
  function updateSkinLabel() {
    const skin = window.WORM_SKINS[selectedSkinIdx];
    skinNameLabel.textContent = skin.label;
    localStorage.setItem('wormate_skin_idx', String(selectedSkinIdx));
  }
  updateSkinLabel();

  prevSkinBtn.addEventListener('click', () => {
    selectedSkinIdx = (selectedSkinIdx - 1 + window.WORM_SKINS.length) % window.WORM_SKINS.length;
    updateSkinLabel();
  });

  nextSkinBtn.addEventListener('click', () => {
    selectedSkinIdx = (selectedSkinIdx + 1) % window.WORM_SKINS.length;
    updateSkinLabel();
  });

  function renderSkinPreview(t) {
    const pctx = skinPreviewCtx;
    const pw = skinPreviewCanvas.width;
    const ph = skinPreviewCanvas.height;
    pctx.clearRect(0, 0, pw, ph);

    const skin = window.WORM_SKINS[selectedSkinIdx];
    const segCount = 16;
    const radius = 17;
    const startX = 195;
    const baseY = ph / 2 + 2;

    const pts = [];
    for (let i = 0; i < segCount; i++) {
      pts.push({
        x: startX - i * 10.5,
        y: baseY + Math.sin(t * 0.0055 - i * 0.45) * 11
      });
    }

    for (let i = segCount - 1; i >= 0; i--) {
      const p = pts[i];
      const segR = i > segCount - 4 ? radius * (0.65 + (segCount - i) * 0.09) : radius;
      pctx.beginPath();
      pctx.arc(p.x, p.y, segR, 0, Math.PI * 2);
      pctx.fillStyle = skin.colorAt(i);
      pctx.fill();
      pctx.beginPath();
      pctx.arc(p.x - segR * 0.25, p.y - segR * 0.28, segR * 0.42, 0, Math.PI * 2);
      pctx.fillStyle = 'rgba(255,255,255,0.28)';
      pctx.fill();
    }

    R.drawWormEyes(pctx, pts[0].x, pts[0].y, 0, radius, false, false);
  }

  // Networking & Local Fallback
  function setModeBadge(isOnline, onlineCount = 0) {
    if (isOnline) {
      modeBadge.className = 'mode-badge online';
      modeBadge.textContent = `🟢 Tiešsaistē • ${onlineCount} spēlētāji`;
    } else {
      modeBadge.className = 'mode-badge offline';
      modeBadge.textContent = '🤖 Lokālais režīms (AI)';
    }
  }

  function handleMessage(msg) {
    if (msg.type === 'welcome') {
      worldRadius = msg.worldRadius || 2600;
    } else if (msg.type === 'joined') {
      myWormId = msg.wormId;
      isPlaying = true;
      menuOverlay.classList.add('hidden');
      gameOverOverlay.classList.add('hidden');
      hud.classList.remove('hidden');
    } else if (msg.type === 'powerup') {
      playPowerupSound();
      const names = {
        magnet: '🧲 Magnēts!',
        x2: '⭐ x2 Punkti!',
        speed: '⚡ Turbo ātrums!',
        radar: '🔭 Radars!'
      };
      spawnFloatingText(camX, camY - 40, names[msg.effect] || 'Power-Up!', '#8338ec');
    } else if (msg.type === 'dead') {
      isPlaying = false;
      myWormId = null;
      playDeathSound();
      hud.classList.add('hidden');
      killedByText.textContent = `Tevi pieveica: ${msg.killedBy}`;
      finalScore.textContent = msg.score;
      finalLength.textContent = msg.length;
      finalKills.textContent = msg.kills;
      const mins = Math.floor(msg.survivalSec / 60);
      const secs = msg.survivalSec % 60;
      finalTime.textContent = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
      gameOverOverlay.classList.remove('hidden');
    } else if (msg.type === 'state') {
      prevState = currState;
      currState = msg;
      lastStateTime = performance.now();

      if (!localEngine) {
        setModeBadge(true, msg.onlinePlayers || 0);
      }

      if (msg.eaten && msg.eaten.length > 0) {
        if (use3D && renderer3d && myWormId) {
          renderer3d.triggerEatPulse(myWormId, performance.now());
        }
        for (const e of msg.eaten) {
          spawnParticles(e.x, e.y, e.c, e.v >= 10 ? 9 : 5, 110);
          if (e.v >= 6) spawnFloatingText(e.x, e.y - 8, `+${e.v}`, '#ff9f1c');
          playEatSound(e.v);
        }
      }

      if (msg.events && msg.events.length > 0) {
        for (const ev of msg.events) {
          spawnDeathBurst(ev.x, ev.y);
          if (ev.type === 'kill') {
            pushKillToast(ev.killer, ev.victim);
          }
        }
      }

      updateHUD(msg);
    }
  }

  function startLocalFallback() {
    if (localEngine) return;
    if (ws) {
      try { ws.close(); } catch {}
      ws = null;
    }
    connected = true;
    connBanner.classList.add('hidden');
    setModeBadge(false);
    localEngine = new window.LocalGameEngine(handleMessage);
  }

  function sendMsg(obj) {
    if (localEngine) {
      localEngine.send(obj);
    } else if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(obj));
    }
  }

  function connect() {
    if (location.protocol === 'file:') {
      startLocalFallback();
      return;
    }

    // Allow pointing static frontend to a remote multiplayer server via ?server=wss://...
    const customServer = new URLSearchParams(location.search).get('server');
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = customServer || `${proto}//${location.host}`;

    try {
      ws = new WebSocket(wsUrl);
    } catch {
      startLocalFallback();
      return;
    }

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
      setModeBadge(true, 0);
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      handleMessage(msg);
    });

    ws.addEventListener('error', () => {
      if (!everConnectedWS) {
        clearTimeout(fallbackTimer);
        startLocalFallback();
      }
    });

    ws.addEventListener('close', () => {
      if (!everConnectedWS) {
        clearTimeout(fallbackTimer);
        startLocalFallback();
        return;
      }
      connected = false;
      isPlaying = false;
      connBanner.textContent = 'Savienojums pārtrūka. Mēģina pieslēgties...';
      connBanner.classList.remove('hidden');
      setTimeout(connect, 1800);
    });
  }

  function joinGame() {
    if (!connected) return;
    ensureAudio();
    const nick = nicknameInput.value.trim() || 'Spēlētājs';
    localStorage.setItem('wormate_nick', nick);
    const skin = window.WORM_SKINS[selectedSkinIdx].id;
    sendMsg({ type: 'join', name: nick, skin });
  }

  playBtn.addEventListener('click', joinGame);
  respawnBtn.addEventListener('click', joinGame);
  backToMenuBtn.addEventListener('click', () => {
    gameOverOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
  });
  nicknameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') joinGame();
  });

  // Mouse, keyboard & touch controls
  window.addEventListener('mousemove', (e) => {
    inputAngle = Math.atan2(e.clientY - height / 2, e.clientX - width / 2);
  });

  window.addEventListener('mousedown', (e) => {
    if (e.button === 0 && isPlaying) mouseBoost = true;
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseBoost = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && isPlaying) {
      keyBoost = true;
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') keyBoost = false;
  });

  window.addEventListener('touchstart', (e) => {
    if (!isPlaying) return;
    const t = e.touches[0];
    inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
    if (e.touches.length >= 2) mouseBoost = true;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!isPlaying) return;
    const t = e.touches[0];
    inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) mouseBoost = false;
  }, { passive: true });

  function sendInput(now) {
    if (!isPlaying || !connected) return;
    if (now - lastInputSent < 33) return;
    lastInputSent = now;
    sendMsg({
      type: 'input',
      angle: Math.round(inputAngle * 1000) / 1000,
      boosting: mouseBoost || keyBoost
    });
  }

  // Growth tiers for visual progression
  const GROWTH_TIERS = [
    { name: 'Mazulis', min: 0, max: 120 },
    { name: 'Mednieks', min: 120, max: 350 },
    { name: 'Milzis', min: 350, max: 850 },
    { name: 'Titāns', min: 850, max: 1800 },
    { name: '👑 Leģenda', min: 1800, max: 4000 }
  ];

  // HUD updates
  function updateHUD(state) {
    if (!state.me) return;

    hudScore.textContent = state.me.score;
    hudLength.textContent = state.me.length;
    hudRank.textContent = `#${state.me.rank}/${state.me.totalWorms}`;
    hudKills.textContent = state.me.kills;

    let tier = GROWTH_TIERS[0];
    for (const t of GROWTH_TIERS) {
      if (state.me.score >= t.min) tier = t;
    }
    hudTier.textContent = tier.name;
    const pct = Math.min(100, Math.max(6, ((state.me.score - tier.min) / (tier.max - tier.min)) * 100));
    growthBarFill.style.width = `${pct}%`;

    let effHtml = '';
    for (const [key, secs] of Object.entries(state.me.effects)) {
      if (secs > 0) {
        const meta = R.EFFECT_META[key];
        const pct = Math.min(100, (secs / meta.max) * 100);
        effHtml += `
          <div class="effect-badge">
            <span>${meta.label}</span>
            <div class="effect-bar-bg">
              <div class="effect-bar-fill" style="width:${pct}%;background:${meta.color}"></div>
            </div>
            <span>${Math.ceil(secs)}s</span>
          </div>
        `;
      }
    }
    activeEffectsEl.innerHTML = effHtml;

    let lbHtml = '';
    for (const row of state.leaderboard) {
      const isMe = row.id === myWormId;
      const medal = row.rank === 1 ? '👑' : `${row.rank}.`;
      lbHtml += `
        <li class="lb-item ${isMe ? 'me' : ''}">
          <span class="lb-left">
            <span class="lb-rank">${medal}</span>
            <span class="lb-name">${escapeHtml(row.name)}</span>
          </span>
          <span class="lb-score">${row.score}</span>
        </li>
      `;
    }
    leaderboardList.innerHTML = lbHtml;

    R.drawMinimap(minimapCtx, minimapCanvas, state, worldRadius, myWormId);
  }

  // Main render loop (60/120+ FPS with smooth snapshot interpolation)
  let lastFrameTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!menuOverlay.classList.contains('hidden')) {
      renderSkinPreview(now);
    }

    sendInput(now);

    if (currState) {
      const interpT = Math.min(1.25, Math.max(0, (now - lastStateTime) / SERVER_TICK_MS));
      const prevMap = new Map();
      if (prevState && prevState.worms) {
        for (const pw of prevState.worms) prevMap.set(pw.id, pw);
      }

      let targetCamX = currState.camX;
      let targetCamY = currState.camY;
      let myWormObj = null;

      if (myWormId) {
        myWormObj = currState.worms.find(w => w.id === myWormId);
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

      camX += (targetCamX - camX) * Math.min(1, dt * 11);
      camY += (targetCamY - camY) * Math.min(1, dt * 11);

      let targetZoom = 1.0;
      if (myWormObj) {
        targetZoom = Math.max(0.46, 1.12 - (myWormObj.radius - 11.5) * 0.019);
        if (currState.me && currState.me.effects.radar > 0) targetZoom *= 0.72;
      } else {
        targetZoom = 0.85;
      }
      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4);

      if (use3D && renderer3d) {
        renderer3d.renderFrame({
          state: currState,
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

        for (const f of currState.foods) R.drawSweet(ctx, f, now);
        for (const p of currState.powerups) R.drawPowerup(ctx, p, now);

        // Draw other worms, then player's worm on top
        for (const w of currState.worms) {
          if (w.id === myWormId) continue;
          const pts = R.drawWorm(ctx, w, prevMap.get(w.id), interpT, now, myWormId);
          if (w.boosting && pts && pts.length > 2 && Math.random() < 0.35) {
            const tail = pts[pts.length - 1];
            spawnParticles(tail.x, tail.y, w.speed ? '#3a86ff' : '#ffbe0b', 1, 55);
          }
        }
        if (myWormObj) {
          const pts = R.drawWorm(ctx, myWormObj, prevMap.get(myWormId), interpT, now, myWormId);
          if (myWormObj.boosting && pts && pts.length > 2 && Math.random() < 0.5) {
            const tail = pts[pts.length - 1];
            spawnParticles(tail.x, tail.y, myWormObj.speed ? '#3a86ff' : '#ffbe0b', 1, 65);
          }
        }

        // Shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          if (sw.life <= 0) {
            shockwaves.splice(i, 1);
            continue;
          }
          const progress = 1 - sw.life / sw.maxLife;
          const r = R.lerp(16, sw.maxR, progress);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 190, 11, ${(1 - progress) * 0.7})`;
          ctx.lineWidth = 6 * (1 - progress) + 1;
          ctx.stroke();
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= 0.92;
          pt.vy *= 0.92;

          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating texts
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.life -= dt;
          if (ft.life <= 0) {
            floatingTexts.splice(i, 1);
            continue;
          }
          ft.y -= 38 * dt;
          ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
          ctx.font = '700 16px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#ffffff';
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      }
    } else if (use3D && renderer3d) {
      renderer3d.renderFrame({
        state: null,
        prevMap: new Map(),
        interpT: 0,
        now,
        dt,
        camX: 0,
        camY: 0,
        camZoom: 1,
        worldRadius,
        myWormId: null,
        floatingTexts
      });
    } else {
      R.drawBackground(ctx, width, height, 0, 0, 1, worldRadius, now);
    }

    requestAnimationFrame(frame);
  }

  connect();
  requestAnimationFrame(frame);
})();
