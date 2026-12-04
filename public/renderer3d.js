// Pro 3D WebGL Renderer powered by Three.js for Wormate.io
window.GameRenderer3D = class GameRenderer3D {
  constructor(canvas, overlayCanvas) {
    this.canvas = canvas;
    this.overlayCanvas = overlayCanvas;
    this.octx = overlayCanvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    // Three.js WebGL Renderer (tuned for smooth 60+ FPS)
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    // Scene & pastel sky fog
    this.themeId = localStorage.getItem('wormate_theme') || 'meadow';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#dff0ca');
    this.scene.fog = new THREE.Fog('#dff0ca', 1600, 3400);

    // Perspective 3D camera with cinematic arcade angle
    this.camera = new THREE.PerspectiveCamera(44, this.width / this.height, 20, 5000);
    this.camera.position.set(0, 760, 260);
    this.camera.lookAt(0, 0, 0);

    this.setupLights();
    this.initSharedAssets();

    this.arenaGroup = null;
    this.floorMesh = null;
    this.wallMesh = null;
    this.beaconsGroup = null;
    this.goldenCakeMesh = null;
    this.builtTheme = null;
    this.BASE_RADIUS = 2600;

    // Active 3D object pools keyed by entity ID
    this.foodMeshes = new Map();
    this.powerupMeshes = new Map();
    this.wormObjects = new Map();
    this.eatPulses = new Map(); // wormId -> timestamp of last eat
    this.particleMeshes = [];
    this.shockwaveMeshes = [];

    this._projVec = new THREE.Vector3();
    this.resize(this.width, this.height);
  }

  triggerEatPulse(wormId, now) {
    this.eatPulses.set(wormId, now);
  }

  setupLights() {
    // Bright pastel sky + warm ground bounce light
    const hemi = new THREE.HemisphereLight('#ffffff', '#b7d89c', 0.88);
    hemi.position.set(0, 600, 0);
    this.scene.add(hemi);

    // Main warm sunlight casting crisp 3D shadows (1024x1024 for fast GPU pass)
    this.sun = new THREE.DirectionalLight('#fff8eb', 0.95);
    this.sun.position.set(350, 720, 280);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width = 1024;
    this.sun.shadow.mapSize.height = 1024;
    this.sun.shadow.camera.near = 100;
    this.sun.shadow.camera.far = 1700;
    const d = 820;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Subtle cool rim light for glossy 3D edges
    const rim = new THREE.DirectionalLight('#b5e2ff', 0.35);
    rim.position.set(-400, 300, -450);
    this.scene.add(rim);
  }

  initSharedAssets() {
    this.geo = {
      segSphere: new THREE.SphereGeometry(1, 12, 10),
      eyeSphere: new THREE.SphereGeometry(1, 10, 8),
      pupilSphere: new THREE.SphereGeometry(1, 8, 6),
      cheekSphere: new THREE.SphereGeometry(1, 8, 6),
      jelly: new THREE.SphereGeometry(1, 10, 8),
      candyCenter: new THREE.SphereGeometry(0.85, 10, 8),
      candyWing: new THREE.ConeGeometry(0.62, 0.95, 6),
      cookie: new THREE.CylinderGeometry(1, 1, 0.36, 12),
      chip: new THREE.SphereGeometry(0.19, 6, 5),
      lollipopStick: new THREE.CylinderGeometry(0.14, 0.14, 1.5, 6),
      lollipopHead: new THREE.CylinderGeometry(0.92, 0.92, 0.34, 14),
      cupcakeBase: new THREE.CylinderGeometry(0.76, 0.56, 0.85, 10),
      cupcakeTop: new THREE.SphereGeometry(0.76, 10, 8),
      cherry: new THREE.SphereGeometry(0.28, 8, 6),
      donutDough: new THREE.TorusGeometry(0.68, 0.36, 8, 16),
      donutIcing: new THREE.TorusGeometry(0.68, 0.32, 8, 16),
      sprinkle: new THREE.BoxGeometry(0.24, 0.1, 0.1),
      cakeBody: new THREE.CylinderGeometry(0.95, 0.95, 0.82, 12),
      cakeJam: new THREE.CylinderGeometry(0.97, 0.97, 0.16, 12),
      cakeTop: new THREE.CylinderGeometry(0.98, 0.98, 0.18, 12),
      lootHalo: new THREE.RingGeometry(1.15, 1.85, 16),
      potionBody: new THREE.SphereGeometry(18, 14, 12),
      potionLiquid: new THREE.SphereGeometry(14.5, 12, 10),
      potionNeck: new THREE.CylinderGeometry(6, 7.5, 10, 10),
      potionCork: new THREE.CylinderGeometry(5.2, 4.6, 6.5, 8),
      potionRing: new THREE.TorusGeometry(26, 2.2, 6, 22),
      magnetRing: new THREE.TorusGeometry(1, 0.025, 6, 28),
      crownBase: new THREE.CylinderGeometry(11, 9, 7, 6),
      crownSpike: new THREE.ConeGeometry(3.5, 8, 5),
      crownGem: new THREE.OctahedronGeometry(2.6, 0),
      unicornHorn: new THREE.ConeGeometry(0.22, 1.35, 10),
      dragonHorn: new THREE.ConeGeometry(0.18, 0.95, 8),
      dorsalSpike: new THREE.ConeGeometry(0.22, 0.62, 5),
      cyberVisor: new THREE.TorusGeometry(0.76, 0.16, 10, 20, Math.PI * 0.95),
      beeWing: new THREE.SphereGeometry(0.65, 10, 8),
      antenna: new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6),
      saturnRing: new THREE.TorusGeometry(1.42, 0.08, 8, 28),
      starGem: new THREE.OctahedronGeometry(0.22, 0),
      eyebrow: new THREE.BoxGeometry(0.26, 0.08, 0.36),
      smile: new THREE.TorusGeometry(0.28, 0.055, 8, 12, Math.PI),
      boostFlame: new THREE.ConeGeometry(0.62, 2.2, 10),
      rimPillar: new THREE.CylinderGeometry(14, 18, 95, 12),
      rimOrb: new THREE.SphereGeometry(22, 14, 12),
      particle: new THREE.SphereGeometry(1, 8, 6),
      shockwave: new THREE.RingGeometry(0.82, 1.0, 28)
    };

    this.matCache = new Map();
    this.commonMat = {
      whiteGloss: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.05 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#14181f', roughness: 0.1, metalness: 0.15 }),
      eyebrow: new THREE.MeshStandardMaterial({ color: '#1e242c', roughness: 0.4 }),
      cheek: new THREE.MeshStandardMaterial({ color: '#ff6b9d', roughness: 0.4, transparent: true, opacity: 0.55 }),
      pearl: new THREE.MeshStandardMaterial({ color: '#fff3d1', roughness: 0.12, metalness: 0.35, emissive: '#332244' }),
      cyberCyan: new THREE.MeshStandardMaterial({ color: '#00f5d4', emissive: '#00d9ff', emissiveIntensity: 0.85, roughness: 0.1 }),
      beeWingMat: new THREE.MeshStandardMaterial({ color: '#e6f7ff', roughness: 0.15, transparent: true, opacity: 0.62 }),
      flameMat: new THREE.MeshStandardMaterial({ color: '#ff6d00', emissive: '#ff3d00', emissiveIntensity: 0.9, roughness: 0.2 }),
      boostTailMat: new THREE.MeshBasicMaterial({ color: '#ffbe0b', transparent: true, opacity: 0.72 }),
      speedTailMat: new THREE.MeshBasicMaterial({ color: '#3a86ff', transparent: true, opacity: 0.76 }),
      saturnMat: new THREE.MeshStandardMaterial({ color: '#72efdd', emissive: '#4361ee', emissiveIntensity: 0.55, roughness: 0.2 }),
      dough: new THREE.MeshStandardMaterial({ color: '#e6ae65', roughness: 0.65 }),
      cookieDough: new THREE.MeshStandardMaterial({ color: '#d89b52', roughness: 0.72 }),
      choco: new THREE.MeshStandardMaterial({ color: '#472713', roughness: 0.55 }),
      cupWrapper: new THREE.MeshStandardMaterial({ color: '#ffc300', roughness: 0.5 }),
      cherry: new THREE.MeshStandardMaterial({ color: '#ff1744', roughness: 0.15, metalness: 0.1 }),
      cakeSponge: new THREE.MeshStandardMaterial({ color: '#fff0c4', roughness: 0.68 }),
      cakeJam: new THREE.MeshStandardMaterial({ color: '#ff3b6b', roughness: 0.3 }),
      cork: new THREE.MeshStandardMaterial({ color: '#c68b59', roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.36
      }),
      gold: new THREE.MeshStandardMaterial({ color: '#ffbe0b', roughness: 0.22, metalness: 0.78 }),
      ruby: new THREE.MeshStandardMaterial({ color: '#ff0054', roughness: 0.12, metalness: 0.25, emissive: '#550018' }),
      lootGlow: new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
      magnetRing: new THREE.MeshBasicMaterial({ color: '#ff4d6d', transparent: true, opacity: 0.55 }),
      freezeRing: new THREE.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.6 }),
      ghostMat: new THREE.MeshStandardMaterial({ color: '#b8f2ff', emissive: '#00b4d8', emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.45 }),
      boostGlow: new THREE.MeshBasicMaterial({ color: '#ffcf33', transparent: true, opacity: 0.24 }),
      speedGlow: new THREE.MeshBasicMaterial({ color: '#3a86ff', transparent: true, opacity: 0.26 })
    };
  }

  getGlossMaterial(color) {
    let m = this.matCache.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.26,
        metalness: 0.08
      });
      this.matCache.set(color, m);
    }
    return m;
  }

  getSkinMaterial(skin, idx) {
    const col = skin.colorAt(idx);
    const em = skin.emissiveAt ? skin.emissiveAt(idx) : '#000000';
    const r = skin.roughness ?? 0.22;
    const met = skin.metalness ?? 0.14;
    const key = `${col}|${em}|${r}|${met}`;
    let m = this.matCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: col,
        emissive: em,
        emissiveIntensity: em === '#000000' ? 0 : 0.72,
        roughness: r,
        metalness: met
      });
      this.matCache.set(key, m);
    }
    return m;
  }

  setTheme(themeId) {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    localStorage.setItem('wormate_theme', themeId);
    this.builtTheme = null; // triggers clean rebuild on next frame
  }

  getThemeConfig(themeId) {
    if (themeId === 'neon') {
      return {
        sky: '#0c0f24',
        outer: '#26081c',
        bg: '#111530',
        hexA: '#151a3a',
        hexB: '#1c224a',
        hexStroke: 'rgba(0, 245, 212, 0.34)',
        beacons: ['#00f5d4', '#ff006e', '#8338ec', '#3a86ff', '#ffbe0b'],
        sunIntensity: 0.72
      };
    }
    if (themeId === 'ice') {
      return {
        sky: '#d6effc',
        outer: '#9cc4dc',
        bg: '#e2f5ff',
        hexA: '#d7f0fc',
        hexB: '#eef9ff',
        hexStroke: 'rgba(72, 169, 224, 0.32)',
        beacons: ['#00b4d8', '#90e0ef', '#ffffff', '#48cae4', '#3a86ff'],
        sunIntensity: 1.05
      };
    }
    return {
      sky: '#dff0ca',
      outer: '#e6b8c2',
      bg: '#e6f3d4',
      hexA: '#e2f0cf',
      hexB: '#f0f8e4',
      hexStroke: 'rgba(130, 175, 100, 0.28)',
      beacons: ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'],
      sunIntensity: 0.95
    };
  }

  buildHexTexture(themeCfg) {
    const r = 56;
    const w = r * 3;
    const h = Math.sqrt(3) * r;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    const p = c.getContext('2d');

    p.fillStyle = themeCfg.bg;
    p.fillRect(0, 0, c.width, c.height);

    const drawHex = (cx, cy, fill) => {
      p.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const x = cx + Math.cos(a) * (r - 2.5);
        const y = cy + Math.sin(a) * (r - 2.5);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      p.closePath();
      p.fillStyle = fill;
      p.fill();
      p.lineWidth = 2.5;
      p.strokeStyle = themeCfg.hexStroke;
      p.stroke();
    };

    drawHex(0, 0, themeCfg.hexA);
    drawHex(w, 0, themeCfg.hexA);
    drawHex(0, h, themeCfg.hexA);
    drawHex(w, h, themeCfg.hexA);
    drawHex(w / 2, h / 2, themeCfg.hexB);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(42, 42);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  buildStripedBorderTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const p = c.getContext('2d');
    p.fillStyle = '#ff4d6d';
    p.fillRect(0, 0, 256, 64);
    p.fillStyle = '#ffffff';
    p.fillRect(0, 0, 128, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(90, 1);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  createGoldenCakeMesh() {
    const g = new THREE.Group();
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(38, 40, 22, 24), this.commonMat.gold);
    tier1.position.y = 11;
    tier1.castShadow = true;
    g.add(tier1);

    const cream1 = new THREE.Mesh(new THREE.TorusGeometry(38, 3.5, 8, 24), this.commonMat.whiteGloss);
    cream1.rotation.x = Math.PI / 2;
    cream1.position.y = 22;
    g.add(cream1);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(26, 28, 18, 24), this.commonMat.gold);
    tier2.position.y = 31;
    tier2.castShadow = true;
    g.add(tier2);

    const cream2 = new THREE.Mesh(new THREE.TorusGeometry(26, 3, 8, 24), this.commonMat.whiteGloss);
    cream2.rotation.x = Math.PI / 2;
    cream2.position.y = 40;
    g.add(cream2);

    // 3 glowing birthday candles
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const cx = Math.cos(a) * 11;
      const cz = Math.sin(a) * 11;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 14, 8), this.commonMat.whiteGloss);
      candle.position.set(cx, 47, cz);
      g.add(candle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(3.2, 8, 8), this.commonMat.flameMat);
      flame.position.set(cx, 57, cz);
      g.add(flame);
    }

    // Golden floor halo
    const halo = new THREE.Mesh(new THREE.RingGeometry(48, 66, 32), this.commonMat.lootGlow);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 2;
    g.add(halo);
    g.visible = false;
    this.scene.add(g);
    return g;
  }

  ensureArena(worldRadius) {
    if (this.builtTheme !== this.themeId || !this.arenaGroup) {
      if (this.arenaGroup) this.scene.remove(this.arenaGroup);
      this.builtTheme = this.themeId;

      const cfg = this.getThemeConfig(this.themeId);
      this.scene.background = new THREE.Color(cfg.sky);
      this.scene.fog = new THREE.Fog(cfg.sky, 1600, 3500);
      this.sun.intensity = cfg.sunIntensity;

      this.arenaGroup = new THREE.Group();

      // Outer danger floor
      const outerGeo = new THREE.PlaneGeometry(this.BASE_RADIUS * 4.5, this.BASE_RADIUS * 4.5);
      const outerMat = new THREE.MeshStandardMaterial({ color: cfg.outer, roughness: 0.92 });
      const outerMesh = new THREE.Mesh(outerGeo, outerMat);
      outerMesh.rotation.x = -Math.PI / 2;
      outerMesh.position.y = -3;
      this.arenaGroup.add(outerMesh);

      // Scalable arena ring container (scales smoothly in Battle Royale!)
      this.scalableArena = new THREE.Group();

      const floorGeo = new THREE.CircleGeometry(this.BASE_RADIUS, 96);
      const floorMat = new THREE.MeshStandardMaterial({
        map: this.buildHexTexture(cfg),
        roughness: this.themeId === 'ice' ? 0.35 : 0.8,
        metalness: this.themeId === 'ice' ? 0.15 : 0.04
      });
      this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.floorMesh.receiveShadow = true;
      this.scalableArena.add(this.floorMesh);

      this.borderTex = this.buildStripedBorderTexture();
      const wallGeo = new THREE.TorusGeometry(this.BASE_RADIUS, 18, 16, 120);
      const wallMat = new THREE.MeshStandardMaterial({
        map: this.borderTex,
        emissive: this.themeId === 'neon' ? '#ff0055' : '#000000',
        emissiveIntensity: this.themeId === 'neon' ? 0.45 : 0,
        roughness: 0.35,
        metalness: 0.08
      });
      this.wallMesh = new THREE.Mesh(wallGeo, wallMat);
      this.wallMesh.rotation.x = Math.PI / 2;
      this.wallMesh.position.y = 14;
      this.wallMesh.castShadow = true;
      this.wallMesh.receiveShadow = true;
      this.scalableArena.add(this.wallMesh);

      const beaconCount = 24;
      for (let i = 0; i < beaconCount; i++) {
        const a = (i / beaconCount) * Math.PI * 2;
        const bx = Math.cos(a) * (this.BASE_RADIUS + 46);
        const bz = Math.sin(a) * (this.BASE_RADIUS + 46);
        const pillar = new THREE.Mesh(this.geo.rimPillar, this.commonMat.whiteGloss);
        pillar.position.set(bx, 45, bz);
        pillar.castShadow = true;
        this.scalableArena.add(pillar);

        const orbColor = cfg.beacons[i % cfg.beacons.length];
        const orbMat = new THREE.MeshStandardMaterial({
          color: orbColor,
          emissive: orbColor,
          emissiveIntensity: this.themeId === 'neon' ? 0.95 : 0.45,
          roughness: 0.18
        });
        const orb = new THREE.Mesh(this.geo.rimOrb, orbMat);
        orb.position.set(bx, 102, bz);
        this.scalableArena.add(orb);
      }

      this.arenaGroup.add(this.scalableArena);
      this.scene.add(this.arenaGroup);

      if (!this.goldenCakeMesh) {
        this.goldenCakeMesh = this.createGoldenCakeMesh();
      }
    }

    // Smoothly scale arena floor & wall for Battle Royale shrinking!
    if (this.scalableArena) {
      const scale = Math.max(0.12, worldRadius / this.BASE_RADIUS);
      this.scalableArena.scale.set(scale, 1, scale);
    }
  }

  createSweetMesh(f) {
    const [, , , type, radius, color, isLoot] = f;
    const g = new THREE.Group();
    const colMat = this.getGlossMaterial(color);

    if (type === 'jelly') {
      const m = new THREE.Mesh(this.geo.jelly, colMat);
      m.scale.set(radius * 1.15, radius * 0.72, radius * 0.85);
      g.add(m);
    } else if (type === 'candy') {
      const center = new THREE.Mesh(this.geo.candyCenter, colMat);
      center.scale.setScalar(radius);
      g.add(center);

      for (const dir of [-1, 1]) {
        const wing = new THREE.Mesh(this.geo.candyWing, colMat);
        wing.scale.setScalar(radius);
        wing.position.x = dir * radius * 1.05;
        wing.rotation.z = dir * (Math.PI / 2);
        g.add(wing);
      }
    } else if (type === 'cookie') {
      const base = new THREE.Mesh(this.geo.cookie, this.commonMat.cookieDough);
      base.scale.setScalar(radius);
      g.add(base);
      const chips = [[-0.4, -0.3], [0.4, -0.25], [0, 0.42]];
      for (const [cx, cz] of chips) {
        const ch = new THREE.Mesh(this.geo.chip, this.commonMat.choco);
        ch.scale.setScalar(radius);
        ch.position.set(cx * radius, radius * 0.2, cz * radius);
        g.add(ch);
      }
    } else if (type === 'lollipop') {
      const stick = new THREE.Mesh(this.geo.lollipopStick, this.commonMat.whiteGloss);
      stick.scale.setScalar(radius);
      stick.position.y = -radius * 0.6;
      g.add(stick);
      const head = new THREE.Mesh(this.geo.lollipopHead, colMat);
      head.scale.setScalar(radius);
      head.rotation.x = Math.PI / 2;
      head.position.y = radius * 0.35;
      head.castShadow = true;
      g.add(head);
      g.rotation.z = 0.25;
    } else if (type === 'cupcake') {
      const cup = new THREE.Mesh(this.geo.cupcakeBase, this.commonMat.cupWrapper);
      cup.scale.setScalar(radius);
      cup.castShadow = true;
      g.add(cup);
      const frost = new THREE.Mesh(this.geo.cupcakeTop, colMat);
      frost.scale.set(radius, radius * 0.72, radius);
      frost.position.y = radius * 0.45;
      frost.castShadow = true;
      g.add(frost);
      const cherry = new THREE.Mesh(this.geo.cherry, this.commonMat.cherry);
      cherry.scale.setScalar(radius);
      cherry.position.y = radius * 1.15;
      g.add(cherry);
    } else if (type === 'donut') {
      const dough = new THREE.Mesh(this.geo.donutDough, this.commonMat.dough);
      dough.scale.setScalar(radius);
      dough.rotation.x = Math.PI / 2;
      dough.castShadow = true;
      g.add(dough);
      const icing = new THREE.Mesh(this.geo.donutIcing, colMat);
      icing.scale.setScalar(radius);
      icing.rotation.x = Math.PI / 2;
      icing.position.y = radius * 0.14;
      g.add(icing);
      const spColors = ['#ffffff', '#ffbe0b', '#06d6a0', '#ff006e', '#3a86ff'];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(this.geo.sprinkle, this.getGlossMaterial(spColors[i % spColors.length]));
        sp.scale.setScalar(radius);
        sp.position.set(Math.cos(a) * radius * 0.68, radius * 0.46, Math.sin(a) * radius * 0.68);
        sp.rotation.y = a + 0.6;
        g.add(sp);
      }
    } else if (type === 'cake') {
      const body = new THREE.Mesh(this.geo.cakeBody, this.commonMat.cakeSponge);
      body.scale.setScalar(radius);
      body.castShadow = true;
      g.add(body);
      const jam = new THREE.Mesh(this.geo.cakeJam, this.commonMat.cakeJam);
      jam.scale.setScalar(radius);
      g.add(jam);
      const top = new THREE.Mesh(this.geo.cakeTop, colMat);
      top.scale.setScalar(radius);
      top.position.y = radius * 0.46;
      g.add(top);
      const cherry = new THREE.Mesh(this.geo.cherry, this.commonMat.cherry);
      cherry.scale.setScalar(radius * 1.1);
      cherry.position.y = radius * 0.78;
      g.add(cherry);
    }

    if (isLoot) {
      const halo = new THREE.Mesh(this.geo.lootHalo, this.commonMat.lootGlow);
      halo.scale.setScalar(radius);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -radius * 0.55;
      g.add(halo);
    }

    g.userData = { radius, id: f[0], type };
    return g;
  }

  createPowerupMesh(p) {
    const [, , , type] = p;
    const meta = window.GameRenderer.EFFECT_META[type] || window.GameRenderer.EFFECT_META.magnet;
    const g = new THREE.Group();

    const liqMat = new THREE.MeshStandardMaterial({
      color: meta.color,
      emissive: meta.color,
      emissiveIntensity: 0.45,
      roughness: 0.2
    });
    const liquid = new THREE.Mesh(this.geo.potionLiquid, liqMat);
    g.add(liquid);

    const glass = new THREE.Mesh(this.geo.potionBody, this.commonMat.glass);
    glass.castShadow = true;
    g.add(glass);

    const neck = new THREE.Mesh(this.geo.potionNeck, this.commonMat.glass);
    neck.position.y = 20;
    g.add(neck);

    const cork = new THREE.Mesh(this.geo.potionCork, this.commonMat.cork);
    cork.position.y = 27;
    g.add(cork);

    const ringMat = new THREE.MeshBasicMaterial({ color: meta.color, transparent: true, opacity: 0.65 });
    const ring = new THREE.Mesh(this.geo.potionRing, ringMat);
    ring.rotation.x = Math.PI / 2.6;
    g.add(ring);

    g.userData = { ring, id: p[0], type };
    return g;
  }

  createCrownMesh() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(this.geo.crownBase, this.commonMat.gold);
    g.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(this.geo.crownSpike, this.commonMat.gold);
      sp.position.set(Math.cos(a) * 8.5, 7, Math.sin(a) * 8.5);
      g.add(sp);
    }
    const gem = new THREE.Mesh(this.geo.crownGem, this.commonMat.ruby);
    gem.position.set(0, 2, 10);
    g.add(gem);
    return g;
  }

  buildSkinAccessory(skin) {
    const acc = new THREE.Group();
    const type = skin.accessory;
    const animParts = {};

    if (type === 'unicorn') {
      const horn = new THREE.Mesh(this.geo.unicornHorn, this.commonMat.pearl);
      horn.position.set(0.68, 0.96, 0);
      horn.rotation.z = -0.58;
      acc.add(horn);
    } else if (type === 'dragon') {
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(this.geo.dragonHorn, this.commonMat.gold);
        horn.position.set(-0.22, 0.92, side * 0.56);
        horn.rotation.z = 0.62;
        horn.rotation.x = side * 0.32;
        acc.add(horn);
      }
    } else if (type === 'cyber') {
      const visor = new THREE.Mesh(this.geo.cyberVisor, this.commonMat.cyberCyan);
      visor.position.set(0.32, 0.42, 0);
      visor.rotation.x = Math.PI / 2;
      visor.rotation.z = -Math.PI * 0.47;
      acc.add(visor);
    } else if (type === 'latvia') {
      // Three golden stars halo floating above head
      const halo = new THREE.Group();
      for (let i = -1; i <= 1; i++) {
        const star = new THREE.Mesh(this.geo.starGem, this.commonMat.gold);
        star.position.set(0, 1.32 + (i === 0 ? 0.16 : 0), i * 0.46);
        halo.add(star);
      }
      acc.add(halo);
      animParts.spin = halo;
    } else if (type === 'bee') {
      const wings = [];
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(this.geo.beeWing, this.commonMat.beeWingMat);
        w.scale.set(0.85, 0.18, 1.35);
        w.position.set(-0.45, 0.65, side * 0.92);
        acc.add(w);
        wings.push({ mesh: w, side });

        const ant = new THREE.Mesh(this.geo.antenna, this.commonMat.pupil);
        ant.position.set(0.35, 0.98, side * 0.34);
        ant.rotation.z = -0.35;
        acc.add(ant);
        const tip = new THREE.Mesh(this.geo.starGem, this.commonMat.gold);
        tip.scale.setScalar(0.65);
        tip.position.set(0.48, 1.32, side * 0.34);
        acc.add(tip);
      }
      animParts.wings = wings;
    } else if (type === 'magma') {
      for (let i = -1; i <= 1; i++) {
        const flame = new THREE.Mesh(this.geo.dorsalSpike, this.commonMat.flameMat);
        flame.position.set(-0.15 - Math.abs(i) * 0.2, 1.02, i * 0.36);
        flame.scale.setScalar(i === 0 ? 1.25 : 0.9);
        flame.rotation.z = 0.25;
        acc.add(flame);
      }
    } else if (type === 'galaxy') {
      const ring = new THREE.Mesh(this.geo.saturnRing, this.commonMat.saturnMat);
      ring.rotation.x = Math.PI / 2.3;
      ring.rotation.y = 0.25;
      ring.position.y = 0.42;
      acc.add(ring);
      animParts.spin = ring;
    } else if (type === 'candycane') {
      const hat = new THREE.Mesh(this.geo.dragonHorn, this.getGlossMaterial('#ff2a55'));
      hat.scale.set(1.8, 1.15, 1.8);
      hat.position.set(-0.1, 1.15, 0);
      hat.rotation.z = 0.28;
      acc.add(hat);
      const pom = new THREE.Mesh(this.geo.starGem, this.commonMat.whiteGloss);
      pom.position.set(-0.26, 1.72, 0);
      acc.add(pom);
    } else if (type === 'berry') {
      const flower = new THREE.Group();
      const center = new THREE.Mesh(this.geo.starGem, this.commonMat.gold);
      flower.add(center);
      const petalMat = this.getGlossMaterial('#ff70a6');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(this.geo.cheekSphere, petalMat);
        p.scale.setScalar(0.22);
        p.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
        flower.add(p);
      }
      flower.position.set(0.05, 1.05, 0.3);
      flower.rotation.x = 0.3;
      acc.add(flower);
    }

    return { acc, animParts };
  }

  createWormObject(worm) {
    const group = new THREE.Group();
    const segMeshes = [];
    const skin = window.getSkinById(worm.skin);

    // Sculpted 3D Head accessories (eyes + eyebrows + smile + cheeks + skin headgear)
    const headExtras = new THREE.Group();
    const eyes = [];
    const brows = [];
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      const white = new THREE.Mesh(this.geo.eyeSphere, this.commonMat.whiteGloss);
      const pupil = new THREE.Mesh(this.geo.pupilSphere, this.commonMat.pupil);
      pupil.scale.setScalar(0.56);
      pupil.position.x = 0.56;
      eyeGroup.add(white);
      eyeGroup.add(pupil);
      headExtras.add(eyeGroup);
      eyes.push({ group: eyeGroup, side });

      const brow = new THREE.Mesh(this.geo.eyebrow, this.commonMat.eyebrow);
      brow.position.set(0.42, 0.84, side * 0.44);
      headExtras.add(brow);
      brows.push({ mesh: brow, side });

      const cheek = new THREE.Mesh(this.geo.cheekSphere, this.commonMat.cheek);
      cheek.position.set(0.18, -0.04, side * 0.72);
      cheek.scale.setScalar(0.24);
      headExtras.add(cheek);
    }

    // Cute smiling mouth on front snout
    const smile = new THREE.Mesh(this.geo.smile, this.commonMat.eyebrow);
    smile.position.set(0.86, -0.14, 0);
    smile.rotation.y = Math.PI / 2;
    smile.rotation.z = Math.PI;
    headExtras.add(smile);

    // Unique 3D skin headgear
    const { acc, animParts } = this.buildSkinAccessory(skin);
    headExtras.add(acc);
    group.add(headExtras);

    // 3D Boost flame cone at tail tip
    const boostFlame = new THREE.Mesh(this.geo.boostFlame, this.commonMat.boostTailMat);
    boostFlame.visible = false;
    group.add(boostFlame);

    // Crown (toggled visible only for #1 leader)
    const crown = this.createCrownMesh();
    crown.visible = false;
    group.add(crown);

    // Magnet 3D ring (toggled visible when magnet active)
    const magnetRing = new THREE.Mesh(this.geo.magnetRing, this.commonMat.magnetRing);
    magnetRing.rotation.x = Math.PI / 2;
    magnetRing.visible = false;
    group.add(magnetRing);

    // Freeze 3D frost ring (toggled visible when freeze active)
    const freezeRing = new THREE.Mesh(this.geo.magnetRing, this.commonMat.freezeRing);
    freezeRing.rotation.x = Math.PI / 2;
    freezeRing.visible = false;
    group.add(freezeRing);

    this.scene.add(group);
    return { group, segMeshes, headExtras, eyes, brows, animParts, boostFlame, crown, magnetRing, freezeRing, skinId: worm.skin };
  }

  syncWormObject(worm, prevWorm, interpT, now) {
    let obj = this.wormObjects.get(worm.id);
    if (!obj) {
      obj = this.createWormObject(worm);
      this.wormObjects.set(worm.id, obj);
    }

    const segs = worm.segs;
    const count = segs.length / 2;
    if (count < 1) return null;

    const prevSegs = prevWorm ? prevWorm.segs : null;
    const prevCount = prevSegs ? prevSegs.length / 2 : 0;
    const skin = window.getSkinById(worm.skin);
    const radius = worm.radius;
    const hasSpikes = skin.accessory === 'dragon' || skin.accessory === 'magma';

    // Adaptive stride: keeps large worms silky smooth at 50% fewer draw calls
    const stride = count > 75 ? 2 : 1;
    const renderCount = Math.ceil(count / stride);

    // Ensure enough segment meshes (with cached base material!)
    while (obj.segMeshes.length < renderCount) {
      const idx = obj.segMeshes.length;
      const mat = this.getSkinMaterial(skin, idx);
      const mesh = new THREE.Mesh(this.geo.segSphere, mat);
      mesh.userData.baseMat = mat;
      mesh.castShadow = (idx % 2 === 0);
      mesh.receiveShadow = false;

      if (hasSpikes && idx > 0 && idx % 3 === 0) {
        const spikeMat = skin.accessory === 'dragon' ? this.commonMat.gold : this.commonMat.flameMat;
        const sp = new THREE.Mesh(this.geo.dorsalSpike, spikeMat);
        sp.position.y = 0.96;
        mesh.add(sp);
      }

      obj.group.add(mesh);
      obj.segMeshes.push(mesh);
    }
    while (obj.segMeshes.length > renderCount) {
      const mesh = obj.segMeshes.pop();
      obj.group.remove(mesh);
    }

    // Only swap materials when ghost state actually toggles!
    const isGhost = Boolean(worm.ghost);
    if (obj.wasGhost !== isGhost) {
      obj.wasGhost = isGhost;
      for (let m = 0; m < obj.segMeshes.length; m++) {
        obj.segMeshes[m].material = isGhost ? this.commonMat.ghostMat : obj.segMeshes[m].userData.baseMat;
      }
    }

    const headX = (prevSegs && prevCount > 0) ? window.GameRenderer.lerp(prevSegs[0], segs[0], interpT) : segs[0];
    const headZ = (prevSegs && prevCount > 0) ? window.GameRenderer.lerp(prevSegs[1], segs[1], interpT) : segs[1];

    let angle = worm.angle;
    if (prevWorm) {
      let diff = worm.angle - prevWorm.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle = prevWorm.angle + diff * interpT;
    }

    const invulnPulse = worm.invuln ? (0.75 + Math.sin(now * 0.025) * 0.25) : 1;
    const eatElapsed = this.eatPulses.has(worm.id) ? (now - this.eatPulses.get(worm.id)) / 1000 : 99;

    let tailX = headX;
    let tailZ = headZ;
    let prevTailX = headX;
    let prevTailZ = headZ;

    for (let m = 0; m < renderCount; m++) {
      const i = Math.min(count - 1, m * stride);
      const cx = segs[i * 2];
      const cz = segs[i * 2 + 1];
      const x = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2], cx, interpT) : cx;
      const z = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2 + 1], cz, interpT) : cz;

      const tailFactor = i > count - 7 ? (0.46 + (count - i) * 0.078) : (i === 0 ? 1.08 : 1);

      let gulpBoost = 1;
      if (eatElapsed < 0.45 && i < 10) {
        const waveCenter = eatElapsed * 22;
        const dist = Math.abs(i - waveCenter);
        if (dist < 2.2) gulpBoost = 1 + (1 - dist / 2.2) * 0.22;
      }

      const r = radius * tailFactor * invulnPulse * gulpBoost;
      const waveY = Math.sin(now * 0.008 - i * 0.42) * (worm.boosting ? 2.4 : 1.0);
      const mesh = obj.segMeshes[m];
      mesh.position.set(x, r * 0.92 + waveY, z);
      mesh.scale.set(r, r * 0.94, r);

      if (m === renderCount - 2) { prevTailX = x; prevTailZ = z; }
      if (m === renderCount - 1) { tailX = x; tailZ = z; }
    }

    // Position 3D head accessories & animate eyebrows/wings/rings
    obj.headExtras.position.set(headX, radius * 0.95, headZ);
    obj.headExtras.rotation.y = -angle;
    obj.headExtras.scale.setScalar(radius);

    const blinkCycle = (now + worm.id * 973) % 4200;
    const isBlinking = blinkCycle > 4060 && !worm.boosting;
    const eyeScale = worm.boosting ? 0.43 : 0.36;

    for (const e of obj.eyes) {
      e.group.position.set(0.48, 0.44, e.side * 0.46);
      e.group.scale.set(eyeScale, isBlinking ? 0.06 : eyeScale, eyeScale);
    }

    for (const b of obj.brows) {
      // Determined angled brows while boosting!
      b.mesh.rotation.x = worm.boosting ? -b.side * 0.38 : b.side * 0.08;
      b.mesh.position.y = worm.boosting ? 0.80 : 0.86;
    }

    if (obj.animParts.wings) {
      const flap = Math.sin(now * (worm.boosting ? 0.06 : 0.03)) * 0.55;
      for (const w of obj.animParts.wings) {
        w.mesh.rotation.x = w.side * (0.35 + flap);
      }
    }
    if (obj.animParts.spin) {
      obj.animParts.spin.rotation.y = now * 0.003;
    }

    // 3D Boost tail flame
    obj.boostFlame.visible = Boolean(worm.boosting || worm.speed);
    if (obj.boostFlame.visible && count >= 2) {
      const tailAngle = Math.atan2(tailZ - prevTailZ, tailX - prevTailX);
      obj.boostFlame.material = worm.speed ? this.commonMat.speedTailMat : this.commonMat.boostTailMat;
      const flicker = 0.85 + Math.sin(now * 0.045) * 0.25;
      obj.boostFlame.position.set(
        tailX + Math.cos(tailAngle) * radius * 0.85,
        radius * 0.65,
        tailZ + Math.sin(tailAngle) * radius * 0.85
      );
      obj.boostFlame.rotation.set(0, -tailAngle, -Math.PI / 2);
      obj.boostFlame.scale.set(radius * 0.7, radius * 0.9 * flicker, radius * 0.7);
    }

    // Leader crown (floats higher so it never clips headgear)
    obj.crown.visible = Boolean(worm.leader);
    if (worm.leader) {
      const crownScale = Math.max(0.85, radius / 16);
      obj.crown.scale.setScalar(crownScale);
      obj.crown.position.set(headX, radius * 2.55 + Math.sin(now * 0.006) * 4, headZ);
      obj.crown.rotation.y = now * 0.0022;
    }

    // Magnet 3D aura
    obj.magnetRing.visible = Boolean(worm.magnet);
    if (worm.magnet) {
      const mR = (185 + radius * 2.5) * (1 + Math.sin(now * 0.01) * 0.06);
      obj.magnetRing.position.set(headX, 6, headZ);
      obj.magnetRing.scale.setScalar(mR);
      obj.magnetRing.rotation.z = now * 0.003;
    }

    // Freeze 3D frost aura
    obj.freezeRing.visible = Boolean(worm.freeze);
    if (worm.freeze) {
      const fR = 360 * (0.94 + Math.sin(now * 0.009) * 0.06);
      obj.freezeRing.position.set(headX, 5, headZ);
      obj.freezeRing.scale.setScalar(fR);
      obj.freezeRing.rotation.z = -now * 0.0025;
    }

    return { headX, headY: radius * 2.0, headZ, tailX, tailZ, emote: worm.emote };
  }

  spawnParticles(x, y, color, count = 6, speedMax = 140) {
    const colors = ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * speedMax;
      const mat = this.getGlossMaterial(color || colors[Math.floor(Math.random() * colors.length)]);
      const mesh = new THREE.Mesh(this.geo.particle, mat);
      const r = 3 + Math.random() * 4.5;
      mesh.scale.setScalar(r);
      mesh.position.set(x, 12 + Math.random() * 12, y);
      this.scene.add(mesh);
      this.particleMeshes.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 90 + Math.random() * 130,
        vz: Math.sin(a) * spd,
        r,
        life: 0.48 + Math.random() * 0.25,
        maxLife: 0.73
      });
    }
  }

  spawnShockwave(x, y) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffbe0b',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(this.geo.shockwave, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 5, y);
    mesh.scale.setScalar(16);
    this.scene.add(mesh);
    this.shockwaveMeshes.push({ mesh, mat, life: 0.48, maxLife: 0.48, maxR: 135 });
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.overlayCanvas.width = Math.floor(w * this.dpr);
    this.overlayCanvas.height = Math.floor(h * this.dpr);
    this.octx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  projectToScreen(x, y, z) {
    this._projVec.set(x, y, z).project(this.camera);
    return {
      x: (this._projVec.x * 0.5 + 0.5) * this.width,
      y: (-this._projVec.y * 0.5 + 0.5) * this.height,
      visible: this._projVec.z < 1
    };
  }

  renderFrame({ state, prevMap, interpT, now, dt, camX, camY, camZoom, worldRadius, myWormId, floatingTexts }) {
    this.ensureArena(worldRadius);

    // Animate border stripes
    if (this.borderTex) {
      this.borderTex.offset.x = (now * 0.00018) % 1;
    }

    // Position 3D camera with smooth cinematic tilt
    const camHeight = 760 / camZoom;
    const camTiltZ = camHeight * 0.34;
    this.camera.position.set(camX, camHeight, camY + camTiltZ);
    this.camera.lookAt(camX, 0, camY);

    // Move shadow-casting sunlight with camera for crisp shadows everywhere
    this.sun.position.set(camX + 340, 700, camY + 280);
    this.sun.target.position.set(camX, 0, camY);

    // Clear 2D overlay for crisp name tags & floating popups
    const octx = this.octx;
    octx.clearRect(0, 0, this.width, this.height);

    if (state) {
      // 1. Sync Foods
      const activeFoodIds = new Set();
      for (const f of state.foods) {
        const id = f[0];
        activeFoodIds.add(id);
        let mesh = this.foodMeshes.get(id);
        if (!mesh) {
          mesh = this.createSweetMesh(f);
          this.scene.add(mesh);
          this.foodMeshes.set(id, mesh);
        }
        const bob = Math.sin(now * 0.0042 + (id % 31)) * 2.5;
        mesh.position.set(f[1], mesh.userData.radius * 0.8 + 3 + bob, f[2]);
        mesh.rotation.y = now * 0.0012 + (id % 10);
      }
      for (const [id, mesh] of this.foodMeshes) {
        if (!activeFoodIds.has(id)) {
          this.scene.remove(mesh);
          this.foodMeshes.delete(id);
        }
      }

      // 2. Sync Power-Ups
      const activePowerIds = new Set();
      for (const p of state.powerups) {
        const id = p[0];
        activePowerIds.add(id);
        let mesh = this.powerupMeshes.get(id);
        if (!mesh) {
          mesh = this.createPowerupMesh(p);
          this.scene.add(mesh);
          this.powerupMeshes.set(id, mesh);
        }
        const bob = Math.sin(now * 0.0045 + id) * 6;
        mesh.position.set(p[1], 26 + bob, p[2]);
        mesh.rotation.y = now * 0.0018 + id;
        if (mesh.userData.ring) {
          mesh.userData.ring.rotation.z = now * 0.003;
        }
      }
      for (const [id, mesh] of this.powerupMeshes) {
        if (!activePowerIds.has(id)) {
          this.scene.remove(mesh);
          this.powerupMeshes.delete(id);
        }
      }

      // 2b. Golden Cake Boss Event
      if (this.goldenCakeMesh) {
        if (state.goldenCake) {
          this.goldenCakeMesh.visible = true;
          this.goldenCakeMesh.position.set(
            state.goldenCake.x,
            4 + Math.sin(now * 0.004) * 5,
            state.goldenCake.y
          );
          this.goldenCakeMesh.rotation.y = now * 0.0014;
        } else {
          this.goldenCakeMesh.visible = false;
        }
      }

      // 3. Sync Worms & collect screen labels
      const activeWormIds = new Set();
      const labels = [];
      for (const w of state.worms) {
        activeWormIds.add(w.id);
        const info = this.syncWormObject(w, prevMap.get(w.id), interpT, now);
        if (info) {
          if (w.boosting && Math.random() < (w.id === myWormId ? 0.55 : 0.3)) {
            this.spawnParticles(info.tailX, info.tailZ, w.speed ? '#3a86ff' : '#ffbe0b', 1, 65);
          }
          labels.push({
            name: w.name,
            isMe: w.id === myWormId,
            emote: info.emote,
            x: info.headX,
            y: info.headY,
            z: info.headZ
          });
        }
      }
      for (const [id, obj] of this.wormObjects) {
        if (!activeWormIds.has(id)) {
          this.scene.remove(obj.group);
          this.wormObjects.delete(id);
        }
      }

      // 4. Update 3D particles
      for (let i = this.particleMeshes.length - 1; i >= 0; i--) {
        const pt = this.particleMeshes[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.scene.remove(pt.mesh);
          this.particleMeshes.splice(i, 1);
          continue;
        }
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y = Math.max(2, pt.mesh.position.y + pt.vy * dt);
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= 360 * dt; // 3D gravity!
        pt.vx *= 0.94;
        pt.vz *= 0.94;
        const s = pt.r * Math.max(0.05, pt.life / pt.maxLife);
        pt.mesh.scale.setScalar(s);
      }

      // 5. Update 3D shockwaves
      for (let i = this.shockwaveMeshes.length - 1; i >= 0; i--) {
        const sw = this.shockwaveMeshes[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.scene.remove(sw.mesh);
          sw.mat.dispose();
          this.shockwaveMeshes.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(window.GameRenderer.lerp(16, sw.maxR, progress));
        sw.mat.opacity = (1 - progress) * 0.75;
      }

      // Render Three.js WebGL scene
      this.renderer.render(this.scene, this.camera);

      // Draw crisp 2D projected worm name tags & emote bubbles on overlay
      octx.textAlign = 'center';
      octx.lineWidth = 4;
      octx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      for (const lb of labels) {
        const scr = this.projectToScreen(lb.x, lb.y + 18, lb.z);
        if (!scr.visible) continue;
        octx.font = '800 13px Nunito, sans-serif';
        octx.strokeText(lb.name, scr.x, scr.y - 8);
        octx.fillStyle = lb.isMe ? '#157a36' : (this.themeId === 'neon' ? '#ffffff' : '#293b25');
        octx.fillText(lb.name, scr.x, scr.y - 8);

        if (lb.emote) {
          octx.font = '26px sans-serif';
          octx.fillText(lb.emote, scr.x, scr.y - 32);
        }
      }

      // Golden Cake floating callout
      if (state.goldenCake) {
        const scr = this.projectToScreen(state.goldenCake.x, 82, state.goldenCake.y);
        if (scr.visible) {
          octx.font = '700 16px Fredoka, sans-serif';
          octx.strokeText('🎂 +150', scr.x, scr.y);
          octx.fillStyle = '#ffbe0b';
          octx.fillText('🎂 +150', scr.x, scr.y);
        }
      }

      // Draw projected power-up icons above floating flasks for instant clarity
      octx.font = '700 14px Fredoka, sans-serif';
      for (const p of state.powerups) {
        const scr = this.projectToScreen(p[1], 56, p[2]);
        if (!scr.visible) continue;
        const icon = p[3] === 'magnet' ? '🧲' : p[3] === 'x2' ? '⭐x2' : p[3] === 'speed' ? '⚡' : p[3] === 'radar' ? '🔭' : p[3] === 'ghost' ? '👻' : '❄️';
        octx.strokeText(icon, scr.x, scr.y);
        octx.fillStyle = '#ffffff';
        octx.fillText(icon, scr.x, scr.y);
      }

      // Draw floating "+15" score texts projected from 3D world
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
          floatingTexts.splice(i, 1);
          continue;
        }
        ft.yOffset = (ft.yOffset || 20) + 55 * dt;
        const scr = this.projectToScreen(ft.x, ft.yOffset, ft.y);
        if (!scr.visible) continue;
        octx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        octx.font = '700 17px Fredoka, sans-serif';
        octx.lineWidth = 3.5;
        octx.strokeStyle = '#ffffff';
        octx.strokeText(ft.text, scr.x, scr.y);
        octx.fillStyle = ft.color;
        octx.fillText(ft.text, scr.x, scr.y);
      }
      octx.globalAlpha = 1;

      // Edge warning vignette near arena wall
      const distFromEdge = worldRadius - Math.hypot(camX, camY);
      if (distFromEdge < 340) {
        const intensity = Math.max(0, Math.min(0.32, (1 - distFromEdge / 340) * 0.32));
        const grad = octx.createRadialGradient(
          this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.3,
          this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.72
        );
        grad.addColorStop(0, 'rgba(255, 45, 85, 0)');
        grad.addColorStop(1, `rgba(255, 45, 85, ${intensity.toFixed(3)})`);
        octx.fillStyle = grad;
        octx.fillRect(0, 0, this.width, this.height);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
};
