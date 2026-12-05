// High-polish Canvas 2D renderer for Wormate.io clone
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

  // Pre-rendered hexagonal honeycomb pattern for buttery 60+ FPS background
  let hexPatternCanvas = null;

  function getHexPattern(ctx) {
    if (!hexPatternCanvas) {
      const r = 46;
      const w = r * 3;
      const h = Math.sqrt(3) * r;
      const c = document.createElement('canvas');
      c.width = Math.ceil(w);
      c.height = Math.ceil(h);
      const p = c.getContext('2d');

      p.fillStyle = '#edf6e0';
      p.fillRect(0, 0, c.width, c.height);

      const drawHex = (cx, cy, fill) => {
        p.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const x = cx + Math.cos(a) * (r - 2);
          const y = cy + Math.sin(a) * (r - 2);
          if (i === 0) p.moveTo(x, y);
          else p.lineTo(x, y);
        }
        p.closePath();
        p.fillStyle = fill;
        p.fill();
        p.lineWidth = 2;
        p.strokeStyle = 'rgba(135, 178, 106, 0.22)';
        p.stroke();
      };

      drawHex(0, 0, '#e8f3d8');
      drawHex(w, 0, '#e8f3d8');
      drawHex(0, h, '#e8f3d8');
      drawHex(w, h, '#e8f3d8');
      drawHex(w / 2, h / 2, '#f2f9e8');

      hexPatternCanvas = c;
    }
    return ctx.createPattern(hexPatternCanvas, 'repeat');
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

  function drawBackground(ctx, width, height, camX, camY, zoom, worldRadius, now) {
    ctx.fillStyle = '#e7f2d6';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    const halfW = (width / 2) / zoom + 120;
    const halfH = (height / 2) / zoom + 120;

    // Tiled hex meadow
    const pattern = getHexPattern(ctx);
    ctx.fillStyle = pattern;
    ctx.fillRect(camX - halfW, camY - halfH, halfW * 2, halfH * 2);

    // Subtle center arena emblem
    if (Math.hypot(camX, camY) < halfW + 300) {
      ctx.beginPath();
      ctx.arc(0, 0, 140, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120, 170, 95, 0.16)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120, 170, 95, 0.12)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Outside arena soft red danger zone
    ctx.save();
    ctx.beginPath();
    ctx.rect(camX - halfW - 200, camY - halfH - 200, (halfW + 200) * 2, (halfH + 200) * 2);
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(255, 70, 95, 0.18)';
    ctx.fill();
    ctx.restore();

    // Glowing arena wall border
    ctx.beginPath();
    ctx.arc(0, 0, worldRadius + 4, 0, Math.PI * 2);
    ctx.lineWidth = 22;
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.25)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#ff4d6d';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, worldRadius, 0, Math.PI * 2);
    ctx.lineWidth = 14;
    ctx.setLineDash([28, 28]);
    ctx.lineDashOffset = -(now * 0.03) % 56;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

    // Subtle red edge warning vignette when player is very close to the boundary
    const distFromEdge = worldRadius - Math.hypot(camX, camY);
    if (distFromEdge < 340) {
      const intensity = Math.max(0, Math.min(0.32, (1 - distFromEdge / 340) * 0.32));
      const grad = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.3,
        width / 2, height / 2, Math.max(width, height) * 0.72
      );
      grad.addColorStop(0, 'rgba(255, 45, 85, 0)');
      grad.addColorStop(1, `rgba(255, 45, 85, ${intensity.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawSweet(ctx, f, now) {
    const [id, x, y, type, radius, color, isLoot] = f;
    const bob = Math.sin(now * 0.0042 + (id % 31)) * 1.8;

    ctx.save();
    ctx.translate(x, y + bob);

    // Golden shimmer aura for death loot
    if (isLoot) {
      const pulse = 1 + Math.sin(now * 0.0085 + id) * 0.18;
      const g = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.8 * pulse);
      g.addColorStop(0, 'rgba(255, 224, 90, 0.55)');
      g.addColorStop(1, 'rgba(255, 224, 90, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.8 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }

    // Soft ground shadow
    ctx.beginPath();
    ctx.ellipse(1.5, radius * 0.78, radius * 0.85, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(25, 45, 20, 0.13)';
    ctx.fill();

    if (type === 'jelly') {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.18, radius * 0.84, 0.28, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-radius * 0.28, -radius * 0.26, radius * 0.42, radius * 0.22, 0.28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.fill();
    } else if (type === 'candy') {
      // Wrapper ends
      ctx.fillStyle = color;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * radius * 0.65, 0);
        ctx.lineTo(dir * radius * 1.55, -radius * 0.58);
        ctx.lineTo(dir * radius * 1.42, 0);
        ctx.lineTo(dir * radius * 1.55, radius * 0.58);
        ctx.closePath();
        ctx.fill();
      }
      // Glossy center
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.stroke();
      // Swirl stripe
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.48, 0.2, Math.PI * 1.25);
      ctx.stroke();
    } else if (type === 'cookie') {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#dfa35b';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#ad712f';
      ctx.stroke();
      ctx.fillStyle = '#4e2b14';
      const chips = [[-4.2, -3.2], [4.2, -2.5], [0, 4.2], [-3.6, 3.8], [4.4, 3.6], [0.5, -5]];
      for (const [cx, cy] of chips) {
        ctx.beginPath();
        ctx.arc(cx * (radius / 11), cy * (radius / 11), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'lollipop') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, radius * 0.5);
      ctx.lineTo(0, radius * 1.65);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.24, Math.PI * 0.4, Math.PI * 1.8);
      ctx.stroke();
    } else if (type === 'cupcake') {
      // Wrapper cup
      ctx.fillStyle = '#ffc300';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.74, 1);
      ctx.lineTo(radius * 0.74, 1);
      ctx.lineTo(radius * 0.52, radius * 0.92);
      ctx.lineTo(-radius * 0.52, radius * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d49a00';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Frosting puffs
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -2.5, radius * 0.76, Math.PI, 0);
      ctx.arc(-radius * 0.34, 0, radius * 0.44, 0, Math.PI * 2);
      ctx.arc(radius * 0.34, 0, radius * 0.44, 0, Math.PI * 2);
      ctx.fill();

      // Glossy cherry
      ctx.beginPath();
      ctx.arc(0, -radius * 0.74, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ff1744';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1.2, -radius * 0.74 - 1.2, 1.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else if (type === 'donut') {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ebb46a';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#c48638';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#edf6e0';
      ctx.fill();
      ctx.strokeStyle = '#c48638';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const spr = [
        [-6, -5, '#fff', 0.4], [5, -6, '#ffbe0b', -0.5], [7, 3, '#06d6a0', 0.8],
        [-6, 5, '#3a86ff', -0.3], [0, -8, '#ff006e', 0.1], [1, 8, '#ffffff', -0.6]
      ];
      for (const [sx, sy, sc, rot] of spr) {
        ctx.save();
        ctx.translate(sx * (radius / 15), sy * (radius / 15));
        ctx.rotate(rot);
        ctx.fillStyle = sc;
        ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
      }
    } else if (type === 'cake') {
      // Sponge base
      ctx.fillStyle = '#fff1cc';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.92, radius * 0.68);
      ctx.lineTo(radius * 0.96, radius * 0.68);
      ctx.lineTo(radius * 0.96, -radius * 0.34);
      ctx.lineTo(-radius * 0.92, -radius * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d4aa6a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Strawberry jam layer
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-radius * 0.88, radius * 0.14, radius * 1.8, 3.6);

      // Creamy frosting top
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.96, -radius * 0.08);
      ctx.lineTo(radius * 1.0, -radius * 0.34);
      ctx.lineTo(radius * 0.28, -radius * 0.94);
      ctx.closePath();
      ctx.fill();

      // Cherry on top
      ctx.beginPath();
      ctx.arc(radius * 0.14, -radius * 0.88, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#e61938';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(radius * 0.14 - 1.3, -radius * 0.88 - 1.3, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPowerup(ctx, p, now) {
    const [id, x, y, type] = p;
    const meta = EFFECT_META[type] || EFFECT_META.magnet;
    const pulse = 1 + Math.sin(now * 0.006 + id) * 0.12;
    const bob = Math.sin(now * 0.004 + id) * 4.5;

    ctx.save();
    ctx.translate(x, y + bob);

    // Rotating light rays behind potion
    ctx.save();
    ctx.rotate(now * 0.0012 + id);
    ctx.fillStyle = meta.color + '24';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-5, -34 * pulse);
      ctx.lineTo(5, -34 * pulse);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft glowing halo
    const glow = ctx.createRadialGradient(0, 2, 6, 0, 2, 32 * pulse);
    glow.addColorStop(0, meta.color + '55');
    glow.addColorStop(1, meta.color + '00');
    ctx.beginPath();
    ctx.arc(0, 2, 32 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Bottle neck
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2.4;
    ctx.fillRect(-6, -24, 12, 9);
    ctx.strokeRect(-6, -24, 12, 9);

    // Cork stopper
    ctx.fillStyle = '#c68b59';
    ctx.beginPath();
    ctx.roundRect(-5, -30, 10, 7, 2);
    ctx.fill();

    // Round glass flask body
    ctx.beginPath();
    ctx.arc(0, 2, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = meta.color;
    ctx.stroke();

    // Colored liquid fill (bottom 65%)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 2, 17, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = meta.color + '33';
    ctx.fillRect(-20, -4, 40, 28);
    ctx.restore();

    // Glass highlight arc
    ctx.beginPath();
    ctx.arc(-6, -5, 6, Math.PI * 1.05, Math.PI * 1.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp icon inside bottle
    const icon = type === 'magnet' ? '🧲' : type === 'x2' ? 'x2' : type === 'speed' ? '⚡' : type === 'radar' ? '🔭' : type === 'ghost' ? '👻' : type === 'freeze' ? '❄️' : '🛡️';
    ctx.fillStyle = meta.color;
    ctx.font = type === 'x2' ? '700 16px Fredoka, sans-serif' : '17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 3);

    ctx.restore();
  }

  function drawWormEyes(targetCtx, hx, hy, angle, radius, boosting = false, blink = false) {
    const eyeOffsetFwd = radius * 0.36;
    const eyeOffsetSide = radius * 0.44;
    const eyeR = radius * (boosting ? 0.38 : 0.34);
    const pupilR = eyeR * 0.54;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const perpX = -sin;
    const perpY = cos;

    // Cute rosy cheeks
    for (const side of [-1, 1]) {
      const cx = hx + cos * (radius * 0.05) + perpX * (radius * 0.64) * side;
      const cy = hy + sin * (radius * 0.05) + perpY * (radius * 0.64) * side;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, radius * 0.18, 0, Math.PI * 2);
      targetCtx.fillStyle = 'rgba(255, 105, 140, 0.34)';
      targetCtx.fill();
    }

    for (const side of [-1, 1]) {
      const ex = hx + cos * eyeOffsetFwd + perpX * eyeOffsetSide * side;
      const ey = hy + sin * eyeOffsetFwd + perpY * eyeOffsetSide * side;

      if (blink) {
        targetCtx.beginPath();
        targetCtx.strokeStyle = '#1d2228';
        targetCtx.lineWidth = Math.max(1.8, radius * 0.11);
        targetCtx.lineCap = 'round';
        targetCtx.moveTo(ex - perpX * eyeR * 0.6, ey - perpY * eyeR * 0.6);
        targetCtx.lineTo(ex + perpX * eyeR * 0.6, ey + perpY * eyeR * 0.6);
        targetCtx.stroke();
        continue;
      }

      // White sclera
      targetCtx.beginPath();
      targetCtx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
      targetCtx.lineWidth = 1.5;
      targetCtx.strokeStyle = 'rgba(0,0,0,0.22)';
      targetCtx.stroke();

      // Pupil looking forward
      const px = ex + cos * (eyeR * 0.34);
      const py = ey + sin * (eyeR * 0.34);
      targetCtx.beginPath();
      targetCtx.arc(px, py, pupilR, 0, Math.PI * 2);
      targetCtx.fillStyle = '#1a1f26';
      targetCtx.fill();

      // Primary & secondary eye shine
      targetCtx.beginPath();
      targetCtx.arc(px - pupilR * 0.3, py - pupilR * 0.3, pupilR * 0.36, 0, Math.PI * 2);
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fill();
    }
  }

  function drawCrown(ctx, x, y, radius, now) {
    const floatY = Math.sin(now * 0.006) * 2.5;
    ctx.save();
    ctx.translate(x, y - radius - 16 + floatY);
    ctx.fillStyle = '#ffbe0b';
    ctx.strokeStyle = '#b86b00';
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

    // Crown ruby gem
    ctx.beginPath();
    ctx.arc(0, 2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff0054';
    ctx.fill();
    ctx.restore();
  }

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
        pts[i] = {
          x: lerp(prevSegs[i * 2], cx, interpT),
          y: lerp(prevSegs[i * 2 + 1], cy, interpT)
        };
      } else {
        pts[i] = { x: cx, y: cy };
      }
    }

    const angle = prevWorm ? lerpAngle(prevWorm.angle, worm.angle, interpT) : worm.angle;
    const radius = worm.radius;
    const skin = window.getSkinById(worm.skin);

    ctx.save();
    if (worm.invuln) {
      ctx.globalAlpha = 0.55 + Math.sin(now * 0.022) * 0.25;
    }

    // Magnet suction field ring
    if (worm.magnet) {
      const mPulse = 1 + Math.sin(now * 0.01) * 0.07;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, (185 + radius * 2.5) * mPulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.34)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -(now * 0.05) % 22;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Boost / Turbo glowing energy aura
    if (worm.boosting || worm.speed) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < count; i += 2) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = worm.speed ? 'rgba(58, 134, 255, 0.36)' : 'rgba(255, 206, 50, 0.42)';
      ctx.lineWidth = radius * 2.85;
      ctx.stroke();
      ctx.restore();
    }

    // Soft ambient shadow
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 3, pts[0].y + 7);
    for (let i = 1; i < count; i += 2) {
      ctx.lineTo(pts[i].x + 3, pts[i].y + 7);
    }
    ctx.strokeStyle = 'rgba(20, 40, 15, 0.14)';
    ctx.lineWidth = radius * 2.05;
    ctx.stroke();
    ctx.restore();

    // Subtle dark body contour for crisp separation
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < count; i += 2) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = radius * 2.12;
    ctx.stroke();
    ctx.restore();

    // Segments from tail to head
    for (let i = count - 1; i >= 0; i--) {
      const p = pts[i];
      const tailFactor = i > count - 6 ? (0.52 + (count - i) * 0.08) : 1;
      const segR = radius * tailFactor;

      ctx.beginPath();
      ctx.arc(p.x, p.y, segR, 0, Math.PI * 2);
      ctx.fillStyle = skin.colorAt(i);
      ctx.fill();

      // Glossy 3D highlight on top-left
      if (i % 2 === 0 || i === 0) {
        ctx.beginPath();
        ctx.arc(p.x - segR * 0.24, p.y - segR * 0.28, segR * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fill();
      }
    }

    // Periodic natural blink per worm
    const blinkCycle = (now + worm.id * 973) % 4200;
    const isBlinking = blinkCycle > 4060 && !worm.boosting;
    drawWormEyes(ctx, pts[0].x, pts[0].y, angle, radius, worm.boosting, isBlinking);

    if (worm.leader) {
      drawCrown(ctx, pts[0].x, pts[0].y, radius, now);
    }

    // Name tag pill
    ctx.globalAlpha = 1;
    ctx.font = '800 13px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    const labelY = pts[0].y + radius + 19;
    ctx.strokeText(worm.name, pts[0].x, labelY);
    ctx.fillStyle = worm.id === myWormId ? '#187a38' : '#2c3d28';
    ctx.fillText(worm.name, pts[0].x, labelY);

    ctx.restore();
    return pts;
  }

  function drawMinimap(minimapCtx, minimapCanvas, state, worldRadius, myWormId) {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const cx = mw / 2;
    const cy = mh / 2;
    const r = mw / 2 - 6;

    minimapCtx.clearRect(0, 0, mw, mh);

    // Arena disc
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, r, 0, Math.PI * 2);
    minimapCtx.fillStyle = 'rgba(235, 246, 220, 0.88)';
    minimapCtx.fill();
    minimapCtx.lineWidth = 2.5;
    minimapCtx.strokeStyle = '#ff4d6d';
    minimapCtx.stroke();

    // Subtle radar crosshairs
    minimapCtx.strokeStyle = 'rgba(110, 150, 90, 0.22)';
    minimapCtx.lineWidth = 1;
    minimapCtx.beginPath();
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
      minimapCtx.arc(px, py, 2.6, 0, Math.PI * 2);
      minimapCtx.fillStyle = '#8338ec';
      minimapCtx.fill();
    }

    // Treasure chests on minimap
    if (state.minimap.chests) {
      for (const ch of state.minimap.chests) {
        const chx = cx + (ch.x / worldRadius) * r;
        const chy = cy + (ch.y / worldRadius) * r;
        minimapCtx.fillStyle = '#ff9f1c';
        minimapCtx.fillRect(chx - 3, chy - 3, 6, 6);
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 1;
        minimapCtx.strokeRect(chx - 3, chy - 3, 6, 6);
      }
    }

    // Golden Cake boss marker
    if (state.goldenCake) {
      const gx = cx + (state.goldenCake.x / worldRadius) * r;
      const gy = cy + (state.goldenCake.y / worldRadius) * r;
      minimapCtx.beginPath();
      minimapCtx.arc(gx, gy, 5.5, 0, Math.PI * 2);
      minimapCtx.fillStyle = '#ffbe0b';
      minimapCtx.fill();
      minimapCtx.lineWidth = 2;
      minimapCtx.strokeStyle = '#ffffff';
      minimapCtx.stroke();
    }

    // Worms
    for (const w of state.minimap.worms) {
      const wx = cx + (w.x / worldRadius) * r;
      const wy = cy + (w.y / worldRadius) * r;
      const isMe = w.id === myWormId;
      minimapCtx.beginPath();
      minimapCtx.arc(wx, wy, isMe ? 4.8 : (w.leader ? 4 : 2.5), 0, Math.PI * 2);
      minimapCtx.fillStyle = isMe ? '#22a854' : (w.leader ? '#ffbe0b' : '#ff595e');
      minimapCtx.fill();
      if (isMe || w.leader) {
        minimapCtx.lineWidth = 1.6;
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.stroke();
      }
    }
  }

  return {
    EFFECT_META,
    lerp,
    drawBackground,
    drawSweet,
    drawPowerup,
    drawWormEyes,
    drawWorm,
    drawMinimap
  };
})();
