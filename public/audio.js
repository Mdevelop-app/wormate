// Procedural Web Audio API SFX + 3 Selectable Soundtracks (Music OFF by default)
window.GameAudio = (() => {
  let audioCtx = null;
  let sfxEnabled = localStorage.getItem('wormate_sound') !== '0';
  let musicEnabled = localStorage.getItem('wormate_music') === '1';
  let currentTrack = localStorage.getItem('wormate_track') || 'arcade';
  let lastEatTime = 0;
  let musicTimer = null;
  let musicStep = 0;

  const TRACKS = {
    arcade: {
      name: '🎮 Arkāde',
      tempoMs: 250,
      leadType: 'triangle',
      melody: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46, 523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 493.88],
      bass: [130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 196.00, 196.00, 174.61, 164.81, 146.83, 196.00]
    },
    synthwave: {
      name: '🌃 Neona Synthwave',
      tempoMs: 215,
      leadType: 'sawtooth',
      melody: [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 349.23, 440, 392, 329.63, 293.66, 261.63, 329.63, 392, 523.25],
      bass: [110, 110, 110, 110, 87.31, 87.31, 87.31, 87.31, 98, 98, 98, 98, 130.81, 130.81, 98, 98]
    },
    epic: {
      name: '⚔️ Episkā cīņa',
      tempoMs: 200,
      leadType: 'square',
      melody: [293.66, 349.23, 440, 440, 466.16, 440, 349.23, 329.63, 293.66, 349.23, 523.25, 440, 587.33, 523.25, 440, 349.23],
      bass: [73.42, 73.42, 110, 110, 116.54, 116.54, 110, 110, 73.42, 73.42, 130.81, 130.81, 146.83, 130.81, 110, 87.31]
    }
  };

  function ensureCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function restartMusicLoop() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (!musicEnabled) return;
    const tr = TRACKS[currentTrack] || TRACKS.arcade;
    musicTimer = setInterval(() => {
      if (!musicEnabled || !audioCtx || audioCtx.state !== 'running') return;
      const now = audioCtx.currentTime;
      const idx = musicStep % tr.melody.length;

      const lead = audioCtx.createOscillator();
      const leadGain = audioCtx.createGain();
      lead.type = tr.leadType;
      lead.frequency.setValueAtTime(tr.melody[idx], now);
      const vol = tr.leadType === 'triangle' ? 0.028 : 0.016;
      leadGain.gain.setValueAtTime(vol, now);
      leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      lead.connect(leadGain);
      leadGain.connect(audioCtx.destination);
      lead.start(now);
      lead.stop(now + 0.21);

      if (idx % 2 === 0) {
        const bass = audioCtx.createOscillator();
        const bassGain = audioCtx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(tr.bass[idx], now);
        bassGain.gain.setValueAtTime(0.036, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        bass.connect(bassGain);
        bassGain.connect(audioCtx.destination);
        bass.start(now);
        bass.stop(now + 0.38);
      }
      musicStep++;
    }, tr.tempoMs);
  }

  function unlock() {
    ensureCtx();
    if (musicEnabled && !musicTimer) restartMusicLoop();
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

  function playDash() {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ac.currentTime + 0.14);
    osc.frequency.exponentialRampToValueAtTime(340, ac.currentTime + 0.26);
    gain.gain.setValueAtTime(0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.29);
  }

  function playKillstreak(streak) {
    const base = streak >= 4 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
    playNotes(base, 'sawtooth', 0.055, 0.08);
  }

  function playPowerup() { playNotes([523.25, 659.25, 783.99, 1046.5], 'triangle', 0.06, 0.11); }
  function playGoldenCake() { playNotes([523.25, 659.25, 783.99, 1046.5, 1318.5], 'triangle', 0.07, 0.13); }
  function playLevelUp() { playNotes([440, 554.37, 659.25, 880], 'sine', 0.08, 0.11); }
  function playEmote() { playNotes([660, 880], 'sine', 0.045, 0.06); }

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
    TRACKS,
    unlock,
    isSfxEnabled: () => sfxEnabled,
    isMusicEnabled: () => musicEnabled,
    getTrack: () => currentTrack,
    setTrack(id) {
      if (!TRACKS[id]) return;
      currentTrack = id;
      localStorage.setItem('wormate_track', id);
      if (musicEnabled) restartMusicLoop();
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      localStorage.setItem('wormate_sound', sfxEnabled ? '1' : '0');
      return sfxEnabled;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      localStorage.setItem('wormate_music', musicEnabled ? '1' : '0');
      if (musicEnabled) { ensureCtx(); restartMusicLoop(); }
      else if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      return musicEnabled;
    },
    playEat,
    playDash,
    playKillstreak,
    playPowerup,
    playGoldenCake,
    playLevelUp,
    playEmote,
    playDeath
  };
})();
