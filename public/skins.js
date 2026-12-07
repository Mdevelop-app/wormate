// Realistic Scaled Snake Skins (Little Big Snake 2.5D painterly palettes + 3D traits)
window.WORM_SKINS = [
  {
    id: 'custom',
    label: '🎨 Mans Dizains',
    get accessory() {
      return (window.GameProgression && window.GameProgression.getProfile().customSkin.accessory) || 'dragon';
    },
    get aura() {
      return (window.GameProgression && window.GameProgression.getProfile().customSkin.aura) || '#ff007f';
    },
    roughness: 0.16,
    metalness: 0.35,
    scalePalette(i = 0) {
      const c = (window.GameProgression && window.GameProgression.getProfile().customSkin) || { edge: '#1a0b38', mid: '#7b2cbf', ridge: '#00f5d4', pattern: 'solid' };
      const pat = c.pattern || 'solid';
      if (pat === 'striped') {
        const alt = (i % 4) < 2;
        return { edge: c.edge, mid: alt ? c.mid : c.ridge, ridge: alt ? c.ridge : c.mid };
      }
      if (pat === 'rainbow') {
        const hue = (i * 22) % 360;
        return { edge: c.edge, mid: `hsl(${hue}, 82%, 48%)`, ridge: `hsl(${(hue + 40) % 360}, 95%, 72%)` };
      }
      if (pat === 'pulse') {
        const hot = i % 3 === 0;
        return { edge: c.edge, mid: hot ? c.aura : c.mid, ridge: hot ? '#ffffff' : c.ridge };
      }
      return { edge: c.edge, mid: c.mid, ridge: c.ridge };
    },
    colorAt(i) {
      const c = (window.GameProgression && window.GameProgression.getProfile().customSkin) || { mid: '#7b2cbf', ridge: '#00f5d4' };
      return i % 2 === 0 ? c.mid : c.ridge;
    },
    emissiveAt() { return '#000000'; }
  },
  // Iconic Little Big Snake Style Skins (with unique body & head details!)
  {
    id: 'frankenstein',
    label: '🧟 Frankenšteins',
    accessory: 'frankenstein',
    texStyle: 'frank',
    aura: '#84cc16',
    roughness: 0.3, metalness: 0.22,
    scalePalette(i) {
      const patch = i % 2 === 0;
      return {
        edge: '#1e4210',
        mid: patch ? '#65a30d' : '#4d7c0f',
        ridge: patch ? '#bef264' : '#a3e635'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#65a30d' : '#a3e635'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'berry_beast',
    label: '🍓 Ogu Briesmonis',
    accessory: 'berry_beast',
    texStyle: 'berry',
    aura: '#ff4d2e',
    roughness: 0.25, metalness: 0.08,
    scalePalette(i) {
      const bright = i % 2 === 0;
      return {
        edge: '#5c0c08',
        mid: bright ? '#d62828' : '#b81d18',
        ridge: bright ? '#ff9f1c' : '#ff6b35'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#d62828' : '#ff6b35'; },
    emissiveAt() { return '#2b0500'; }
  },
  {
    id: 'grass_snake',
    label: '🌿 Zāles Čūska',
    accessory: 'none',
    texStyle: 'grass',
    aura: '#65a30d',
    roughness: 0.22, metalness: 0.06,
    scalePalette(i) {
      const stripe = Math.sin(i * 0.55) > 0;
      return {
        edge: '#144517',
        mid: stripe ? '#2f8a22' : '#247019',
        ridge: stripe ? '#d9f948' : '#a3e635'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#2f8a22' : '#a3e635'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'pharaoh',
    label: '🏺 Faraona Kobra',
    accessory: 'pharaoh',
    texStyle: 'scales',
    aura: '#facc15',
    roughness: 0.2, metalness: 0.35,
    scalePalette(i) {
      const gold = i % 3 === 0;
      return {
        edge: '#784804',
        mid: gold ? '#eab308' : '#d49406',
        ridge: gold ? '#fef08a' : '#fde047'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#eab308' : '#fef08a'; },
    emissiveAt() { return '#2e1c00'; }
  },
  {
    id: 'emerald_dragon',
    label: '🐉 Smaragda Pūķis',
    accessory: 'emerald_dragon',
    texStyle: 'scales',
    aura: '#22c55e',
    roughness: 0.18, metalness: 0.3,
    scalePalette(i) {
      const shimmer = Math.sin(i * 0.45) > 0;
      return {
        edge: '#083358',
        mid: shimmer ? '#15803d' : '#0f766e',
        ridge: shimmer ? '#a3e635' : '#4ade80'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#15803d' : '#4ade80'; },
    emissiveAt() { return '#042f1a'; }
  },
  {
    id: 'giraffe',
    label: '🦒 Žirafe',
    accessory: 'giraffe',
    texStyle: 'mosaic',
    aura: '#f59e0b',
    roughness: 0.42, metalness: 0.04,
    scalePalette(i) {
      const warm = i % 3 === 0;
      return {
        edge: '#4a180a',
        mid: warm ? '#9a3412' : '#7c2d12',
        ridge: warm ? '#fde68a' : '#f5cb7a'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#853219' : '#f5cb7a'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'cactus',
    label: '🌵 Kaktuss',
    accessory: 'cactus',
    aura: '#84cc16',
    roughness: 0.35, metalness: 0.05,
    scalePalette(i) {
      const rib = i % 2 === 0;
      return { edge: '#1e380d', mid: rib ? '#4d7c1e' : '#3a6114', ridge: rib ? '#a3d944' : '#7cb52a' };
    },
    colorAt(i) { return i % 2 === 0 ? '#4d7c1e' : '#7cb52a'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'leviathan',
    label: '🌊 Dziļjūras Leviatāns',
    accessory: 'leviathan',
    aura: '#38bdf8',
    roughness: 0.16, metalness: 0.35,
    scalePalette(i) {
      const band = i % 2 === 0;
      return { edge: '#0b2545', mid: band ? '#1d6fa5' : '#145382', ridge: band ? '#90e0ef' : '#48cae4' };
    },
    colorAt(i) { return i % 2 === 0 ? '#1d6fa5' : '#48cae4'; },
    emissiveAt() { return '#001d3d'; }
  },
  {
    id: 'tank',
    label: '🪖 Meža Tanks',
    accessory: 'tank',
    aura: '#65a30d',
    roughness: 0.4, metalness: 0.3,
    scalePalette(i) {
      const camo = i % 3;
      return {
        edge: '#1c2614',
        mid: camo === 0 ? '#3f5928' : camo === 1 ? '#5c6b32' : '#2d401c',
        ridge: camo === 0 ? '#788f44' : '#4f632d'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#3f5928' : '#5c6b32'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'cyber_medic',
    label: '🤖 Kiber Mediķis',
    accessory: 'cyber_medic',
    price: 90,
    aura: '#00f5d4',
    roughness: 0.1, metalness: 0.72,
    scalePalette(i) {
      const plate = i % 2 === 0;
      return { edge: '#133a54', mid: plate ? '#bfefff' : '#8fd3eb', ridge: '#ffffff' };
    },
    colorAt(i) { return i % 2 === 0 ? '#bfefff' : '#ffffff'; },
    emissiveAt() { return '#002b36'; }
  },
  {
    id: 'cthulhu',
    label: '🐙 Ktulhu Briesmonis',
    accessory: 'cthulhu',
    price: 130,
    aura: '#c77dff',
    roughness: 0.25, metalness: 0.2,
    scalePalette(i) {
      const glow = i % 2 === 0;
      return { edge: '#0f3021', mid: glow ? '#2b8a5c' : '#1e6945', ridge: glow ? '#80ed99' : '#57cc99' };
    },
    colorAt(i) { return i % 2 === 0 ? '#2b8a5c' : '#57cc99'; },
    emissiveAt() { return '#072216'; }
  },
  {
    id: 'dune_worm',
    label: '🪱 Kāpu Tārps',
    accessory: 'dune_worm',
    price: 180,
    aura: '#ffbe0b',
    roughness: 0.2, metalness: 0.4,
    scalePalette(i) {
      const ring = i % 2 === 0;
      return { edge: '#062c43', mid: ring ? '#006d9c' : '#005178', ridge: ring ? '#38d9a9' : '#12b886' };
    },
    colorAt(i) { return i % 2 === 0 ? '#006d9c' : '#12b886'; },
    emissiveAt() { return '#001a2c'; }
  },
  // Realistic Character Skins: Cowboy, Bandit, Formula F1, Pirate, Ninja, Police!
  {
    id: 'cowboy_pro',
    label: '🤠 Kovbojs',
    accessory: 'cowboy_pro',
    aura: '#ffaa2b',
    roughness: 0.35, metalness: 0.12,
    scalePalette(i) {
      const leather = i % 3 === 0;
      return {
        edge: '#3d210b',
        mid: leather ? '#a66229' : '#7d4418',
        ridge: leather ? '#ffcf56' : '#c98a4b'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#a66229' : '#7d4418'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'bandit',
    label: '🦹 Bandīts',
    accessory: 'bandit',
    aura: '#ff1744',
    roughness: 0.3, metalness: 0.18,
    scalePalette(i) {
      const stripe = (i % 4) < 2;
      return {
        edge: '#0a0b0e',
        mid: stripe ? '#e8ecf2' : '#1b1f29',
        ridge: stripe ? '#ffffff' : '#3a4252'
      };
    },
    colorAt(i) { return (i % 4) < 2 ? '#e8ecf2' : '#1b1f29'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'formula',
    label: '🏎️ Formula F1',
    accessory: 'formula',
    aura: '#ff1e00',
    roughness: 0.1, metalness: 0.65,
    scalePalette(i) {
      const check = i % 4 === 0;
      return {
        edge: '#16181f',
        mid: check ? '#ffffff' : '#e10600',
        ridge: check ? '#111318' : '#ff4d4d'
      };
    },
    colorAt(i) { return i % 4 === 0 ? '#ffffff' : '#e10600'; },
    emissiveAt(i) { return i % 4 === 0 ? '#222222' : '#4a0000'; }
  },
  {
    id: 'pirate',
    label: '🏴‍☠️ Pirāts',
    accessory: 'pirate',
    price: 120,
    aura: '#ffbe0b',
    roughness: 0.28, metalness: 0.25,
    scalePalette(i) {
      const gold = i % 4 === 0;
      return {
        edge: '#1a0a0d',
        mid: gold ? '#d49a00' : '#8c1428',
        ridge: gold ? '#fff08a' : '#d62839'
      };
    },
    colorAt(i) { return i % 4 === 0 ? '#ffbe0b' : '#8c1428'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'ninja',
    label: '🥷 Nindzja',
    accessory: 'ninja',
    price: 160,
    aura: '#ff2a55',
    roughness: 0.2, metalness: 0.45,
    scalePalette(i) {
      const trim = i % 5 === 0;
      return {
        edge: '#080a10',
        mid: trim ? '#c9184a' : '#1c2230',
        ridge: trim ? '#ff4d6d' : '#48566e'
      };
    },
    colorAt(i) { return i % 5 === 0 ? '#ff2a55' : '#1c2230'; },
    emissiveAt(i) { return i % 5 === 0 ? '#590016' : '#000000'; }
  },
  {
    id: 'police',
    label: '👮 Policists',
    accessory: 'police',
    price: 200,
    aura: '#3a86ff',
    roughness: 0.18, metalness: 0.48,
    scalePalette(i) {
      const badge = i % 4 === 0;
      return {
        edge: '#07142b',
        mid: badge ? '#e2e8f0' : '#143b7a',
        ridge: badge ? '#ffbe0b' : '#3a86ff'
      };
    },
    colorAt(i) { return i % 4 === 0 ? '#e2e8f0' : '#143b7a'; },
    emissiveAt(i) { return i % 4 === 0 ? '#112244' : '#000c24'; }
  },
  {
    id: 'cobra',
    label: '🐍 Smaragda Kobra',
    accessory: 'dragon',
    aura: '#70ff4d',
    roughness: 0.2,
    metalness: 0.15,
    scalePalette(i) {
      const band = Math.sin(i * 0.55) > 0;
      return {
        edge: '#0e3615',
        mid: band ? '#2b8a32' : '#1f6f28',
        ridge: band ? '#d4f552' : '#9be038'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#2b8a32' : '#7ac936'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'phoenix',
    label: '🔥 Fēniksa Liesma',
    accessory: 'magma',
    aura: '#ff6d00',
    roughness: 0.18,
    metalness: 0.35,
    scalePalette(i) {
      const hot = i % 3 === 0;
      return {
        edge: '#4a0800',
        mid: hot ? '#ff3c00' : '#c91800',
        ridge: hot ? '#fff380' : '#ff9e00'
      };
    },
    colorAt(i) { return i % 2 === 0 ? '#ff4800' : '#ffbe0b'; },
    emissiveAt(i) { return i % 2 === 0 ? '#661800' : '#331100'; }
  },
  {
    id: 'storm_dragon',
    label: '⚡ Zibens Pūķis',
    accessory: 'dragon',
    aura: '#00d9ff',
    roughness: 0.14,
    metalness: 0.55,
    scalePalette(i) {
      const zap = i % 4 === 0;
      return {
        edge: '#051538',
        mid: zap ? '#00b4d8' : '#14387d',
        ridge: zap ? '#fff75e' : '#72efdd'
      };
    },
    colorAt(i) { return i % 3 === 0 ? '#00f5d4' : '#1d4ed8'; },
    emissiveAt(i) { return i % 3 === 0 ? '#004866' : '#000c24'; }
  },
  {
    id: 'void_nebula',
    label: '🌌 Melnais Caurums',
    accessory: 'galaxy',
    aura: '#c77dff',
    roughness: 0.12,
    metalness: 0.65,
    scalePalette(i) {
      const star = i % 3 === 0;
      return {
        edge: '#080314',
        mid: star ? '#7b2cbf' : '#1a0b38',
        ridge: star ? '#ff007f' : '#00f5d4'
      };
    },
    colorAt(i) { return i % 3 === 0 ? '#ff007f' : '#240046'; },
    emissiveAt(i) { return i % 3 === 0 ? '#4d0026' : '#120024'; }
  },
  {
    id: 'rainbow',
    label: '🦄 Varavīksne',
    accessory: 'unicorn',
    roughness: 0.16,
    metalness: 0.18,
    scalePalette(i) {
      const h = (i * 16) % 360;
      return {
        edge: `hsl(${h}, 75%, 24%)`,
        mid: `hsl(${h}, 88%, 48%)`,
        ridge: `hsl(${(h + 18) % 360}, 96%, 72%)`
      };
    },
    colorAt(i) { return `hsl(${(i * 18) % 360}, 92%, 58%)`; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'dragon',
    label: '🐉 Zelta Pūķis',
    accessory: 'dragon',
    roughness: 0.24,
    metalness: 0.42,
    scalePalette(i) {
      const gold = i % 5 === 0;
      return {
        edge: '#0a2e1c',
        mid: gold ? '#d99600' : '#157a47',
        ridge: gold ? '#fff08a' : '#4ce08a'
      };
    },
    colorAt(i) { return i % 5 === 0 ? '#ffbe0b' : '#1b9c5a'; },
    emissiveAt(i) { return i % 5 === 0 ? '#3a2400' : '#000000'; }
  },
  {
    id: 'cyber',
    label: '🤖 Kiborgs',
    accessory: 'cyber',
    roughness: 0.14,
    metalness: 0.65,
    scalePalette(i) {
      const glow = i % 4 === 0;
      return {
        edge: '#0a0e1a',
        mid: glow ? '#00a8b5' : '#1d273b',
        ridge: glow ? '#66fff0' : '#4b6587'
      };
    },
    colorAt(i) { return i % 4 === 0 ? '#00f5d4' : '#1f2636'; },
    emissiveAt(i) { return i % 4 === 0 ? '#00b4d8' : '#040812'; }
  },
  {
    id: 'latvia',
    label: '🇱🇻 Latvija',
    accessory: 'latvia',
    roughness: 0.2,
    metalness: 0.22,
    scalePalette(i) {
      const white = i % 5 === 2;
      return {
        edge: white ? '#8a8a8a' : '#4a0915',
        mid: white ? '#e8e8e8' : '#9e1b32',
        ridge: white ? '#ffffff' : '#d63a56'
      };
    },
    colorAt(i) { return i % 5 === 2 ? '#ffffff' : '#9e1b32'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'bumblebee',
    label: '🐝 Turbo Bite',
    accessory: 'bee',
    roughness: 0.22,
    metalness: 0.12,
    scalePalette(i) {
      const y = Math.floor(i / 2) % 2 === 0;
      return {
        edge: y ? '#7a5900' : '#0d0e14',
        mid: y ? '#f5c400' : '#242736',
        ridge: y ? '#fff08a' : '#4f5570'
      };
    },
    colorAt(i) { return Math.floor(i / 2) % 2 === 0 ? '#ffd000' : '#242636'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'magma',
    label: '🔥 Magma',
    accessory: 'magma',
    roughness: 0.38,
    metalness: 0.25,
    scalePalette(i) {
      const lava = i % 3 === 0;
      return {
        edge: '#1a0c0a',
        mid: lava ? '#e03e00' : '#30201d',
        ridge: lava ? '#ffbe0b' : '#ff6b2b'
      };
    },
    colorAt(i) { return i % 3 === 0 ? '#ff5400' : '#261c1a'; },
    emissiveAt(i) { return i % 3 === 0 ? '#ff3c00' : '#180500'; }
  },
  {
    id: 'galaxy',
    label: '🪐 Galaktika',
    accessory: 'galaxy',
    roughness: 0.16,
    metalness: 0.48,
    scalePalette(i) {
      const c = i % 3 === 0;
      return {
        edge: '#16053d',
        mid: c ? '#4361ee' : '#5e17ab',
        ridge: c ? '#72efdd' : '#d67bff'
      };
    },
    colorAt(i) { return ['#3a0ca3', '#4361ee', '#4cc9f0', '#7209b7'][Math.floor(i / 2) % 4]; },
    emissiveAt(i) { return i % 4 === 0 ? '#2b1066' : '#0b0524'; }
  },
  {
    id: 'watermelon',
    label: '🍉 Arbūzs',
    accessory: 'watermelon',
    roughness: 0.22,
    metalness: 0.08,
    scalePalette(i) {
      const rind = i % 5 === 0;
      return {
        edge: rind ? '#144d24' : '#7d162c',
        mid: rind ? '#2d9c4b' : '#e6395c',
        ridge: rind ? '#a7e87b' : '#ff8aa3'
      };
    },
    colorAt(i) { return i % 6 === 0 ? '#2d9c4b' : '#ff4b6e'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'candycane',
    label: '🍬 Konfekte',
    accessory: 'candycane',
    roughness: 0.12,
    metalness: 0.15,
    scalePalette(i) {
      const r = i % 4 < 2;
      return {
        edge: r ? '#7a0b22' : '#8a95a5',
        mid: r ? '#e62249' : '#e8eef5',
        ridge: r ? '#ff7d97' : '#ffffff'
      };
    },
    colorAt(i) { return i % 4 < 2 ? '#ff2a55' : '#ffffff'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'berry',
    label: '🌸 Ogu Mikss',
    accessory: 'berry',
    roughness: 0.2,
    metalness: 0.12,
    scalePalette(i) {
      const p = i % 2 === 0;
      return {
        edge: '#4d1345',
        mid: p ? '#d9387b' : '#8c35c9',
        ridge: p ? '#ff99c8' : '#e0aaff'
      };
    },
    colorAt(i) { return ['#ff4d8d', '#c77dff', '#9d4edd', '#ff758f'][Math.floor(i / 2) % 4]; },
    emissiveAt() { return '#000000'; }
  },
  // Legendary Shop Skins
  {
    id: 'gold_emperor',
    label: '👑 Zelta Imperators',
    accessory: 'latvia',
    price: 150,
    roughness: 0.14,
    metalness: 0.85,
    scalePalette(i) {
      return { edge: '#694400', mid: i % 2 === 0 ? '#e6a800' : '#cc8f00', ridge: '#fff5a6' };
    },
    colorAt(i) { return i % 3 === 0 ? '#fff0a6' : '#ffbe0b'; },
    emissiveAt(i) { return i % 3 === 0 ? '#4d3600' : '#261800'; }
  },
  {
    id: 'diamond_king',
    label: '💎 Dimanta Karalis',
    accessory: 'unicorn',
    price: 250,
    roughness: 0.08,
    metalness: 0.72,
    scalePalette(i) {
      return { edge: '#05445e', mid: i % 2 === 0 ? '#00b4d8' : '#0096c7', ridge: '#e0fbfc' };
    },
    colorAt(i) { return i % 2 === 0 ? '#90e0ef' : '#00b4d8'; },
    emissiveAt(i) { return i % 2 === 0 ? '#004e64' : '#002a3d'; }
  },
  {
    id: 'lightning',
    label: '⚡ Zibens Dievs',
    accessory: 'dragon',
    price: 350,
    roughness: 0.14,
    metalness: 0.62,
    scalePalette(i) {
      const z = i % 3 === 0;
      return { edge: '#031d44', mid: z ? '#e6c200' : '#005f99', ridge: z ? '#ffff99' : '#66d9ff' };
    },
    colorAt(i) { return i % 3 === 0 ? '#ffee32' : '#0077b6'; },
    emissiveAt(i) { return i % 3 === 0 ? '#9e8800' : '#001d3d'; }
  },
  {
    id: 'cosmic_boss',
    label: '👾 Kosmosa Boss',
    accessory: 'galaxy',
    price: 500,
    roughness: 0.12,
    metalness: 0.78,
    scalePalette(i) {
      const c = i % 2 === 0;
      return { edge: '#1a002b', mid: c ? '#b5179e' : '#4361ee', ridge: c ? '#ff70a6' : '#72efdd' };
    },
    colorAt(i) { return ['#ff006e', '#8338ec', '#00f5d4', '#3a0ca3'][i % 4]; },
    emissiveAt(i) { return i % 2 === 0 ? '#4a0033' : '#003545'; }
  },
  // Clean Classic Vibrant Snakes (no horns/flames — great arena variety!)
  {
    id: 'classic_green',
    label: '🍏 Klasiski Zaļā',
    accessory: 'none',
    aura: '#52d94e',
    roughness: 0.25, metalness: 0.08,
    scalePalette(i) { return { edge: '#0f3d16', mid: i % 2 === 0 ? '#2ec947' : '#25a83b', ridge: '#a8ff78' }; },
    colorAt(i) { return i % 2 === 0 ? '#2ec947' : '#52d94e'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_blue',
    label: '🌊 Okeāna Zilā',
    accessory: 'none',
    aura: '#3a86ff',
    roughness: 0.22, metalness: 0.1,
    scalePalette(i) { return { edge: '#0a224d', mid: i % 2 === 0 ? '#2678f5' : '#1b5fd1', ridge: '#8ecae6' }; },
    colorAt(i) { return i % 2 === 0 ? '#2678f5' : '#4ea8de'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_red',
    label: '🍓 Rubīna Sarkanā',
    accessory: 'none',
    aura: '#ff4d6d',
    roughness: 0.22, metalness: 0.1,
    scalePalette(i) { return { edge: '#4d0815', mid: i % 2 === 0 ? '#e63956' : '#c92642', ridge: '#ff9ebb' }; },
    colorAt(i) { return i % 2 === 0 ? '#e63956' : '#ff5c7c'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_yellow',
    label: '🍋 Saules Dzeltenā',
    accessory: 'none',
    aura: '#ffbe0b',
    roughness: 0.22, metalness: 0.1,
    scalePalette(i) { return { edge: '#5c3c00', mid: i % 2 === 0 ? '#f5b800' : '#d99b00', ridge: '#fff29c' }; },
    colorAt(i) { return i % 2 === 0 ? '#f5b800' : '#ffd43b'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_purple',
    label: '🍇 Ametista Violetā',
    accessory: 'none',
    aura: '#9b5de5',
    roughness: 0.22, metalness: 0.1,
    scalePalette(i) { return { edge: '#2a0a4d', mid: i % 2 === 0 ? '#8338ec' : '#6925c9', ridge: '#d8b4fe' }; },
    colorAt(i) { return i % 2 === 0 ? '#8338ec' : '#a78bfa'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_orange',
    label: '🍊 Mandarīna Oranžā',
    accessory: 'none',
    aura: '#ff8800',
    roughness: 0.24, metalness: 0.08,
    scalePalette(i) { return { edge: '#542100', mid: i % 2 === 0 ? '#fb7114' : '#e05a00', ridge: '#ffd166' }; },
    colorAt(i) { return i % 2 === 0 ? '#fb7114' : '#ff9f1c'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_pink',
    label: '🌸 Košā Rozā',
    accessory: 'none',
    aura: '#ff70a6',
    roughness: 0.22, metalness: 0.08,
    scalePalette(i) { return { edge: '#540d2d', mid: i % 2 === 0 ? '#ff5ca8' : '#e03e88', ridge: '#ffc8dd' }; },
    colorAt(i) { return i % 2 === 0 ? '#ff5ca8' : '#ff85b3'; },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'classic_coral',
    label: '🪸 Tirkīza Koraļļu',
    accessory: 'none',
    aura: '#06d6a0',
    roughness: 0.22, metalness: 0.1,
    scalePalette(i) { return { edge: '#043d32', mid: i % 2 === 0 ? '#06d6a0' : '#05a87e', ridge: '#9bf6ff' }; },
    colorAt(i) { return i % 2 === 0 ? '#06d6a0' : '#2ec4b6'; },
    emissiveAt() { return '#000000'; }
  }
];

window.getSkinById = function (id) {
  return window.WORM_SKINS.find(s => s.id === id) || window.WORM_SKINS[0];
};
