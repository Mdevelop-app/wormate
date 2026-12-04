// Procedural Web Audio API sound effects + gentle arcade background music
window.GameAudio = (() => {
  let audioCtx = null;
  let sfxEnabled = localStorage.getItem('wormate_sound') !== '0';
  let musicEnabled = localStorage.getItem('wormate_music') !== '0';
  let lastEatTime = 0;
  let musicTimer = null;
  let musicStep = 0;

  // Cheerful C-major / pentatonic arcade loop
  const MELODY = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.00, 698.46,
    523.25, 659.25, 783.99, 1046.5,
    783.99, 659.25, 587.33, 493.88
  ];
  const BASS = [
    130.81, 130.81, 164.81, 164.81,
    146.83, 146.83, 174.61, 174.61,
    130.81, 130.81, 196.00, 196.00,
    174.61, 164.81, 146.83, 196.00
  ];

  function ensureCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function startMusicLoop() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!musicEnabled || !audioCtx || audioCtx.state !== 'running') return;
      const now = audioCtx.currentTime;
      const idx = musicStep % MELODY.length;

      // Soft marimba-like lead note
      const lead = audioCtx.createOscillator();
      const leadGain = audioCtx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(MELODY[idx], now);
      leadGain.gain.setValueAtTime(0.028, now);
      leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      lead.connect(leadGain);
      leadGain.connect(audioCtx.destination);
      lead.start(now);
      lead.stop(now + 0.25);

      // Gentle bass pulse every 2 steps
      if (idx % 2 === 0) {
        const bass = audioCtx.createOscillator();
        const bassGain = audioCtx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(BASS[idx], now);
        bassGain.gain.setValueAtTime(0.036, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        bass.connect(bassGain);
        bassGain.connect(audioCtx.destination);
        bass.start(now);
        bass.stop(now + 0.44);
      }

      musicStep++;
    }, 260);
  }

  function unlock() {
    ensureCtx();
    if (musicEnabled) startMusicLoop();
  }

  function playEat(value) {
    if (!sfxEnabled) return;
    const nowMs = performance.now();
    if (nowMs - lastEatTime < 55) return;
    lastEatTime = nowMs;
    const ac = ensureCtx();
    if (!ac) return;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const baseFreq = value >= 100 ? 660 : value >= 10 ? 520 : 420;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 140, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, ac.currentTime + 0.085);
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.095);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.1);
  }

  function playNotes(notes, type = 'triangle', stepSec = 0.065, vol = 0.1) {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      const t = ac.currentTime + i * stepSec;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  function playPowerup() {
    playNotes([523.25, 659.25, 783.99, 1046.5], 'triangle', 0.06, 0.11);
  }

  function playGoldenCake() {
    playNotes([523.25, 659.25, 783.99, 1046.5, 1318.5], 'triangle', 0.07, 0.13);
  }

  function playLevelUp() {
    playNotes([440, 554.37, 659.25, 880], 'sine', 0.08, 0.11);
  }

  function playEmote() {
    playNotes([660, 880], 'sine', 0.045, 0.06);
  }

  function playDeath() {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(70, ac.currentTime + 0.44);
    gain.gain.setValueAtTime(0.11, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.46);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.47);
  }

  return {
    unlock,
    isSfxEnabled: () => sfxEnabled,
    isMusicEnabled: () => musicEnabled,
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      localStorage.setItem('wormate_sound', sfxEnabled ? '1' : '0');
      return sfxEnabled;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      localStorage.setItem('wormate_music', musicEnabled ? '1' : '0');
      if (musicEnabled) unlock();
      return musicEnabled;
    },
    playEat,
    playPowerup,
    playGoldenCake,
    playLevelUp,
    playEmote,
    playDeath
  };
})();
