// Realistic Painterly 2.5D Renderer (Little Big Snake art style, 60-120 FPS)
window.GameRenderer = (() => {
  const EFFECT_META = {
    magnet: { label: '🧲 Magnēts', color: '#ff4d6d', max: 14 },
    x2: { label: '⭐ x2 Punkti', color: '#ff9f1c', max: 15 },
    speed: { label: '⚡ Turbo', color: '#3a86ff', max: 10 },
    radar: { label: '🔭 Radars', color: '#8338ec', max: 14 },
    ghost: { label: '👻 Spoks', color: '#00d2d3', max: 6 },
    freeze: { label: '❄️ Ledus', color: '#4cc9f0', max: 6 },
    shield: { label: '🛡️ Vairogs', color: '#06d6a0', max: 14 }
  };

  let currentTheme = localStorage.getItem('wormate_theme') || 'meadow';
  const terrainPatterns = new Map();
  const glowSpriteCache = new Map();

  function setTheme(themeId) {
    currentTheme = themeId || 'meadow';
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

    // Soft cinematic atmospheric vignette around screen edges
    const vig = ctx.createRadialGradient(
      width / 2, height / 2, Math.min(width, height) * 0.34,
      width / 2, height / 2, Math.max(width, height) * 0.78
    );
    const distFromEdge = worldRadius - Math.hypot(camX, camY);
    if (distFromEdge < 340) {
      const warn = Math.max(0, Math.min(0.42, (1 - distFromEdge / 340) * 0.42));
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(220, 20, 50, ${warn.toFixed(3)})`);
    } else {
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(12, 8, 5, 0.36)');
    }
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Glowing Nectar Light Orbs (just like Little Big Snake!)
  function drawSweet(ctx, f, now) {
    const [id, x, y, , radius, color, isLoot] = f;
    const pulse = 1 + Math.sin(now * 0.0055 + (id % 29)) * 0.12;
    const glowCol = isLoot ? '#ffe066' : (id % 3 === 0 ? '#ffe57f' : id % 3 === 1 ? '#72efdd' : color);
    const sprite = getGlowSprite(glowCol);
    const drawR = (radius * (isLoot ? 3.2 : 2.55)) * pulse;

    ctx.drawImage(sprite, x - drawR, y - drawR, drawR * 2, drawR * 2);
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

  // Glossy 2.5D Mystery / Power-Up Orb (matching the green '?' bubble in the screenshot!)
  function drawPowerup(ctx, p, now) {
    const [id, x, y, type] = p;
    const meta = EFFECT_META[type] || EFFECT_META.magnet;
    const bob = Math.sin(now * 0.0045 + id) * 3.5;

    ctx.save();
    ctx.translate(x, y);

    // Soft dark ground shadow
    ctx.beginPath();
    ctx.ellipse(2, 22, 20, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fill();

    ctx.translate(0, bob);

    // Outer ambient bloom
    const glow = getGlowSprite(meta.color);
    ctx.drawImage(glow, -40, -40, 80, 80);

    // Glossy 3D-shaded translucent orb
    const g = ctx.createRadialGradient(-7, -8, 3, 0, 0, 23);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, meta.color);
    g.addColorStop(0.85, meta.color + 'cc');
    g.addColorStop(1, '#09120d');
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.stroke();

    // Glassy top-left reflection highlight
    ctx.beginPath();
    ctx.ellipse(-7, -9, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fill();

    // Crisp symbol inside
    const icon = type === 'magnet' ? '🧲' : type === 'x2' ? 'x2' : type === 'speed' ? '⚡' : type === 'radar' ? '?' : type === 'ghost' ? '👻' : type === 'freeze' ? '❄️' : '🛡️';
    ctx.fillStyle = '#ffffff';
    ctx.font = (icon === 'x2' || icon === '?') ? '700 20px Fredoka, sans-serif' : '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
    ctx.fillText(icon, 0, 1);
    ctx.shadowBlur = 0;

    ctx.restore();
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

  // Draw Realistic Continuous Scaled Snake (matching the screenshot's emerald diamond scales!)
  function drawWorm(ctx, worm, prevWorm, interpT, now, myWormId) {
    const segs = worm.segs;
    const count = segs.length / 2;
    if (count < 1) return null;

    const prevSegs = prevWorm ? prevWorm.segs : null;
    const prevCount = prevSegs ? prevSegs.length / 2 : 0;

    const pts = new Array(count);
    for (let i = 0; i < count; i++) {
      const cx = segs[i * 2];
      const cy = segs[i * 2 + 1];
      if (prevSegs && i < prevCount) {
        pts[i] = { x: lerp(prevSegs[i * 2], cx, interpT), y: lerp(prevSegs[i * 2 + 1], cy, interpT) };
      } else {
        pts[i] = { x: cx, y: cy };
      }
    }

    const angle = prevWorm ? lerpAngle(prevWorm.angle, worm.angle, interpT) : worm.angle;
    const radius = worm.radius;
    const skin = window.getSkinById(worm.skin);

    ctx.save();
    if (worm.ghost) {
      ctx.globalAlpha = 0.48;
    } else if (worm.invuln) {
      ctx.globalAlpha = 0.58 + Math.sin(now * 0.022) * 0.25;
    }

    // Magnet & Freeze auras
    if (worm.magnet) {
      const mPulse = 1 + Math.sin(now * 0.01) * 0.07;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, (185 + radius * 2.5) * mPulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.38)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (worm.freeze) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 355, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(76, 201, 240, 0.42)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([14, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Boost glowing energy aura
    if (worm.boosting || worm.speed) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < count; i += 2) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = worm.speed ? 'rgba(58, 134, 255, 0.34)' : 'rgba(255, 224, 90, 0.34)';
      ctx.lineWidth = radius * 2.75;
      ctx.stroke();
      ctx.restore();
    }

    // 1. Soft dark ground shadow under the whole snake
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 5, pts[0].y + 9);
    for (let i = 1; i < count; i += 2) ctx.lineTo(pts[i].x + 5, pts[i].y + 9);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = radius * 2.08;
    ctx.stroke();
    ctx.restore();

    // 2. Smooth continuous dark outer skin silhouette (zero gaps!)
    const basePal = skin.scalePalette ? skin.scalePalette(0) : { edge: '#113b18', mid: skin.colorAt(0), ridge: '#d4f552' };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < count; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = basePal.edge;
    ctx.lineWidth = radius * 2.02;
    ctx.stroke();
    ctx.restore();

    // 3. Layered overlapping painted reptilian diamond scales from tail to head!
    const boostWavePos = (now * 0.045) % 24;
    for (let i = count - 1; i >= 0; i--) {
      const p = pts[i];
      const tailFactor = i > count - 7 ? (0.45 + (count - i) * 0.08) : (i === 0 ? 1.04 : 1);
      const segR = radius * tailFactor;

      // Tangent direction along spine
      const segAngle = i === 0
        ? angle
        : Math.atan2(pts[i - 1].y - p.y, pts[i - 1].x - p.x);

      const pal = skin.scalePalette ? skin.scalePalette(i) : { edge: '#14331a', mid: skin.colorAt(i), ridge: '#ffffff' };

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(segAngle);

      // Cylindrical shaded base ring
      ctx.beginPath();
      ctx.ellipse(0, 0, segR * 0.86, segR * 0.96, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.edge;
      ctx.fill();

      // 2 Side flank scales (darker mid tone)
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(-segR * 0.08, side * segR * 0.56, segR * 0.56, segR * 0.34, side * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = pal.mid;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // 2 Upper-mid glossy scales
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(segR * 0.14, side * segR * 0.28, segR * 0.52, segR * 0.3, side * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = pal.mid;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }

      // Bright glossy central dorsal diamond scale!
      const isBoostLit = (worm.boosting || worm.speed) && Math.abs((i % 24) - boostWavePos) < 2.5;
      ctx.beginPath();
      ctx.ellipse(segR * 0.18, 0, segR * 0.54, segR * 0.29, 0, 0, Math.PI * 2);
      ctx.fillStyle = isBoostLit ? '#ffffff' : pal.ridge;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.26)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.restore();
    }

    // 4. Flicking forked red snake tongue!
    const tongueCycle = (now + worm.id * 617) % 2800;
    if (tongueCycle < 340 || worm.boosting) {
      const ext = worm.boosting ? 1.0 : Math.sin((tongueCycle / 340) * Math.PI);
      const flick = Math.sin(now * 0.05) * 0.18;
      ctx.save();
      ctx.translate(pts[0].x, pts[0].y);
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
      ctx.restore();
    }

    // 5. Realistic forward-angled reptilian eyes
    const blinkCycle = (now + worm.id * 973) % 4200;
    drawWormEyes(ctx, pts[0].x, pts[0].y, angle, radius, worm.boosting, blinkCycle > 4060 && !worm.boosting);

    // 6. Translucent Bubble Shield around head
    if (worm.shield) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, radius * 1.52, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 214, 160, 0.24)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.85)';
      ctx.stroke();
    }

    // 7. Royal Crown for #1 leader
    if (worm.leader) drawCrown(ctx, pts[0].x, pts[0].y, radius, now);

    // 8. Floating Emote & Crisp Name Tag
    ctx.globalAlpha = 1;
    if (worm.emote) {
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(worm.emote, pts[0].x, pts[0].y - radius - 22);
    }

    ctx.font = '800 13px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
    const labelY = pts[0].y + radius + 19;
    ctx.strokeText(worm.name, pts[0].x, labelY);
    ctx.fillStyle = worm.id === myWormId ? '#a8ff60' : '#f2f5eb';
    ctx.fillText(worm.name, pts[0].x, labelY);

    ctx.restore();
    return pts;
  }

  // Dark Pro Radar Minimap (matching the Little Big Snake screenshot!)
  function drawMinimap(minimapCtx, minimapCanvas, state, worldRadius, myWormId) {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const cx = mw / 2;
    const cy = mh / 2;
    const r = mw / 2 - 5;

    minimapCtx.clearRect(0, 0, mw, mh);

    // Dark translucent radar disc
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, r, 0, Math.PI * 2);
    minimapCtx.fillStyle = 'rgba(16, 20, 24, 0.82)';
    minimapCtx.fill();
    minimapCtx.lineWidth = 2.5;
    minimapCtx.strokeStyle = 'rgba(255, 200, 90, 0.55)';
    minimapCtx.stroke();

    // Subtle concentric radar rings
    minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    minimapCtx.lineWidth = 1;
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    minimapCtx.moveTo(cx - r, cy);
    minimapCtx.lineTo(cx + r, cy);
    minimapCtx.moveTo(cx, cy - r);
    minimapCtx.lineTo(cx, cy + r);
    minimapCtx.stroke();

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

    // Worms
    for (const w of state.minimap.worms) {
      const wx = cx + (w.x / worldRadius) * r;
      const wy = cy + (w.y / worldRadius) * r;
      const isMe = w.id === myWormId;
      minimapCtx.beginPath();
      minimapCtx.arc(wx, wy, isMe ? 4.4 : (w.leader ? 3.8 : 2.2), 0, Math.PI * 2);
      minimapCtx.fillStyle = isMe ? '#70ff4d' : (w.leader ? '#ffbe0b' : '#ff4d6d');
      minimapCtx.fill();
      if (isMe || w.leader) {
        minimapCtx.lineWidth = 1.4;
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.stroke();
      }
    }
  }

  return {
    EFFECT_META,
    setTheme,
    lerp,
    drawBackground,
    drawSweet,
    drawCreature,
    drawPowerup,
    drawChest,
    drawGoldenCake,
    drawWormEyes,
    drawWorm,
    drawMinimap
  };
})();
