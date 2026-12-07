import { useAudioStore } from '../state/useAudioStore';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

class SoundEngine {
  private bgm: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private started = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const audio = new Audio('/music.mp3');
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = useAudioStore.getState().volume;
      audio.addEventListener('play', () => useAudioStore.getState().setPlaying(true));
      audio.addEventListener('pause', () => useAudioStore.getState().setPlaying(false));
      this.bgm = audio;
    }
  }

  public startBgm(): void {
    const { enabled, volume } = useAudioStore.getState();
    if (!this.bgm || !enabled || !this.bgm.paused) return;
    this.bgm.volume = volume;
    const p = this.bgm.play();
    if (p && typeof p.then === 'function') {
      p.then(() => useAudioStore.getState().setPlaying(true)).catch(() =>
        useAudioStore.getState().setPlaying(false),
      );
    }
  }

  public unlock(): void {
    const { enabled } = useAudioStore.getState();
    if (enabled) this.startBgm();

    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended' && enabled) {
        this.ctx.resume();
      }
      return;
    }

    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.started = true;
    useAudioStore.getState().setUnlocked(true);

    this.master = this.ctx.createGain();
    this.master.gain.value = enabled ? 1 : 0;
    this.master.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.24;
    this.sfxGain.connect(this.master);

    // Subtle deep-space sub-harmonic telemetry drone
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.035;
    this.droneGain.connect(this.master);

    const droneOsc = this.ctx.createOscillator();
    const droneFilter = this.ctx.createBiquadFilter();
    droneOsc.type = 'sine';
    droneOsc.frequency.value = 55; // A1 sub-drone
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 110;
    droneOsc.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    droneOsc.start();
  }

  public playClick(pitch = 660): void {
    if (!useAudioStore.getState().enabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.08);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playWarp(duration = 1.8): void {
    if (!useAudioStore.getState().enabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const dur = clamp(duration * 0.75, 0.9, 1.9);

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + dur * 0.45);
    osc.frequency.exponentialRampToValueAtTime(105, now + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(860, now + dur * 0.4);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(523.25, now + dur * 0.65);
    chime.frequency.exponentialRampToValueAtTime(783.99, now + dur * 0.95);
    cg.gain.setValueAtTime(0.0001, now + dur * 0.65);
    cg.gain.linearRampToValueAtTime(0.11, now + dur * 0.72);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.35);

    chime.connect(cg);
    cg.connect(this.sfxGain);
    chime.start(now + dur * 0.65);
    chime.stop(now + dur + 0.4);
  }

  public playQuizTone(ok: boolean): void {
    if (!useAudioStore.getState().enabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const notes = ok ? [523.25, 659.25, 783.99] : [261.63, 220.0];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = ok ? 'sine' : 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public toggle(): boolean {
    const next = !useAudioStore.getState().enabled;
    useAudioStore.getState().setEnabled(next);

    if (next) {
      this.unlock();
      this.startBgm();
    } else if (this.bgm) {
      this.bgm.pause();
    }

    if (this.master && this.ctx) {
      if (this.ctx.state === 'suspended' && next) {
        this.ctx.resume();
      }
      this.master.gain.setTargetAtTime(next ? 1 : 0, this.ctx.currentTime, 0.08);
    }

    if (next) this.playClick(740);
    return next;
  }

  public suspendAll(): void {
    if (this.bgm && !this.bgm.paused) {
      this.bgm.pause();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  public stopBgm(): void {
    this.bgm?.pause();
  }

  public resumeAll(): void {
    if (!useAudioStore.getState().enabled) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.startBgm();
  }
}

export const soundEngine = new SoundEngine();