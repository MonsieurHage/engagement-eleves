import type { Settings } from '../interfaces/types';

/**
 * Musique douce et grave entièrement synthétisée (WebAudio) : aucun son continu,
 * aucun fichier externe, aucun téléchargement. Quelques notes
 * espacées dans le registre grave, avec attaque lente et extinction douce.
 * Désactivable à tout moment depuis Paramètres.
 */
class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private timer: number | null = null;
  private settings: Settings | null = null;
  private step = 0;

  init(settings: Settings): void {
    this.settings = settings;
  }

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.12;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Une note courte, ronde, sans attaque brutale ni prolongement continu. */
  private note(frequency: number, at: number, duration: number, level: number, grave = false): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const halo = ctx.createOscillator();
    const envelope = ctx.createGain();
    const haloGain = ctx.createGain();

    osc.type = grave ? 'sine' : 'triangle';
    osc.frequency.value = frequency;
    halo.type = 'sine';
    halo.frequency.value = frequency * 2;
    haloGain.gain.value = grave ? 0.08 : 0.18;

    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + 0.28);
    envelope.gain.setValueAtTime(level, at + duration * 0.45);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(envelope);
    halo.connect(haloGain).connect(envelope);
    envelope.connect(this.musicGain);
    osc.start(at);
    halo.start(at);
    osc.stop(at + duration + 0.05);
    halo.stop(at + duration + 0.05);
  }

  startMusic(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.timer !== null) return;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.9;
    const softness = ctx.createBiquadFilter();
    softness.type = 'lowpass';
    softness.frequency.value = 820;
    softness.Q.value = 0.4;
    this.musicGain.connect(softness).connect(this.master);

    // Registre grave : la, do, ré, mi, sol, fa. Une note toutes les deux secondes.
    const melody = [110, 130.81, 146.83, 164.81, 196, 174.61, 146.83, 130.81];
    const basses = [55, 65.41, 73.42, 65.41];
    this.timer = window.setInterval(() => {
      if (!this.settings?.music || !this.ctx || !this.musicGain) return;
      const step = this.step;
      this.step += 1;
      const now = this.ctx.currentTime;
      if (step % 2 === 0) {
        this.note(melody[(step / 2) % melody.length | 0] ?? 130.81, now, 1.8, 0.055);
      }
      if (step % 8 === 0) {
        this.note(basses[(step / 8) % basses.length | 0] ?? 65.41, now, 3.2, 0.03, true);
      }
    }, 1000);

    if (this.settings) this.applySettings(this.settings);
  }

  applySettings(settings: Settings): void {
    this.settings = settings;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(settings.music || settings.sfx ? 0.12 : 0, this.ctx.currentTime, 0.2);
    }
  }

  play(kind: 'blip' | 'validate' | 'soft' = 'blip'): void {
    if (!this.settings?.sfx) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'soft' ? 'sine' : 'triangle';
    osc.frequency.value = kind === 'validate' ? 660 : kind === 'soft' ? 330 : 520;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(kind === 'soft' ? 0.05 : 0.09, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.18);
  }
}

export const audio = new AudioSystem();
