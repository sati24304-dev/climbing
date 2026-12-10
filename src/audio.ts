import { Howl, Howler } from 'howler';

type SfxKey =
  | 'climb_step'
  | 'sidestep'
  | 'warning'
  | 'rock_hit'
  | 'fall_gameover'
  | 'summit_fanfare'
  | 'summit_cheer'
  | 'confetti_pop'
  | 'ui_click'
  | 'gem_pickup'
  | 'mole_pop';

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxKey, Howl>> = {};
  private unlocked = false;
  private muted = false;
  private bgmWanted = false;
  private lastWarningTime = 0;
  private lastMolePopTime = 0;
  private finaleTimeouts: number[] = [];

  constructor() {
    this.bgm = new Howl({
      src: ['assets/audio/bgm_climb.mp3'],
      loop: true,
      volume: 0.38,
      preload: true,
    });

    const sfxConfig: Record<SfxKey, { src: string; volume: number }> = {
      climb_step: { src: 'assets/audio/climb_step.wav', volume: 0.36 },
      sidestep: { src: 'assets/audio/sidestep.wav', volume: 0.55 },
      warning: { src: 'assets/audio/warning.wav', volume: 0.34 },
      rock_hit: { src: 'assets/audio/rock_hit.wav', volume: 0.72 },
      fall_gameover: { src: 'assets/audio/fall_gameover.wav', volume: 0.65 },
      summit_fanfare: { src: 'assets/audio/summit_fanfare.wav', volume: 0.80 },
      summit_cheer: { src: 'assets/audio/summit_cheer.mp3', volume: 0.68 },
      confetti_pop: { src: 'assets/audio/confetti_pop.wav', volume: 0.62 },
      ui_click: { src: 'assets/audio/ui_click.wav', volume: 0.45 },
      gem_pickup: { src: 'assets/audio/gem_pickup.wav', volume: 0.62 },
      mole_pop: { src: 'assets/audio/mole_pop.wav', volume: 0.46 },
    };

    for (const key of Object.keys(sfxConfig) as SfxKey[]) {
      const cfg = sfxConfig[key];
      this.sfx[key] = new Howl({
        src: [cfg.src],
        volume: cfg.volume,
        preload: true,
      });
    }
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume();
      }
    } catch {
      // Ignore audio context resume errors
    }
    if (this.bgmWanted && this.bgm && !this.bgm.playing() && !this.muted) {
      this.bgm.play();
    }
  }

  public startBgm(): void {
    this.bgmWanted = true;
    if (!this.unlocked || this.muted || !this.bgm) return;
    if (!this.bgm.playing()) {
      this.bgm.volume(0.38);
      this.bgm.play();
    }
  }

  public stopBgm(): void {
    this.bgmWanted = false;
    if (this.bgm && this.bgm.playing()) {
      this.bgm.stop();
    }
  }

  public setBgmDuck(ducked: boolean): void {
    if (!this.bgm) return;
    this.bgm.volume(ducked ? 0.14 : 0.38);
  }

  public play(key: SfxKey): void {
    if (!this.unlocked || this.muted) return;
    if (key === 'warning') {
      const now = performance.now();
      if (now - this.lastWarningTime < 260) return;
      this.lastWarningTime = now;
    } else if (key === 'mole_pop') {
      const now = performance.now();
      if (now - this.lastMolePopTime < 180) return;
      this.lastMolePopTime = now;
    }
    const sound = this.sfx[key];
    if (sound) {
      sound.play();
    }
  }

  /**
   * Triggers the full concert-finale audio celebration:
   * triumphant fanfare + energetic crowd cheering & applause + twin stage confetti cannon blasts
   * + sparkling WebAudio chime shimmer.
   */
  public playSummitFinale(): void {
    this.stopSummitFinale();
    if (!this.unlocked || this.muted) return;
    this.play('summit_fanfare');
    this.play('summit_cheer');
    this.play('confetti_pop');
    this.playSynthSparkleArpeggio();

    const t1 = window.setTimeout(() => {
      if (!this.muted) this.play('confetti_pop');
    }, 220);
    const t2 = window.setTimeout(() => {
      if (!this.muted) this.playSynthSparkleArpeggio();
    }, 920);
    this.finaleTimeouts.push(t1, t2);
  }

  public stopSummitFinale(): void {
    for (let i = 0; i < this.finaleTimeouts.length; i++) {
      window.clearTimeout(this.finaleTimeouts[i]);
    }
    this.finaleTimeouts.length = 0;
    this.sfx.summit_cheer?.stop();
    this.sfx.summit_fanfare?.stop();
  }

  /**
   * Lightweight procedural WebAudio star-chime arpeggio layered over confetti bursts.
   */
  public playSynthSparkleArpeggio(): void {
    if (!this.unlocked || this.muted) return;
    const ctx = Howler.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const notes = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.065, now + i * 0.055 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.36);
      }
    } catch {
      // Ignore WebAudio scheduling errors
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgmWanted && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }
}
