// محرك الصوت البرمجي المتكامل باستخدام Web Audio API (بدون ملفات خارجية لضمان العمل 100%)
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master=this.music=this.effects=this.footsteps=1;
    this.enabled = true;
    this.bgmInterval = null;
    this.bgmMode = 'none';
    this.stepTimer = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) this.stopBGM();
  }

  playTone(freq, type, duration, vol = 0.2, slideTo = null,channel='effects') {
    vol*=this.master*this[channel];
    if(!vol)return;
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, vol = 0.25, filterFreq = 1200, filterType = 'bandpass',channel='effects') {
    vol*=this.master*this[channel];
    if(!vol)return;
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playClick() {
    this.playTone(620, 'triangle', 0.08, 0.18, 920);
  }

  playGunshot(weaponId) {
    if (!this.enabled) return;
    switch (weaponId) {
      case 'ar': // بندقية هجومية
        this.playNoise(0.14, 0.32, 950, 'lowpass');
        this.playTone(180, 'sawtooth', 0.11, 0.25, 45);
        break;
      case 'smg': // رشاش سريع
        this.playNoise(0.09, 0.24, 1600, 'bandpass');
        this.playTone(260, 'square', 0.07, 0.18, 70);
        break;
      case 'sniper': // قناصة
        this.playNoise(0.32, 0.45, 700, 'lowpass');
        this.playTone(140, 'sawtooth', 0.28, 0.38, 30);
        break;
      case 'shotgun': // شوزن
        this.playNoise(0.24, 0.42, 600, 'lowpass');
        this.playTone(110, 'square', 0.2, 0.35, 32);
        break;
      default: // مسدس
        this.playNoise(0.1, 0.22, 1400, 'bandpass');
        this.playTone(300, 'triangle', 0.08, 0.2, 80);
        break;
    }
  }

  playReload() {
    this.playTone(420, 'square', 0.07, 0.14, 550);
    setTimeout(() => this.playTone(680, 'triangle', 0.09, 0.16, 840), 220);
  }

  playHit() {
    this.playTone(980, 'sine', 0.06, 0.25, 1350);
  }

  playLoot() {
    this.playTone(520, 'sine', 0.09, 0.2, 780);
    setTimeout(() => this.playTone(780, 'sine', 0.12, 0.22, 1040), 90);
  }

  playFootstep(dt, isSprinting) {
    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      this.stepTimer = isSprinting ? 0.3 : 0.46;
      this.playNoise(0.05, 0.07, 320, 'lowpass','footsteps');
    }
  }

  playCarEnter() {
    this.playTone(90, 'sawtooth', 0.35, 0.25, 190);
  }

  playVictory() {
    this.stopBGM();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.35, 0.28), idx * 160);
    });
  }

  playDefeat() {
    this.stopBGM();
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'sawtooth', 0.35, 0.22), idx * 200);
    });
  }

  startBGM(mode) {
    if (this.bgmMode === mode && this.bgmInterval) return;
    this.stopBGM();
    this.bgmMode = mode;
    if (!this.enabled) return;

    let step = 0;
    const lobbyScale = [220, 261.63, 329.63, 293.66, 220, 329.63, 392.0, 329.63];
    const battleBass = [110, 110, 130.81, 98, 110, 110, 146.83, 130.81];

    this.bgmInterval = setInterval(() => {
      if (!this.enabled) return;
      if (mode === 'lobby') {
        const freq = lobbyScale[step % lobbyScale.length];
        this.playTone(freq, 'sine', 0.45, 0.06,null,'music');
      } else if (mode === 'battle') {
        const freq = battleBass[step % battleBass.length];
        this.playTone(freq, 'triangle', 0.25, 0.05,null,'music');
      }
      step++;
    }, mode === 'lobby' ? 520 : 380);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.bgmMode = 'none';
  }
}
