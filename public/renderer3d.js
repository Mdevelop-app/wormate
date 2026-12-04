// Pro 3D WebGL Renderer powered by Three.js for Wormate.io
window.GameRenderer3D = class GameRenderer3D {
  constructor(canvas, overlayCanvas) {
    this.canvas = canvas;
    this.overlayCanvas = overlayCanvas;
    this.octx = overlayCanvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Three.js WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    // Scene & pastel sky fog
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
    this.builtWorldRadius = 0;

    // Active 3D object pools keyed by entity ID
    this.foodMeshes = new Map();
    this.powerupMeshes = new Map();
    this.wormObjects = new Map();
    this.particleMeshes = [];
    this.shockwaveMeshes = [];

    this._projVec = new THREE.Vector3();
    this.resize(this.width, this.height);
  }

  setupLights() {
    // Bright pastel sky + warm ground bounce light
    const hemi = new THREE.HemisphereLight('#ffffff', '#b7d89c', 0.88);
    hemi.position.set(0, 600, 0);
    this.scene.add(hemi);

    // Main warm sunlight casting soft 3D shadows (follows camera)
    this.sun = new THREE.DirectionalLight('#fff8eb', 0.95);
    this.sun.position.set(350, 720, 280);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width = 2048;
    this.sun.shadow.mapSize.height = 2048;
    this.sun.shadow.camera.near = 100;
    this.sun.shadow.camera.far = 1900;
    const d = 920;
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
      segSphere: new THREE.SphereGeometry(1, 18, 14),
      eyeSphere: new THREE.SphereGeometry(1, 14, 12),
      pupilSphere: new THREE.SphereGeometry(1, 10, 8),
      cheekSphere: new THREE.SphereGeometry(1, 10, 8),
      jelly: new THREE.SphereGeometry(1, 14, 12),
      candyCenter: new THREE.SphereGeometry(0.85, 14, 12),
      candyWing: new THREE.ConeGeometry(0.62, 0.95, 8),
      cookie: new THREE.CylinderGeometry(1, 1, 0.36, 16),
      chip: new THREE.SphereGeometry(0.19, 8, 6),
      lollipopStick: new THREE.CylinderGeometry(0.14, 0.14, 1.5, 8),
      lollipopHead: new THREE.CylinderGeometry(0.92, 0.92, 0.34, 18),
      cupcakeBase: new THREE.CylinderGeometry(0.76, 0.56, 0.85, 14),
      cupcakeTop: new THREE.SphereGeometry(0.76, 14, 12),
      cherry: new THREE.SphereGeometry(0.28, 10, 8),
      donutDough: new THREE.TorusGeometry(0.68, 0.36, 12, 22),
      donutIcing: new THREE.TorusGeometry(0.68, 0.32, 12, 22),
      sprinkle: new THREE.BoxGeometry(0.24, 0.1, 0.1),
      cakeBody: new THREE.CylinderGeometry(0.95, 0.95, 0.82, 16),
      cakeJam: new THREE.CylinderGeometry(0.97, 0.97, 0.16, 16),
      cakeTop: new THREE.CylinderGeometry(0.98, 0.98, 0.18, 16),
      lootHalo: new THREE.RingGeometry(1.15, 1.85, 20),
      potionBody: new THREE.SphereGeometry(18, 18, 14),
      potionLiquid: new THREE.SphereGeometry(14.5, 16, 12),
      potionNeck: new THREE.CylinderGeometry(6, 7.5, 10, 12),
      potionCork: new THREE.CylinderGeometry(5.2, 4.6, 6.5, 10),
      potionRing: new THREE.TorusGeometry(26, 2.2, 8, 28),
      magnetRing: new THREE.TorusGeometry(1, 0.025, 8, 36),
      crownBase: new THREE.CylinderGeometry(11, 9, 7, 6),
      crownSpike: new THREE.ConeGeometry(3.5, 8, 5),
      crownGem: new THREE.OctahedronGeometry(2.6, 0),
      particle: new THREE.SphereGeometry(1, 8, 6),
      shockwave: new THREE.RingGeometry(0.82, 1.0, 28)
    };

    this.matCache = new Map();
    this.commonMat = {
      whiteGloss: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.05 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#14181f', roughness: 0.1, metalness: 0.15 }),
      cheek: new THREE.MeshStandardMaterial({ color: '#ff6b9d', roughness: 0.4, transparent: true, opacity: 0.55 }),
      dough: new THREE.MeshStandardMaterial({ color: '#e6ae65', roughness: 0.65 }),
      cookieDough: new THREE.MeshStandardMaterial({ color: '#d89b52', roughness: 0.72 }),
      choco: new THREE.MeshStandardMaterial({ color: '#472713', roughness: 0.55 }),
      cupWrapper: new THREE.MeshStandardMaterial({ color: '#ffc300', roughness: 0.5 }),
      cherry: new THREE.MeshStandardMaterial({ color: '#ff1744', roughness: 0.15, metalness: 0.1 }),
      cakeSponge: new THREE.MeshStandardMaterial({ color: '#fff0c4', roughness: 0.68 }),
      cakeJam: new THREE.MeshStandardMaterial({ color: '#ff3b6b', roughness: 0.3 }),
      cork: new THREE.MeshStandardMaterial({ color: '#c68b59', roughness: 0.85 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.08,
        metalness: 0.05,
        transmission: 0.55,
        transparent: true,
        opacity: 0.52
      }),
      gold: new THREE.MeshStandardMaterial({ color: '#ffbe0b', roughness: 0.22, metalness: 0.78 }),
      ruby: new THREE.MeshStandardMaterial({ color: '#ff0054', roughness: 0.12, metalness: 0.25, emissive: '#550018' }),
      lootGlow: new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
      magnetRing: new THREE.MeshBasicMaterial({ color: '#ff4d6d', transparent: true, opacity: 0.55 }),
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

  buildHexTexture() {
    const r = 56;
    const w = r * 3;
    const h = Math.sqrt(3) * r;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    const p = c.getContext('2d');

    p.fillStyle = '#e6f3d4';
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
      p.strokeStyle = 'rgba(130, 175, 100, 0.28)';
      p.stroke();
    };

    drawHex(0, 0, '#e2f0cf');
    drawHex(w, 0, '#e2f0cf');
    drawHex(0, h, '#e2f0cf');
    drawHex(w, h, '#e2f0cf');
    drawHex(w / 2, h / 2, '#f0f8e4');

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

  ensureArena(worldRadius) {
    if (this.builtWorldRadius === worldRadius && this.arenaGroup) return;
    if (this.arenaGroup) this.scene.remove(this.arenaGroup);

    this.builtWorldRadius = worldRadius;
    this.arenaGroup = new THREE.Group();

    // Outer danger floor
    const outerGeo = new THREE.PlaneGeometry(worldRadius * 4.5, worldRadius * 4.5);
    const outerMat = new THREE.MeshStandardMaterial({ color: '#e6b8c2', roughness: 0.92 });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.rotation.x = -Math.PI / 2;
    outerMesh.position.y = -3;
    this.arenaGroup.add(outerMesh);

    // Main circular hex meadow floor
    const floorGeo = new THREE.CircleGeometry(worldRadius, 96);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.buildHexTexture(),
      roughness: 0.82,
      metalness: 0.02
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    this.arenaGroup.add(floorMesh);

    // 3D candy striped arena barrier torus
    this.borderTex = this.buildStripedBorderTexture();
    const wallGeo = new THREE.TorusGeometry(worldRadius, 18, 16, 120);
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.borderTex,
      roughness: 0.35,
      metalness: 0.08
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.rotation.x = Math.PI / 2;
    wallMesh.position.y = 14;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.arenaGroup.add(wallMesh);

    this.scene.add(this.arenaGroup);
  }

  createSweetMesh(f) {
    const [, , , type, radius, color, isLoot] = f;
    const g = new THREE.Group();
    const colMat = this.getGlossMaterial(color);

    if (type === 'jelly') {
      const m = new THREE.Mesh(this.geo.jelly, colMat);
      m.scale.set(radius * 1.15, radius * 0.72, radius * 0.85);
      m.castShadow = true;
      g.add(m);
    } else if (type === 'candy') {
      const center = new THREE.Mesh(this.geo.candyCenter, colMat);
      center.scale.setScalar(radius);
      center.castShadow = true;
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
      base.castShadow = true;
      g.add(base);
      const chips = [[-0.4, -0.3], [0.4, -0.25], [0, 0.42], [-0.35, 0.35], [0.42, 0.32]];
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

  createWormObject(worm) {
    const group = new THREE.Group();
    const segMeshes = [];

    // Sculpted 3D Head accessories (eyes + cheeks)
    const headExtras = new THREE.Group();
    const eyes = [];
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

      const cheek = new THREE.Mesh(this.geo.cheekSphere, this.commonMat.cheek);
      cheek.position.set(0.12, -0.05, side * 0.72);
      cheek.scale.setScalar(0.24);
      headExtras.add(cheek);
    }
    group.add(headExtras);

    // Crown (toggled visible only for #1 leader)
    const crown = this.createCrownMesh();
    crown.visible = false;
    group.add(crown);

    // Magnet 3D ring (toggled visible when magnet active)
    const magnetRing = new THREE.Mesh(this.geo.magnetRing, this.commonMat.magnetRing);
    magnetRing.rotation.x = Math.PI / 2;
    magnetRing.visible = false;
    group.add(magnetRing);

    this.scene.add(group);
    return { group, segMeshes, headExtras, eyes, crown, magnetRing, skinId: worm.skin };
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

    // Ensure enough segment meshes
    while (obj.segMeshes.length < count) {
      const idx = obj.segMeshes.length;
      const mat = this.getGlossMaterial(skin.colorAt(idx));
      const mesh = new THREE.Mesh(this.geo.segSphere, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      obj.group.add(mesh);
      obj.segMeshes.push(mesh);
    }
    while (obj.segMeshes.length > count) {
      const mesh = obj.segMeshes.pop();
      obj.group.remove(mesh);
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

    let tailX = headX;
    let tailZ = headZ;

    for (let i = 0; i < count; i++) {
      const cx = segs[i * 2];
      const cz = segs[i * 2 + 1];
      const x = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2], cx, interpT) : cx;
      const z = (prevSegs && i < prevCount) ? window.GameRenderer.lerp(prevSegs[i * 2 + 1], cz, interpT) : cz;

      const tailFactor = i > count - 6 ? (0.52 + (count - i) * 0.08) : 1;
      const r = radius * tailFactor * invulnPulse;
      // Subtle organic breathing wave along body
      const waveY = Math.sin(now * 0.008 - i * 0.45) * (worm.boosting ? 2.2 : 0.9);
      const mesh = obj.segMeshes[i];
      mesh.position.set(x, r * 0.92 + waveY, z);
      mesh.scale.set(r, r * 0.94, r);

      if (i === count - 1) {
        tailX = x;
        tailZ = z;
      }
    }

    // Position 3D eyes on head
    obj.headExtras.position.set(headX, radius * 0.95, headZ);
    obj.headExtras.rotation.y = -angle;
    obj.headExtras.scale.setScalar(radius);

    const blinkCycle = (now + worm.id * 973) % 4200;
    const isBlinking = blinkCycle > 4060 && !worm.boosting;
    const eyeScale = worm.boosting ? 0.42 : 0.36;

    for (const e of obj.eyes) {
      e.group.position.set(0.46, 0.44, e.side * 0.46);
      e.group.scale.set(eyeScale, isBlinking ? 0.06 : eyeScale, eyeScale);
    }

    // Leader crown
    obj.crown.visible = Boolean(worm.leader);
    if (worm.leader) {
      obj.crown.position.set(headX, radius * 2.15 + Math.sin(now * 0.006) * 4, headZ);
      obj.crown.rotation.y = now * 0.002;
    }

    // Magnet 3D aura
    obj.magnetRing.visible = Boolean(worm.magnet);
    if (worm.magnet) {
      const mR = (185 + radius * 2.5) * (1 + Math.sin(now * 0.01) * 0.06);
      obj.magnetRing.position.set(headX, 6, headZ);
      obj.magnetRing.scale.setScalar(mR);
      obj.magnetRing.rotation.z = now * 0.003;
    }

    return { headX, headY: radius * 1.9, headZ, tailX, tailZ };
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
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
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

      // Draw crisp 2D projected worm name tags on overlay
      octx.font = '800 13px Nunito, sans-serif';
      octx.textAlign = 'center';
      octx.lineWidth = 4;
      octx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      for (const lb of labels) {
        const scr = this.projectToScreen(lb.x, lb.y + 18, lb.z);
        if (!scr.visible) continue;
        octx.strokeText(lb.name, scr.x, scr.y - 8);
        octx.fillStyle = lb.isMe ? '#157a36' : '#293b25';
        octx.fillText(lb.name, scr.x, scr.y - 8);
      }

      // Draw projected power-up icons above floating flasks for instant clarity
      octx.font = '700 14px Fredoka, sans-serif';
      for (const p of state.powerups) {
        const scr = this.projectToScreen(p[1], 56, p[2]);
        if (!scr.visible) continue;
        const icon = p[3] === 'magnet' ? '🧲' : p[3] === 'x2' ? '⭐x2' : p[3] === 'speed' ? '⚡' : '🔭';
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
