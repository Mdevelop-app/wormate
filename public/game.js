(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const minimapCanvas = document.getElementById('minimapCanvas');
  const minimapCtx = minimapCanvas.getContext('2d');
  const skinPreviewCanvas = document.getElementById('skinPreviewCanvas');
  const skinPreviewCtx = skinPreviewCanvas.getContext('2d');

  // UI elements
  const menuOverlay = document.getElementById('menuOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const hud = document.getElementById('hud');
  const connBanner = document.getElementById('connBanner');
  const nicknameInput = document.getElementById('nicknameInput');
  const playBtn = document.getElementById('playBtn');
  const respawnBtn = document.getElementById('respawnBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const prevSkinBtn = document.getElementById('prevSkinBtn');
  const nextSkinBtn = document.getElementById('nextSkinBtn');
  const skinNameLabel = document.getElementById('skinNameLabel');
  const soundToggle = document.getElementById('soundToggle');

  const leaderboardList = document.getElementById('leaderboardList');
  const hudScore = document.getElementById('hudScore');
  const hudRank = document.getElementById('hudRank');
  const hudKills = document.getElementById('hudKills');
  const activeEffectsEl = document.getElementById('activeEffects');

  const killedByText = document.getElementById('killedByText');
  const finalScore = document.getElementById('finalScore');
  const finalLength = document.getElementById('finalLength');
  const finalKills = document.getElementById('finalKills');
  const finalTime = document.getElementById('finalTime');

  // Local preferences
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
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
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
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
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

  // Canvas resize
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
  }
  window.addEventListener('resize', resize);
  resize();

  // Game state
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

  // Input state
  let mouseX = width / 2;
  let mouseY = height / 2;
  let inputAngle = 0;
  let mouseBoost = false;
  let keyBoost = false;
  let lastInputSent = 0;

  // Visual particles & floating score popups
  const particles = [];
  const floatingTexts = [];

  function spawnEatParticles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 95;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.42 + Math.random() * 0.2,
        maxLife: 0.62
      });
    }
  }

  function spawnFloatingText(x, y, text, color = '#248249') {
    floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85
    });
  }

  // Skin selector preview animation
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

    // Draw from tail to head
    for (let i = segCount - 1; i >= 0; i--) {
      const p = pts[i];
      const segR = i > segCount - 4 ? radius * (0.65 + (segCount - i) * 0.09) : radius;
      pctx.beginPath();
      pctx.arc(p.x, p.y, segR, 0, Math.PI * 2);
      pctx.fillStyle = skin.colorAt(i);
      pctx.fill();

      // Glossy highlight
      pctx.beginPath();
      pctx.arc(p.x - segR * 0.25, p.y - segR * 0.28, segR * 0.42, 0, Math.PI * 2);
      pctx.fillStyle = 'rgba(255,255,255,0.28)';
      pctx.fill();
    }

    // Cute eyes on head
    const head = pts[0];
    drawWormEyes(pctx, head.x, head.y, 0, radius);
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

      if (msg.eaten && msg.eaten.length > 0) {
        for (const e of msg.eaten) {
          spawnEatParticles(e.x, e.y, e.c, e.v >= 10 ? 9 : 5);
          if (e.v >= 6) {
            spawnFloatingText(e.x, e.y - 8, `+${e.v}`, '#ff9f1c');
          }
          playEatSound(e.v);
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
    localEngine = new window.LocalGameEngine(handleMessage);
  }

  function sendMsg(obj) {
    if (localEngine) {
      localEngine.send(obj);
    } else if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(obj));
    }
  }

  // WebSocket connection with automatic static-hosting fallback
  function connect() {
    if (location.protocol === 'file:') {
      startLocalFallback();
      return;
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
      ws = new WebSocket(`${proto}//${location.host}`);
    } catch {
      startLocalFallback();
      return;
    }

    connBanner.textContent = 'Savienojas ar serveri...';
    connBanner.classList.remove('hidden');

    const fallbackTimer = setTimeout(() => {
      if (!everConnectedWS && !localEngine) {
        startLocalFallback();
      }
    }, 1800);

    ws.addEventListener('open', () => {
      clearTimeout(fallbackTimer);
      connected = true;
      everConnectedWS = true;
      connBanner.classList.add('hidden');
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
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

  // Mouse & touch controls
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    inputAngle = Math.atan2(mouseY - height / 2, mouseX - width / 2);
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

  canvas.addEventListener('touchstart', (e) => {
    if (!isPlaying) return;
    const t = e.touches[0];
    inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
    if (e.touches.length >= 2) mouseBoost = true;
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (!isPlaying) return;
    const t = e.touches[0];
    inputAngle = Math.atan2(t.clientY - height / 2, t.clientX - width / 2);
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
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

  // HUD updates
  const EFFECT_META = {
    magnet: { label: '🧲 Magnēts', color: '#ff4d6d', max: 14 },
    x2: { label: '⭐ x2 Punkti', color: '#ff9f1c', max: 15 },
    speed: { label: '⚡ Turbo', color: '#3a86ff', max: 10 },
    radar: { label: '🔭 Radars', color: '#8338ec', max: 14 }
  };

  function updateHUD(state) {
    if (!state.me) return;

    hudScore.textContent = state.me.score;
    hudRank.textContent = `#${state.me.rank}/${state.me.totalWorms}`;
    hudKills.textContent = state.me.kills;

    // Active effects
    let effHtml = '';
    for (const [key, secs] of Object.entries(state.me.effects)) {
      if (secs > 0) {
        const meta = EFFECT_META[key];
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

    // Leaderboard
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

    drawMinimap(state);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function drawMinimap(state) {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const cx = mw / 2;
    const cy = mh / 2;
    const r = mw / 2 - 6;

    minimapCtx.clearRect(0, 0, mw, mh);

    // Arena circle
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, r, 0, Math.PI * 2);
    minimapCtx.fillStyle = 'rgba(230, 244, 214, 0.85)';
    minimapCtx.fill();
    minimapCtx.lineWidth = 2;
    minimapCtx.strokeStyle = '#ff595e';
    minimapCtx.stroke();

    // Powerups
    for (const p of state.minimap.powerups) {
      const px = cx + (p.x / worldRadius) * r;
      const py = cy + (p.y / worldRadius) * r;
      minimapCtx.beginPath();
      minimapCtx.arc(px, py, 2.5, 0, Math.PI * 2);
      minimapCtx.fillStyle = '#8338ec';
      minimapCtx.fill();
    }

    // Worms
    for (const w of state.minimap.worms) {
      const wx = cx + (w.x / worldRadius) * r;
      const wy = cy + (w.y / worldRadius) * r;
      const isMe = w.id === myWormId;
      minimapCtx.beginPath();
      minimapCtx.arc(wx, wy, isMe ? 4.5 : (w.leader ? 3.8 : 2.5), 0, Math.PI * 2);
      minimapCtx.fillStyle = isMe ? '#2ea458' : (w.leader ? '#ffbe0b' : '#ff6b6b');
      minimapCtx.fill();
      if (isMe) {
        minimapCtx.lineWidth = 1.5;
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.stroke();
      }
    }
  }

  // Drawing helpers
  function drawBackground(cX, cY, zoom) {
    // Classic Wormate.io warm pastel meadow background with subtle hex/dot pattern
    ctx.fillStyle = '#eef7e2';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-cX, -cY);

    // Subtle soft grid
    const gridSize = 80;
    const halfW = (width / 2) / zoom + gridSize;
    const halfH = (height / 2) / zoom + gridSize;
    const startX = Math.floor((cX - halfW) / gridSize) * gridSize;
    const endX = Math.ceil((cX + halfW) / gridSize) * gridSize;
    const startY = Math.floor((cY - halfH) / gridSize) * gridSize;
    const endY = Math.ceil((cY + halfH) / gridSize) * gridSize;

    ctx.strokeStyle = 'rgba(130, 175, 105, 0.17)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSize) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Outside arena dark red tint
    ctx.save();
    ctx.beginPath();
    ctx.rect(cX - halfW - 200, cY - halfH - 200, (halfW + 200) * 2, (halfH + 200) * 2);
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(235, 75, 95, 0.16)';
    ctx.fill();
    ctx.restore();

    // Arena danger border
    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#ff4d6d';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 16;
    ctx.setLineDash([28, 28]);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawSweet(f, now) {
    const [, x, y, type, radius, color, isLoot] = f;
    const bob = Math.sin(now * 0.004 + (f[0] % 20)) * 1.6;
    const drawY = y + bob;

    ctx.save();
    ctx.translate(x, drawY);

    // Glow for death loot
    if (isLoot) {
      const pulse = 1 + Math.sin(now * 0.008 + f[0]) * 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.65 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 210, 60, 0.28)';
      ctx.fill();
    }

    // Soft shadow
    ctx.beginPath();
    ctx.ellipse(2, radius * 0.72, radius * 0.85, radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
    ctx.fill();

    if (type === 'jelly') {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.15, radius * 0.82, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-radius * 0.25, -radius * 0.25, radius * 0.4, radius * 0.22, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fill();
    } else if (type === 'candy') {
      // Wrapper wings
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.7, 0);
      ctx.lineTo(-radius * 1.55, -radius * 0.55);
      ctx.lineTo(-radius * 1.55, radius * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(radius * 0.7, 0);
      ctx.lineTo(radius * 1.55, -radius * 0.55);
      ctx.lineTo(radius * 1.55, radius * 0.55);
      ctx.closePath();
      ctx.fill();

      // Candy center
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.45, 0.2, Math.PI * 1.3);
      ctx.stroke();
    } else if (type === 'cookie') {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#d49a57';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#a86e32';
      ctx.stroke();
      // Chocolate chips
      ctx.fillStyle = '#4a2c17';
      const chips = [[-4, -3], [4, -2], [0, 4], [-3, 4], [4, 4]];
      for (const [cx, cy] of chips) {
        ctx.beginPath();
        ctx.arc(cx * (radius / 11), cy * (radius / 11), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'lollipop') {
      // Stick
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, radius * 0.5);
      ctx.lineTo(0, radius * 1.6);
      ctx.stroke();
      // Swirl head
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 1.6);
      ctx.stroke();
    } else if (type === 'cupcake') {
      // Wrapper cup
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.72, 1);
      ctx.lineTo(radius * 0.72, 1);
      ctx.lineTo(radius * 0.52, radius * 0.9);
      ctx.lineTo(-radius * 0.52, radius * 0.9);
      ctx.closePath();
      ctx.fill();
      // Frosting
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -2, radius * 0.75, Math.PI, 0);
      ctx.arc(-radius * 0.32, 0, radius * 0.42, 0, Math.PI * 2);
      ctx.arc(radius * 0.32, 0, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      // Cherry
      ctx.beginPath();
      ctx.arc(0, -radius * 0.72, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff1e42';
      ctx.fill();
    } else if (type === 'donut') {
      // Dough
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#e8b36b';
      ctx.fill();
      // Icing
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      // Hole
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#eef7e2';
      ctx.fill();
      // Sprinkles
      const spr = [
        [-6, -5, '#fff'], [5, -6, '#ffbe0b'], [7, 3, '#06d6a0'],
        [-6, 5, '#3a86ff'], [0, -8, '#ff006e']
      ];
      for (const [sx, sy, sc] of spr) {
        ctx.fillStyle = sc;
        ctx.fillRect(sx * (radius / 15), sy * (radius / 15), 3.2, 1.8);
      }
    } else if (type === 'cake') {
      // Cake slice triangle
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.9, radius * 0.65);
      ctx.lineTo(radius * 0.95, radius * 0.65);
      ctx.lineTo(radius * 0.95, -radius * 0.35);
      ctx.lineTo(-radius * 0.9, -radius * 0.1);
      ctx.closePath();
      ctx.fill();
      // Jam layer
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-radius * 0.85, radius * 0.15, radius * 1.75, 3.2);
      // Frosting top
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.95, -radius * 0.1);
      ctx.lineTo(radius * 0.98, -radius * 0.35);
      ctx.lineTo(radius * 0.3, -radius * 0.92);
      ctx.closePath();
      ctx.fill();
      // Cherry
      ctx.beginPath();
      ctx.arc(radius * 0.15, -radius * 0.85, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#e61938';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPowerup(p, now) {
    const [, x, y, type] = p;
    const meta = EFFECT_META[type] || EFFECT_META.magnet;
    const pulse = 1 + Math.sin(now * 0.006 + p[0]) * 0.14;
    const bob = Math.sin(now * 0.004 + p[0]) * 4;

    ctx.save();
    ctx.translate(x, y + bob);

    // Outer glowing aura
    ctx.beginPath();
    ctx.arc(0, 0, 30 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = meta.color + '2e';
    ctx.fill();

    // Inner glowing circle
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = meta.color;
    ctx.stroke();

    // Bottle cork accent at top
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(-5, -26, 10, 6);

    // Emoji icon
    const icon = type === 'magnet' ? '🧲' : type === 'x2' ? 'x2' : type === 'speed' ? '⚡' : '🔭';
    ctx.fillStyle = meta.color;
    ctx.font = type === 'x2' ? 'bold 17px Fredoka, sans-serif' : '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 1);

    ctx.restore();
  }

  function drawWormEyes(targetCtx, hx, hy, angle, radius) {
    const eyeOffsetFwd = radius * 0.38;
    const eyeOffsetSide = radius * 0.44;
    const eyeR = radius * 0.34;
    const pupilR = eyeR * 0.54;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const perpX = -sin;
    const perpY = cos;

    for (const side of [-1, 1]) {
      const ex = hx + cos * eyeOffsetFwd + perpX * eyeOffsetSide * side;
      const ey = hy + sin * eyeOffsetFwd + perpY * eyeOffsetSide * side;

      // White sclera
      targetCtx.beginPath();
      targetCtx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
      targetCtx.lineWidth = 1.4;
      targetCtx.strokeStyle = 'rgba(0,0,0,0.22)';
      targetCtx.stroke();

      // Pupil looking forward
      const px = ex + cos * (eyeR * 0.34);
      const py = ey + sin * (eyeR * 0.34);
      targetCtx.beginPath();
      targetCtx.arc(px, py, pupilR, 0, Math.PI * 2);
      targetCtx.fillStyle = '#1d2228';
      targetCtx.fill();

      // Eye shine
      targetCtx.beginPath();
      targetCtx.arc(px - pupilR * 0.28, py - pupilR * 0.28, pupilR * 0.34, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
    }
  }

  function drawCrown(x, y, radius) {
    ctx.save();
    ctx.translate(x, y - radius - 14);
    ctx.fillStyle = '#ffbe0b';
    ctx.strokeStyle = '#c97b00';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, 6);
    ctx.lineTo(-13, -6);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, -9);
    ctx.lineTo(5, 0);
    ctx.lineTo(13, -6);
    ctx.lineTo(11, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function drawWorm(worm, prevWorm, interpT, now) {
    const segs = worm.segs;
    const count = segs.length / 2;
    if (count < 1) return;

    const prevSegs = prevWorm ? prevWorm.segs : null;
    const prevCount = prevSegs ? prevSegs.length / 2 : 0;

    // Interpolate positions
    const pts = new Array(count);
    for (let i = 0; i < count; i++) {
      const cx = segs[i * 2];
      const cy = segs[i * 2 + 1];
      if (prevSegs && i < prevCount) {
        const px = prevSegs[i * 2];
        const py = prevSegs[i * 2 + 1];
        pts[i] = { x: lerp(px, cx, interpT), y: lerp(py, cy, interpT) };
      } else {
        pts[i] = { x: cx, y: cy };
      }
    }

    const angle = prevWorm ? lerpAngle(prevWorm.angle, worm.angle, interpT) : worm.angle;
    const radius = worm.radius;
    const skin = window.getSkinById(worm.skin);

    ctx.save();
    if (worm.invuln) {
      ctx.globalAlpha = 0.55 + Math.sin(now * 0.02) * 0.25;
    }

    // Magnet aura ring around head
    if (worm.magnet) {
      const mPulse = 1 + Math.sin(now * 0.01) * 0.08;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, (180 + radius * 2.5) * mPulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.28)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Boost / speed glow
    if (worm.boosting || worm.speed) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < count; i += 2) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = worm.speed ? 'rgba(58, 134, 255, 0.34)' : 'rgba(255, 210, 60, 0.38)';
      ctx.lineWidth = radius * 2.75;
      ctx.stroke();
      ctx.restore();
    }

    // Soft drop shadow
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 3, pts[0].y + 6);
    for (let i = 1; i < count; i += 2) {
      ctx.lineTo(pts[i].x + 3, pts[i].y + 6);
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.13)';
    ctx.lineWidth = radius * 2.02;
    ctx.stroke();
    ctx.restore();

    // Draw segments from tail to head
    for (let i = count - 1; i >= 0; i--) {
      const p = pts[i];
      const tailFactor = i > count - 5 ? (0.58 + (count - i) * 0.085) : 1;
      const segR = radius * tailFactor;

      ctx.beginPath();
      ctx.arc(p.x, p.y, segR, 0, Math.PI * 2);
      ctx.fillStyle = skin.colorAt(i);
      ctx.fill();

      // Subtle glossy top highlight
      if (i % 2 === 0 || i === 0) {
        ctx.beginPath();
        ctx.arc(p.x - segR * 0.22, p.y - segR * 0.25, segR * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
      }
    }

    // Eyes on head
    drawWormEyes(ctx, pts[0].x, pts[0].y, angle, radius);

    // Crown for #1 leader
    if (worm.leader) {
      drawCrown(pts[0].x, pts[0].y, radius);
    }

    // Name tag
    ctx.globalAlpha = 1;
    ctx.font = '800 13px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    const labelY = pts[0].y + radius + 18;
    ctx.strokeText(worm.name, pts[0].x, labelY);
    ctx.fillStyle = worm.id === myWormId ? '#1a7431' : '#2f3e2b';
    ctx.fillText(worm.name, pts[0].x, labelY);

    ctx.restore();
  }

  // Main render loop
  let lastFrameTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    // Animate skin preview when menu is open
    if (!menuOverlay.classList.contains('hidden')) {
      renderSkinPreview(now);
    }

    sendInput(now);

    if (currState) {
      const interpT = Math.min(1.25, Math.max(0, (now - lastStateTime) / SERVER_TICK_MS));

      // Build prev worm lookup
      const prevMap = new Map();
      if (prevState && prevState.worms) {
        for (const pw of prevState.worms) prevMap.set(pw.id, pw);
      }

      // Smooth camera target
      let targetCamX = currState.camX;
      let targetCamY = currState.camY;
      let myWormObj = null;

      if (myWormId) {
        myWormObj = currState.worms.find(w => w.id === myWormId);
        if (myWormObj && myWormObj.segs.length >= 2) {
          const pw = prevMap.get(myWormId);
          if (pw && pw.segs.length >= 2) {
            targetCamX = lerp(pw.segs[0], myWormObj.segs[0], interpT);
            targetCamY = lerp(pw.segs[1], myWormObj.segs[1], interpT);
          } else {
            targetCamX = myWormObj.segs[0];
            targetCamY = myWormObj.segs[1];
          }
        }
      }

      camX += (targetCamX - camX) * Math.min(1, dt * 11);
      camY += (targetCamY - camY) * Math.min(1, dt * 11);

      // Dynamic zoom based on worm thickness & radar potion
      let targetZoom = 1.0;
      if (myWormObj) {
        targetZoom = Math.max(0.56, 1.08 - (myWormObj.radius - 13) * 0.017);
        if (currState.me && currState.me.effects.radar > 0) {
          targetZoom *= 0.72;
        }
      } else {
        targetZoom = 0.85;
      }
      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4);

      drawBackground(camX, camY, camZoom);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-camX, -camY);

      // Draw foods
      for (const f of currState.foods) {
        drawSweet(f, now);
      }

      // Draw powerups
      for (const p of currState.powerups) {
        drawPowerup(p, now);
      }

      // Draw worms (draw player's worm last so it's clearly on top)
      for (const w of currState.worms) {
        if (w.id === myWormId) continue;
        drawWorm(w, prevMap.get(w.id), interpT, now);
      }
      if (myWormObj) {
        drawWorm(myWormObj, prevMap.get(myWormId), interpT, now);
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.93;
        pt.vy *= 0.93;

        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Update & draw floating texts
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
          floatingTexts.splice(i, 1);
          continue;
        }
        ft.y -= 36 * dt;
        ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.font = '700 16px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    } else {
      drawBackground(0, 0, 1);
    }

    requestAnimationFrame(frame);
  }

  connect();
  requestAnimationFrame(frame);
})();
