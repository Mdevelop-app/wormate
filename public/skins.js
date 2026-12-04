// Pro 3D & 2D Character Worm Skins with material traits & unique 3D accessories
window.WORM_SKINS = [
  {
    id: 'rainbow',
    label: '🦄 Vienradzis',
    accessory: 'unicorn',
    roughness: 0.16,
    metalness: 0.18,
    colorAt(i) {
      const hue = (i * 18) % 360;
      return `hsl(${hue}, 92%, 58%)`;
    },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'dragon',
    label: '🐉 Zelta Pūķis',
    accessory: 'dragon',
    roughness: 0.24,
    metalness: 0.42,
    colorAt(i) {
      if (i % 5 === 0) return '#ffbe0b';
      return i % 2 === 0 ? '#1b9c5a' : '#127342';
    },
    emissiveAt(i) { return i % 5 === 0 ? '#3a2400' : '#000000'; }
  },
  {
    id: 'cyber',
    label: '🤖 Kiborgs',
    accessory: 'cyber',
    roughness: 0.14,
    metalness: 0.65,
    colorAt(i) {
      return i % 4 === 0 ? '#00f5d4' : '#1f2636';
    },
    emissiveAt(i) { return i % 4 === 0 ? '#00b4d8' : '#040812'; }
  },
  {
    id: 'latvia',
    label: '🇱🇻 Latvija',
    accessory: 'latvia',
    roughness: 0.2,
    metalness: 0.22,
    colorAt(i) {
      const m = i % 5;
      return m === 2 ? '#ffffff' : '#9e1b32';
    },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'bumblebee',
    label: '🐝 Turbo Bite',
    accessory: 'bee',
    roughness: 0.22,
    metalness: 0.12,
    colorAt(i) {
      return Math.floor(i / 2) % 2 === 0 ? '#ffd000' : '#242636';
    },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'magma',
    label: '🔥 Magma',
    accessory: 'magma',
    roughness: 0.38,
    metalness: 0.25,
    colorAt(i) {
      return i % 3 === 0 ? '#ff5400' : '#261c1a';
    },
    emissiveAt(i) { return i % 3 === 0 ? '#ff3c00' : '#180500'; }
  },
  {
    id: 'galaxy',
    label: '🪐 Galaktika',
    accessory: 'galaxy',
    roughness: 0.16,
    metalness: 0.48,
    colorAt(i) {
      const palette = ['#3a0ca3', '#4361ee', '#4cc9f0', '#7209b7'];
      return palette[Math.floor(i / 2) % palette.length];
    },
    emissiveAt(i) { return i % 4 === 0 ? '#2b1066' : '#0b0524'; }
  },
  {
    id: 'watermelon',
    label: '🍉 Arbūzs',
    accessory: 'watermelon',
    roughness: 0.22,
    metalness: 0.08,
    colorAt(i) {
      if (i % 6 === 0) return '#2d9c4b';
      if (i % 6 === 1) return '#a7e87b';
      return '#ff4b6e';
    },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'candycane',
    label: '🍬 Konfekte',
    accessory: 'candycane',
    roughness: 0.12,
    metalness: 0.15,
    colorAt(i) {
      return i % 4 < 2 ? '#ff2a55' : '#ffffff';
    },
    emissiveAt() { return '#000000'; }
  },
  {
    id: 'berry',
    label: '🌸 Ogu Mikss',
    accessory: 'berry',
    roughness: 0.2,
    metalness: 0.12,
    colorAt(i) {
      const palette = ['#ff4d8d', '#c77dff', '#9d4edd', '#ff758f'];
      return palette[Math.floor(i / 2) % palette.length];
    },
    emissiveAt() { return '#000000'; }
  }
];

window.getSkinById = function (id) {
  return window.WORM_SKINS.find(s => s.id === id) || window.WORM_SKINS[0];
};
