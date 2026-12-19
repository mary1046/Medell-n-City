import { VehicleCategory } from './types';

export class ColombianAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private radioTimer: number | null = null;
  private lastCrashMs = 0;
  private beatStep = 0;

  public muted = false;
  public radioOn = false;
  public stationIndex = 0;
  public readonly stations = ['MEDELLÍN FLOW', 'CUMBIA PAISA', 'SALSA BRAVA'];

  public unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.7;
        this.masterGain.connect(this.ctx.destination);
        this.setupEngine();
        this.setupSiren();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Audio unavailable
    }
  }

  private setupEngine() {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 60;

    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = 'triangle';
    this.engineSub.frequency.value = 30;

    this.engineOsc.connect(filter);
    this.engineSub.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc.start();
    this.engineSub.start();
  }

  private setupSiren() {
    if (!this.ctx || !this.masterGain) return;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'square';
    this.sirenOsc.frequency.value = 680;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    this.sirenOsc.connect(filter);
    filter.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOsc.start();
  }

  public updateEngine(
    inVehicle: boolean,
    category: VehicleCategory,
    speedAbs: number,
    rpmRatio: number,
    policeActive: boolean,
    timeSec: number
  ) {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineSub || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;
    if (inVehicle && !this.muted) {
      let targetFreq = 52 + rpmRatio * 96 + Math.min(35, speedAbs * 0.9);
      let targetVol = 0.042 + Math.min(0.055, speedAbs * 0.0018 + rpmRatio * 0.025);
      if (category === 'heli') {
        targetFreq = 34 + Math.sin(timeSec * 28) * 10 + rpmRatio * 20;
        targetVol = 0.068;
      } else if (category === 'plane') {
        targetFreq = 82 + speedAbs * 1.4;
        targetVol = 0.06;
      } else if (category === 'boat') {
        targetFreq = 44 + speedAbs * 1.6;
        targetVol = 0.05;
      }
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineSub.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.1);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.15);
    }

    if (policeActive && !this.muted) {
      const wail = 660 + Math.sin(timeSec * 4.5) * 230;
      this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.018, now, 0.15);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.18);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.05);
    }
  }

  public toggleRadio(): string {
    this.unlock();
    if (!this.radioOn) {
      this.radioOn = true;
      this.startRadioLoop();
    } else {
      this.stationIndex = (this.stationIndex + 1) % (this.stations.length + 1);
      if (this.stationIndex === this.stations.length) {
        this.radioOn = false;
        this.stationIndex = 0;
        this.stopRadioLoop();
      }
    }
    return this.radioOn ? this.stations[this.stationIndex] : 'RADIO OFF';
  }

  private startRadioLoop() {
    this.stopRadioLoop();
    const stepMs = 210;
    this.radioTimer = window.setInterval(() => {
      if (!this.radioOn || this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.beatStep % 16;
      this.beatStep++;

      if (this.stationIndex === 0) {
        if (step % 4 === 0) this.playKick(now, 0.13);
        if (step === 3 || step === 6 || step === 11 || step === 14) this.playSnare(now, 0.07);
        if (step % 2 === 0) this.playBass(now, [73.4, 73.4, 87.3, 65.4][(step >> 2) % 4], 0.085);
      } else if (this.stationIndex === 1) {
        if (step % 4 === 0) this.playKick(now, 0.11);
        if (step % 2 === 1) this.playHat(now, 0.025);
        if (step % 4 === 0 || step % 4 === 3) {
          this.playBass(now, [110, 130.8, 146.8, 130.8][(step >> 2) % 4], 0.075);
        }
      } else {
        if (step % 2 === 0) this.playHat(now, 0.028);
        if (step === 0 || step === 3 || step === 6 || step === 10 || step === 12) this.playRim(now, 0.055);
        if (step === 0 || step === 6 || step === 12) this.playBass(now, [98, 123.5, 146.8][(step >> 2) % 3], 0.075);
      }
    }, stepMs);
  }

  private stopRadioLoop() {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  private playKick(now: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playSnare(now: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.07);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  private playHat(now: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(5200, now);
    g.gain.setValueAtTime(vol * 0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private playRim(now: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private playBass(now: number, freq: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 260;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playHorn() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const flt = this.ctx!.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1400;
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(flt);
      flt.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  public playPunch(hit = true) {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = hit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hit ? 180 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(hit ? 42 : 95, now + (hit ? 0.1 : 0.06));
    g.gain.setValueAtTime(hit ? 0.22 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (hit ? 0.12 : 0.07));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCrash(intensity = 0.6) {
    const nowMs = performance.now();
    if (nowMs - this.lastCrashMs < 180) return;
    this.lastCrashMs = nowMs;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.28, 0.08 + intensity * 0.18);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playDoor() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.09);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playMissionComplete() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.085);
      g.gain.setValueAtTime(0.14, now + i * 0.085);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.38);
    });
  }

  public playPurchase() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      g.gain.setValueAtTime(0.11, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.22);
    });
  }

  public dispose() {
    this.stopRadioLoop();
    try {
      this.engineOsc?.stop();
      this.engineSub?.stop();
      this.sirenOsc?.stop();
      this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
  }
}
