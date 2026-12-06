// AAA Pro 3D WebGL Renderer (Three.js + InstancedMesh + Procedural PBR Studio EnvMap)
window.GameRenderer3D = class GameRenderer3D {
  constructor(canvas, overlayCanvas) {
    this.canvas = canvas;
    this.overlayCanvas = overlayCanvas;
    this.octx = overlayCanvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    // High-performance WebGLRenderer with Filmic ToneMapping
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
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.themeId = localStorage.getItem('wormate_theme') || 'meadow';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#3b2617');
    this.scene.fog = new THREE.Fog('#3b2617', 1700, 3600);

    // Cinematic 3D perspective camera
    this.baseFov = 44;
    this.currentFov = 44;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, this.width / this.height, 20, 5200);
    this.camera.position.set(0, 760, 260);
    this.camera.lookAt(0, 0, 0);

    this.setupLights();
    this.initSharedAssets();
    this.initInstancedSystems();

    this.arenaGroup = null;
    this.scalableArena = null;
    this.goldenCakeMesh = null;
    this.ambientPoints = null;
    this.builtTheme = null;
    this.BASE_RADIUS = 2600;

    // Active entity pools
    this.foodMeshes = new Map();
    this.powerupMeshes = new Map();
    this.creatureMeshes = new Map();
    this.chestMeshes = new Map();
    this.wormHeads = new Map(); // wormId -> head & accessories group
    this.eatPulses = new Map(); // wormId -> timestamp
    this.particles = [];
    this.shockwaveMeshes = [];

    // Camera polish state
    this.shakeIntensity = 0;
    this.leadX = 0;
    this.leadZ = 0;

    // Reusable scratch math objects (zero per-frame GC!)
    this._projVec = new THREE.Vector3();
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    this.resize(this.width, this.height);
  }

  buildStudioEnvironment() {
    // Generates a clean soft-box studio reflection cubemap via PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#c8e6ff');

    const domeGeo = new THREE.SphereGeometry(50, 16, 12);
    const domeMat = new THREE.MeshBasicMaterial({ color: '#eef7ff', side: THREE.BackSide });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    // Bright studio overhead softboxes for glossy specular highlights on worms & sweets
    const boxGeo = new THREE.PlaneGeometry(36, 36);
    const boxMatTop = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    const topLight = new THREE.Mesh(boxGeo, boxMatTop);
    topLight.position.set(0, 32, 0);
    topLight.rotation.x = Math.PI / 2;
    envScene.add(topLight);

    const sideLight1 = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: '#fff3d6', side: THREE.DoubleSide }));
    sideLight1.position.set(30, 12, 20);
    sideLight1.lookAt(0, 0, 0);
    envScene.add(sideLight1);

    const sideLight2 = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: '#d0f0ff', side: THREE.DoubleSide }));
    sideLight2.position.set(-30, 14, -20);
    sideLight2.lookAt(0, 0, 0);
    envScene.add(sideLight2);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    pmrem.dispose();
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#ffffff', '#b7d89c', 0.72);
    this.hemi.position.set(0, 600, 0);
    this.scene.add(this.hemi);

    // Main directional sunlight with crisp 1024x1024 shadow map
    this.sun = new THREE.DirectionalLight('#fff8eb', 0.95);
    this.sun.position.set(340, 720, 260);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width = 1024;
    this.sun.shadow.mapSize.height = 1024;
    this.sun.shadow.camera.near = 120;
    this.sun.shadow.camera.far = 1700;
    const d = 840;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0006;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.rim = new THREE.DirectionalLight('#a8e6ff', 0.42);
    this.rim.position.set(-420, 320, -450);
    this.scene.add(this.rim);
  }

  initSharedAssets() {
    this.geo = {
      segSphere: new THREE.SphereGeometry(1, 14, 10),
      eyeSphere: new THREE.SphereGeometry(1, 12, 10),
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
      tongueStem: new THREE.BoxGeometry(0.65, 0.06, 0.14),
      tongueTip: new THREE.BoxGeometry(0.28, 0.06, 0.09),
      shieldBubble: new THREE.SphereGeometry(1.55, 16, 12),
      beetleShell: new THREE.SphereGeometry(14, 12, 10),
      beetleHead: new THREE.SphereGeometry(7, 10, 8),
      flyBody: new THREE.CylinderGeometry(3.2, 1.8, 28, 8),
      flyWing: new THREE.PlaneGeometry(24, 9),
      chestBase: new THREE.BoxGeometry(36, 20, 26),
      chestLid: new THREE.CylinderGeometry(13, 13, 36, 12, 1, false, 0, Math.PI),
      chestLock: new THREE.BoxGeometry(6, 8, 4),
      boostFlame: new THREE.ConeGeometry(0.62, 2.3, 10),
      rimPillar: new THREE.CylinderGeometry(14, 18, 95, 10),
      rimOrb: new THREE.SphereGeometry(22, 12, 10),
      particle: new THREE.SphereGeometry(1, 6, 5),
      shockwave: new THREE.RingGeometry(0.82, 1.0, 28)
    };

    this.matCache = new Map();
    this.commonMat = {
      whiteGloss: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.08 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#11151c', roughness: 0.06, metalness: 0.25 }),
      eyebrow: new THREE.MeshStandardMaterial({ color: '#1e242c', roughness: 0.35 }),
      cheek: new THREE.MeshStandardMaterial({ color: '#ff6b9d', roughness: 0.35, transparent: true, opacity: 0.55 }),
      pearl: new THREE.MeshStandardMaterial({ color: '#fff4d6', roughness: 0.1, metalness: 0.5, emissive: '#332244' }),
      cyberCyan: new THREE.MeshStandardMaterial({ color: '#00f5d4', emissive: '#00d9ff', emissiveIntensity: 0.95, roughness: 0.08 }),
      beeWingMat: new THREE.MeshStandardMaterial({ color: '#e6f7ff', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.62 }),
      flameMat: new THREE.MeshStandardMaterial({ color: '#ff6d00', emissive: '#ff3d00', emissiveIntensity: 0.95, roughness: 0.18 }),
      boostTailMat: new THREE.MeshBasicMaterial({ color: '#ffbe0b', transparent: true, opacity: 0.78 }),
      speedTailMat: new THREE.MeshBasicMaterial({ color: '#3a86ff', transparent: true, opacity: 0.8 }),
      saturnMat: new THREE.MeshStandardMaterial({ color: '#72efdd', emissive: '#4361ee', emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.4 }),
      dough: new THREE.MeshStandardMaterial({ color: '#e6ae65', roughness: 0.6 }),
      cookieDough: new THREE.MeshStandardMaterial({ color: '#d89b52', roughness: 0.68 }),
      choco: new THREE.MeshStandardMaterial({ color: '#472713', roughness: 0.5 }),
      cupWrapper: new THREE.MeshStandardMaterial({ color: '#ffc300', roughness: 0.45 }),
      cherry: new THREE.MeshStandardMaterial({ color: '#ff1744', roughness: 0.1, metalness: 0.18 }),
      cakeSponge: new THREE.MeshStandardMaterial({ color: '#fff0c4', roughness: 0.62 }),
      cakeJam: new THREE.MeshStandardMaterial({ color: '#ff3b6b', roughness: 0.25 }),
      cork: new THREE.MeshStandardMaterial({ color: '#c68b59', roughness: 0.8 }),
      glass: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.06, metalness: 0.22, transparent: true, opacity: 0.34 }),
      gold: new THREE.MeshStandardMaterial({ color: '#ffbe0b', roughness: 0.16, metalness: 0.88 }),
      ruby: new THREE.MeshStandardMaterial({ color: '#ff0054', roughness: 0.08, metalness: 0.35, emissive: '#66001d' }),
      lootGlow: new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      magnetRing: new THREE.MeshBasicMaterial({ color: '#ff4d6d', transparent: true, opacity: 0.58 }),
      freezeRing: new THREE.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.62 }),
      shieldBubble: new THREE.MeshStandardMaterial({ color: '#06d6a0', emissive: '#00b4d8', emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.32 }),
      tongue: new THREE.MeshStandardMaterial({ color: '#ff2a55', roughness: 0.2 }),
      chestWood: new THREE.MeshStandardMaterial({ color: '#8d5524', roughness: 0.72 }),
      flyWingMat: new THREE.MeshStandardMaterial({ color: '#b8f2ff', emissive: '#00d9ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
      cakeBeam: new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    };
  }

  buildScaleBumpTexture() {
    // Procedural Little Big Snake-style diamond/hex snake scales bump map
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const p = c.getContext('2d');
    p.fillStyle = '#707070';
    p.fillRect(0, 0, 128, 128);
    const step = 16;
    for (let y = 0; y < 128; y += step) {
      const offset = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < 144; x += step) {
        const g = p.createRadialGradient(x + offset + step / 2, y + step / 2, 1, x + offset + step / 2, y + step / 2, step * 0.62);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.75, '#a8a8a8');
        g.addColorStop(1, '#303030');
        p.fillStyle = g;
        p.beginPath();
        p.arc(x + offset + step / 2, y + step / 2, step * 0.56, 0, Math.PI * 2);
        p.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  initInstancedSystems() {
    const initColor = new THREE.Color('#ffffff');

    // 1. ALL solid snake segments in ONE SINGLE WebGL draw call with glossy 3D scales!
    this.MAX_SEGMENTS = 3600;
    const solidSegMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      bumpMap: this.buildScaleBumpTexture(),
      bumpScale: 0.14,
      roughness: 0.28,
      metalness: 0.12
    });
    this.solidSegInst = new THREE.InstancedMesh(this.geo.segSphere, solidSegMat, this.MAX_SEGMENTS);
    this.solidSegInst.setColorAt(0, initColor); // Pre-allocate instanceColor BEFORE first render!
    this.solidSegInst.castShadow = true;
    this.solidSegInst.receiveShadow = false;
    this.solidSegInst.frustumCulled = false;
    this.solidSegInst.count = 0;
    this.scene.add(this.solidSegInst);

    // 1b. ALL glowing nectar orbs (jelly & candy) in ONE SINGLE draw call!
    this.MAX_NECTAR = 900;
    const nectarMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.nectarInst = new THREE.InstancedMesh(this.geo.jelly, nectarMat, this.MAX_NECTAR);
    this.nectarInst.setColorAt(0, initColor);
    this.nectarInst.frustumCulled = false;
    this.nectarInst.count = 0;
    this.scene.add(this.nectarInst);

    // 2. ALL ghost-mode translucent worm segments in 1 draw call
    this.MAX_GHOST_SEGMENTS = 600;
    const ghostSegMat = new THREE.MeshStandardMaterial({
      color: '#b8f2ff',
      emissive: '#00b4d8',
      emissiveIntensity: 0.45,
      roughness: 0.12,
      transparent: true,
      opacity: 0.45
    });
    this.ghostSegInst = new THREE.InstancedMesh(this.geo.segSphere, ghostSegMat, this.MAX_GHOST_SEGMENTS);
    this.ghostSegInst.frustumCulled = false;
    this.ghostSegInst.count = 0;
    this.scene.add(this.ghostSegInst);

    // 3. ALL dragon/magma dorsal spikes in 1 draw call!
    this.MAX_SPIKES = 600;
    const spikeMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.22,
      metalness: 0.55
    });
    this.spikeInst = new THREE.InstancedMesh(this.geo.dorsalSpike, spikeMat, this.MAX_SPIKES);
    this.spikeInst.setColorAt(0, initColor);
    this.spikeInst.frustumCulled = false;
    this.spikeInst.count = 0;
    this.scene.add(this.spikeInst);

    // 4. ALL 3D particles in 1 draw call!
    this.MAX_PARTICLES = 360;
    const ptMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.particleInst = new THREE.InstancedMesh(this.geo.particle, ptMat, this.MAX_PARTICLES);
    this.particleInst.setColorAt(0, initColor);
    this.particleInst.frustumCulled = false;
    this.particleInst.count = 0;
    this.scene.add(this.particleInst);
  }

  triggerEatPulse(wormId, now) {
    this.eatPulses.set(wormId, now);
  }

  addShake(amount = 8) {
    this.shakeIntensity = Math.min(22, Math.max(this.shakeIntensity, amount));
  }

  getGlossMaterial(color) {
    let m = this.matCache.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.14 });
      this.matCache.set(color, m);
    }
    return m;
  }

  setTheme(themeId) {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    localStorage.setItem('wormate_theme', themeId);
    this.builtTheme = null;
  }

  getThemeConfig(themeId) {
    if (themeId === 'neon') {
      return {
        sky: '#0a0d20',
        outer: '#24071a',
        bg: '#0f132e',
        hexA: '#14193a',
        hexB: '#1b224d',
        hexStroke: 'rgba(0, 245, 212, 0.36)',
        beacons: ['#00f5d4', '#ff006e', '#8338ec', '#3a86ff', '#ffbe0b'],
        moteColor: '#00f5d4',
        sunIntensity: 0.72
      };
    }
    if (themeId === 'ice') {
      return {
        sky: '#d4effc',
        outer: '#94bfd8',
        bg: '#e2f6ff',
        hexA: '#d6effc',
        hexB: '#effaff',
        hexStroke: 'rgba(72, 169, 224, 0.34)',
        beacons: ['#00b4d8', '#90e0ef', '#ffffff', '#48cae4', '#3a86ff'],
        moteColor: '#ffffff',
        sunIntensity: 1.05
      };
    }
    return {
      sky: '#362315',
      outer: '#26140c',
      bg: '#523722',
      hexA: '#4a311e',
      hexB: '#63432b',
      hexStroke: 'rgba(28, 15, 6, 0.58)',
      beacons: ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'],
      moteColor: '#ffe066',
      sunIntensity: 0.9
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

  createAmbientMotes(color) {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4600;
      positions[i * 3 + 1] = 25 + Math.random() * 240;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4600;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size: 10,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true
    });
    return new THREE.Points(geo, mat);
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

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const cx = Math.cos(a) * 11;
      const cz = Math.sin(a) * 11;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 14, 8), this.commonMat.whiteGloss);
      candle.position.set(cx, 47, cz);
      g.add(candle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 8), this.commonMat.flameMat);
      flame.position.set(cx, 57, cz);
      g.add(flame);
    }

    // Tall golden sky beacon beam so players can spot the Golden Cake!
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(18, 42, 420, 16, 1, true), this.commonMat.cakeBeam);
    beam.position.y = 210;
    g.add(beam);

    const halo = new THREE.Mesh(new THREE.RingGeometry(48, 68, 28), this.commonMat.lootGlow);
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
      if (this.ambientPoints) this.scene.remove(this.ambientPoints);
      this.builtTheme = this.themeId;

      const cfg = this.getThemeConfig(this.themeId);
      this.scene.background = new THREE.Color(cfg.sky);
      this.scene.fog = new THREE.Fog(cfg.sky, 1700, 3600);
      this.sun.intensity = cfg.sunIntensity;

      this.arenaGroup = new THREE.Group();

      const outerGeo = new THREE.PlaneGeometry(this.BASE_RADIUS * 4.5, this.BASE_RADIUS * 4.5);
      const outerMat = new THREE.MeshStandardMaterial({ color: cfg.outer, roughness: 0.92 });
      const outerMesh = new THREE.Mesh(outerGeo, outerMat);
      outerMesh.rotation.x = -Math.PI / 2;
      outerMesh.position.y = -3;
      this.arenaGroup.add(outerMesh);

      this.scalableArena = new THREE.Group();

      const floorGeo = new THREE.CircleGeometry(this.BASE_RADIUS, 96);
      const floorMat = new THREE.MeshStandardMaterial({
        map: this.buildHexTexture(cfg),
        roughness: this.themeId === 'ice' ? 0.28 : 0.78,
        metalness: this.themeId === 'ice' ? 0.18 : 0.04
      });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.receiveShadow = true;
      this.scalableArena.add(floorMesh);

      // Center decorative glowing ring landmark
      const centerRing = new THREE.Mesh(
        new THREE.RingGeometry(110, 128, 40),
        new THREE.MeshBasicMaterial({
          color: this.themeId === 'neon' ? '#00f5d4' : '#ffffff',
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide
        })
      );
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.y = 1;
      this.scalableArena.add(centerRing);

      this.borderTex = this.buildStripedBorderTexture();
      const wallGeo = new THREE.TorusGeometry(this.BASE_RADIUS, 18, 14, 110);
      const wallMat = new THREE.MeshStandardMaterial({
        map: this.borderTex,
        emissive: this.themeId === 'neon' ? '#ff0055' : '#000000',
        emissiveIntensity: this.themeId === 'neon' ? 0.5 : 0,
        roughness: 0.3,
        metalness: 0.1
      });
      const wallMesh = new THREE.Mesh(wallGeo, wallMat);
      wallMesh.rotation.x = Math.PI / 2;
      wallMesh.position.y = 14;
      this.scalableArena.add(wallMesh);

      const beaconCount = 24;
      for (let i = 0; i < beaconCount; i++) {
        const a = (i / beaconCount) * Math.PI * 2;
        const bx = Math.cos(a) * (this.BASE_RADIUS + 46);
        const bz = Math.sin(a) * (this.BASE_RADIUS + 46);
        const pillar = new THREE.Mesh(this.geo.rimPillar, this.commonMat.whiteGloss);
        pillar.position.set(bx, 45, bz);
        this.scalableArena.add(pillar);

        const orbColor = cfg.beacons[i % cfg.beacons.length];
        const orbMat = new THREE.MeshStandardMaterial({
          color: orbColor,
          emissive: orbColor,
          emissiveIntensity: this.themeId === 'neon' ? 0.95 : 0.45,
          roughness: 0.16
        });
        const orb = new THREE.Mesh(this.geo.rimOrb, orbMat);
        orb.position.set(bx, 102, bz);
        this.scalableArena.add(orb);
      }

      this.arenaGroup.add(this.scalableArena);
      this.scene.add(this.arenaGroup);

      this.ambientPoints = this.createAmbientMotes(cfg.moteColor);
      this.scene.add(this.ambientPoints);

      if (!this.goldenCakeMesh) {
        this.goldenCakeMesh = this.createGoldenCakeMesh();
      }
    }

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
      for (const [cx, cz] of [[-0.4, -0.3], [0.4, -0.25], [0, 0.42]]) {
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
      g.add(head);
      g.rotation.z = 0.25;
    } else if (type === 'cupcake') {
      const cup = new THREE.Mesh(this.geo.cupcakeBase, this.commonMat.cupWrapper);
      cup.scale.setScalar(radius);
      g.add(cup);
      const frost = new THREE.Mesh(this.geo.cupcakeTop, colMat);
      frost.scale.set(radius, radius * 0.72, radius);
      frost.position.y = radius * 0.45;
      g.add(frost);
      const cherry = new THREE.Mesh(this.geo.cherry, this.commonMat.cherry);
      cherry.scale.setScalar(radius);
      cherry.position.y = radius * 1.15;
      g.add(cherry);
    } else if (type === 'donut') {
      const dough = new THREE.Mesh(this.geo.donutDough, this.commonMat.dough);
      dough.scale.setScalar(radius);
      dough.rotation.x = Math.PI / 2;
      g.add(dough);
      const icing = new THREE.Mesh(this.geo.donutIcing, colMat);
      icing.scale.setScalar(radius);
      icing.rotation.x = Math.PI / 2;
      icing.position.y = radius * 0.14;
      g.add(icing);
      const spColors = ['#ffffff', '#ffbe0b', '#06d6a0', '#ff006e'];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const sp = new THREE.Mesh(this.geo.sprinkle, this.getGlossMaterial(spColors[i]));
        sp.scale.setScalar(radius);
        sp.position.set(Math.cos(a) * radius * 0.68, radius * 0.46, Math.sin(a) * radius * 0.68);
        sp.rotation.y = a + 0.6;
        g.add(sp);
      }
    } else if (type === 'cake') {
      const body = new THREE.Mesh(this.geo.cakeBody, this.commonMat.cakeSponge);
      body.scale.setScalar(radius);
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

    g.userData = { radius, id: f[0] };
    return g;
  }

  createPowerupMesh(p) {
    const [, , , type] = p;
    const meta = window.GameRenderer.EFFECT_META[type] || window.GameRenderer.EFFECT_META.magnet;
    const g = new THREE.Group();

    const liqMat = new THREE.MeshStandardMaterial({
      color: meta.color,
      emissive: meta.color,
      emissiveIntensity: 0.5,
      roughness: 0.18
    });
    g.add(new THREE.Mesh(this.geo.potionLiquid, liqMat));

    const glass = new THREE.Mesh(this.geo.potionBody, this.commonMat.glass);
    glass.castShadow = true;
    g.add(glass);

    const neck = new THREE.Mesh(this.geo.potionNeck, this.commonMat.glass);
    neck.position.y = 20;
    g.add(neck);

    const cork = new THREE.Mesh(this.geo.potionCork, this.commonMat.cork);
    cork.position.y = 27;
    g.add(cork);

    const ring = new THREE.Mesh(
      this.geo.potionRing,
      new THREE.MeshBasicMaterial({ color: meta.color, transparent: true, opacity: 0.68 })
    );
    ring.rotation.x = Math.PI / 2.6;
    g.add(ring);

    g.userData = { ring, id: p[0] };
    return g;
  }

  createCreatureMesh(c) {
    const [, , , , kind, color] = c;
    const g = new THREE.Group();
    const colMat = this.getGlossMaterial(color);

    if (kind === 'dragonfly') {
      const body = new THREE.Mesh(this.geo.flyBody, colMat);
      body.rotation.z = Math.PI / 2;
      body.castShadow = true;
      g.add(body);

      const wings = [];
      for (const side of [-1, 1]) {
        const w1 = new THREE.Mesh(this.geo.flyWing, this.commonMat.flyWingMat);
        w1.position.set(2, 3, side * 12);
        w1.rotation.x = Math.PI / 2;
        g.add(w1);
        wings.push({ mesh: w1, side });

        const w2 = new THREE.Mesh(this.geo.flyWing, this.commonMat.flyWingMat);
        w2.scale.set(0.8, 0.8, 0.8);
        w2.position.set(-5, 2, side * 10);
        w2.rotation.x = Math.PI / 2;
        g.add(w2);
        wings.push({ mesh: w2, side });
      }
      g.userData = { kind, wings, id: c[0] };
    } else {
      // Cute glossy 3D Beetle / Ladybug
      const shell = new THREE.Mesh(this.geo.beetleShell, colMat);
      shell.scale.set(1.18, 0.72, 0.92);
      shell.castShadow = true;
      g.add(shell);

      const head = new THREE.Mesh(this.geo.beetleHead, this.commonMat.pupil);
      head.position.set(14, -1, 0);
      g.add(head);

      // Cute spots on shell
      for (const [sx, sz] of [[3, 5], [3, -5], [-5, 4], [-5, -4]]) {
        const dot = new THREE.Mesh(this.geo.pupilSphere, this.commonMat.pupil);
        dot.scale.setScalar(2.6);
        dot.position.set(sx, 8.8, sz);
        g.add(dot);
      }
      g.userData = { kind, id: c[0] };
    }
    return g;
  }

  createChestMesh() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(this.geo.chestBase, this.commonMat.chestWood);
    base.position.y = 10;
    base.castShadow = true;
    g.add(base);

    const lid = new THREE.Mesh(this.geo.chestLid, this.commonMat.chestWood);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 20;
    lid.castShadow = true;
    g.add(lid);

    // Golden trim bands
    for (const bx of [-12, 12]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(3.5, 22, 27.5), this.commonMat.gold);
      band.position.set(bx, 11, 0);
      g.add(band);
    }
    const lock = new THREE.Mesh(this.geo.chestLock, this.commonMat.gold);
    lock.position.set(0, 17, 14);
    g.add(lock);

    const halo = new THREE.Mesh(new THREE.RingGeometry(24, 34, 24), this.commonMat.lootGlow);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 1.5;
    g.add(halo);
    return g;
  }

  createCrownMesh() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(this.geo.crownBase, this.commonMat.gold));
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
      flower.add(new THREE.Mesh(this.geo.starGem, this.commonMat.gold));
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

  createWormHeadObject(worm) {
    const group = new THREE.Group();
    const skin = window.getSkinById(worm.skin);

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

    const smile = new THREE.Mesh(this.geo.smile, this.commonMat.eyebrow);
    smile.position.set(0.86, -0.14, 0);
    smile.rotation.y = Math.PI / 2;
    smile.rotation.z = Math.PI;
    headExtras.add(smile);

    // Animated forked 3D snake tongue!
    const tongue = new THREE.Group();
    const stem = new THREE.Mesh(this.geo.tongueStem, this.commonMat.tongue);
    stem.position.x = 0.32;
    tongue.add(stem);
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(this.geo.tongueTip, this.commonMat.tongue);
      tip.position.set(0.72, 0, side * 0.11);
      tip.rotation.y = side * 0.45;
      tongue.add(tip);
    }
    tongue.position.set(0.85, -0.18, 0);
    headExtras.add(tongue);

    // Translucent 3D Bubble Shield around head
    const shieldBubble = new THREE.Mesh(this.geo.shieldBubble, this.commonMat.shieldBubble);
    shieldBubble.visible = false;
    headExtras.add(shieldBubble);

    const { acc, animParts } = this.buildSkinAccessory(skin);
    headExtras.add(acc);
    group.add(headExtras);

    const boostFlame = new THREE.Mesh(this.geo.boostFlame, this.commonMat.boostTailMat);
    boostFlame.visible = false;
    group.add(boostFlame);

    const crown = this.createCrownMesh();
    crown.visible = false;
    group.add(crown);

    const magnetRing = new THREE.Mesh(this.geo.magnetRing, this.commonMat.magnetRing);
    magnetRing.rotation.x = Math.PI / 2;
    magnetRing.visible = false;
    group.add(magnetRing);

    const freezeRing = new THREE.Mesh(this.geo.magnetRing, this.commonMat.freezeRing);
    freezeRing.rotation.x = Math.PI / 2;
    freezeRing.visible = false;
    group.add(freezeRing);

    this.scene.add(group);
    return { group, headExtras, eyes, brows, tongue, shieldBubble, animParts, boostFlame, crown, magnetRing, freezeRing };
  }

  spawnParticles(x, y, color, count = 6, speedMax = 140) {
    const colors = ['#ff4d6d', '#ffbe0b', '#2ec4b6', '#8338ec', '#3a86ff', '#ff9f1c'];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * speedMax;
      this.particles.push({
        x, y: 12 + Math.random() * 12, z: y,
        vx: Math.cos(a) * spd,
        vy: 90 + Math.random() * 135,
        vz: Math.sin(a) * spd,
        r: 3 + Math.random() * 4.5,
        color: color || colors[Math.floor(Math.random() * colors.length)],
        life: 0.46 + Math.random() * 0.25,
        maxLife: 0.71
      });
    }
  }

  spawnShockwave(x, y) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffbe0b',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(this.geo.shockwave, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 5, y);
    mesh.scale.setScalar(16);
    this.scene.add(mesh);
    this.shockwaveMeshes.push({ mesh, mat, life: 0.48, maxLife: 0.48, maxR: 145 });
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

    if (this.borderTex) this.borderTex.offset.x = (now * 0.00018) % 1;
    if (this.ambientPoints) {
      this.ambientPoints.rotation.y = now * 0.00003;
      this.ambientPoints.position.y = Math.sin(now * 0.0008) * 14;
    }

    // Dynamic camera look-ahead & Boost FOV kick!
    let targetFov = this.baseFov;
    let targetLeadX = 0;
    let targetLeadZ = 0;
    if (state && myWormId) {
      const meW = state.worms.find(w => w.id === myWormId);
      if (meW) {
        if (meW.boosting || meW.speed) targetFov = 48.5;
        targetLeadX = Math.cos(meW.angle) * (meW.boosting ? 75 : 42);
        targetLeadZ = Math.sin(meW.angle) * (meW.boosting ? 75 : 42);
      }
    }
    this.leadX += (targetLeadX - this.leadX) * Math.min(1, dt * 4);
    this.leadZ += (targetLeadZ - this.leadZ) * Math.min(1, dt * 4);

    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * 6);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Camera micro-shake decay
    let shakeX = 0, shakeZ = 0;
    if (this.shakeIntensity > 0.1) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.06, dt);
    } else {
      this.shakeIntensity = 0;
    }

    const focusX = camX + this.leadX;
    const focusZ = camY + this.leadZ;
    const camHeight = 760 / camZoom;
    const camTiltZ = camHeight * 0.34;
    this.camera.position.set(focusX + shakeX, camHeight, focusZ + camTiltZ + shakeZ);
    this.camera.lookAt(focusX, 0, focusZ);

    this.sun.position.set(focusX + 340, 700, focusZ + 260);
    this.sun.target.position.set(focusX, 0, focusZ);

    const octx = this.octx;
    octx.clearRect(0, 0, this.width, this.height);

    if (state) {
      const dummy = this._dummy;
      const col = this._color;

      // 1. Sync Foods (batch jelly & candy nectar orbs into 1 InstancedMesh draw call!)
      const activeFoodIds = new Set();
      let nectarIdx = 0;
      for (const f of state.foods) {
        const id = f[0];
        const type = f[3];
        const bob = Math.sin(now * 0.0042 + (id % 31)) * 2.4;

        if ((type === 'jelly' || type === 'candy') && f[6] === 0 && nectarIdx < this.MAX_NECTAR) {
          const r = f[4] * (type === 'candy' ? 1.15 : 1.05);
          dummy.position.set(f[1], r * 0.85 + 4 + bob, f[2]);
          dummy.rotation.set(0, now * 0.001 + id, 0);
          dummy.scale.set(r, r * 0.85, r);
          dummy.updateMatrix();
          this.nectarInst.setMatrixAt(nectarIdx, dummy.matrix);
          col.set(f[5]);
          this.nectarInst.setColorAt(nectarIdx, col);
          nectarIdx++;
          continue;
        }

        activeFoodIds.add(id);
        let mesh = this.foodMeshes.get(id);
        if (!mesh) {
          mesh = this.createSweetMesh(f);
          this.scene.add(mesh);
          this.foodMeshes.set(id, mesh);
        }
        mesh.position.set(f[1], mesh.userData.radius * 0.8 + 3 + bob, f[2]);
        mesh.rotation.y = now * 0.0012 + (id % 10);
      }
      this.nectarInst.count = nectarIdx;
      this.nectarInst.instanceMatrix.needsUpdate = true;
      if (this.nectarInst.instanceColor) this.nectarInst.instanceColor.needsUpdate = true;

      for (const [id, mesh] of this.foodMeshes) {
        if (!activeFoodIds.has(id)) {
          this.scene.remove(mesh);
          this.foodMeshes.delete(id);
        }
      }

      // 1b. Sync Living 3D Beetles & Flying Dragonflies
      const activeCreatureIds = new Set();
      if (state.creatures) {
        for (const c of state.creatures) {
          const id = c[0];
          activeCreatureIds.add(id);
          let mesh = this.creatureMeshes.get(id);
          if (!mesh) {
            mesh = this.createCreatureMesh(c);
            this.scene.add(mesh);
            this.creatureMeshes.set(id, mesh);
          }
          const isFly = c[4] === 'dragonfly';
          const yPos = isFly ? (36 + Math.sin(now * 0.012 + id) * 7) : (10 + Math.abs(Math.sin(now * 0.015 + id)) * 2.5);
          mesh.position.set(c[1], yPos, c[2]);
          mesh.rotation.y = -c[3];
          if (mesh.userData.wings) {
            const flap = Math.sin(now * 0.08 + id) * 0.65;
            for (const wg of mesh.userData.wings) wg.mesh.rotation.x = Math.PI / 2 + wg.side * flap;
          }
        }
      }
      for (const [id, mesh] of this.creatureMeshes) {
        if (!activeCreatureIds.has(id)) {
          this.scene.remove(mesh);
          this.creatureMeshes.delete(id);
        }
      }

      // 1c. Sync Glowing 3D Treasure Chests
      const activeChestIds = new Set();
      if (state.chests) {
        for (const ch of state.chests) {
          const id = ch[0];
          activeChestIds.add(id);
          let mesh = this.chestMeshes.get(id);
          if (!mesh) {
            mesh = this.createChestMesh();
            this.scene.add(mesh);
            this.chestMeshes.set(id, mesh);
          }
          mesh.position.set(ch[1], 1 + Math.sin(now * 0.004 + id) * 2, ch[2]);
          mesh.rotation.y = now * 0.0009 + id;
        }
      }
      for (const [id, mesh] of this.chestMeshes) {
        if (!activeChestIds.has(id)) {
          this.scene.remove(mesh);
          this.chestMeshes.delete(id);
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
        if (mesh.userData.ring) mesh.userData.ring.rotation.z = now * 0.003;
      }
      for (const [id, mesh] of this.powerupMeshes) {
        if (!activePowerIds.has(id)) {
          this.scene.remove(mesh);
          this.powerupMeshes.delete(id);
        }
      }

      // 2b. Golden Cake Boss
      if (this.goldenCakeMesh) {
        if (state.goldenCake) {
          this.goldenCakeMesh.visible = true;
          this.goldenCakeMesh.position.set(state.goldenCake.x, 4 + Math.sin(now * 0.004) * 5, state.goldenCake.y);
          this.goldenCakeMesh.rotation.y = now * 0.0014;
        } else {
          this.goldenCakeMesh.visible = false;
        }
      }

      // 3. Batch ALL worm body segments into InstancedMesh (1 draw call for all solid worms!)
      const activeWormIds = new Set();
      const labels = [];
      let solidIdx = 0;
      let ghostIdx = 0;
      let spikeIdx = 0;

      for (const w of state.worms) {
        activeWormIds.add(w.id);
        let headObj = this.wormHeads.get(w.id);
        if (!headObj) {
          headObj = this.createWormHeadObject(w);
          this.wormHeads.set(w.id, headObj);
        }

        const segs = w.segs;
        const count = segs.length / 2;
        if (count < 1) continue;

        const prevWorm = prevMap.get(w.id);
        const prevSegs = prevWorm ? prevWorm.segs : null;
        const prevCount = prevSegs ? prevSegs.length / 2 : 0;
        const skin = window.getSkinById(w.skin);
        const radius = w.radius;
        const hasSpikes = skin.accessory === 'dragon' || skin.accessory === 'magma';

        const headX = (prevSegs && prevCount > 0) ? window.GameRenderer.lerp(prevSegs[0], segs[0], interpT) : segs[0];
        const headZ = (prevSegs && prevCount > 0) ? window.GameRenderer.lerp(prevSegs[1], segs[1], interpT) : segs[1];

        let angle = w.angle;
        if (prevWorm) {
          let diff = w.angle - prevWorm.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          angle = prevWorm.angle + diff * interpT;
        }

        const invulnPulse = w.invuln ? (0.75 + Math.sin(now * 0.025) * 0.25) : 1;
        const eatElapsed = this.eatPulses.has(w.id) ? (now - this.eatPulses.get(w.id)) / 1000 : 99;

        let tailX = headX, tailZ = headZ, prevTailX = headX, prevTailZ = headZ;

        for (let i = 0; i < count; i++) {
          const cx = segs[i * 2];
          const cz = segs[i * 2 + 1];
          const x = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2], cx, interpT) : cx;
          const z = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2 + 1], cz, interpT) : cz;

          const tailFactor = i > count - 7 ? (0.46 + (count - i) * 0.078) : (i === 0 ? 1.08 : 1);
          let gulpBoost = 1;
          if (eatElapsed < 0.45 && i < 10) {
            const dist = Math.abs(i - eatElapsed * 22);
            if (dist < 2.2) gulpBoost = 1 + (1 - dist / 2.2) * 0.22;
          }

          const r = radius * tailFactor * invulnPulse * gulpBoost;
          const waveY = Math.sin(now * 0.008 - i * 0.42) * (w.boosting ? 2.4 : 1.0);
          const posY = r * 0.92 + waveY;

          dummy.position.set(x, posY, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(r, r * 0.94, r);
          dummy.updateMatrix();

          if (w.ghost) {
            if (ghostIdx < this.MAX_GHOST_SEGMENTS) {
              this.ghostSegInst.setMatrixAt(ghostIdx++, dummy.matrix);
            }
          } else if (solidIdx < this.MAX_SEGMENTS) {
            this.solidSegInst.setMatrixAt(solidIdx, dummy.matrix);
            col.set(skin.colorAt(i));
            this.solidSegInst.setColorAt(solidIdx, col);
            solidIdx++;
          }

          if (hasSpikes && i > 0 && i % 4 === 0 && spikeIdx < this.MAX_SPIKES) {
            dummy.position.set(x, posY + r * 0.9, z);
            dummy.scale.setScalar(r);
            dummy.updateMatrix();
            this.spikeInst.setMatrixAt(spikeIdx, dummy.matrix);
            col.set(skin.accessory === 'dragon' ? '#ffbe0b' : '#ff5400');
            this.spikeInst.setColorAt(spikeIdx, col);
            spikeIdx++;
          }

          if (i === count - 2) { prevTailX = x; prevTailZ = z; }
          if (i === count - 1) { tailX = x; tailZ = z; }
        }

        // Update 3D head accessories
        headObj.headExtras.position.set(headX, radius * 0.95, headZ);
        headObj.headExtras.rotation.y = -angle;
        headObj.headExtras.scale.setScalar(radius);

        const blinkCycle = (now + w.id * 973) % 4200;
        const isBlinking = blinkCycle > 4060 && !w.boosting;
        const eyeScale = w.boosting ? 0.43 : 0.36;
        for (const e of headObj.eyes) {
          e.group.position.set(0.48, 0.44, e.side * 0.46);
          e.group.scale.set(eyeScale, isBlinking ? 0.06 : eyeScale, eyeScale);
        }
        for (const b of headObj.brows) {
          b.mesh.rotation.x = w.boosting ? -b.side * 0.38 : b.side * 0.08;
          b.mesh.position.y = w.boosting ? 0.80 : 0.86;
        }
        // Periodic flicking forked snake tongue!
        const tongueCycle = (now + w.id * 617) % 2800;
        const tongueOut = (tongueCycle < 360) || w.boosting;
        headObj.tongue.visible = tongueOut;
        if (tongueOut) {
          const flick = Math.sin(now * 0.05) * 0.16;
          headObj.tongue.scale.x = w.boosting ? 1.15 : Math.sin((tongueCycle / 360) * Math.PI);
          headObj.tongue.rotation.y = flick;
        }

        // Translucent 3D Bubble Shield around head
        headObj.shieldBubble.visible = Boolean(w.shield);
        if (w.shield) {
          const sPulse = 1 + Math.sin(now * 0.01) * 0.06;
          headObj.shieldBubble.scale.setScalar(sPulse);
        }
        if (headObj.animParts.wings) {
          const flap = Math.sin(now * (w.boosting ? 0.06 : 0.03)) * 0.55;
          for (const wg of headObj.animParts.wings) wg.mesh.rotation.x = wg.side * (0.35 + flap);
        }
        if (headObj.animParts.spin) headObj.animParts.spin.rotation.y = now * 0.003;

        // 3D Boost tail flame + sparkle trail
        headObj.boostFlame.visible = Boolean(w.boosting || w.speed);
        if (headObj.boostFlame.visible && count >= 2) {
          const tailAngle = Math.atan2(tailZ - prevTailZ, tailX - prevTailX);
          headObj.boostFlame.material = w.speed ? this.commonMat.speedTailMat : this.commonMat.boostTailMat;
          const flicker = 0.85 + Math.sin(now * 0.045) * 0.25;
          headObj.boostFlame.position.set(
            tailX + Math.cos(tailAngle) * radius * 0.85,
            radius * 0.65,
            tailZ + Math.sin(tailAngle) * radius * 0.85
          );
          headObj.boostFlame.rotation.set(0, -tailAngle, -Math.PI / 2);
          headObj.boostFlame.scale.set(radius * 0.7, radius * 0.9 * flicker, radius * 0.7);

          if (Math.random() < (w.id === myWormId ? 0.45 : 0.2)) {
            this.spawnParticles(tailX, tailZ, w.speed ? '#3a86ff' : '#ffbe0b', 1, 65);
          }
        }

        headObj.crown.visible = Boolean(w.leader);
        if (w.leader) {
          const crownScale = Math.max(0.85, radius / 16);
          headObj.crown.scale.setScalar(crownScale);
          headObj.crown.position.set(headX, radius * 2.55 + Math.sin(now * 0.006) * 4, headZ);
          headObj.crown.rotation.y = now * 0.0022;
        }

        headObj.magnetRing.visible = Boolean(w.magnet);
        if (w.magnet) {
          const mR = (185 + radius * 2.5) * (1 + Math.sin(now * 0.01) * 0.06);
          headObj.magnetRing.position.set(headX, 6, headZ);
          headObj.magnetRing.scale.setScalar(mR);
          headObj.magnetRing.rotation.z = now * 0.003;
        }

        headObj.freezeRing.visible = Boolean(w.freeze);
        if (w.freeze) {
          const fR = 360 * (0.94 + Math.sin(now * 0.009) * 0.06);
          headObj.freezeRing.position.set(headX, 5, headZ);
          headObj.freezeRing.scale.setScalar(fR);
          headObj.freezeRing.rotation.z = -now * 0.0025;
        }

        labels.push({
          name: w.name,
          isMe: w.id === myWormId,
          emote: w.emote,
          x: headX,
          y: radius * 2.0,
          z: headZ
        });
      }

      // Commit InstancedMesh buffers
      this.solidSegInst.count = solidIdx;
      this.solidSegInst.instanceMatrix.needsUpdate = true;
      if (this.solidSegInst.instanceColor) this.solidSegInst.instanceColor.needsUpdate = true;

      this.ghostSegInst.count = ghostIdx;
      this.ghostSegInst.instanceMatrix.needsUpdate = true;

      this.spikeInst.count = spikeIdx;
      this.spikeInst.instanceMatrix.needsUpdate = true;
      if (this.spikeInst.instanceColor) this.spikeInst.instanceColor.needsUpdate = true;

      for (const [id, headObj] of this.wormHeads) {
        if (!activeWormIds.has(id)) {
          this.scene.remove(headObj.group);
          this.wormHeads.delete(id);
        }
      }

      // 4. Batch ALL 3D particles in 1 draw call
      let ptIdx = 0;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y = Math.max(2, pt.y + pt.vy * dt);
        pt.z += pt.vz * dt;
        pt.vy -= 360 * dt;
        pt.vx *= 0.94;
        pt.vz *= 0.94;

        if (ptIdx < this.MAX_PARTICLES) {
          const s = pt.r * Math.max(0.05, pt.life / pt.maxLife);
          dummy.position.set(pt.x, pt.y, pt.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          this.particleInst.setMatrixAt(ptIdx, dummy.matrix);
          col.set(pt.color);
          this.particleInst.setColorAt(ptIdx, col);
          ptIdx++;
        }
      }
      this.particleInst.count = ptIdx;
      this.particleInst.instanceMatrix.needsUpdate = true;
      if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;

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
        sw.mat.opacity = (1 - progress) * 0.78;
      }

      // Render WebGL scene
      this.renderer.render(this.scene, this.camera);

      // 6. Crisp 2D projected overlay (name tags, emotes, Golden Cake callout, floating scores)
      octx.textAlign = 'center';
      octx.lineWidth = 4;
      octx.strokeStyle = this.themeId === 'neon' ? 'rgba(10, 14, 34, 0.88)' : 'rgba(255, 255, 255, 0.92)';
      for (const lb of labels) {
        const scr = this.projectToScreen(lb.x, lb.y + 18, lb.z);
        if (!scr.visible) continue;
        octx.font = '800 13px Nunito, sans-serif';
        octx.strokeText(lb.name, scr.x, scr.y - 8);
        octx.fillStyle = lb.isMe ? '#22d165' : (this.themeId === 'neon' ? '#ffffff' : '#293b25');
        octx.fillText(lb.name, scr.x, scr.y - 8);

        if (lb.emote) {
          octx.font = '26px sans-serif';
          octx.fillText(lb.emote, scr.x, scr.y - 32);
        }
      }

      if (state.goldenCake) {
        const scr = this.projectToScreen(state.goldenCake.x, 82, state.goldenCake.y);
        if (scr.visible) {
          octx.font = '700 16px Fredoka, sans-serif';
          octx.strokeText('🎂 +150', scr.x, scr.y);
          octx.fillStyle = '#ffbe0b';
          octx.fillText('🎂 +150', scr.x, scr.y);
        }
      }

      octx.font = '700 14px Fredoka, sans-serif';
      for (const p of state.powerups) {
        const scr = this.projectToScreen(p[1], 56, p[2]);
        if (!scr.visible) continue;
        const icon = p[3] === 'magnet' ? '🧲' : p[3] === 'x2' ? '⭐x2' : p[3] === 'speed' ? '⚡' : p[3] === 'radar' ? '🔭' : p[3] === 'ghost' ? '👻' : p[3] === 'freeze' ? '❄️' : '🛡️';
        octx.strokeText(icon, scr.x, scr.y);
        octx.fillStyle = '#ffffff';
        octx.fillText(icon, scr.x, scr.y);
      }

      if (state.chests) {
        octx.font = '700 13px Fredoka, sans-serif';
        for (const ch of state.chests) {
          const scr = this.projectToScreen(ch[1], 44, ch[2]);
          if (!scr.visible) continue;
          octx.strokeText('🧰 +30🪙', scr.x, scr.y);
          octx.fillStyle = '#ffbe0b';
          octx.fillText('🧰 +30🪙', scr.x, scr.y);
        }
      }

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
        octx.strokeStyle = this.themeId === 'neon' ? '#0b0f26' : '#ffffff';
        octx.strokeText(ft.text, scr.x, scr.y);
        octx.fillStyle = ft.color;
        octx.fillText(ft.text, scr.x, scr.y);
      }
      octx.globalAlpha = 1;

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
