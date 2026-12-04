// Wormate.io classic skins with colorful segment patterns
window.WORM_SKINS = [
  {
    id: 'rainbow',
    label: 'Varavīksne',
    colorAt(i) {
      const hue = (i * 18) % 360;
      return `hsl(${hue}, 92%, 58%)`;
    },
    stripeColor(i) {
      const hue = (i * 18 + 20) % 360;
      return `hsl(${hue}, 95%, 72%)`;
    }
  },
  {
    id: 'watermelon',
    label: 'Arbūzs',
    colorAt(i) {
      if (i % 6 === 0) return '#2d9c4b';
      if (i % 6 === 1) return '#a7e87b';
      return '#ff4b6e';
    },
    stripeColor(i) {
      return i % 6 < 2 ? '#1e6e34' : '#ff85a1';
    }
  },
  {
    id: 'bumblebee',
    label: 'Bite',
    colorAt(i) {
      return Math.floor(i / 2) % 2 === 0 ? '#ffd000' : '#2b2d42';
    },
    stripeColor(i) {
      return Math.floor(i / 2) % 2 === 0 ? '#ffe875' : '#4a4e69';
    }
  },
  {
    id: 'candycane',
    label: 'Konfekte',
    colorAt(i) {
      return i % 4 < 2 ? '#ff3355' : '#ffffff';
    },
    stripeColor(i) {
      return i % 4 < 2 ? '#ff758f' : '#ffe5ec';
    }
  },
  {
    id: 'latvia',
    label: 'Latvija 🇱🇻',
    colorAt(i) {
      const m = i % 5;
      return m === 2 ? '#ffffff' : '#9e1b32';
    },
    stripeColor(i) {
      const m = i % 5;
      return m === 2 ? '#f3f3f3' : '#c92a46';
    }
  },
  {
    id: 'berry',
    label: 'Ogu mikss',
    colorAt(i) {
      const palette = ['#ff4d8d', '#c77dff', '#7b2cbf', '#ff758f'];
      return palette[Math.floor(i / 2) % palette.length];
    },
    stripeColor() {
      return '#ffd6e8';
    }
  },
  {
    id: 'mintchoco',
    label: 'Piparmētra',
    colorAt(i) {
      return i % 3 === 0 ? '#5c3a21' : '#48e5c2';
    },
    stripeColor(i) {
      return i % 3 === 0 ? '#7f4f24' : '#9bf6e2';
    }
  },
  {
    id: 'galaxy',
    label: 'Galaktika',
    colorAt(i) {
      const palette = ['#3a0ca3', '#4361ee', '#4cc9f0', '#7209b7'];
      return palette[Math.floor(i / 2) % palette.length];
    },
    stripeColor() {
      return '#b8f2ff';
    }
  },
  {
    id: 'lime',
    label: 'Klasiskais',
    colorAt(i) {
      return i % 2 === 0 ? '#52b788' : '#74c69d';
    },
    stripeColor() {
      return '#b7e4c7';
    }
  },
  {
    id: 'sunset',
    label: 'Saulriets',
    colorAt(i) {
      const palette = ['#ff595e', '#ff924c', '#ffca3a', '#ff6b6b'];
      return palette[Math.floor(i / 2) % palette.length];
    },
    stripeColor() {
      return '#fff0a6';
    }
  }
];

window.getSkinById = function (id) {
  return window.WORM_SKINS.find(s => s.id === id) || window.WORM_SKINS[0];
};
