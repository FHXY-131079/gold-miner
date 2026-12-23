window.GoldMiner = window.GoldMiner || {};

window.GoldMiner.SoundFX = class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = false;
    this.sfxVolume = 0.8;
    this.bgmVolume = 0.6;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmTracks = [
      {
        wave: 'sine',
        notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33],
        bassNotes: [130.81, 164.81, 174.61, 146.83],
      },
      {
        wave: 'triangle',
        notes: [392.0, 466.16, 523.25, 466.16, 587.33, 523.25, 466.16, 349.23],
        bassNotes: [98.0, 130.81, 146.83, 116.54],
      },
      {
        wave: 'sine',
        notes: [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 880.0, 659.25],
        bassNotes: [164.81, 196.0, 220.0, 196.0],
      },
    ];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startBGM(getState) {
    this.stopBGM();
    if (!this.bgmEnabled) return;
    this.init();
    const st = getState();
    const stepMs = st.isUrgent ? 250 : (st.isFever ? 310 : (st.mode === 'pk' ? 340 : 420));
    this.bgmTimer = setInterval(() => {
      const cur = getState();
      if (!this.bgmEnabled || cur.phase !== 'playing' || !this.ctx || this.bgmVolume <= 0) return;
      const trackIdx = Math.floor((cur.level - 1) / 4) % this.bgmTracks.length;
      const track = this.bgmTracks[trackIdx];
      const stepIdx = this.bgmStep;
      const freq = track.notes[stepIdx % track.notes.length];
      this.bgmStep++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(Math.max(0.001, 0.05 * this.bgmVolume), this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0005, this.ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.3);

      // Gentle warm bass accompaniment on even steps
      if (stepIdx % 2 === 0 && Array.isArray(track.bassNotes)) {
        const bassFreq = track.bassNotes[Math.floor(stepIdx / 2) % track.bassNotes.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bassFreq, this.ctx.currentTime);
        bGain.gain.setValueAtTime(Math.max(0.001, 0.032 * this.bgmVolume), this.ctx.currentTime);
        bGain.gain.exponentialRampToValueAtTime(0.0005, this.ctx.currentTime + 0.44);
        bOsc.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start();
        bOsc.stop(this.ctx.currentTime + 0.46);
      }
    }, stepMs);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playTone(freq, type, duration, gainVal = 0.15, slideTo = null) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    this.init();
    if (!this.ctx) return;

    const scaledGain = Math.max(0.001, gainVal * this.sfxVolume);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(scaledGain, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  shoot() {
    this.playTone(340, 'triangle', 0.12, 0.12, 180);
  }

  grab(heavy = false) {
    this.playTone(heavy ? 130 : 280, 'square', 0.1, 0.1, heavy ? 90 : 340);
  }

  crack() {
    this.playTone(220, 'sawtooth', 0.09, 0.14, 95);
    setTimeout(() => this.playTone(460, 'triangle', 0.1, 0.12, 720), 45);
  }

  winchClick() {
    this.playTone(170, 'triangle', 0.035, 0.05, 110);
  }

  freeze() {
    [1046, 880, 784, 659].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'sine', 0.16, 0.13), idx * 55);
    });
  }

  portal() {
    this.playTone(380, 'sine', 0.18, 0.14, 920);
  }

  bounty() {
    [659, 784, 988, 1318].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.16, 0.14), idx * 70);
    });
  }

  bat() {
    this.playTone(860, 'sawtooth', 0.14, 0.11, 320);
  }

  web() {
    this.playTone(190, 'triangle', 0.16, 0.12, 95);
  }

  upgrade() {
    this.playTone(587, 'triangle', 0.1, 0.13);
    setTimeout(() => this.playTone(880, 'triangle', 0.16, 0.14), 75);
  }

  collect(isHigh = false, combo = 1) {
    const pitchBoost = Math.min(1.4, 1 + (combo - 1) * 0.08);
    if (isHigh) {
      this.playTone(587 * pitchBoost, 'sine', 0.1, 0.15);
      setTimeout(() => this.playTone(880 * pitchBoost, 'sine', 0.18, 0.16), 80);
    } else {
      this.playTone(523 * pitchBoost, 'sine', 0.12, 0.14, 659 * pitchBoost);
    }
  }

  clock() {
    this.playTone(660, 'sine', 0.1, 0.14);
    setTimeout(() => this.playTone(990, 'sine', 0.16, 0.14), 70);
  }

  achievement() {
    [659, 880, 1175].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.16, 0.12), idx * 80);
    });
  }

  tick() {
    this.playTone(900, 'square', 0.04, 0.05);
  }

  explode() {
    if (!this.enabled || this.sfxVolume <= 0) return;
    this.init();
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, 0.3 * this.sfxVolume), this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, this.ctx.currentTime + 0.3);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  levelClear() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.18, 0.15), idx * 95);
    });
  }

  gameOver() {
    [392, 349, 311, 261].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 'sawtooth', 0.22, 0.1), idx * 140);
    });
  }
};
