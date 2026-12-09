// Realistic Painterly 2.5D Renderer (Little Big Snake art style, 60-120 FPS)
window.GameRenderer = (() => {
  const EFFECT_META = {
    magnet: { label: '🧲 Magnēts', color: '#ff4d6d', max: 14 },
    x2: { label: '⭐ x2 Punkti', color: '#ff9f1c', max: 15 },
    x5: { label: '🔥 x5 MEGA', color: '#ff5400', max: 10 },
    x10: { label: '💎 x10 JACKPOT', color: '#ff007f', max: 6 },
    fever: { label: '🍬 Saldumu drudzis', color: '#ff70a6', max: 8 },
    speed: { label: '⚡ Turbo', color: '#3a86ff', max: 10 },
    radar: { label: '🔭 Radars', color: '#8338ec', max: 14 },
    ghost: { label: '👻 Spoks', color: '#00d2d3', max: 6 },
    freeze: { label: '❄️ Ledus', color: '#4cc9f0', max: 6 },
    shield: { label: '🛡️ Vairogs', color: '#06d6a0', max: 14 }
  };

  let currentTheme = localStorage.getItem('wormate_theme') || 'meadow';
  let currentQuality = localStorage.getItem('wormate_quality') || 'ultra';
  const terrainPatterns = new Map();
  const glowSpriteCache = new Map();
  const sweetSpriteCache = new Map();
  const scaleSpriteCache = new Map();
  const powerupSpriteCache = new Map();
  const _ptsX = new Float32Array(512);
  const _ptsY = new Float32Array(512);
  const _resX = new Float32Array(420);
  const _resY = new Float32Array(420);
  const _resCos = new Float32Array(420);
  const _resSin = new Float32Array(420);
  let cachedVigW = 0, cachedVigH = 0, cachedVigNormal = null;

  function setTheme(themeId) {
    currentTheme = themeId || 'meadow';
  }

  function setQuality(q) {
    currentQuality = q || 'ultra';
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

  // Deterministic pseudo-random for organic cracks & grass tufts inside hex tiles
  function seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Pre-rendered painterly cracked earth / stone / ice hexagonal terrain tile
  function getTerrainPattern(ctx, themeId) {
    if (terrainPatterns.has(themeId)) return terrainPatterns.get(themeId);

    const r = 108;
    const w = r * 3;
    const h = Math.sqrt(3) * r;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    const p = c.getContext('2d');

    // Theme palettes (default 'meadow' is the iconic warm cracked earth from Little Big Snake!)
    const cfg = themeId === 'neon'
      ? {
          base: '#13172e',
          center: '#20264a',
          edge: '#0e1124',
          groove: '#070914',
          bevel: 'rgba(0, 245, 212, 0.16)',
          crack: 'rgba(0, 245, 212, 0.24)',
          crackRim: 'rgba(131, 56, 236, 0.15)',
          grassA: '#00c4a7',
          grassB: '#4cc9f0'
        }
      : themeId === 'ice'
      ? {
          base: '#2b4f6e',
          center: '#44769c',
          edge: '#203d57',
          groove: '#13273b',
          bevel: 'rgba(200, 240, 255, 0.28)',
          crack: 'rgba(15, 35, 58, 0.5)',
          crackRim: 'rgba(220, 248, 255, 0.35)',
          grassA: '#90e0ef',
          grassB: '#caf0f8'
        }
      : themeId === 'volcano'
      ? {
          base: '#211210',
          center: '#331a15',
          edge: '#160b09',
          groove: '#ff4800',
          bevel: 'rgba(255, 110, 30, 0.24)',
          crack: 'rgba(255, 85, 0, 0.78)',
          crackRim: 'rgba(255, 200, 60, 0.45)',
          grassA: '#ff6d00',
          grassB: '#ffbe0b'
        }
      : themeId === 'space'
      ? {
          base: '#080a18',
          center: '#121530',
          edge: '#050610',
          groove: '#1d1438',
          bevel: 'rgba(131, 56, 236, 0.24)',
          crack: 'rgba(114, 239, 221, 0.2)',
          crackRim: 'rgba(255, 112, 166, 0.16)',
          grassA: '#72efdd',
          grassB: '#ffffff'
        }
      : {
          base: '#543924',
          center: '#6b4a30',
          edge: '#3f2918',
          groove: '#26170c',
          bevel: 'rgba(168, 124, 82, 0.24)',
          crack: 'rgba(30, 16, 7, 0.62)',
          crackRim: 'rgba(138, 98, 64, 0.28)',
          grassA: '#5f6932',
          grassB: '#899149'
        };

    p.fillStyle = cfg.base;
    p.fillRect(0, 0, c.width, c.height);

    const rng = seededRand(themeId === 'neon' ? 77 : themeId === 'ice' ? 42 : 19);

    const drawHex = (cx, cy) => {
      // Soft radial earthy shading inside hex
      p.save();
      p.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const x = cx + Math.cos(a) * (r - 1.5);
        const y = cy + Math.sin(a) * (r - 1.5);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      p.closePath();

      const grad = p.createRadialGradient(cx - r * 0.18, cy - r * 0.18, r * 0.08, cx, cy, r * 1.05);
      grad.addColorStop(0, cfg.center);
      grad.addColorStop(0.75, cfg.base);
      grad.addColorStop(1, cfg.edge);
      p.fillStyle = grad;
      p.fill();

      // Subtle inner bevel highlight
      p.strokeStyle = cfg.bevel;
      p.lineWidth = 3;
      p.stroke();

      // Clip interior for organic stone cracks & subtle grain
      p.clip();

      // Subtle painterly rock patches
      for (let k = 0; k < 5; k++) {
        const px = cx + (rng() - 0.5) * r * 1.4;
        const py = cy + (rng() - 0.5) * r * 1.2;
        const pr = 12 + rng() * 24;
        p.beginPath();
        p.arc(px, py, pr, 0, Math.PI * 2);
        p.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,230,190,0.04)';
        p.fill();
      }

      // Organic branching cracks
      const crackCount = 4;
      for (let k = 0; k < crackCount; k++) {
        let x = cx + (rng() - 0.5) * r * 1.1;
        let y = cy + (rng() - 0.5) * r * 1.0;
        let angle = rng() * Math.PI * 2;
        const steps = 4 + Math.floor(rng() * 4);

        const pts = [{ x, y }];
        for (let s = 0; s < steps; s++) {
          angle += (rng() - 0.5) * 1.15;
          const len = 10 + rng() * 16;
          x += Math.cos(angle) * len;
          y += Math.sin(angle) * len;
          pts.push({ x, y });
        }

        // Light bevel beside crack
        p.beginPath();
        p.moveTo(pts[0].x + 1.2, pts[0].y + 1.2);
        for (let s = 1; s < pts.length; s++) p.lineTo(pts[s].x + 1.2, pts[s].y + 1.2);
        p.strokeStyle = cfg.crackRim;
        p.lineWidth = 1.6;
        p.stroke();

        // Dark recessed crack
        p.beginPath();
        p.moveTo(pts[0].x, pts[0].y);
        for (let s = 1; s < pts.length; s++) p.lineTo(pts[s].x, pts[s].y);
        p.strokeStyle = cfg.crack;
        p.lineWidth = 2.0;
        p.lineCap = 'round';
        p.lineJoin = 'round';
        p.stroke();
      }

      // Small grass/moss tuft inside hex
      const gx = cx + (rng() - 0.5) * r * 0.8;
      const gy = cy + (rng() - 0.5) * r * 0.7;
      drawGrassTuft(p, gx, gy, cfg.grassA, cfg.grassB);

      p.restore();

      // Deep recessed hex border groove
      p.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      p.closePath();
      p.strokeStyle = cfg.groove;
      p.lineWidth = 3.2;
      p.stroke();
    };

    const drawGrassTuft = (gctx, x, y, colA, colB) => {
      gctx.save();
      gctx.translate(x, y);
      // Soft dark shadow under tuft
      gctx.beginPath();
      gctx.ellipse(2, 4, 14, 7, 0.2, 0, Math.PI * 2);
      gctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      gctx.fill();

      const blades = [-0.7, -0.35, 0, 0.35, 0.72];
      for (let i = 0; i < blades.length; i++) {
        const a = blades[i];
        const len = 8 + (i % 2) * 5;
        gctx.beginPath();
        gctx.moveTo(0, 2);
        gctx.quadraticCurveTo(Math.sin(a) * len * 0.6, -len * 0.5, Math.sin(a) * len, -len);
        gctx.strokeStyle = i % 2 === 0 ? colA : colB;
        gctx.lineWidth = 2.4;
        gctx.lineCap = 'round';
        gctx.stroke();
      }
      gctx.restore();
    };

    drawHex(0, 0);
    drawHex(w, 0);
    drawHex(0, h);
    drawHex(w, h);
    drawHex(w / 2, h / 2);

    const pat = ctx.createPattern(c, 'repeat');
    terrainPatterns.set(themeId, pat);
    return pat;
  }

  // Pre-baked glowing radial orb sprite (blazing fast 120 FPS additive nectar bloom!)
  function getGlowSprite(color) {
    if (glowSpriteCache.has(color)) return glowSpriteCache.get(color);
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d');
    const mid = size / 2;

    const g = gctx.createRadialGradient(mid, mid, 2, mid, mid, mid);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.24, '#fff8d6');
    g.addColorStop(0.45, color);
    g.addColorStop(0.75, color + '44');
    g.addColorStop(1, color + '00');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, size, size);

    glowSpriteCache.set(color, c);
    return c;
  }

  function drawBackground(ctx, width, height, camX, camY, zoom, worldRadius, now) {
    ctx.fillStyle = currentTheme === 'neon' ? '#090c1a' : currentTheme === 'ice' ? '#172d42' : '#2d1c10';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    const halfW = (width / 2) / zoom + 160;
    const halfH = (height / 2) / zoom + 160;

    // Rich painterly hex earth terrain
    ctx.fillStyle = getTerrainPattern(ctx, currentTheme);
    ctx.fillRect(camX - halfW, camY - halfH, halfW * 2, halfH * 2);

    // Subtle dark outside-arena danger zone
    ctx.save();
    ctx.beginPath();
    ctx.rect(camX - halfW - 200, camY - halfH - 200, (halfW + 200) * 2, (halfH + 200) * 2);
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(180, 15, 35, 0.34)';
    ctx.fill();
    ctx.restore();

    // Glowing arena boundary wall
    ctx.beginPath();
    ctx.arc(0, 0, worldRadius + 6, 0, Math.PI * 2);
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(255, 65, 95, 0.28)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ff3b5c';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.setLineDash([24, 24]);
    ctx.lineDashOffset = -(now * 0.04) % 48;
    ctx.strokeStyle = '#ffd6e0';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

    // Soft cinematic atmospheric vignette (cached per viewport size!)
    const distFromEdge = worldRadius - Math.hypot(camX, camY);
    if (distFromEdge < 340) {
      const warn = Math.max(0, Math.min(0.42, (1 - distFromEdge / 340) * 0.42));
      const vig = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.34,
        width / 2, height / 2, Math.max(width, height) * 0.78
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(220, 20, 50, ${warn.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    } else {
      if (cachedVigW !== width || cachedVigH !== height || !cachedVigNormal) {
        cachedVigW = width;
        cachedVigH = height;
        cachedVigNormal = ctx.createRadialGradient(
          width / 2, height / 2, Math.min(width, height) * 0.34,
          width / 2, height / 2, Math.max(width, height) * 0.78
        );
        cachedVigNormal.addColorStop(0, 'rgba(0,0,0,0)');
        cachedVigNormal.addColorStop(1, 'rgba(12, 8, 5, 0.36)');
      }
      ctx.fillStyle = cachedVigNormal;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Pre-baked high-detail Sweet Sprite Atlas (10x faster than per-frame vector drawing!)
  function getSweetSprite(type, color, isLoot) {
    const key = `${type}|${color}|${isLoot ? 1 : 0}`;
    if (sweetSpriteCache.has(key)) return sweetSpriteCache.get(key);

    const size = 96;
    const mid = size / 2;
    const radius = 16; // canonical sprite radius (scaled cleanly on drawImage)
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sctx = c.getContext('2d');
    sctx.translate(mid, mid);

    if (isLoot || type === 'donut' || type === 'cake' || type === 'cupcake') {
      // Natural, silky low-alpha warm sheen (never stacks into a harsh yellow blob!)
      const gr = radius * (isLoot ? 2.15 : 1.75);
      const sg = sctx.createRadialGradient(0, -radius * 0.1, radius * 0.15, 0, 0, gr);
      if (isLoot) {
        sg.addColorStop(0, 'rgba(255, 246, 205, 0.38)');
        sg.addColorStop(0.38, 'rgba(255, 218, 120, 0.17)');
        sg.addColorStop(0.72, 'rgba(255, 196, 85, 0.05)');
        sg.addColorStop(1, 'rgba(255, 190, 60, 0)');
      } else {
        sg.addColorStop(0, 'rgba(255, 250, 230, 0.26)');
        sg.addColorStop(0.45, 'rgba(255, 232, 175, 0.1)');
        sg.addColorStop(1, 'rgba(255, 220, 140, 0)');
      }
      sctx.fillStyle = sg;
      sctx.beginPath();
      sctx.arc(0, 0, gr, 0, Math.PI * 2);
      sctx.fill();
    }

    sctx.beginPath();
    sctx.ellipse(2, radius * 0.85, radius * 0.9, radius * 0.4, 0, 0, Math.PI * 2);
    sctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    sctx.fill();

    if (type === 'jelly') {
      sctx.beginPath();
      sctx.ellipse(0, 0, radius * 1.18, radius * 0.86, 0.25, 0, Math.PI * 2);
      sctx.fillStyle = color;
      sctx.fill();
      sctx.lineWidth = 1.4;
      sctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      sctx.stroke();
      sctx.beginPath();
      sctx.ellipse(-radius * 0.28, -radius * 0.28, radius * 0.44, radius * 0.24, 0.25, 0, Math.PI * 2);
      sctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      sctx.fill();
    } else if (type === 'candy') {
      sctx.fillStyle = color;
      for (const dir of [-1, 1]) {
        sctx.beginPath();
        sctx.moveTo(dir * radius * 0.62, 0);
        sctx.lineTo(dir * radius * 1.55, -radius * 0.6);
        sctx.lineTo(dir * radius * 1.4, 0);
        sctx.lineTo(dir * radius * 1.55, radius * 0.6);
        sctx.closePath();
        sctx.fill();
        sctx.strokeStyle = 'rgba(0,0,0,0.32)';
        sctx.lineWidth = 1.2;
        sctx.stroke();
      }
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
      sctx.fillStyle = color;
      sctx.fill();
      sctx.strokeStyle = 'rgba(0,0,0,0.32)';
      sctx.lineWidth = 1.4;
      sctx.stroke();
      sctx.strokeStyle = 'rgba(255,255,255,0.85)';
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.48, 0.2, Math.PI * 1.25);
      sctx.stroke();
    } else if (type === 'cookie') {
      const cg = sctx.createRadialGradient(-3, -3, 2, 0, 0, radius);
      cg.addColorStop(0, '#f0be7a');
      cg.addColorStop(0.7, '#d18e45');
      cg.addColorStop(1, '#8c521b');
      sctx.beginPath();
      sctx.arc(0, 0, radius, 0, Math.PI * 2);
      sctx.fillStyle = cg;
      sctx.fill();
      sctx.lineWidth = 1.6;
      sctx.strokeStyle = '#5c320d';
      sctx.stroke();
      sctx.fillStyle = '#3b1e0c';
      for (const [cx, cy] of [[-4, -3], [4, -2.5], [0, 4], [-3.5, 3.6], [4.2, 3.5]]) {
        sctx.beginPath();
        sctx.arc(cx * (radius / 11), cy * (radius / 11), 2.6, 0, Math.PI * 2);
        sctx.fill();
      }
    } else if (type === 'lollipop') {
      sctx.strokeStyle = '#f5f5f5';
      sctx.lineWidth = 3.5;
      sctx.lineCap = 'round';
      sctx.beginPath();
      sctx.moveTo(0, radius * 0.5);
      sctx.lineTo(0, radius * 1.65);
      sctx.stroke();
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
      sctx.fillStyle = color;
      sctx.fill();
      sctx.lineWidth = 1.5;
      sctx.strokeStyle = 'rgba(0,0,0,0.35)';
      sctx.stroke();
      sctx.strokeStyle = 'rgba(255,255,255,0.9)';
      sctx.lineWidth = 2.6;
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.55, 0, Math.PI * 1.65);
      sctx.stroke();
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.24, Math.PI * 0.4, Math.PI * 1.8);
      sctx.stroke();
    } else if (type === 'cupcake') {
      sctx.fillStyle = '#ffbe0b';
      sctx.beginPath();
      sctx.moveTo(-radius * 0.74, 1);
      sctx.lineTo(radius * 0.74, 1);
      sctx.lineTo(radius * 0.52, radius * 0.94);
      sctx.lineTo(-radius * 0.52, radius * 0.94);
      sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = '#9e6b00';
      sctx.lineWidth = 1.4;
      sctx.stroke();
      sctx.fillStyle = color;
      sctx.beginPath();
      sctx.arc(0, -2.5, radius * 0.78, Math.PI, 0);
      sctx.arc(-radius * 0.35, 0, radius * 0.44, 0, Math.PI * 2);
      sctx.arc(radius * 0.35, 0, radius * 0.44, 0, Math.PI * 2);
      sctx.fill();
      sctx.beginPath();
      sctx.arc(0, -radius * 0.76, 4.2, 0, Math.PI * 2);
      sctx.fillStyle = '#ff1744';
      sctx.fill();
      sctx.beginPath();
      sctx.arc(-1.2, -radius * 0.76 - 1.2, 1.5, 0, Math.PI * 2);
      sctx.fillStyle = '#ffffff';
      sctx.fill();
    } else if (type === 'donut') {
      const dg = sctx.createRadialGradient(-3, -3, 3, 0, 0, radius);
      dg.addColorStop(0, '#f5c67d');
      dg.addColorStop(1, '#b5742c');
      sctx.beginPath();
      sctx.arc(0, 0, radius, 0, Math.PI * 2);
      sctx.fillStyle = dg;
      sctx.fill();
      sctx.lineWidth = 1.6;
      sctx.strokeStyle = '#6e4112';
      sctx.stroke();
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
      sctx.fillStyle = color;
      sctx.fill();
      sctx.beginPath();
      sctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      sctx.fillStyle = '#3d2817';
      sctx.fill();
      const spr = [
        [-6, -5, '#fff', 0.4], [5, -6, '#ffbe0b', -0.5], [7, 3, '#06d6a0', 0.8],
        [-6, 5, '#3a86ff', -0.3], [0, -8, '#ff006e', 0.1]
      ];
      for (const [sx, sy, sc, rot] of spr) {
        sctx.save();
        sctx.translate(sx * (radius / 15), sy * (radius / 15));
        sctx.rotate(rot);
        sctx.fillStyle = sc;
        sctx.fillRect(-2.2, -1.1, 4.4, 2.2);
        sctx.restore();
      }
    } else if (type === 'cake') {
      sctx.fillStyle = '#fff1cc';
      sctx.beginPath();
      sctx.moveTo(-radius * 0.92, radius * 0.68);
      sctx.lineTo(radius * 0.96, radius * 0.68);
      sctx.lineTo(radius * 0.96, -radius * 0.34);
      sctx.lineTo(-radius * 0.92, -radius * 0.08);
      sctx.closePath();
      sctx.fill();
      sctx.strokeStyle = '#8c6129';
      sctx.lineWidth = 1.5;
      sctx.stroke();
      sctx.fillStyle = '#ff3366';
      sctx.fillRect(-radius * 0.88, radius * 0.14, radius * 1.8, 4.0);
      sctx.fillStyle = color;
      sctx.beginPath();
      sctx.moveTo(-radius * 0.96, -radius * 0.08);
      sctx.lineTo(radius * 1.0, -radius * 0.34);
      sctx.lineTo(radius * 0.28, -radius * 0.94);
      sctx.closePath();
      sctx.fill();
      sctx.beginPath();
      sctx.arc(radius * 0.14, -radius * 0.88, 4.6, 0, Math.PI * 2);
      sctx.fillStyle = '#ff1744';
      sctx.fill();
      sctx.beginPath();
      sctx.arc(radius * 0.14 - 1.3, -radius * 0.88 - 1.3, 1.5, 0, Math.PI * 2);
      sctx.fillStyle = '#ffffff';
      sctx.fill();
    }

    sweetSpriteCache.set(key, c);
    return c;
  }

  // Ultra-fast single-drawImage Sweet renderer with 8-phase per-frame sin cache + live twinkling cakes!
  const _sweetBob = new Float32Array(8);
  let _lastSweetBobNow = -1;
  let _cakeShimmerOrb = null;
  function getCakeShimmerOrb() {
    if (_cakeShimmerOrb) return _cakeShimmerOrb;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const gctx = c.getContext('2d');
    const g = gctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
    g.addColorStop(0.32, 'rgba(255, 224, 110, 0.48)');
    g.addColorStop(0.68, 'rgba(255, 196, 65, 0.14)');
    g.addColorStop(1, 'rgba(255, 190, 50, 0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 64, 64);
    _cakeShimmerOrb = c;
    return c;
  }

  function drawSweet(ctx, f, now, zoom = 1) {
    if (now !== _lastSweetBobNow) {
      _lastSweetBobNow = now;
      const t = now * 0.0042;
      for (let i = 0; i < 8; i++) _sweetBob[i] = Math.sin(t + i * 0.7854) * 1.6;
    }
    const bob = _sweetBob[f[0] & 7];
    const sprite = getSweetSprite(f[3], f[5], f[6]);
    const zoomScale = zoom < 0.78 ? Math.min(1.68, Math.pow(0.78 / Math.max(0.28, zoom), 0.55)) : 1;
    const isSparkly = (f[3] === 'cake' || f[6]);
    const sy = f[2] + bob;

    if (!isSparkly) {
      const drawSize = f[4] * 6 * zoomScale;
      const half = drawSize * 0.5;
      ctx.drawImage(sprite, f[1] - half, sy - half, drawSize, drawSize);
      return;
    }

    // Real organic breathing glow & asynchronous twinkle for every cake/loot!
    const phase = f[0] * 1.618;
    const wave = 0.5 + 0.5 * Math.sin(now * 0.0072 + phase);
    const pulseScale = 1 + (wave - 0.5) * 0.09;
    const drawSize = f[4] * 6 * zoomScale * pulseScale;
    const half = drawSize * 0.5;

    // 1. Live pulsing warm shimmer halo (breathes from dim to bright asynchronously!)
    const prevA = ctx.globalAlpha;
    const orbR = f[4] * (2.2 + wave * 0.95) * zoomScale;
    ctx.globalAlpha = prevA * (0.08 + wave * wave * 0.52);
    ctx.drawImage(getCakeShimmerOrb(), f[1] - orbR, sy - orbR, orbR * 2, orbR * 2);
    ctx.globalAlpha = prevA;

    // 2. Crisp cake sprite
    ctx.drawImage(sprite, f[1] - half, sy - half, drawSize, drawSize);

    // 3. Crisp 4-point diamond starlight twinkle on frosting/cherry!
    const tw1 = Math.sin(now * 0.0095 + phase * 1.9);
    if (tw1 > 0.15) {
      const strength = (tw1 - 0.15) / 0.85;
      const r = (3.4 + strength * 5.8) * zoomScale;
      const gx = f[1] + f[4] * 0.34 * zoomScale;
      const gy = sy - f[4] * 0.56 * zoomScale;
      ctx.globalAlpha = prevA * (0.35 + strength * 0.65);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(gx, gy - r);
      ctx.quadraticCurveTo(gx, gy, gx + r, gy);
      ctx.quadraticCurveTo(gx, gy, gx, gy + r);
      ctx.quadraticCurveTo(gx, gy, gx - r, gy);
      ctx.quadraticCurveTo(gx, gy, gx, gy - r);
      ctx.fill();
      ctx.globalAlpha = prevA;
    }

    // 4. Secondary staggered tiny sparkle on opposite side of cake
    const tw2 = Math.sin(now * 0.0115 + phase * 3.1 + 2.1);
    if (tw2 > 0.45) {
      const s2 = (tw2 - 0.45) / 0.55;
      const r2 = (2.2 + s2 * 3.8) * zoomScale;
      const gx2 = f[1] - f[4] * 0.48 * zoomScale;
      const gy2 = sy + f[4] * 0.12 * zoomScale;
      ctx.globalAlpha = prevA * (0.3 + s2 * 0.65);
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.moveTo(gx2, gy2 - r2);
      ctx.quadraticCurveTo(gx2, gy2, gx2 + r2, gy2);
      ctx.quadraticCurveTo(gx2, gy2, gx2, gy2 + r2);
      ctx.quadraticCurveTo(gx2, gy2, gx2 - r2, gy2);
      ctx.quadraticCurveTo(gx2, gy2, gx2, gy2 - r2);
      ctx.fill();
      ctx.globalAlpha = prevA;
    }
  }

  // Living Firefly Ladybugs (Juja) & Scurrying Purple Mice from the screenshot!
  function drawCreature(ctx, c, now) {
    const [id, x, y, angle, kind] = c;

    if (kind === 'dragonfly') {
      // Glowing Firefly Ladybug (Juja) hovering above ground with soft shadow underneath!
      const bob = Math.sin(now * 0.008 + id) * 4;
      ctx.save();
      ctx.translate(x, y);

      // Soft ground shadow directly below (gives true 2.5D floating height!)
      ctx.beginPath();
      ctx.ellipse(2, 24, 18, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fill();

      ctx.translate(0, bob);
      ctx.rotate(angle - Math.PI / 2);

      // Glowing golden-yellow firefly abdomen + bloom halo
      const glow = getGlowSprite('#ffdf4d');
      ctx.drawImage(glow, -34, -22, 68, 68);

      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 15, 0, 0, Math.PI * 2);
      const abGrad = ctx.createRadialGradient(-3, 2, 2, 0, 6, 16);
      abGrad.addColorStop(0, '#fffce0');
      abGrad.addColorStop(0.55, '#ffd43b');
      abGrad.addColorStop(1, '#e67700');
      ctx.fillStyle = abGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(90, 40, 0, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rapidly fluttering spread red-and-black spotted ladybug wings
      const wingFlap = Math.sin(now * 0.045 + id) * 0.24;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 4, -4);
        ctx.rotate(side * (0.68 + wingFlap));

        // Translucent white underwing blur
        ctx.beginPath();
        ctx.ellipse(side * 12, 8, 12, 6, side * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 240, 0.35)';
        ctx.fill();

        // Red ladybug wing shell
        ctx.beginPath();
        ctx.ellipse(side * 14, 0, 16, 9, side * 0.2, 0, Math.PI * 2);
        const wGrad = ctx.createLinearGradient(0, -8, side * 26, 8);
        wGrad.addColorStop(0, '#ff5938');
        wGrad.addColorStop(1, '#b81d13');
        ctx.fillStyle = wGrad;
        ctx.fill();
        ctx.strokeStyle = '#4a0804';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Black spots on wing
        ctx.fillStyle = '#1a1110';
        for (const [sx, sy, sr] of [[9, -2, 2.3], [16, 2, 2.5], [22, -2, 1.9]]) {
          ctx.beginPath();
          ctx.arc(side * sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Cute blue-grey ladybug head
      ctx.beginPath();
      ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#5c94c2';
      ctx.fill();
      ctx.strokeStyle = '#1f3b54';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Antennae
      ctx.strokeStyle = '#2c4d69';
      ctx.lineWidth = 1.6;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 3, -17);
        ctx.quadraticCurveTo(side * 8, -24, side * 12, -22);
        ctx.stroke();
      }

      // Big expressive cartoon eyes
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 3.6, -11.5, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(side * 3.6, -12.5, 1.7, 0, Math.PI * 2);
        ctx.fillStyle = '#11151c';
        ctx.fill();
      }

      ctx.restore();
    } else {
      // Cute scurrying purple mouse from the screenshot!
      ctx.save();
      ctx.translate(x, y);

      // Ground shadow
      ctx.beginPath();
      ctx.ellipse(2, 5, 13, 8, angle, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fill();

      ctx.rotate(angle);

      // Wriggling curly tail
      const tailWag = Math.sin(now * 0.02 + id) * 4;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.quadraticCurveTo(-18, tailWag, -23, -tailWag * 0.6);
      ctx.strokeStyle = '#4f3a6b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Plump purple-blue mouse body
      const bGrad = ctx.createRadialGradient(2, -3, 2, 0, 0, 14);
      bGrad.addColorStop(0, '#9c8ce0');
      bGrad.addColorStop(0.65, '#6454a3');
      bGrad.addColorStop(1, '#362a66');
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 8.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = '#241a47';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Round ears with pink insides
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(3, side * 7.2, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = '#5e4e99';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(3.5, side * 7.2, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff8fab';
        ctx.fill();
      }

      // Cute eyes & pink nose
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(7.5, side * 2.8, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#111118';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(8.1, side * 2.4, 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(12.2, 0, 2.0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff70a6';
      ctx.fill();

      ctx.restore();
    }
  }

  // Pre-baked Glossy 2.5D Power-Up Orb Sprite (zero per-frame radial gradients!)
  function getPowerupSprite(type) {
    if (powerupSpriteCache.has(type)) return powerupSpriteCache.get(type);
    const meta = EFFECT_META[type] || EFFECT_META.magnet;
    const size = 96;
    const mid = size / 2;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const pctx = c.getContext('2d');
    pctx.translate(mid, mid);

    const glow = getGlowSprite(meta.color);
    pctx.drawImage(glow, -42, -42, 84, 84);

    const g = pctx.createRadialGradient(-7, -8, 3, 0, 0, 23);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, meta.color);
    g.addColorStop(0.85, meta.color + 'cc');
    g.addColorStop(1, '#09120d');
    pctx.beginPath();
    pctx.arc(0, 0, 22, 0, Math.PI * 2);
    pctx.fillStyle = g;
    pctx.fill();
    pctx.lineWidth = 2;
    pctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    pctx.stroke();

    pctx.beginPath();
    pctx.ellipse(-7, -9, 7, 4, -0.5, 0, Math.PI * 2);
    pctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    pctx.fill();

    const icon = type === 'magnet' ? '🧲' : type === 'x2' ? 'x2' : type === 'x5' ? 'x5' : type === 'x10' ? 'x10' : type === 'fever' ? '🍬' : type === 'speed' ? '⚡' : type === 'radar' ? '?' : type === 'ghost' ? '👻' : type === 'freeze' ? '❄️' : '🛡️';
    pctx.fillStyle = '#ffffff';
    pctx.font = (icon === 'x2' || icon === 'x5' || icon === 'x10' || icon === '?') ? '700 18px Fredoka, sans-serif' : '18px sans-serif';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.shadowColor = 'rgba(0,0,0,0.6)';
    pctx.shadowBlur = 4;
    pctx.fillText(icon, 0, 1);

    powerupSpriteCache.set(type, c);
    return c;
  }

  function drawPowerup(ctx, p, now, zoom = 1) {
    const [id, x, y, type] = p;
    const bob = Math.sin(now * 0.0045 + id) * 3.5;
    const zScale = zoom < 0.85 ? Math.min(1.95, Math.pow(0.85 / Math.max(0.28, zoom), 0.6)) : 1;
    const size = 96 * zScale;
    const half = size * 0.5;

    ctx.beginPath();
    ctx.ellipse(x + 2, y + 22 * zScale, 20 * zScale, 10 * zScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fill();

    const sprite = getPowerupSprite(type);
    ctx.drawImage(sprite, x - half, y + bob - half, size, size);
  }

  // Glowing 2.5D Golden Treasure Chest
  function drawChest(ctx, ch, now) {
    const [id, x, y] = ch;
    const pulse = 1 + Math.sin(now * 0.005 + id) * 0.08;
    ctx.save();
    ctx.translate(x, y);

    const glow = getGlowSprite('#ffbe0b');
    ctx.drawImage(glow, -48 * pulse, -48 * pulse, 96 * pulse, 96 * pulse);

    // Shadow
    ctx.beginPath();
    ctx.ellipse(2, 16, 22, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    // Wooden chest box
    ctx.fillStyle = '#7a4419';
    ctx.strokeStyle = '#3b1e08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -12, 36, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Golden bands & clasp
    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(-13, -12, 4, 24);
    ctx.fillRect(9, -12, 4, 24);
    ctx.fillRect(-18, -2, 36, 4);
    ctx.beginPath();
    ctx.roundRect(-4, -5, 8, 10, 2);
    ctx.fill();

    ctx.restore();
  }

  // Swirling Glowing 2.5D Teleport Portals
  function drawPortals(ctx, portals, now) {
    if (!portals) return;
    const pts = [
      { x: portals.ax, y: portals.ay, colA: '#00f5d4', colB: '#3a86ff' },
      { x: portals.bx, y: portals.by, colA: '#ff007f', colB: '#8338ec' }
    ];
    for (const p of pts) {
      ctx.save();
      ctx.translate(p.x, p.y);

      const glow = getGlowSprite(p.colA);
      ctx.drawImage(glow, -84, -84, 168, 168);

      // Swirling vortex rings
      ctx.rotate(now * 0.004);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, portals.r - i * 10, i * 1.4, i * 1.4 + Math.PI * 1.35);
        ctx.strokeStyle = i % 2 === 0 ? p.colA : p.colB;
        ctx.lineWidth = 5 - i;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Dark event horizon center
      const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, portals.r * 0.65);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.35, p.colA);
      cg.addColorStop(1, 'rgba(10, 5, 25, 0.85)');
      ctx.beginPath();
      ctx.arc(0, 0, portals.r * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = cg;
      ctx.fill();

      ctx.restore();
    }
  }

  // Giant Golden Cake / Royal Feast Boss
  function drawGoldenCake(ctx, gc, now) {
    const pulse = 1 + Math.sin(now * 0.006) * 0.1;
    ctx.save();
    ctx.translate(gc.x, gc.y);

    const glow = getGlowSprite('#ffbe0b');
    ctx.drawImage(glow, -95 * pulse, -95 * pulse, 190 * pulse, 190 * pulse);

    ctx.beginPath();
    ctx.ellipse(4, 26, 40, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();

    // Multi-tier golden cake
    const grad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 38);
    grad.addColorStop(0, '#fff5a6');
    grad.addColorStop(0.6, '#ffbe0b');
    grad.addColorStop(1, '#a66300');
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.font = '700 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#6b3e00';
    ctx.lineWidth = 3.5;
    ctx.strokeText('🎂 +150', 0, 1);
    ctx.fillText('🎂 +150', 0, 1);
    ctx.restore();
  }

  // Realistic forward-angled glossy reptilian snake eyes
  function drawWormEyes(targetCtx, hx, hy, angle, radius, boosting = false, blink = false) {
    const eyeFwd = radius * 0.42;
    const eyeSide = radius * 0.42;
    const eyeR = radius * (boosting ? 0.34 : 0.3);

    targetCtx.save();
    targetCtx.translate(hx, hy);
    targetCtx.rotate(angle);

    for (const side of [-1, 1]) {
      const ex = eyeFwd;
      const ey = side * eyeSide;

      if (blink) {
        targetCtx.beginPath();
        targetCtx.strokeStyle = '#0e1a10';
        targetCtx.lineWidth = Math.max(1.8, radius * 0.1);
        targetCtx.moveTo(ex - eyeR * 0.5, ey);
        targetCtx.lineTo(ex + eyeR * 0.5, ey);
        targetCtx.stroke();
        continue;
      }

      // Dark eye socket shadow
      targetCtx.beginPath();
      targetCtx.ellipse(ex, ey, eyeR * 1.15, eyeR * 0.92, side * 0.25, 0, Math.PI * 2);
      targetCtx.fillStyle = 'rgba(10, 20, 10, 0.55)';
      targetCtx.fill();

      // Glossy white sclera
      targetCtx.beginPath();
      targetCtx.ellipse(ex + 0.5, ey, eyeR * 0.96, eyeR * 0.78, side * 0.25, 0, Math.PI * 2);
      targetCtx.fillStyle = '#f8fff2';
      targetCtx.fill();

      // Dark reptilian pupil looking forward
      targetCtx.beginPath();
      targetCtx.ellipse(ex + eyeR * 0.34, ey, eyeR * 0.48, eyeR * 0.48, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = '#0b0e12';
      targetCtx.fill();

      // Crisp specular highlight
      targetCtx.beginPath();
      targetCtx.arc(ex + eyeR * 0.16, ey - eyeR * 0.24, eyeR * 0.24, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  function drawCrown(ctx, x, y, radius, now) {
    const floatY = Math.sin(now * 0.006) * 2.5;
    ctx.save();
    ctx.translate(x, y - radius - 16 + floatY);
    ctx.fillStyle = '#ffbe0b';
    ctx.strokeStyle = '#7c4700';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, -10);
    ctx.lineTo(5, 0);
    ctx.lineTo(14, -6);
    ctx.lineTo(12, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff0054';
    ctx.fill();
    ctx.restore();
  }

  // Epic 2.5D Headgear & Skin Effects (Dragon horns, Phoenix flames, Cyber visor, Unicorn horn, Cosmic ring, Bee wings!)
  function drawEpicHeadgear(ctx, hx, hy, angle, radius, skin, now) {
    const type = skin.accessory;
    if (!type || type === 'none') return;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle);

    if (type === 'dragon' || type === 'emerald_dragon') {
      // Curved golden armored dragon horns sweeping back from temples
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-radius * 0.1, side * radius * 0.55);
        ctx.quadraticCurveTo(-radius * 0.75, side * radius * 1.15, -radius * 1.18, side * radius * 0.85);
        ctx.quadraticCurveTo(-radius * 0.65, side * radius * 0.8, -radius * 0.35, side * radius * 0.38);
        ctx.closePath();
        const hg = ctx.createLinearGradient(0, 0, -radius * 1.1, side * radius);
        hg.addColorStop(0, '#fff29c');
        hg.addColorStop(0.5, '#ffbe0b');
        hg.addColorStop(1, '#8c5300');
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.strokeStyle = '#3d2200';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (type === 'magma') {
      // Glowing molten Phoenix / Magma flame crest!
      const flick = Math.sin(now * 0.025) * 0.14;
      for (const side of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.moveTo(-radius * 0.05, side * radius * 0.65);
        ctx.quadraticCurveTo(-radius * 0.65, side * radius * (1.05 + flick), -radius * (1.08 + (side === 0 ? 0.3 : 0)), side * radius * 0.55);
        ctx.lineTo(-radius * 0.32, side * radius * 0.25);
        ctx.closePath();
        ctx.fillStyle = side === 0 ? '#fff275' : '#ff5400';
        ctx.fill();
      }
    } else if (type === 'cyber') {
      // Glowing neon cyan cyber visor across the eyes!
      ctx.beginPath();
      ctx.arc(radius * 0.28, 0, radius * 0.78, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = Math.max(4, radius * 0.26);
      ctx.lineCap = 'round';
      ctx.shadowColor = '#00f5d4';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (type === 'unicorn') {
      // Spiraled pearlescent unicorn horn jutting forward!
      ctx.beginPath();
      ctx.moveTo(radius * 0.68, -radius * 0.2);
      ctx.lineTo(radius * 1.75, 0);
      ctx.lineTo(radius * 0.68, radius * 0.2);
      ctx.closePath();
      const ug = ctx.createLinearGradient(radius * 0.65, 0, radius * 1.75, 0);
      ug.addColorStop(0, '#ff99c8');
      ug.addColorStop(0.5, '#fff5d6');
      ug.addColorStop(1, '#72efdd');
      ctx.fillStyle = ug;
      ctx.fill();
      ctx.strokeStyle = 'rgba(80, 40, 90, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (type === 'galaxy') {
      // Orbiting glowing cosmic Saturn ring!
      ctx.rotate(now * 0.0025);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.48, radius * 0.52, 0.35, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.78)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (type === 'bee') {
      // Translucent fluttering wings behind head!
      const flap = Math.sin(now * 0.05) * 0.35;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(-radius * 0.35, side * radius * 0.62);
        ctx.rotate(side * (0.4 + flap));
        ctx.beginPath();
        ctx.ellipse(-radius * 0.3, side * radius * 0.55, radius * 0.75, radius * 0.38, side * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220, 248, 255, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    } else if (type === 'latvia') {
      // 3 glowing golden stars orbiting!
      ctx.rotate(now * 0.0022);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius * 1.15, Math.sin(a) * radius * 1.15, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffdf4d';
        ctx.fill();
      }
    } else if (type === 'cowboy_pro') {
      // Realistic Wild West Cowboy: Red Neck Bandana + Wide-Brimmed Leather Hat + Golden Sheriff Star!
      // Red bandana scarf behind head
      ctx.beginPath();
      ctx.moveTo(-radius * 0.55, -radius * 0.85);
      ctx.quadraticCurveTo(-radius * 1.15, 0, -radius * 0.55, radius * 0.85);
      ctx.lineTo(-radius * 0.25, radius * 0.55);
      ctx.lineTo(-radius * 0.25, -radius * 0.55);
      ctx.closePath();
      ctx.fillStyle = '#d62828';
      ctx.fill();
      ctx.strokeStyle = '#6a040f';
      ctx.lineWidth = Math.max(1.4, radius * 0.07);
      ctx.stroke();

      // Wide leather Stetson hat brim with 3D shading
      const cx = -radius * 0.14;
      const brimGrad = ctx.createRadialGradient(cx, -radius * 0.2, radius * 0.1, cx, 0, radius * 1.25);
      brimGrad.addColorStop(0, '#c68642');
      brimGrad.addColorStop(0.65, '#8d5524');
      brimGrad.addColorStop(1, '#4a2508');
      ctx.beginPath();
      ctx.ellipse(cx, 0, radius * 0.86, radius * 1.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = brimGrad;
      ctx.fill();
      ctx.strokeStyle = '#331704';
      ctx.lineWidth = Math.max(1.8, radius * 0.09);
      ctx.stroke();

      // Gold leather hatband
      ctx.beginPath();
      ctx.ellipse(cx, 0, radius * 0.54, radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fill();

      // Sculpted crown pinch
      ctx.beginPath();
      ctx.ellipse(cx - radius * 0.03, 0, radius * 0.44, radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#a66832';
      ctx.fill();
      ctx.strokeStyle = '#5c3210';
      ctx.lineWidth = Math.max(1.6, radius * 0.08);
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.24, 0);
      ctx.lineTo(cx + radius * 0.22, 0);
      ctx.stroke();

      // Gleaming Golden Sheriff Star on the front brim!
      const sx = cx + radius * 0.62;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const sr = i % 2 === 0 ? radius * 0.22 : radius * 0.1;
        const sa = (i * Math.PI) / 5;
        const px = sx + Math.cos(sa) * sr;
        const py = Math.sin(sa) * sr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff275';
      ctx.fill();
      ctx.strokeStyle = '#8a5a00';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (type === 'bandit') {
      // Realistic Outlaw Bandit: Black Domino Eye Mask + Crimson Knotted Bandana!
      const mx = radius * 0.42;
      ctx.fillStyle = '#11131a';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1.5, radius * 0.08);
      ctx.beginPath();
      ctx.roundRect(mx - radius * 0.26, -radius * 0.92, radius * 0.52, radius * 1.84, radius * 0.22);
      ctx.fill();
      ctx.stroke();
      // Cutout menacing bright eyes through the bandit mask
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(mx + radius * 0.04, side * radius * 0.42, radius * 0.14, radius * 0.2, side * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mx + radius * 0.08, side * radius * 0.42, radius * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = '#111111';
        ctx.fill();
      }
      // Dark outlaw cap / beanie on back of head with crimson bandit stripe
      ctx.beginPath();
      ctx.ellipse(-radius * 0.25, 0, radius * 0.58, radius * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1e28';
      ctx.fill();
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = Math.max(2.2, radius * 0.12);
      ctx.stroke();
    } else if (type === 'formula') {
      // Realistic Formula 1 Race Car Snake: Carbon Front Aero Wing + Racing Helmet Visor + Side Mirrors!
      // Carbon-fiber F1 Front Spoiler Wing in front of nose!
      const wx = radius * 1.08;
      ctx.fillStyle = '#161820';
      ctx.strokeStyle = '#e10600';
      ctx.lineWidth = Math.max(1.8, radius * 0.09);
      ctx.beginPath();
      ctx.roundRect(wx - radius * 0.22, -radius * 1.18, radius * 0.42, radius * 2.36, radius * 0.12);
      ctx.fill();
      ctx.stroke();
      // White racing endplates on wing tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx - radius * 0.25, -radius * 1.22, radius * 0.48, radius * 0.16);
      ctx.fillRect(wx - radius * 0.25, radius * 1.06, radius * 0.48, radius * 0.16);
      // Aerodynamic nose cone connecting wing to head
      ctx.beginPath();
      ctx.moveTo(radius * 0.45, -radius * 0.34);
      ctx.lineTo(wx, -radius * 0.16);
      ctx.lineTo(wx, radius * 0.16);
      ctx.lineTo(radius * 0.45, radius * 0.34);
      ctx.closePath();
      ctx.fillStyle = '#e10600';
      ctx.fill();

      // Glossy F1 Driver Racing Helmet & Reflective Gold/Black Visor
      ctx.beginPath();
      ctx.arc(-radius * 0.05, 0, radius * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#e10600';
      ctx.lineWidth = Math.max(2.2, radius * 0.12);
      ctx.stroke();
      // Curved mirrored racing visor
      ctx.beginPath();
      ctx.arc(radius * 0.05, 0, radius * 0.62, -0.95, 0.95);
      ctx.strokeStyle = '#0d1321';
      ctx.lineWidth = Math.max(4, radius * 0.26);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(radius * 0.08, 0, radius * 0.62, -0.65, 0.25);
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.75)';
      ctx.lineWidth = Math.max(1.8, radius * 0.09);
      ctx.stroke();
    } else if (type === 'pirate') {
      // Realistic Pirate Captain: Black Eyepatch + Gold-Trimmed Tricorn Hat + Skull Emblem!
      // Eyepatch strap & patch over right eye
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = Math.max(1.8, radius * 0.1);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.5, -radius * 0.7);
      ctx.lineTo(radius * 0.5, radius * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(radius * 0.42, radius * 0.42, radius * 0.32, radius * 0.26, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#111111';
      ctx.fill();

      // Captain Tricorn Hat
      const cx = -radius * 0.15;
      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.8, 0);
      ctx.quadraticCurveTo(cx + radius * 0.1, -radius * 1.25, cx - radius * 0.75, -radius * 0.85);
      ctx.quadraticCurveTo(cx - radius * 0.5, 0, cx - radius * 0.75, radius * 0.85);
      ctx.quadraticCurveTo(cx + radius * 0.1, radius * 1.25, cx + radius * 0.8, 0);
      ctx.closePath();
      ctx.fillStyle = '#14151c';
      ctx.fill();
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = Math.max(2, radius * 0.1);
      ctx.stroke();
      // White skull mark on hat
      ctx.beginPath();
      ctx.arc(cx + radius * 0.1, 0, radius * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#f8f9fa';
      ctx.fill();
    } else if (type === 'ninja') {
      // Realistic Shadow Ninja: Metallic Headband + Fluttering Crimson Ribbons!
      const wave = Math.sin(now * 0.018) * radius * 0.24;
      // 2 flowing crimson headband tails streaming behind the head
      ctx.strokeStyle = '#e63946';
      ctx.lineWidth = Math.max(3, radius * 0.18);
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-radius * 0.45, side * radius * 0.25);
        ctx.quadraticCurveTo(-radius * 1.15, side * radius * 0.55 + wave, -radius * 1.75, side * radius * 0.35 - wave);
        ctx.stroke();
      }
      // Red ninja headband & brushed steel forehead plate
      ctx.beginPath();
      ctx.ellipse(-radius * 0.05, 0, radius * 0.84, radius * 0.94, 0, Math.PI * 0.55, Math.PI * 1.45);
      ctx.strokeStyle = '#e63946';
      ctx.lineWidth = Math.max(3.5, radius * 0.22);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(radius * 0.02, -radius * 0.48, radius * 0.34, radius * 0.96, 4);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'police') {
      // Realistic Police Officer: Navy Peaked Cap + Gold Shield Badge + FLASHING RED & BLUE SIREN LIGHTS!
      const cx = -radius * 0.12;
      // Glossy black visor peak
      ctx.beginPath();
      ctx.ellipse(cx + radius * 0.52, 0, radius * 0.36, radius * 0.68, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fillStyle = '#0b0d14';
      ctx.fill();
      // Navy officer cap crown
      ctx.beginPath();
      ctx.ellipse(cx, 0, radius * 0.72, radius * 0.88, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#122c5c';
      ctx.fill();
      ctx.strokeStyle = '#07142b';
      ctx.lineWidth = Math.max(1.8, radius * 0.09);
      ctx.stroke();
      // Gold officer badge at front of cap
      ctx.beginPath();
      ctx.arc(cx + radius * 0.46, 0, radius * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fill();

      // Flashing Red & Blue Police Lightbar on top!
      const flashRed = Math.floor(now / 170) % 2 === 0;
      for (const side of [-1, 1]) {
        const isLit = side === -1 ? flashRed : !flashRed;
        const col = side === -1 ? '#ff1744' : '#00b4ff';
        const ly = side * radius * 0.4;
        if (isLit) {
          ctx.beginPath();
          ctx.arc(cx - radius * 0.05, ly, radius * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = side === -1 ? 'rgba(255, 23, 68, 0.42)' : 'rgba(0, 180, 255, 0.42)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.roundRect(cx - radius * 0.18, ly - radius * 0.22, radius * 0.26, radius * 0.44, 4);
        ctx.fillStyle = isLit ? '#ffffff' : col;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (type === 'cactus') {
      // Iconic Cactus Snake: Bright Crimson-Pink 8-Petal Cactus Blossom behind head + cream face!
      ctx.beginPath();
      ctx.ellipse(radius * 0.25, 0, radius * 0.65, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f4f0b8';
      ctx.fill();
      // 8-petal vibrant cactus flower on neck
      const fx = -radius * 0.35;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2 + now * 0.0008;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36, radius * 0.28, radius * 0.14, a, 0, Math.PI * 2);
        ctx.fillStyle = p % 2 === 0 ? '#e6194b' : '#ff4d8d';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(fx, 0, radius * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe047';
      ctx.fill();
    } else if (type === 'leviathan') {
      // Deep-Sea Leviathan: Glowing Amber Sea-Monster Eyes + Golden-Bone Fin Horns!
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-radius * 0.1, side * radius * 0.6);
        ctx.quadraticCurveTo(-radius * 0.6, side * radius * 1.35, -radius * 1.15, side * radius * 1.05);
        ctx.quadraticCurveTo(-radius * 0.55, side * radius * 0.95, -radius * 0.3, side * radius * 0.45);
        ctx.closePath();
        ctx.fillStyle = '#f4d38c';
        ctx.fill();
        ctx.strokeStyle = '#6b4c14';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Glowing golden-amber abyss eyes
        ctx.beginPath();
        ctx.ellipse(radius * 0.42, side * radius * 0.45, radius * 0.26, radius * 0.18, side * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#ff9f1c';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(radius * 0.48, side * radius * 0.45, radius * 0.1, 0, Math.PI * 2);
        ctx.fillStyle = '#fff3b0';
        ctx.fill();
      }
    } else if (type === 'tank') {
      // Forest Camo Tank Snake: Armored Helmet Hatch + Lush Green Camo Leaves on Top!
      ctx.beginPath();
      ctx.ellipse(-radius * 0.08, 0, radius * 0.72, radius * 0.84, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3b4d23';
      ctx.fill();
      ctx.strokeStyle = '#1b240f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Sprouting camo leaves
      for (const [lx, ly, rot] of [[-0.2, -0.5, -0.6], [-0.4, -0.25, -1.1], [-0.15, -0.78, 0.2]]) {
        ctx.save();
        ctx.translate(lx * radius, ly * radius);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.34, radius * 0.16, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#84cc16';
        ctx.fill();
        ctx.strokeStyle = '#2d4a08';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    } else if (type === 'cyber_medic') {
      // Futuristic Cyber Medic Helmet: Sleek Metallic Dome + Glowing Cyan Visor + Medical Cross!
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = '#d8f3ff';
      ctx.fill();
      ctx.strokeStyle = '#133a54';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Glowing cyan robot visor
      ctx.beginPath();
      ctx.arc(radius * 0.12, 0, radius * 0.66, -0.9, 0.9);
      ctx.strokeStyle = '#00b4d8';
      ctx.lineWidth = Math.max(4, radius * 0.28);
      ctx.lineCap = 'round';
      ctx.stroke();
      // Crisp blue "+" cross on helmet
      const cs = radius * 0.28;
      ctx.fillStyle = '#0077b6';
      ctx.fillRect(-radius * 0.24 - cs * 0.3, -cs, cs * 0.6, cs * 2);
      ctx.fillRect(-radius * 0.24 - cs, -cs * 0.3, cs * 2, cs * 0.6);
    } else if (type === 'cthulhu') {
      // Cthulhu Swamp Monster: 6 Writhing Purple Tentacles Around Mouth!
      for (let t = -2.5; t <= 2.5; t += 1) {
        const baseA = t * 0.34;
        const wiggle = Math.sin(now * 0.012 + t * 1.4) * 0.22;
        const tx = Math.cos(baseA) * radius * 0.85;
        const ty = Math.sin(baseA) * radius * 0.85;
        const ex = Math.cos(baseA + wiggle) * radius * 1.55;
        const ey = Math.sin(baseA + wiggle) * radius * 1.55;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + ex) * 0.5, (ty + ey) * 0.5 + Math.sin(now * 0.015 + t) * 5, ex, ey);
        ctx.strokeStyle = '#9b2272';
        ctx.lineWidth = Math.max(3, radius * 0.22);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = '#e066c4';
        ctx.lineWidth = Math.max(1.2, radius * 0.09);
        ctx.stroke();
      }
    } else if (type === 'dune_worm') {
      // Iconic Dune Sandworm: Circular Ringed Toothed Maw on Nose + Golden Brow Spikes!
      const mx = radius * 0.72;
      ctx.beginPath();
      ctx.ellipse(mx, 0, radius * 0.36, radius * 0.54, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0d0914';
      ctx.fill();
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = Math.max(2, radius * 0.12);
      ctx.stroke();
      // White sharp inward teeth around circular mouth
      ctx.fillStyle = '#fff8dc';
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const ox = mx + Math.cos(a) * radius * 0.33;
        const oy = Math.sin(a) * radius * 0.49;
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(1.4, radius * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Helper: Draw a single sculpted 3D pointed reptilian scale (Little Big Snake painterly style!)
  function drawLeafScale(sctx, cx, cy, len, wid, rot, topCol, botCol, isGlossy) {
    sctx.save();
    sctx.translate(cx, cy);
    sctx.rotate(rot);

    // Subtle under-shadow for overlapping depth
    sctx.beginPath();
    sctx.moveTo(len * 0.52, 0);
    sctx.quadraticCurveTo(len * 0.1, -wid * 0.62, -len * 0.66, 0);
    sctx.quadraticCurveTo(len * 0.1, wid * 0.62, len * 0.52, 0);
    sctx.closePath();
    sctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    sctx.fill();

    // Sculpted pointed diamond/leaf scale body
    sctx.beginPath();
    sctx.moveTo(len * 0.55, 0);
    sctx.quadraticCurveTo(len * 0.12, -wid * 0.58, -len * 0.6, 0);
    sctx.quadraticCurveTo(len * 0.12, wid * 0.58, len * 0.55, 0);
    sctx.closePath();

    const g = sctx.createLinearGradient(-len * 0.55, 0, len * 0.5, 0);
    g.addColorStop(0, botCol);
    g.addColorStop(0.55, topCol);
    g.addColorStop(1, isGlossy ? '#ffffff' : topCol);
    sctx.fillStyle = g;
    sctx.fill();

    sctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    sctx.lineWidth = 1.35;
    sctx.stroke();

    // Crisp top-edge highlight rim on each individual scale
    sctx.beginPath();
    sctx.moveTo(len * 0.36, -wid * 0.08);
    sctx.quadraticCurveTo(len * 0.05, -wid * 0.32, -len * 0.32, -wid * 0.06);
    sctx.strokeStyle = isGlossy ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.34)';
    sctx.lineWidth = 1.15;
    sctx.lineCap = 'round';
    sctx.stroke();
    sctx.restore();
  }

  // Pre-baked 128x128 Ultra-Detailed Hand-Painted 3D Segment Sprite (1 drawImage() per segment = 240 FPS!)
  function getScaleSprite(pal, isBoostLit, texStyle = 'scales') {
    const key = `${texStyle}|${pal.edge}|${pal.mid}|${pal.ridge}|${isBoostLit ? 1 : 0}`;
    if (scaleSpriteCache.has(key)) return scaleSpriteCache.get(key);

    const size = 128;
    const mid = size / 2;
    const segR = 44;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sctx = c.getContext('2d');
    sctx.translate(mid, mid);

    // 1. Inter-segment ambient occlusion shadow cast backward onto the segment behind
    sctx.beginPath();
    sctx.ellipse(-segR * 0.24, 0, segR * 0.92, segR * 1.02, 0, 0, Math.PI * 2);
    sctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    sctx.fill();

    // 2. Cylindrical 3D base tube silhouette
    sctx.beginPath();
    sctx.ellipse(0, 0, segR * 0.88, segR * 1.0, 0, 0, Math.PI * 2);
    const cylG = sctx.createLinearGradient(0, -segR, 0, segR);
    cylG.addColorStop(0, pal.edge);
    cylG.addColorStop(0.24, pal.mid);
    cylG.addColorStop(0.5, isBoostLit ? '#ffffff' : pal.ridge);
    cylG.addColorStop(0.76, pal.mid);
    cylG.addColorStop(1, pal.edge);
    sctx.fillStyle = cylG;
    sctx.fill();

    if (texStyle === 'frank') {
      // Ultra-Detailed Stitched Frankenstein Monster Segment with 3D Metallic Side & Spine Bolts ("Maria" style!)
      // 2 Metallic steel side bolts sticking out both flanks
      for (const side of [-1, 1]) {
        sctx.fillStyle = '#334155';
        sctx.strokeStyle = '#0f172a';
        sctx.lineWidth = 1.6;
        sctx.beginPath();
        sctx.roundRect(-segR * 0.16, side * segR * 0.78, segR * 0.32, side * segR * 0.36, 3);
        sctx.fill();
        sctx.stroke();

        // Rounded steel bolt cap with glossy specular rim
        sctx.beginPath();
        sctx.ellipse(0, side * segR * 1.14, segR * 0.24, segR * 0.13, 0, 0, Math.PI * 2);
        const capG = sctx.createLinearGradient(-segR * 0.2, 0, segR * 0.2, 0);
        capG.addColorStop(0, '#475569');
        capG.addColorStop(0.5, '#cbd5e1');
        capG.addColorStop(1, '#1e293b');
        sctx.fillStyle = capG;
        sctx.fill();
        sctx.stroke();
      }

      // Main sculpted green monster segment body
      sctx.beginPath();
      sctx.ellipse(0, 0, segR * 0.86, segR * 0.96, 0, 0, Math.PI * 2);
      const fg = sctx.createLinearGradient(0, -segR, 0, segR);
      fg.addColorStop(0, pal.edge);
      fg.addColorStop(0.25, pal.mid);
      fg.addColorStop(0.5, isBoostLit ? '#ffffff' : pal.ridge);
      fg.addColorStop(0.75, pal.mid);
      fg.addColorStop(1, pal.edge);
      sctx.fillStyle = fg;
      sctx.fill();
      sctx.strokeStyle = 'rgba(10, 26, 8, 0.82)';
      sctx.lineWidth = 2.0;
      sctx.stroke();

      // Hand-painted surgical stitch scars on both flanks
      sctx.strokeStyle = 'rgba(20, 42, 12, 0.78)';
      sctx.lineWidth = 1.6;
      sctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const sy = side * segR * 0.56;
        sctx.beginPath();
        sctx.moveTo(-segR * 0.45, sy);
        sctx.lineTo(segR * 0.38, sy - side * segR * 0.08);
        sctx.stroke();
        for (let t = -0.32; t <= 0.28; t += 0.2) {
          sctx.beginPath();
          sctx.moveTo(segR * t, sy - 4);
          sctx.lineTo(segR * t + 2, sy + 4);
          sctx.stroke();
        }
      }

      // Chunky 3D metallic top-mounted conductor bolt on the dorsal spine (with soft cast shadow!)
      sctx.beginPath();
      sctx.ellipse(-segR * 0.08, segR * 0.06, segR * 0.34, segR * 0.28, 0, 0, Math.PI * 2);
      sctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      sctx.fill();

      // Steel collar base
      sctx.beginPath();
      sctx.arc(segR * 0.06, 0, segR * 0.26, 0, Math.PI * 2);
      const baseG = sctx.createRadialGradient(segR * 0.12, -segR * 0.08, 2, segR * 0.06, 0, segR * 0.28);
      baseG.addColorStop(0, '#94a3b8');
      baseG.addColorStop(0.65, '#334155');
      baseG.addColorStop(1, '#0f172a');
      sctx.fillStyle = baseG;
      sctx.fill();
      sctx.strokeStyle = '#0f172a';
      sctx.lineWidth = 1.6;
      sctx.stroke();

      // Raised bolt nut top with bright metallic highlight
      sctx.beginPath();
      sctx.arc(segR * 0.12, 0, segR * 0.15, 0, Math.PI * 2);
      sctx.fillStyle = '#cbd5e1';
      sctx.fill();
      sctx.strokeStyle = '#1e293b';
      sctx.lineWidth = 1.3;
      sctx.stroke();
      sctx.beginPath();
      sctx.arc(segR * 0.16, -segR * 0.04, segR * 0.055, 0, Math.PI * 2);
      sctx.fillStyle = '#ffffff';
      sctx.fill();
    } else if (texStyle === 'berry') {
      // Plump 3D Scalloped Berry/Mushroom Lobes + Green Leafy Sepals + Creamy Spots (Little Big Snake "fred" style!)
      // Green leafy calyxes peeking out both outer flanks
      for (const side of [-1, 1]) {
        sctx.beginPath();
        sctx.moveTo(segR * 0.12, side * segR * 0.72);
        sctx.quadraticCurveTo(-segR * 0.25, side * segR * 1.24, -segR * 0.62, side * segR * 0.94);
        sctx.quadraticCurveTo(-segR * 0.3, side * segR * 0.68, segR * 0.12, side * segR * 0.72);
        sctx.closePath();
        const lg = sctx.createLinearGradient(0, side * segR * 0.7, -segR * 0.4, side * segR * 1.15);
        lg.addColorStop(0, '#15803d');
        lg.addColorStop(0.65, '#4ade80');
        lg.addColorStop(1, '#14532d');
        sctx.fillStyle = lg;
        sctx.fill();
        sctx.strokeStyle = 'rgba(10, 22, 8, 0.72)';
        sctx.lineWidth = 1.5;
        sctx.stroke();
      }

      // 5 plump bulging 3D berry lobes across the ring
      const lobes = [
        [-segR * 0.08, -segR * 0.72, segR * 0.44, segR * 0.36],
        [-segR * 0.08, segR * 0.72, segR * 0.44, segR * 0.36],
        [segR * 0.06, -segR * 0.38, segR * 0.5, segR * 0.4],
        [segR * 0.06, segR * 0.38, segR * 0.5, segR * 0.4],
        [segR * 0.14, 0, segR * 0.54, segR * 0.42]
      ];
      for (let k = 0; k < lobes.length; k++) {
        const [lx, ly, rx, ry] = lobes[k];
        sctx.beginPath();
        sctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
        const bg = sctx.createRadialGradient(lx + rx * 0.22, ly - ry * 0.18, 2, lx, ly, Math.max(rx, ry) * 1.05);
        bg.addColorStop(0, isBoostLit ? '#ffffff' : pal.ridge);
        bg.addColorStop(0.45, pal.mid);
        bg.addColorStop(1, pal.edge);
        sctx.fillStyle = bg;
        sctx.fill();
        sctx.strokeStyle = 'rgba(28, 6, 4, 0.78)';
        sctx.lineWidth = 1.8;
        sctx.stroke();

        // Creamy organic berry spot/wart + specular dot
        sctx.beginPath();
        sctx.ellipse(lx + rx * 0.12, ly, rx * 0.28, ry * 0.26, 0, 0, Math.PI * 2);
        sctx.fillStyle = isBoostLit ? '#ffffff' : '#fff5c2';
        sctx.fill();
        sctx.beginPath();
        sctx.arc(lx + rx * 0.24, ly - ry * 0.22, 2.2, 0, Math.PI * 2);
        sctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        sctx.fill();
      }
    } else if (texStyle === 'grass') {
      // Crisp 5-Row Interlocking Square-Hex Block Scales (Little Big Snake Grass Snake style!)
      const rows = [
        { y: -segR * 0.76, h: segR * 0.34, top: pal.mid, bot: pal.edge },
        { y: segR * 0.76, h: segR * 0.34, top: pal.mid, bot: pal.edge },
        { y: -segR * 0.4, h: segR * 0.38, top: pal.mid, bot: pal.edge },
        { y: segR * 0.4, h: segR * 0.38, top: pal.mid, bot: pal.edge },
        { y: 0, h: segR * 0.42, top: isBoostLit ? '#ffffff' : pal.ridge, bot: pal.mid }
      ];
      for (const r of rows) {
        const w = segR * 0.96;
        const h = r.h;
        const x0 = -w * 0.46;
        const y0 = r.y - h * 0.5;
        sctx.beginPath();
        sctx.roundRect(x0, y0, w, h, 5);
        const rg = sctx.createLinearGradient(x0, y0, x0 + w, y0);
        rg.addColorStop(0, r.bot);
        rg.addColorStop(0.6, r.top);
        rg.addColorStop(1, r.bot);
        sctx.fillStyle = rg;
        sctx.fill();
        sctx.strokeStyle = 'rgba(8, 28, 10, 0.78)';
        sctx.lineWidth = 1.6;
        sctx.stroke();

        // Crisp glossy highlight pill on each block
        sctx.beginPath();
        sctx.ellipse(x0 + w * 0.58, r.y - h * 0.12, w * 0.22, h * 0.18, 0, 0, Math.PI * 2);
        sctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        sctx.fill();
      }
    } else if (texStyle === 'mosaic') {
      // Giraffe / Cracked Mosaic Leather Tiles (Little Big Snake "Francis" style!)
      sctx.save();
      sctx.beginPath();
      sctx.ellipse(0, 0, segR * 0.86, segR * 0.98, 0, 0, Math.PI * 2);
      sctx.clip();

      // Warm golden-cream grout network underneath
      sctx.fillStyle = isBoostLit ? '#fff9db' : pal.ridge;
      sctx.fillRect(-segR, -segR, segR * 2, segR * 2);
      sctx.scale(segR / 34, segR / 34);

      // 7 organic polygonal patches separated by thin bright seams
      const patches = [
        [[-22, -32], [4, -33], [12, -16], [-12, -14], [-26, -22]],
        [[-22, 32], [4, 33], [12, 16], [-12, 14], [-26, 22]],
        [[8, -30], [28, -22], [26, -6], [10, -10]],
        [[8, 30], [28, 22], [26, 6], [10, 10]],
        [[-26, -12], [-4, -12], [2, 0], [-4, 12], [-26, 12]],
        [[2, -12], [24, -8], [28, 0], [24, 8], [2, 12], [-2, 0]],
        [[-10, -14], [8, -14], [12, 0], [8, 14], [-10, 14], [-14, 0]]
      ];
      for (let p = 0; p < patches.length; p++) {
        const poly = patches[p];
        sctx.beginPath();
        sctx.moveTo(poly[0][0], poly[0][1]);
        for (let k = 1; k < poly.length; k++) sctx.lineTo(poly[k][0], poly[k][1]);
        sctx.closePath();
        const pg = sctx.createRadialGradient(poly[0][0] * 0.3, poly[0][1] * 0.3, 2, 0, 0, segR);
        pg.addColorStop(0, p >= 5 ? pal.mid : pal.mid);
        pg.addColorStop(1, pal.edge);
        sctx.fillStyle = pg;
        sctx.fill();
        sctx.strokeStyle = isBoostLit ? '#ffffff' : pal.ridge;
        sctx.lineWidth = 2.4;
        sctx.lineJoin = 'round';
        sctx.stroke();
      }
      sctx.restore();
    } else if (texStyle === 'armor') {
      // Sculpted Beveled Metallic / Tactical Armor Plates (Tank / Formula / Police / Cyber)
      for (const side of [-1, 1]) {
        sctx.beginPath();
        sctx.moveTo(segR * 0.35, side * segR * 0.32);
        sctx.lineTo(-segR * 0.5, side * segR * 0.42);
        sctx.lineTo(-segR * 0.62, side * segR * 0.92);
        sctx.lineTo(segR * 0.28, side * segR * 0.88);
        sctx.closePath();
        sctx.fillStyle = pal.mid;
        sctx.fill();
        sctx.strokeStyle = 'rgba(0,0,0,0.5)';
        sctx.lineWidth = 1.6;
        sctx.stroke();

        // Metallic rivet dot
        sctx.beginPath();
        sctx.arc(-segR * 0.14, side * segR * 0.66, 2.2, 0, Math.PI * 2);
        sctx.fillStyle = pal.ridge;
        sctx.fill();
      }
      // Central beveled spine armor plate
      sctx.beginPath();
      sctx.moveTo(segR * 0.62, 0);
      sctx.lineTo(segR * 0.22, -segR * 0.42);
      sctx.lineTo(-segR * 0.56, -segR * 0.34);
      sctx.lineTo(-segR * 0.68, 0);
      sctx.lineTo(-segR * 0.56, segR * 0.34);
      sctx.lineTo(segR * 0.22, segR * 0.42);
      sctx.closePath();
      const ag = sctx.createLinearGradient(-segR * 0.6, 0, segR * 0.6, 0);
      ag.addColorStop(0, pal.mid);
      ag.addColorStop(0.65, isBoostLit ? '#ffffff' : pal.ridge);
      ag.addColorStop(1, '#ffffff');
      sctx.fillStyle = ag;
      sctx.fill();
      sctx.strokeStyle = 'rgba(0,0,0,0.45)';
      sctx.lineWidth = 1.5;
      sctx.stroke();
    } else {
      // Sculpted 7-Scale Overlapping Reptilian Armor (Little Big Snake Emerald Dragon style!)
      // Outer flank scales
      for (const side of [-1, 1]) {
        drawLeafScale(sctx, -segR * 0.1, side * segR * 0.68, segR * 0.85, segR * 0.48, side * 0.24, pal.mid, pal.edge, false);
      }
      // Upper flank overlapping scales
      for (const side of [-1, 1]) {
        drawLeafScale(sctx, segR * 0.08, side * segR * 0.38, segR * 0.92, segR * 0.52, side * 0.14, pal.ridge, pal.mid, false);
      }
      // Rear dorsal interlocking scale
      drawLeafScale(sctx, -segR * 0.22, 0, segR * 0.88, segR * 0.52, 0, pal.mid, pal.edge, false);
      // Primary central glossy dorsal diamond scale
      drawLeafScale(sctx, segR * 0.22, 0, segR * 0.98, segR * 0.54, 0, isBoostLit ? '#ffffff' : pal.ridge, pal.mid, true);
    }

    // 3. Cylindrical 3D Top-Down Lighting & Edge Vignette Overlay (gives round sculpted volume!)
    sctx.save();
    sctx.beginPath();
    sctx.ellipse(0, 0, segR * 0.88, segR * 1.0, 0, 0, Math.PI * 2);
    sctx.clip();
    const shadeG = sctx.createLinearGradient(0, -segR, 0, segR);
    shadeG.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
    shadeG.addColorStop(0.22, 'rgba(0, 0, 0, 0.06)');
    shadeG.addColorStop(0.46, 'rgba(255, 255, 255, 0.22)');
    shadeG.addColorStop(0.56, 'rgba(255, 255, 255, 0.06)');
    shadeG.addColorStop(0.8, 'rgba(0, 0, 0, 0.12)');
    shadeG.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
    sctx.fillStyle = shadeG;
    sctx.fillRect(-segR, -segR, segR * 2, segR * 2);
    sctx.restore();

    // Cap cache size cleanly for rainbow/custom skins
    if (scaleSpriteCache.size > 480) scaleSpriteCache.clear();
    scaleSpriteCache.set(key, c);
    return c;
  }

  // Sculpted 3D Head (tapered snout, brow ridges, nostrils, Giraffe & Emerald Dragon custom heads!)
  function drawSculptedHead(ctx, hx, hy, angle, radius, skin, pal) {
    const acc = skin.accessory;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle);

    if (acc === 'giraffe') {
      // Cute Little Big Snake "Francis" Giraffe head: furry ears, ossicones, warm cream muzzle & nostrils!
      for (const side of [-1, 1]) {
        // Floppy giraffe ears
        ctx.beginPath();
        ctx.ellipse(-radius * 0.22, side * radius * 1.12, radius * 0.38, radius * 0.22, side * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#7c2d12';
        ctx.fill();
        ctx.strokeStyle = '#3b1206';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-radius * 0.18, side * radius * 1.08, radius * 0.22, radius * 0.11, side * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#f5ebe0';
        ctx.fill();

        // Giraffe ossicones (little horns)
        ctx.beginPath();
        ctx.moveTo(-radius * 0.35, side * radius * 0.45);
        ctx.lineTo(-radius * 0.78, side * radius * 0.65);
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = Math.max(3, radius * 0.2);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-radius * 0.82, side * radius * 0.68, radius * 0.15, 0, Math.PI * 2);
        ctx.fillStyle = '#3b1206';
        ctx.fill();
      }

      // Main warm chestnut head shape
      ctx.beginPath();
      ctx.ellipse(radius * 0.18, 0, radius * 1.18, radius * 0.96, 0, 0, Math.PI * 2);
      const hg = ctx.createRadialGradient(radius * 0.25, -radius * 0.15, radius * 0.1, 0, 0, radius * 1.2);
      hg.addColorStop(0, '#b55635');
      hg.addColorStop(0.65, '#853219');
      hg.addColorStop(1, '#4a180a');
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = '#3b1206';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Cream/white muzzle nose
      ctx.beginPath();
      ctx.ellipse(radius * 0.92, 0, radius * 0.46, radius * 0.52, 0, 0, Math.PI * 2);
      const mg = ctx.createRadialGradient(radius * 1.0, -radius * 0.1, 2, radius * 0.9, 0, radius * 0.55);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.7, '#f0e2d0');
      mg.addColorStop(1, '#cbb39a');
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(59,18,6,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Two cute dark nostrils
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(radius * 1.04, side * radius * 0.18, radius * 0.08, radius * 0.11, side * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#2d1208';
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Frankenstein Monster ("Maria") custom sculpted head: temple bolts, stitched forehead scar & jagged black hair!
    if (acc === 'frankenstein') {
      // Metallic steel bolts protruding from temples
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-radius * 0.1, side * radius * 0.85, radius * 0.28, side * radius * 0.36, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(radius * 0.04, side * radius * 1.22, radius * 0.2, radius * 0.11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fill();
        ctx.stroke();
      }

      // Rounded bright green monster head
      ctx.beginPath();
      ctx.ellipse(radius * 0.16, 0, radius * 1.05, radius * 0.96, 0, 0, Math.PI * 2);
      const fg = ctx.createLinearGradient(0, -radius, 0, radius);
      fg.addColorStop(0, '#2b5916');
      fg.addColorStop(0.28, '#65a30d');
      fg.addColorStop(0.5, '#a3e635');
      fg.addColorStop(0.72, '#65a30d');
      fg.addColorStop(1, '#2b5916');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#142e09';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Jagged spiky dark Frankenstein hair on back half of head
      ctx.beginPath();
      ctx.arc(-radius * 0.06, 0, radius * 0.94, Math.PI * 0.56, Math.PI * 1.44);
      ctx.lineTo(radius * 0.05, -radius * 0.72);
      ctx.lineTo(-radius * 0.12, -radius * 0.48);
      ctx.lineTo(radius * 0.08, -radius * 0.24);
      ctx.lineTo(-radius * 0.1, 0);
      ctx.lineTo(radius * 0.08, radius * 0.24);
      ctx.lineTo(-radius * 0.12, radius * 0.48);
      ctx.lineTo(radius * 0.05, radius * 0.72);
      ctx.closePath();
      ctx.fillStyle = '#24292e';
      ctx.fill();
      ctx.strokeStyle = '#0f1318';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Stitched surgical scar line across forehead
      ctx.strokeStyle = '#1a360d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(radius * 0.18, -radius * 0.72);
      ctx.lineTo(radius * 0.26, radius * 0.72);
      ctx.stroke();
      for (let sy = -0.55; sy <= 0.55; sy += 0.27) {
        ctx.beginPath();
        ctx.moveTo(radius * 0.1, radius * sy);
        ctx.lineTo(radius * 0.34, radius * sy);
        ctx.stroke();
      }

      // Two subtle nostrils
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(radius * 0.94, side * radius * 0.14, radius * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = '#142e09';
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Berry Beast ("fred") custom sculpted head: creamy snout, spiky red berry helmet & lush green leaf!
    if (acc === 'berry_beast') {
      // Creamy rounded snout peeking forward
      ctx.beginPath();
      ctx.ellipse(radius * 0.52, 0, radius * 0.68, radius * 0.78, 0, 0, Math.PI * 2);
      const sg = ctx.createRadialGradient(radius * 0.65, -radius * 0.15, 2, radius * 0.5, 0, radius * 0.8);
      sg.addColorStop(0, '#fff7dc');
      sg.addColorStop(0.65, '#e6b87d');
      sg.addColorStop(1, '#8c4b1e');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#3b1508';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glossy red berry cap/helmet behind snout
      ctx.beginPath();
      ctx.ellipse(-radius * 0.1, 0, radius * 0.84, radius * 0.96, 0, 0, Math.PI * 2);
      const cg = ctx.createRadialGradient(radius * 0.1, -radius * 0.2, 3, -radius * 0.1, 0, radius * 1.0);
      cg.addColorStop(0, '#ff6b35');
      cg.addColorStop(0.55, '#d62828');
      cg.addColorStop(1, '#5e0b0b');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#380505';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Dark berry thorns/spikes on helmet
      for (const [tx, ty] of [[-radius * 0.15, -radius * 0.45], [-radius * 0.15, radius * 0.45], [-radius * 0.48, 0], [radius * 0.12, -radius * 0.22]]) {
        ctx.beginPath();
        ctx.arc(tx, ty, radius * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = '#2d0a0a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tx + 1.5, ty - 1.5, radius * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = '#ffba8a';
        ctx.fill();
      }

      // Lush green leaf draping from side of berry cap!
      ctx.beginPath();
      ctx.moveTo(radius * 0.05, radius * 0.12);
      ctx.quadraticCurveTo(radius * 0.25, radius * 0.95, -radius * 0.45, radius * 1.15);
      ctx.quadraticCurveTo(-radius * 0.42, radius * 0.45, radius * 0.05, radius * 0.12);
      ctx.closePath();
      ctx.fillStyle = '#65a30d';
      ctx.fill();
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
      return;
    }

    // General sculpted 3D rounded snake head (broad smooth snout, never pointy!)
    ctx.beginPath();
    ctx.moveTo(radius * 1.08, 0);
    ctx.bezierCurveTo(radius * 1.08, -radius * 0.56, radius * 0.62, -radius * 0.98, 0, -radius * 0.98);
    ctx.bezierCurveTo(-radius * 0.58, -radius * 0.98, -radius * 0.86, -radius * 0.52, -radius * 0.86, 0);
    ctx.bezierCurveTo(-radius * 0.86, radius * 0.52, -radius * 0.58, radius * 0.98, 0, radius * 0.98);
    ctx.bezierCurveTo(radius * 0.62, radius * 0.98, radius * 1.08, radius * 0.56, radius * 1.08, 0);
    ctx.closePath();

    const hg = ctx.createLinearGradient(0, -radius, 0, radius);
    hg.addColorStop(0, pal.edge);
    hg.addColorStop(0.24, pal.mid);
    hg.addColorStop(0.5, pal.ridge);
    hg.addColorStop(0.76, pal.mid);
    hg.addColorStop(1, pal.edge);
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Soft rounded forehead specular highlight
    ctx.beginPath();
    ctx.ellipse(radius * 0.28, 0, radius * 0.52, radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();

    // Two subtle nostrils on the rounded snout
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(radius * 0.82, side * radius * 0.22, radius * 0.065, radius * 0.045, side * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();
    }

    // Emerald Dragon rounded golden brow/nose plate
    if (acc === 'emerald_dragon') {
      ctx.beginPath();
      ctx.ellipse(radius * 0.72, 0, radius * 0.26, radius * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fill();
      ctx.strokeStyle = '#4a2b00';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (acc === 'pharaoh') {
      // Pharaoh Cobra royal blue-gold forehead cobra emblem!
      ctx.beginPath();
      ctx.ellipse(radius * 0.55, 0, radius * 0.34, radius * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1d4ed8';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Ancient Egyptian Weathered Bandage Collar behind Pharaoh Cobra head (Little Big Snake "bigboss" style!)
  function drawPharaohCollar(ctx, ptsX, ptsY, count, radius) {
    if (count < 5) return;
    const idx1 = Math.min(2, count - 1);
    const idx2 = Math.min(5, count - 1);
    const x1 = ptsX[idx1], y1 = ptsY[idx1];
    const x2 = ptsX[idx2], y2 = ptsY[idx2];
    const ang = Math.atan2(y1 - y2, x1 - x2);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);
    const cw = radius * 1.45;
    const ch = radius * 1.06;
    ctx.beginPath();
    ctx.roundRect(-cw * 0.75, -ch, cw, ch * 2, radius * 0.28);
    const bg = ctx.createLinearGradient(0, -ch, 0, ch);
    bg.addColorStop(0, '#78501c');
    bg.addColorStop(0.25, '#e8c47a');
    bg.addColorStop(0.5, '#f5de9e');
    bg.addColorStop(0.75, '#d4a656');
    bg.addColorStop(1, '#5c3a12');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#3b2208';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Crisscrossing dark ancient bandage & hieroglyph stripes
    ctx.strokeStyle = 'rgba(48, 26, 8, 0.72)';
    ctx.lineWidth = Math.max(1.6, radius * 0.1);
    ctx.beginPath();
    ctx.moveTo(-cw * 0.65, -ch * 0.65); ctx.lineTo(cw * 0.15, ch * 0.72);
    ctx.moveTo(-cw * 0.55, ch * 0.65);  ctx.lineTo(cw * 0.2, -ch * 0.55);
    ctx.moveTo(-cw * 0.25, -ch * 0.92); ctx.lineTo(-cw * 0.25, ch * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  // Trailing Pirate Jolly Roger Banner behind Pirate snake's head (Little Big Snake style!)
  function drawPirateBanner(ctx, ptsX, ptsY, count, radius, now) {
    if (count < 5) return;
    const idx1 = Math.min(2, count - 1);
    const idx2 = Math.min(6, count - 1);
    const x1 = ptsX[idx1], y1 = ptsY[idx1];
    const x2 = ptsX[idx2], y2 = ptsY[idx2];
    const ang = Math.atan2(y1 - y2, x1 - x2);
    const sway = Math.sin(now * 0.008) * 0.08;

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang + sway);

    // Golden mounting ropes connecting banner to neck
    ctx.strokeStyle = '#e6c98a';
    ctx.lineWidth = Math.max(1.4, radius * 0.08);
    ctx.beginPath();
    ctx.moveTo(radius * 0.85, 0);
    ctx.lineTo(-radius * 0.05, -radius * 0.62);
    ctx.moveTo(radius * 0.85, 0);
    ctx.lineTo(-radius * 0.05, radius * 0.62);
    ctx.stroke();

    // Black tattered cloth banner trailing backward
    const bLen = radius * 2.55;
    const bW = radius * 0.76;
    ctx.beginPath();
    ctx.moveTo(0, -bW);
    ctx.lineTo(-bLen, -bW * 0.92);
    ctx.lineTo(-bLen * 0.78, 0);
    ctx.lineTo(-bLen, bW * 0.92);
    ctx.lineTo(0, bW);
    ctx.closePath();
    ctx.fillStyle = '#12151a';
    ctx.fill();
    ctx.strokeStyle = '#363d47';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Golden eyelets on front edge
    for (const ey of [-bW * 0.72, 0, bW * 0.72]) {
      ctx.beginPath();
      ctx.arc(-radius * 0.14, ey, radius * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = '#ffbe0b';
      ctx.fill();
    }

    // Crisp white Skull & Crossbones centered on the banner
    const sx = -bLen * 0.44;
    const sc = radius * 0.42;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(2, sc * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - sc * 0.75, -sc * 0.75);
    ctx.lineTo(sx + sc * 0.75, sc * 0.75);
    ctx.moveTo(sx - sc * 0.75, sc * 0.75);
    ctx.lineTo(sx + sc * 0.75, -sc * 0.75);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx + sc * 0.08, 0, sc * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.fillStyle = '#12151a';
    ctx.beginPath();
    ctx.arc(sx + sc * 0.14, -sc * 0.2, sc * 0.15, 0, Math.PI * 2);
    ctx.arc(sx + sc * 0.14, sc * 0.2, sc * 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw Realistic Continuous Scaled Snake (Zero-GC Float32Array + Sprite Atlas + Fast Transform + LOD!)
  function drawWorm(ctx, worm, prevWorm, interpT, now, myWormId, revengeName = null, viewBounds = null, friendIds = null) {
    const segs = worm.segs;
    const count = Math.min(512, segs.length >> 1);
    if (count < 1) return null;

    const prevSegs = prevWorm ? prevWorm.segs : null;
    const prevCount = prevSegs ? (prevSegs.length >> 1) : 0;

    let wMinX = Infinity, wMaxX = -Infinity, wMinY = Infinity, wMaxY = -Infinity;
    for (let i = 0; i < count; i++) {
      const cx = segs[i * 2];
      const cy = segs[i * 2 + 1];
      let px, py;
      if (prevSegs && i < prevCount) {
        px = prevSegs[i * 2] + (cx - prevSegs[i * 2]) * interpT;
        py = prevSegs[i * 2 + 1] + (cy - prevSegs[i * 2 + 1]) * interpT;
      } else {
        px = cx;
        py = cy;
      }
      _ptsX[i] = px;
      _ptsY[i] = py;
      if (px < wMinX) wMinX = px;
      if (px > wMaxX) wMaxX = px;
      if (py < wMinY) wMinY = py;
      if (py > wMaxY) wMaxY = py;
    }

    const radius = worm.radius;
    if (viewBounds) {
      const m = radius * 3.5;
      if (wMaxX < viewBounds.minX - m || wMinX > viewBounds.maxX + m || wMaxY < viewBounds.minY - m || wMinY > viewBounds.maxY + m) {
        return null;
      }
    }

    const headX = _ptsX[0];
    const headY = _ptsY[0];
    const angle = prevWorm ? lerpAngle(prevWorm.angle, worm.angle, interpT) : worm.angle;
    const skin = window.getSkinById(worm.skin);

    ctx.save();
    if (worm.ghost) {
      ctx.globalAlpha = 0.48;
    } else if (worm.invuln) {
      ctx.globalAlpha = 0.58 + Math.sin(now * 0.022) * 0.25;
    }

    // Realistic Dipole Magnetic Field Lines (subtle iron-filing flux loops around the horseshoe magnet!)
    if (worm.magnet) {
      const magR = 195 + radius * 2.6;
      const tSec = now * 0.001;
      const prevA = ctx.globalAlpha;

      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(angle);

      // Soft, barely-there metallic field boundary (clean & realistic, never loud neon!)
      ctx.beginPath();
      ctx.arc(radius * 0.85, 0, magR * 0.88, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 225, 255, 0.035)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 230, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 12]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Authentic curved dipole magnetic flux loops arcing from North pole (-Y) to South pole (+Y)
      const poleX = radius * 1.48;
      const poleY = radius * 0.42;
      ctx.lineCap = 'round';
      for (let loop = 1; loop <= 3; loop++) {
        const reach = radius * (1.25 + loop * 1.35);
        const spread = radius * (1.1 + loop * 1.25);
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 4.2 - loop * 1.1);
        ctx.beginPath();
        ctx.moveTo(poleX, -poleY);
        ctx.bezierCurveTo(poleX + reach, -spread, poleX + reach, spread, poleX, poleY);
        ctx.strokeStyle = `rgba(220, 238, 255, ${(0.12 + pulse * 0.22).toFixed(2)})`;
        ctx.lineWidth = 1.6 - loop * 0.25;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = tSec * 48;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      ctx.globalAlpha = prevA;
    }
    if (worm.freeze) {
      const fR = 380;
      const tSec = now * 0.001;
      const prevA = ctx.globalAlpha;

      // Soft icy frost zone tint
      const fg = ctx.createRadialGradient(headX, headY, radius * 1.4, headX, headY, fR);
      fg.addColorStop(0, 'rgba(125, 211, 252, 0.04)');
      fg.addColorStop(0.68, 'rgba(56, 189, 248, 0.14)');
      fg.addColorStop(0.95, 'rgba(186, 230, 253, 0.24)');
      fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.beginPath();
      ctx.arc(headX, headY, fR, 0, Math.PI * 2);
      ctx.fillStyle = fg;
      ctx.fill();

      // Expanding frost pulse wave
      const wavePhase = (tSec * 0.85) % 1;
      ctx.beginPath();
      ctx.arc(headX, headY, radius * 1.5 + wavePhase * (fR - radius * 1.5), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - wavePhase) * 0.55).toFixed(2)})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Rotating crisp frost perimeter ring
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(tSec * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, fR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 10 orbiting sparkling snowflakes inside the frost aura
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let s = 0; s < 10; s++) {
        const ang = tSec * (s % 2 === 0 ? 0.65 : -0.5) + (s * Math.PI * 2) / 10;
        const dist = fR * (0.48 + (s % 3) * 0.21);
        const sx = headX + Math.cos(ang) * dist;
        const sy = headY + Math.sin(ang) * dist;
        const sr = 6.5 + (s % 2) * 3;
        ctx.beginPath();
        ctx.moveTo(sx - sr, sy); ctx.lineTo(sx + sr, sy);
        ctx.moveTo(sx - sr * 0.5, sy - sr * 0.86); ctx.lineTo(sx + sr * 0.5, sy + sr * 0.86);
        ctx.moveTo(sx + sr * 0.5, sy - sr * 0.86); ctx.lineTo(sx - sr * 0.5, sy + sr * 0.86);
        ctx.stroke();
      }
      ctx.globalAlpha = prevA;
    }

    // Subtle, clean boost/dash/bounty rim glow (no distracting flashing halo during normal movement!)
    if (worm.boosting || worm.speed || worm.dashing || worm.bounty) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      for (let i = 1; i < count; i += 2) ctx.lineTo(_ptsX[i], _ptsY[i]);
      ctx.strokeStyle = worm.dashing
        ? 'rgba(0, 245, 212, 0.34)'
        : worm.bounty
        ? 'rgba(255, 30, 66, 0.28)'
        : worm.speed
        ? 'rgba(58, 134, 255, 0.22)'
        : 'rgba(255, 232, 130, 0.18)';
      ctx.lineWidth = radius * (worm.dashing ? 2.55 : 2.28);
      ctx.stroke();
    }

    // 1. Soft multi-layered ground shadow under the whole snake (lifts snake off the hex floor in 3D!)
    const isMega = radius >= 34;
    const shOffX = isMega ? 10 : 6;
    const shOffY = isMega ? 17 : 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Outer soft penumbra shadow
    ctx.beginPath();
    ctx.moveTo(headX + shOffX * 1.2, headY + shOffY * 1.2);
    for (let i = 1; i < count; i += 2) ctx.lineTo(_ptsX[i] + shOffX * 1.2, _ptsY[i] + shOffY * 1.2);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = radius * (isMega ? 2.48 : 2.32);
    ctx.stroke();
    // Crisp core contact shadow
    ctx.beginPath();
    ctx.moveTo(headX + shOffX, headY + shOffY);
    for (let i = 1; i < count; i += 2) ctx.lineTo(_ptsX[i] + shOffX, _ptsY[i] + shOffY);
    ctx.strokeStyle = isMega ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = radius * (isMega ? 2.18 : 2.06);
    ctx.stroke();

    // 2. Smooth continuous dark outer skin silhouette (zero gaps, LOD step for long snakes!)
    const basePal = skin.scalePalette ? skin.scalePalette(0) : { edge: '#113b18', mid: skin.colorAt(0), ridge: '#d4f552' };
    const lineStep = count > 90 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    for (let i = 1; i < count; i += lineStep) ctx.lineTo(_ptsX[i], _ptsY[i]);
    if (lineStep > 1) ctx.lineTo(_ptsX[count - 1], _ptsY[count - 1]);
    ctx.strokeStyle = basePal.edge;
    ctx.lineWidth = radius * 1.72;
    ctx.stroke();

    // 3. Uniform Arc-Length Resampled Scales (100% even spacing on turns, boost & giant snakes — Zero bunching/gaps!)
    const boostWavePos = (now * 0.045) % 24;
    const accType = skin.accessory;
    const pad = radius * 2.2;
    const minX = viewBounds ? viewBounds.minX - pad : -Infinity;
    const maxX = viewBounds ? viewBounds.maxX + pad : Infinity;
    const minY = viewBounds ? viewBounds.minY - pad : -Infinity;
    const maxY = viewBounds ? viewBounds.maxY + pad : Infinity;
    const zoom = viewBounds ? viewBounds.zoom : 1;
    const baseMatrix = ctx.getTransform();
    const bmA = baseMatrix.a, bmD = baseMatrix.d, bmE = baseMatrix.e, bmF = baseMatrix.f;
    const headCos = Math.cos(angle), headSin = Math.sin(angle);

    // Resample raw spine polyline at exact uniform physical distance = radius * 0.78
    const stepDist = Math.max(7, radius * 0.78);
    let resCount = 0;
    _resX[0] = headX;
    _resY[0] = headY;
    _resCos[0] = headCos;
    _resSin[0] = headSin;
    resCount = 1;

    let accDist = 0;
    let prevX = headX;
    let prevY = headY;
    for (let k = 1; k < count && resCount < 420; k++) {
      const nx = _ptsX[k];
      const ny = _ptsY[k];
      let dx = nx - prevX;
      let dy = ny - prevY;
      let segLen = Math.sqrt(dx * dx + dy * dy);
      if (segLen < 0.001) continue;
      const invLen = 1 / segLen;
      // Tangent points forward toward the head (-dx, -dy)
      const tCos = -dx * invLen;
      const tSin = -dy * invLen;

      while (accDist + segLen >= stepDist && resCount < 420) {
        const need = stepDist - accDist;
        const frac = need / segLen;
        prevX += dx * frac;
        prevY += dy * frac;
        _resX[resCount] = prevX;
        _resY[resCount] = prevY;
        _resCos[resCount] = tCos;
        _resSin[resCount] = tSin;
        resCount++;
        dx = nx - prevX;
        dy = ny - prevY;
        segLen -= need;
        accDist = 0;
      }
      accDist += segLen;
      prevX = nx;
      prevY = ny;
    }

    for (let i = resCount - 1; i >= 0; i--) {
      const px = _resX[i];
      const py = _resY[i];
      if (px < minX || px > maxX || py < minY || py > maxY) continue;

      const tailFactor = i > resCount - 6 ? (0.48 + (resCount - i) * 0.09) : (i === 0 ? 1.04 : 1);
      const segR = radius * tailFactor;
      const cos = _resCos[i];
      const sin = _resSin[i];
      const pal = skin.scalePalette ? skin.scalePalette(i) : { edge: '#14331a', mid: skin.colorAt(i), ridge: '#ffffff' };

      ctx.setTransform(bmA * cos, bmA * sin, -bmD * sin, bmD * cos, bmA * px + bmE, bmD * py + bmF);

      // Epic side spikes / flame fins / Little Big Snake body details along the body
      if (i > 1 && i < resCount - 2) {
        if (i % 3 === 0 && accType === 'dragon') {
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(segR * 0.25, side * segR * 0.78);
            ctx.lineTo(-segR * 0.55, side * segR * 1.38);
            ctx.lineTo(-segR * 0.45, side * segR * 0.65);
            ctx.closePath();
            ctx.fillStyle = pal.ridge;
            ctx.fill();
          }
        } else if (i % 3 === 0 && accType === 'magma') {
          const flick = Math.sin(now * 0.02 + i) * 0.22;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(segR * 0.2, side * segR * 0.75);
            ctx.quadraticCurveTo(-segR * 0.2, side * segR * (1.35 + flick), -segR * 0.75, side * segR * 0.95);
            ctx.lineTo(-segR * 0.35, side * segR * 0.6);
            ctx.closePath();
            ctx.fillStyle = '#ff7b00';
            ctx.fill();
          }
        } else if (i % 2 === 0 && accType === 'cactus') {
          // Sharp yellow-cream cactus needles poking out both sides!
          ctx.strokeStyle = '#fff3b0';
          ctx.lineWidth = Math.max(1.5, segR * 0.1);
          ctx.beginPath();
          ctx.moveTo(0, -segR * 0.85); ctx.lineTo(-segR * 0.15, -segR * 1.32);
          ctx.moveTo(0, segR * 0.85);  ctx.lineTo(-segR * 0.15, segR * 1.32);
          ctx.stroke();
        } else if (i % 2 === 0 && accType === 'leviathan') {
          // Bony golden-cream deep-sea ribs sweeping back!
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(segR * 0.15, side * segR * 0.72);
            ctx.lineTo(-segR * 0.65, side * segR * 1.35);
            ctx.lineTo(-segR * 0.35, side * segR * 0.65);
            ctx.closePath();
            ctx.fillStyle = '#f4d38c';
            ctx.fill();
          }
        } else if (i % 2 === 0 && accType === 'dune_worm') {
          // Golden armored side spikes!
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(0, side * segR * 0.98, segR * 0.18, 0, Math.PI * 2);
            ctx.fillStyle = '#ffbe0b';
            ctx.fill();
          }
        }
      }

      const isBoostLit = (worm.boosting || worm.speed) && Math.abs((i % 24) - boostWavePos) < 2.6;
      const texStyle = skin.texStyle || (
        (accType === 'giraffe') ? 'mosaic' :
        (accType === 'tank' || accType === 'formula' || accType === 'police' || accType === 'cyber_medic' || accType === 'dune_worm') ? 'armor' :
        'scales'
      );
      const sprite = getScaleSprite(pal, isBoostLit, texStyle);
      const drawSize = (segR / 44) * 128;
      const half = drawSize * 0.5;
      ctx.drawImage(sprite, -half, -half, drawSize, drawSize);

      if (accType === 'cyber_medic' && i % 2 === 0 && i > 0) {
        // Crisp blue "+" medical cross on every 2nd segment!
        const cs = segR * 0.36;
        ctx.fillStyle = '#0077b6';
        ctx.fillRect(-cs * 0.32, -cs, cs * 0.64, cs * 2);
        ctx.fillRect(-cs, -cs * 0.32, cs * 2, cs * 0.64);
      } else if (accType === 'cyber' && i % 3 === 0) {
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-segR * 0.18, -segR * 0.48);
        ctx.lineTo(segR * 0.32, 0);
        ctx.lineTo(-segR * 0.18, segR * 0.48);
        ctx.stroke();
      } else if (accType === 'galaxy' && i % 4 === 0) {
        const tw = 0.5 + 0.5 * Math.sin(now * 0.012 + i);
        ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, ((i % 2 === 0) ? 1 : -1) * segR * 0.32, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.setTransform(baseMatrix);

    // 4. Flicking forked red snake tongue!
    const tongueCycle = (now + worm.id * 617) % 2800;
    if (tongueCycle < 340 || worm.boosting) {
      const ext = worm.boosting ? 1.0 : Math.sin((tongueCycle / 340) * Math.PI);
      const flick = Math.sin(now * 0.05) * 0.18;
      ctx.translate(headX, headY);
      ctx.rotate(angle + flick);
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = Math.max(2, radius * 0.12);
      ctx.lineCap = 'round';
      const len = radius * (0.85 + 0.72 * ext);
      ctx.beginPath();
      ctx.moveTo(radius * 0.82, 0);
      ctx.lineTo(len, 0);
      ctx.moveTo(len, 0);
      ctx.lineTo(len + radius * 0.28, -radius * 0.18);
      ctx.moveTo(len, 0);
      ctx.lineTo(len + radius * 0.28, radius * 0.18);
      ctx.stroke();
      ctx.setTransform(baseMatrix);
    }

    // 4b. Sculpted 3D Head + Trailing Pirate Banner / Pharaoh Collar!
    const headPal = skin.scalePalette ? skin.scalePalette(0) : basePal;
    if (accType === 'pirate') {
      drawPirateBanner(ctx, _ptsX, _ptsY, count, radius, now);
    } else if (accType === 'pharaoh') {
      drawPharaohCollar(ctx, _ptsX, _ptsY, count, radius);
    }
    drawSculptedHead(ctx, headX, headY, angle, radius, skin, headPal);

    // 5. Realistic forward-angled reptilian eyes + Epic 2.5D Headgear!
    const blinkCycle = (now + worm.id * 973) % 4200;
    drawWormEyes(ctx, headX, headY, angle, radius, worm.boosting, blinkCycle > 4060 && !worm.boosting);
    drawEpicHeadgear(ctx, headX, headY, angle, radius, skin, now);
    if (worm.hat && worm.hat !== 'none') drawHat(ctx, headX, headY, angle, radius, worm.hat, now);

    // 5b. Visible Frost Glaze & Ice Crystals on Slowed/Frozen Enemies!
    if (worm.slowed) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      for (let i = 1; i < count; i += 2) ctx.lineTo(_ptsX[i], _ptsY[i]);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.lineWidth = radius * 2.08;
      ctx.stroke();

      // Sparkling ice shards around the frozen head
      const tSec = now * 0.001;
      for (let k = 0; k < 4; k++) {
        const a = tSec * 2.1 + k * (Math.PI / 2);
        const ix = headX + Math.cos(a) * radius * 1.25;
        const iy = headY + Math.sin(a) * radius * 1.25;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(ix, iy - 5);
        ctx.lineTo(ix + 3.5, iy);
        ctx.lineTo(ix, iy + 5);
        ctx.lineTo(ix - 3.5, iy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Armored Energy Helmet + Subtle Protective Shimmer when Shield is active!
    if (worm.shield) {
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(angle);

      // Subtle pulsing forcefield rim
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.42, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 214, 160, 0.12)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = `rgba(114, 239, 221, ${(0.5 + pulse * 0.35).toFixed(2)})`;
      ctx.stroke();

      // Sculpted Metallic Armored Helmet Shell fitted over the head!
      ctx.beginPath();
      ctx.moveTo(radius * 0.72, -radius * 0.86);
      ctx.bezierCurveTo(radius * 0.15, -radius * 1.18, -radius * 0.88, -radius * 1.05, -radius * 1.05, 0);
      ctx.bezierCurveTo(-radius * 0.88, radius * 1.05, radius * 0.15, radius * 1.18, radius * 0.72, radius * 0.86);
      ctx.quadraticCurveTo(radius * 0.42, 0, radius * 0.72, -radius * 0.86);
      ctx.closePath();
      const helmG = ctx.createLinearGradient(0, -radius * 1.1, 0, radius * 1.1);
      helmG.addColorStop(0, '#334155');
      helmG.addColorStop(0.28, '#cbd5e1');
      helmG.addColorStop(0.5, '#f8fafc');
      helmG.addColorStop(0.74, '#94a3b8');
      helmG.addColorStop(1, '#1e293b');
      ctx.fillStyle = helmG;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Golden armored center crest ridge along the helmet spine
      ctx.beginPath();
      ctx.moveTo(radius * 0.55, 0);
      ctx.lineTo(-radius * 0.92, -radius * 0.2);
      ctx.lineTo(-radius * 1.08, 0);
      ctx.lineTo(-radius * 0.92, radius * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Glowing cyan tactical visor shield across the front!
      ctx.beginPath();
      ctx.arc(radius * 0.25, 0, radius * 0.84, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = Math.max(3.5, radius * 0.22);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, radius * 0.07);
      ctx.stroke();

      ctx.restore();
    }

    // 6b. Real 3D Painted Red/Blue Horseshoe Magnet hovering in front of snout when Magnet is active!
    if (worm.magnet) {
      const tSec = now * 0.001;
      const hover = Math.sin(tSec * 6.5) * radius * 0.06;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(angle);
      ctx.translate(radius * 1.12 + hover, 0);

      const mW = radius * 0.52;  // half-span between N & S arms
      const armL = radius * 0.48;
      const thick = Math.max(4.5, radius * 0.28);

      // Soft ground shadow under magnet
      ctx.save();
      ctx.translate(3, 5);
      ctx.beginPath();
      ctx.arc(0, 0, mW, Math.PI * 0.5, Math.PI * 1.5);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.lineWidth = thick + 2;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.restore();

      // North Arm (Red top half of U-magnet)
      ctx.beginPath();
      ctx.arc(0, 0, mW, Math.PI, Math.PI * 1.5);
      ctx.lineTo(armL, -mW);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = thick;
      ctx.lineCap = 'butt';
      ctx.stroke();
      // Glossy red specular strip
      ctx.strokeStyle = 'rgba(255, 190, 190, 0.55)';
      ctx.lineWidth = thick * 0.28;
      ctx.stroke();

      // South Arm (Blue bottom half of U-magnet)
      ctx.beginPath();
      ctx.arc(0, 0, mW, Math.PI * 0.5, Math.PI);
      ctx.moveTo(0, mW);
      ctx.lineTo(armL, mW);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = thick;
      ctx.stroke();
      // Glossy blue specular strip
      ctx.strokeStyle = 'rgba(190, 225, 255, 0.55)';
      ctx.lineWidth = thick * 0.28;
      ctx.stroke();

      // Brushed Silver-Steel Pole Tips at both ends (N & S)
      const tipLen = radius * 0.24;
      for (const side of [-1, 1]) {
        const ty = side * mW;
        const tg = ctx.createLinearGradient(armL - 2, ty - thick * 0.5, armL + tipLen, ty + thick * 0.5);
        tg.addColorStop(0, '#94a3b8');
        tg.addColorStop(0.5, '#f8fafc');
        tg.addColorStop(1, '#475569');
        ctx.fillStyle = tg;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(armL - 1, ty - thick * 0.52, tipLen, thick * 1.04, 2);
        ctx.fill();
        ctx.stroke();
      }

      // Subtle crackling electric static arc jumping between the two silver tips!
      const sparkX = armL + tipLen;
      ctx.beginPath();
      ctx.moveTo(sparkX, -mW);
      for (let s = 1; s <= 4; s++) {
        const frac = s / 5;
        const sy = -mW + frac * (mW * 2);
        const sx = sparkX + (2 + Math.sin(tSec * 42 + s * 3.7) * radius * 0.14);
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(sparkX, mW);
      ctx.strokeStyle = 'rgba(215, 240, 255, 0.82)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
    }

    // 7. Royal Crown for #1 leader & Bounty Target Skull
    if (worm.leader) drawCrown(ctx, headX, headY, radius, now);
    if (worm.bounty) {
      ctx.font = '700 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      const by = headY - radius - (worm.leader ? 34 : 18);
      ctx.strokeText('💀 MEKLĒTAIS BOSS', headX, by);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillText('💀 MEKLĒTAIS BOSS', headX, by);
    }

    const isFriend = Boolean(friendIds && worm.pid && friendIds.has(worm.pid) && worm.id !== myWormId);
    if (isFriend) {
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      const fy = headY - radius - (worm.leader ? 34 : 18);
      ctx.strokeText('👥 DRAUGS', headX, fy);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('👥 DRAUGS', headX, fy);
    }

    if (revengeName && worm.name === revengeName && worm.id !== myWormId) {
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      const ry = headY - radius - (worm.bounty ? 50 : 20);
      ctx.strokeText('💢 ATRIEBĪBA (+100🪙)', headX, ry);
      ctx.fillStyle = '#ff9f1c';
      ctx.fillText('💢 ATRIEBĪBA (+100🪙)', headX, ry);
    }

    // 8. Floating Emote & Crisp Zoom-Compensated Name Tag (always readable even at MEGA zoom!)
    ctx.globalAlpha = 1;
    const nameScale = zoom < 0.92 ? Math.min(2.6, 0.92 / Math.max(0.32, zoom)) : 1;
    if (worm.emote) {
      ctx.font = `${Math.round(28 * nameScale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(worm.emote, headX, headY - radius - 22 * nameScale);
    }

    const labelY = headY + radius + 18 * nameScale;
    const displayName = worm.team === 'red' ? `🔴 ${worm.name}` : worm.team === 'blue' ? `🔵 ${worm.name}` : worm.name;
    const nameColor = worm.id === myWormId ? '#a8ff60' : isFriend ? '#4ade80' : (worm.team === 'red' ? '#ff8fa3' : worm.team === 'blue' ? '#7dd3fc' : '#f2f5eb');
    const np = getNameplateSprite(displayName, nameColor, worm.ct || '', worm.cc || '');
    ctx.drawImage(np.c, headX - np.hw * nameScale, labelY - np.hh * nameScale, np.c.width * nameScale, np.c.height * nameScale);

    ctx.restore();
    return { tailX: _ptsX[count - 1], tailY: _ptsY[count - 1] };
  }

  // Nameplate Sprite Cache with Neon Clan Tag support (~10x faster than strokeText+fillText per frame!)
  const nameplateCache = new Map();
  function getNameplateSprite(text, color, clanTag = '', clanColor = '#00f5d4') {
    const key = text + '|' + color + '|' + clanTag + '|' + clanColor;
    let entry = nameplateCache.get(key);
    if (entry) return entry;
    if (nameplateCache.size > 180) nameplateCache.clear();
    const c = document.createElement('canvas');
    const tctx = c.getContext('2d');
    tctx.font = '800 13px Nunito, sans-serif';
    const tagStr = clanTag ? `[${clanTag}] ` : '';
    const tagW = tagStr ? tctx.measureText(tagStr).width : 0;
    const nameW = tctx.measureText(text).width;
    const totalW = Math.ceil(tagW + nameW) + 16;
    const h = 24;
    c.width = totalW;
    c.height = h;
    tctx.font = '800 13px Nunito, sans-serif';
    tctx.textAlign = 'left';
    tctx.textBaseline = 'middle';
    tctx.lineWidth = 3.6;
    tctx.lineJoin = 'round';
    tctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    let x = 8;
    if (tagStr) {
      tctx.strokeText(tagStr, x, h * 0.5);
      tctx.fillStyle = clanColor || '#00f5d4';
      tctx.fillText(tagStr, x, h * 0.5);
      x += tagW;
    }
    tctx.strokeText(text, x, h * 0.5);
    tctx.fillStyle = color;
    tctx.fillText(text, x, h * 0.5);
    entry = { c, hw: totalW * 0.5, hh: h * 0.5 };
    nameplateCache.set(key, entry);
    return entry;
  }

  let minimapBgCanvas = null;
  let minimapBgSize = 0;
  function getMinimapBg(mw, mh, r) {
    if (minimapBgCanvas && minimapBgSize === mw) return minimapBgCanvas;
    minimapBgSize = mw;
    const c = document.createElement('canvas');
    c.width = mw;
    c.height = mh;
    const mctx = c.getContext('2d');
    const cx = mw * 0.5, cy = mh * 0.5;
    mctx.beginPath();
    mctx.arc(cx, cy, r, 0, Math.PI * 2);
    mctx.fillStyle = 'rgba(16, 20, 24, 0.82)';
    mctx.fill();
    mctx.lineWidth = 2.5;
    mctx.strokeStyle = 'rgba(255, 200, 90, 0.55)';
    mctx.stroke();
    mctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    mctx.lineWidth = 1;
    mctx.beginPath();
    mctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    mctx.moveTo(cx - r, cy);
    mctx.lineTo(cx + r, cy);
    mctx.moveTo(cx, cy - r);
    mctx.lineTo(cx, cy + r);
    mctx.stroke();
    minimapBgCanvas = c;
    return c;
  }

  // Dark Pro Radar Minimap (matching the Little Big Snake screenshot!)
  function drawMinimap(minimapCtx, minimapCanvas, state, worldRadius, myWormId, revengeName = null, friendIds = null) {
    if (!state.minimap) return;
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const cx = mw / 2;
    const cy = mh / 2;
    const r = mw / 2 - 5;

    minimapCtx.clearRect(0, 0, mw, mh);
    minimapCtx.drawImage(getMinimapBg(mw, mh, r), 0, 0);

    // Powerups
    for (const p of state.minimap.powerups) {
      const px = cx + (p.x / worldRadius) * r;
      const py = cy + (p.y / worldRadius) * r;
      minimapCtx.beginPath();
      minimapCtx.arc(px, py, 2.2, 0, Math.PI * 2);
      minimapCtx.fillStyle = '#4cc9f0';
      minimapCtx.fill();
    }

    // Treasure chests
    if (state.minimap.chests) {
      for (const ch of state.minimap.chests) {
        const chx = cx + (ch.x / worldRadius) * r;
        const chy = cy + (ch.y / worldRadius) * r;
        minimapCtx.fillStyle = '#ffbe0b';
        minimapCtx.fillRect(chx - 2.6, chy - 2.6, 5.2, 5.2);
      }
    }

    // Teleport portals on minimap
    if (state.portals) {
      for (const [px, py, col] of [[state.portals.ax, state.portals.ay, '#00f5d4'], [state.portals.bx, state.portals.by, '#ff007f']]) {
        const mx = cx + (px / worldRadius) * r;
        const my = cy + (py / worldRadius) * r;
        minimapCtx.beginPath();
        minimapCtx.arc(mx, my, 4.5, 0, Math.PI * 2);
        minimapCtx.strokeStyle = col;
        minimapCtx.lineWidth = 2;
        minimapCtx.stroke();
      }
    }

    // Golden Cake
    if (state.goldenCake) {
      const gx = cx + (state.goldenCake.x / worldRadius) * r;
      const gy = cy + (state.goldenCake.y / worldRadius) * r;
      minimapCtx.beginPath();
      minimapCtx.arc(gx, gy, 5, 0, Math.PI * 2);
      minimapCtx.fillStyle = '#ffbe0b';
      minimapCtx.fill();
      minimapCtx.lineWidth = 1.5;
      minimapCtx.strokeStyle = '#ffffff';
      minimapCtx.stroke();
    }

    // Worms (with Gold Crown on #1 King & Orange Target Ring on Revenge Target!)
    for (const w of state.minimap.worms) {
      const wx = cx + (w.x / worldRadius) * r;
      const wy = cy + (w.y / worldRadius) * r;
      const isMe = w.id === myWormId;
      const isFriend = Boolean(friendIds && w.pid && friendIds.has(w.pid) && !isMe);
      const isRevenge = Boolean(revengeName && w.name === revengeName && !isMe);
      minimapCtx.beginPath();
      minimapCtx.arc(wx, wy, isMe ? 4.4 : (w.leader ? 4.0 : (isFriend || isRevenge) ? 3.8 : 2.2), 0, Math.PI * 2);
      minimapCtx.fillStyle = isMe ? '#70ff4d' : isFriend ? '#22c55e' : (w.leader ? '#ffbe0b' : isRevenge ? '#ff9f1c' : '#ff4d6d');
      minimapCtx.fill();
      if (isFriend) {
        minimapCtx.beginPath();
        minimapCtx.arc(wx, wy, 7.2, 0, Math.PI * 2);
        minimapCtx.strokeStyle = '#4ade80';
        minimapCtx.lineWidth = 2;
        minimapCtx.stroke();
      }
      if (w.bounty) {
        minimapCtx.beginPath();
        minimapCtx.arc(wx, wy, 7.5, 0, Math.PI * 2);
        minimapCtx.strokeStyle = '#ff1744';
        minimapCtx.lineWidth = 2;
        minimapCtx.stroke();
      }
      if (isRevenge) {
        minimapCtx.beginPath();
        minimapCtx.arc(wx, wy, 7.5, 0, Math.PI * 2);
        minimapCtx.strokeStyle = '#ff9f1c';
        minimapCtx.lineWidth = 2;
        minimapCtx.stroke();
      }
      if (isMe || w.leader) {
        minimapCtx.lineWidth = 1.4;
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.stroke();
      }
      if (w.leader) {
        // Gleaming Gold Crown directly above #1 Arena King on minimap!
        minimapCtx.beginPath();
        minimapCtx.arc(wx, wy, 7.2, 0, Math.PI * 2);
        minimapCtx.strokeStyle = 'rgba(255, 214, 70, 0.85)';
        minimapCtx.lineWidth = 1.6;
        minimapCtx.stroke();
        minimapCtx.font = '11px sans-serif';
        minimapCtx.textAlign = 'center';
        minimapCtx.textBaseline = 'middle';
        minimapCtx.fillText('👑', wx, wy - 9);
      }
    }
  }

  function drawTargetPointer(ctx, width, height, camX, camY, camZoom, tx, ty, icon, color, now) {
    const sx = (tx - camX) * camZoom + width * 0.5;
    const sy = (ty - camY) * camZoom + height * 0.5;
    if (sx > 36 && sx < width - 36 && sy > 36 && sy < height - 36) return;

    const dx = tx - camX;
    const dy = ty - camY;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const padX = 52;
    const padY = 66;
    const halfW = width * 0.5 - padX;
    const halfH = height * 0.5 - padY;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const scaleX = Math.abs(cos) > 0.0001 ? halfW / Math.abs(cos) : 1e9;
    const scaleY = Math.abs(sin) > 0.0001 ? halfH / Math.abs(sin) : 1e9;
    const t = Math.min(scaleX, scaleY);

    const px = width * 0.5 + cos * t;
    const py = height * 0.5 + sin * t;
    const pulse = 1 + Math.sin(now * 0.008) * 0.08;

    ctx.save();
    ctx.translate(px, py);

    // Directional arrow tip pointing outwards
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(26 * pulse, 0);
    ctx.lineTo(13 * pulse, -8 * pulse);
    ctx.lineTo(13 * pulse, 8 * pulse);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();

    // Glowing badge circle
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 14, 24, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.font = '700 15px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(icon, 0, 1);

    // Distance label below badge
    const meters = Math.max(1, Math.round(dist / 25));
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 3;
    const label = `${meters}m`;
    ctx.strokeText(label, 0, 27);
    ctx.fillText(label, 0, 27);
    ctx.restore();
  }

  function drawDirectionalArrows(ctx, width, height, camX, camY, camZoom, goldenCake, bountyPos, now, kingPos = null, revengePos = null, friendPositions = null) {
    if (goldenCake) {
      drawTargetPointer(ctx, width, height, camX, camY, camZoom, goldenCake.x, goldenCake.y, '🎂', '#ffbe0b', now);
    }
    if (bountyPos) {
      drawTargetPointer(ctx, width, height, camX, camY, camZoom, bountyPos.x, bountyPos.y, '💀', '#ff2a5f', now);
    }
    if (kingPos) {
      drawTargetPointer(ctx, width, height, camX, camY, camZoom, kingPos.x, kingPos.y, '👑', '#ffd43b', now);
    }
    if (revengePos) {
      drawTargetPointer(ctx, width, height, camX, camY, camZoom, revengePos.x, revengePos.y, '💢', '#ff9f1c', now);
    }
    if (Array.isArray(friendPositions)) {
      for (let i = 0; i < Math.min(3, friendPositions.length); i++) {
        const fp = friendPositions[i];
        drawTargetPointer(ctx, width, height, camX, camY, camZoom, fp.x, fp.y, '📍', '#4ade80', now);
      }
    }
  }

  function drawHat(targetCtx, hx, hy, angle, radius, hatId, now) {
    if (!hatId || hatId === 'none') return;
    targetCtx.save();
    targetCtx.translate(hx, hy);
    targetCtx.rotate(angle);

    if (hatId === 'shades') {
      // Stylish glossy sunglasses over the snake's forward eyes
      const gx = radius * 0.44;
      const lensW = radius * 0.36;
      const lensH = radius * 0.44;
      // Bridge & arms
      targetCtx.strokeStyle = '#ffbe0b';
      targetCtx.lineWidth = Math.max(2, radius * 0.12);
      targetCtx.beginPath();
      targetCtx.moveTo(gx, -radius * 0.22);
      targetCtx.lineTo(gx, radius * 0.22);
      targetCtx.stroke();
      for (const side of [-1, 1]) {
        const ly = side * radius * 0.44;
        targetCtx.fillStyle = '#0d1018';
        targetCtx.strokeStyle = '#ffbe0b';
        targetCtx.lineWidth = Math.max(1.4, radius * 0.08);
        targetCtx.beginPath();
        targetCtx.roundRect(gx - lensW * 0.5, ly - lensH * 0.5, lensW, lensH, radius * 0.14);
        targetCtx.fill();
        targetCtx.stroke();
        // Diagonal white gloss reflection
        targetCtx.strokeStyle = 'rgba(255,255,255,0.65)';
        targetCtx.lineWidth = Math.max(1.2, radius * 0.07);
        targetCtx.beginPath();
        targetCtx.moveTo(gx - lensW * 0.2, ly - lensH * 0.28);
        targetCtx.lineTo(gx + lensW * 0.2, ly + lensH * 0.1);
        targetCtx.stroke();
      }
    } else if (hatId === 'pixel') {
      // 8-bit MLG "Deal With It" Pixel Shades
      const gx = radius * 0.44;
      const px = Math.max(2, radius * 0.11);
      // Black pixelated frame bar across head
      targetCtx.fillStyle = '#090b10';
      targetCtx.fillRect(gx - px * 1.4, -radius * 0.88, px * 2.8, radius * 1.76);
      // Cutout nose bridge indentation
      targetCtx.fillStyle = '#090b10';
      for (const side of [-1, 1]) {
        const ly = side * radius * 0.44;
        targetCtx.fillStyle = '#0f121a';
        targetCtx.fillRect(gx - px * 1.8, ly - px * 2.6, px * 3.4, px * 5.2);
        // Classic white diagonal pixel shine squares
        targetCtx.fillStyle = '#ffffff';
        targetCtx.fillRect(gx - px * 0.8, ly - px * 1.4, px * 0.9, px * 0.9);
        targetCtx.fillRect(gx + px * 0.1, ly - px * 0.5, px * 0.9, px * 0.9);
        targetCtx.fillRect(gx - px * 0.8, ly + px * 0.4, px * 0.9, px * 0.9);
      }
    } else if (hatId === 'laser') {
      // Glowing futuristic Cyber Laser Visor Glasses
      const gx = radius * 0.48;
      const scanY = Math.sin(now * 0.01) * radius * 0.52;
      targetCtx.fillStyle = '#141824';
      targetCtx.strokeStyle = '#ff1744';
      targetCtx.lineWidth = Math.max(1.6, radius * 0.09);
      targetCtx.beginPath();
      targetCtx.roundRect(gx - radius * 0.24, -radius * 0.88, radius * 0.48, radius * 1.76, radius * 0.18);
      targetCtx.fill();
      targetCtx.stroke();
      // Glowing red laser strip
      targetCtx.fillStyle = '#ff1744';
      targetCtx.fillRect(gx - radius * 0.09, -radius * 0.74, radius * 0.18, radius * 1.48);
      // Bright scanning core dot
      targetCtx.beginPath();
      targetCtx.arc(gx, scanY, radius * 0.15, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
    } else if (hatId === 'heart') {
      // Bright pink Heart-Shaped Party Glasses
      const gx = radius * 0.45;
      targetCtx.strokeStyle = '#ff85b3';
      targetCtx.lineWidth = Math.max(1.8, radius * 0.1);
      targetCtx.beginPath();
      targetCtx.moveTo(gx, -radius * 0.2);
      targetCtx.lineTo(gx, radius * 0.2);
      targetCtx.stroke();
      for (const side of [-1, 1]) {
        const ly = side * radius * 0.45;
        const s = radius * 0.26;
        targetCtx.save();
        targetCtx.translate(gx, ly);
        targetCtx.rotate(-Math.PI / 2);
        targetCtx.beginPath();
        targetCtx.moveTo(0, s * 0.85);
        targetCtx.bezierCurveTo(-s * 1.4, s * 0.1, -s * 1.2, -s * 1.15, 0, -s * 0.35);
        targetCtx.bezierCurveTo(s * 1.2, -s * 1.15, s * 1.4, s * 0.1, 0, s * 0.85);
        targetCtx.closePath();
        targetCtx.fillStyle = '#ff2a85';
        targetCtx.fill();
        targetCtx.lineWidth = Math.max(1.4, radius * 0.08);
        targetCtx.strokeStyle = '#ffd1e6';
        targetCtx.stroke();
        // Gloss dot
        targetCtx.beginPath();
        targetCtx.arc(-s * 0.35, -s * 0.2, s * 0.2, 0, Math.PI * 2);
        targetCtx.fillStyle = 'rgba(255,255,255,0.8)';
        targetCtx.fill();
        targetCtx.restore();
      }
    } else if (hatId === 'aviator') {
      // Gold-rimmed Teardrop Aviator Sunglasses
      const gx = radius * 0.44;
      // Double gold nose bridge
      targetCtx.strokeStyle = '#ffdf5e';
      targetCtx.lineWidth = Math.max(1.6, radius * 0.09);
      targetCtx.beginPath();
      targetCtx.moveTo(gx + radius * 0.08, -radius * 0.24);
      targetCtx.lineTo(gx + radius * 0.08, radius * 0.24);
      targetCtx.moveTo(gx - radius * 0.06, -radius * 0.18);
      targetCtx.lineTo(gx - radius * 0.06, radius * 0.18);
      targetCtx.stroke();
      for (const side of [-1, 1]) {
        const ly = side * radius * 0.45;
        const grad = targetCtx.createLinearGradient(gx - radius * 0.22, ly - radius * 0.25, gx + radius * 0.22, ly + radius * 0.25);
        grad.addColorStop(0, '#0a3d62');
        grad.addColorStop(0.55, '#1e88e5');
        grad.addColorStop(1, '#72efdd');
        targetCtx.beginPath();
        targetCtx.ellipse(gx, ly, radius * 0.22, radius * 0.28, side * 0.18, 0, Math.PI * 2);
        targetCtx.fillStyle = grad;
        targetCtx.fill();
        targetCtx.lineWidth = Math.max(1.6, radius * 0.09);
        targetCtx.strokeStyle = '#ffdf5e';
        targetCtx.stroke();
        targetCtx.beginPath();
        targetCtx.arc(gx + radius * 0.06, ly - radius * 0.08, radius * 0.07, 0, Math.PI * 2);
        targetCtx.fillStyle = 'rgba(255,255,255,0.72)';
        targetCtx.fill();
      }
    } else if (hatId === 'tophat') {
      // Classic gentleman's Top Hat with crimson ribbon
      const cx = -radius * 0.12;
      targetCtx.fillStyle = '#181a24';
      targetCtx.strokeStyle = '#07080d';
      targetCtx.lineWidth = Math.max(1.4, radius * 0.08);
      targetCtx.beginPath();
      targetCtx.ellipse(cx, 0, radius * 0.72, radius * 0.84, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      // Red silk band
      targetCtx.beginPath();
      targetCtx.ellipse(cx - radius * 0.04, 0, radius * 0.5, radius * 0.58, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = '#e63946';
      targetCtx.fill();
      // Top crown of the hat
      targetCtx.beginPath();
      targetCtx.ellipse(cx - radius * 0.08, 0, radius * 0.43, radius * 0.5, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = '#252938';
      targetCtx.fill();
      targetCtx.strokeStyle = 'rgba(255,255,255,0.22)';
      targetCtx.lineWidth = 1.4;
      targetCtx.stroke();
    } else if (hatId === 'cowboy') {
      // Wide-brimmed leather Cowboy Hat with gold band
      const cx = -radius * 0.14;
      targetCtx.fillStyle = '#8b5a2b';
      targetCtx.strokeStyle = '#4a2c11';
      targetCtx.lineWidth = Math.max(1.6, radius * 0.09);
      targetCtx.beginPath();
      targetCtx.ellipse(cx, 0, radius * 0.78, radius * 1.06, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      // Gold band
      targetCtx.beginPath();
      targetCtx.ellipse(cx, 0, radius * 0.5, radius * 0.62, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffbe0b';
      targetCtx.fill();
      // Crown pinch
      targetCtx.beginPath();
      targetCtx.ellipse(cx - radius * 0.02, 0, radius * 0.42, radius * 0.52, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = '#a86f38';
      targetCtx.fill();
      targetCtx.strokeStyle = '#5c3716';
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.moveTo(cx - radius * 0.22, 0);
      targetCtx.lineTo(cx + radius * 0.22, 0);
      targetCtx.stroke();
    } else if (hatId === 'horns') {
      // Glowing crimson Devil Horns
      for (const side of [-1, 1]) {
        targetCtx.beginPath();
        targetCtx.moveTo(radius * 0.05, side * radius * 0.48);
        targetCtx.quadraticCurveTo(-radius * 0.35, side * radius * 1.25, radius * 0.32, side * radius * 1.15);
        targetCtx.quadraticCurveTo(-radius * 0.05, side * radius * 0.9, -radius * 0.25, side * radius * 0.42);
        targetCtx.closePath();
        targetCtx.fillStyle = '#ff1744';
        targetCtx.fill();
        targetCtx.strokeStyle = '#590014';
        targetCtx.lineWidth = Math.max(1.4, radius * 0.08);
        targetCtx.stroke();
      }
    } else if (hatId === 'bow') {
      // Cute bright pink ribbon Bow
      const bx = -radius * 0.16;
      for (const side of [-1, 1]) {
        targetCtx.beginPath();
        targetCtx.moveTo(bx, 0);
        targetCtx.quadraticCurveTo(bx - radius * 0.45, side * radius * 0.92, bx + radius * 0.3, side * radius * 0.72);
        targetCtx.closePath();
        targetCtx.fillStyle = '#ff4d94';
        targetCtx.fill();
        targetCtx.strokeStyle = '#9e194d';
        targetCtx.lineWidth = Math.max(1.3, radius * 0.08);
        targetCtx.stroke();
      }
      targetCtx.beginPath();
      targetCtx.arc(bx, 0, radius * 0.22, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffbe0b';
      targetCtx.fill();
      targetCtx.stroke();
    } else if (hatId === 'bp_crown') {
      // Exclusive Battle Pass Tier 10 Emperor Gold Crown with glowing ruby & sapphire gems!
      const cx = -radius * 0.1;
      targetCtx.fillStyle = '#ffbe0b';
      targetCtx.strokeStyle = '#7c4700';
      targetCtx.lineWidth = Math.max(1.8, radius * 0.09);
      targetCtx.beginPath();
      targetCtx.ellipse(cx, 0, radius * 0.56, radius * 0.76, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      // Golden spikes radiating around the crown
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI * 0.65 + k * (Math.PI * 0.325);
        const sx = cx + Math.cos(a) * radius * 0.88;
        const sy = Math.sin(a) * radius * 0.96;
        targetCtx.beginPath();
        targetCtx.arc(sx, sy, radius * 0.15, 0, Math.PI * 2);
        targetCtx.fillStyle = '#fff275';
        targetCtx.fill();
        targetCtx.stroke();
      }
      // Center royal ruby & side sapphires
      targetCtx.beginPath();
      targetCtx.arc(cx + radius * 0.18, 0, radius * 0.18, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ff0054';
      targetCtx.fill();
      for (const side of [-1, 1]) {
        targetCtx.beginPath();
        targetCtx.arc(cx, side * radius * 0.4, radius * 0.13, 0, Math.PI * 2);
        targetCtx.fillStyle = '#00f5d4';
        targetCtx.fill();
      }
    } else if (hatId === 'headphones') {
      // Neon Gaming Headphones with glowing earcups
      const hxPos = -radius * 0.06;
      targetCtx.strokeStyle = '#1f2633';
      targetCtx.lineWidth = Math.max(3, radius * 0.2);
      targetCtx.beginPath();
      targetCtx.arc(hxPos, 0, radius * 0.88, -Math.PI * 0.55, Math.PI * 0.55);
      targetCtx.stroke();
      targetCtx.strokeStyle = '#00f5d4';
      targetCtx.lineWidth = Math.max(1.5, radius * 0.08);
      targetCtx.stroke();
      for (const side of [-1, 1]) {
        const ey = side * radius * 0.92;
        targetCtx.fillStyle = '#141824';
        targetCtx.strokeStyle = '#00f5d4';
        targetCtx.lineWidth = Math.max(1.6, radius * 0.09);
        targetCtx.beginPath();
        targetCtx.ellipse(hxPos, ey, radius * 0.34, radius * 0.22, 0, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.stroke();
      }
    }
    targetCtx.restore();
  }

  function drawMagnetPullBeams(ctx, worm, prevWorm, interpT, foods, now) {
    if (!worm || !worm.magnet || !worm.segs || worm.segs.length < 2 || !foods) return;
    let hx = worm.segs[0];
    let hy = worm.segs[1];
    if (prevWorm && prevWorm.segs && prevWorm.segs.length >= 2) {
      hx = prevWorm.segs[0] + (hx - prevWorm.segs[0]) * interpT;
      hy = prevWorm.segs[1] + (hy - prevWorm.segs[1]) * interpT;
    }
    const ang = prevWorm ? lerpAngle(prevWorm.angle, worm.angle, interpT) : worm.angle;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const tipFwd = worm.radius * 1.78;
    const tipSide = worm.radius * 0.52;
    // Exact world coordinates of the North (red) & South (blue) silver magnet tips!
    const nX = hx + cos * tipFwd + sin * tipSide;
    const nY = hy + sin * tipFwd - cos * tipSide;
    const sX = hx + cos * tipFwd - sin * tipSide;
    const sY = hy + sin * tipFwd + cos * tipSide;

    const magR = 260 + worm.radius * 3.6;
    const magRSq = magR * magR;
    const tSec = now * 0.001;
    let drawn = 0;

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < foods.length; i++) {
      const f = foods[i];
      const fx = f[1], fy = f[2];
      const dx = hx - fx, dy = hy - fy;
      const dSq = dx * dx + dy * dy;
      if (dSq > magRSq || dSq < 120) continue;

      const d = Math.sqrt(dSq);
      const strength = 1 - d / magR;

      // Snap each pulled sweet cleanly toward the closer silver magnet pole tip!
      const dnSq = (nX - fx) * (nX - fx) + (nY - fy) * (nY - fy);
      const dsSq = (sX - fx) * (sX - fx) + (sY - fy) * (sY - fy);
      const tx = dnSq < dsSq ? nX : sX;
      const ty = dnSq < dsSq ? nY : sY;

      // Subtle natural curved magnetic pull trajectory (like iron filings / wind slipstream!)
      const pdx = tx - fx, pdy = ty - fy;
      const pd = Math.sqrt(pdx * pdx + pdy * pdy) || 1;
      const curveSign = dnSq < dsSq ? -1 : 1;
      const bow = Math.min(28, pd * 0.14) * curveSign;
      const mx = (fx + tx) * 0.5 + (-pdy / pd) * bow;
      const my = (fy + ty) * 0.5 + (pdx / pd) * bow;

      // Delicate translucent silver-white magnetic force stream
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.strokeStyle = `rgba(220, 238, 255, ${(0.14 + strength * 0.36).toFixed(2)})`;
      ctx.lineWidth = 1.2 + strength * 1.4;
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -tSec * 120;
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny crisp motion-pull slipstream streak right behind the sweet
      const ux = pdx / pd, uy = pdy / pd;
      const trailLen = 8 + strength * 16;
      ctx.beginPath();
      ctx.moveTo(fx - ux * (f[4] * 0.4), fy - uy * (f[4] * 0.4));
      ctx.lineTo(fx - ux * (f[4] * 0.4 + trailLen), fy - uy * (f[4] * 0.4 + trailLen));
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + strength * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (++drawn >= 16) break;
    }
    ctx.restore();
  }

  // Dynamic Anime-Style Radial Speed-Lines around screen edges when Boosting or Dashing!
  function drawSpeedLines(ctx, width, height, intensity, isDash, now) {
    if (intensity <= 0.02) return;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(cx, cy);
    const count = isDash ? 34 : 20;
    const tSec = now * 0.001;

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08;
      const phase = (tSec * (isDash ? 5.5 : 3.2) + (i * 0.37)) % 1;
      const rInner = maxR * (0.62 + (1 - phase) * 0.22);
      const rOuter = maxR * (0.95 + (1 - phase) * 0.14);
      const cos = Math.cos(a), sin = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(cx + cos * rInner, cy + sin * rInner);
      ctx.lineTo(cx + cos * rOuter, cy + sin * rOuter);
      ctx.strokeStyle = isDash
        ? `rgba(0, 245, 212, ${(intensity * (0.28 + phase * 0.42)).toFixed(2)})`
        : `rgba(255, 248, 220, ${(intensity * (0.14 + phase * 0.26)).toFixed(2)})`;
      ctx.lineWidth = isDash ? 2.6 : 1.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    EFFECT_META,
    setTheme,
    setQuality,
    lerp,
    drawBackground,
    drawSweet,
    drawCreature,
    drawPowerup,
    drawChest,
    drawPortals,
    drawGoldenCake,
    drawWormEyes,
    drawSculptedHead,
    getScaleSprite,
    drawEpicHeadgear,
    drawHat,
    drawWorm,
    drawMinimap,
    drawDirectionalArrows,
    drawMagnetPullBeams,
    drawSpeedLines
  };
})();
