// Sound System with Web Audio API and Vibration (Crash-Proof & Memory-Safe)

export type SoundPack =
  | 'default'
  | 'retro'
  | 'scifi'
  | 'nature'
  | 'electronic'
  | '8bit'
  | 'dubstep'
  | 'orchestral'
  | 'glitch'
  | 'laser'
  | 'cyberpunk'
  | 'lofi'
  | 'horror'
  | 'japanese'
  | 'space'
  | 'metal'
  | 'pop'
  | 'tribal'
  | 'jazz'
  | 'hiphop';

type WebkitAudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

interface SoundConfig {
  move: { frequency: number; duration: number; type: OscillatorType };
  click: { frequency: number; duration: number; type: OscillatorType };
  win: { notes: number[]; durations: number[]; type: OscillatorType };
  lose: { notes: number[]; durations: number[]; type: OscillatorType };
  draw: { notes: number[]; durations: number[]; type: OscillatorType };
  achievement: { notes: number[]; durations: number[]; type: OscillatorType };
  error: { frequency: number; duration: number; type: OscillatorType };
}

const SOUND_PACKS: Record<SoundPack, SoundConfig> = {
  default: {
    move: { frequency: 600, duration: 0.1, type: 'sine' },
    click: { frequency: 800, duration: 0.05, type: 'square' },
    win: { notes: [523, 659, 784, 1047], durations: [0.15, 0.15, 0.15, 0.3], type: 'sine' },
    lose: { notes: [400, 350, 300], durations: [0.2, 0.2, 0.3], type: 'sine' },
    draw: { notes: [440, 440], durations: [0.15, 0.15], type: 'sine' },
    achievement: { notes: [523, 659, 784, 880, 1047], durations: [0.1, 0.1, 0.1, 0.1, 0.4], type: 'sine' },
    error: { frequency: 200, duration: 0.3, type: 'square' },
  },
  retro: {
    move: { frequency: 440, duration: 0.08, type: 'square' },
    click: { frequency: 1200, duration: 0.03, type: 'square' },
    win: { notes: [262, 330, 392, 523], durations: [0.1, 0.1, 0.1, 0.2], type: 'square' },
    lose: { notes: [200, 150, 100], durations: [0.15, 0.15, 0.25], type: 'square' },
    draw: { notes: [330, 330], durations: [0.1, 0.1], type: 'square' },
    achievement: { notes: [262, 330, 392, 523, 659], durations: [0.08, 0.08, 0.08, 0.08, 0.3], type: 'square' },
    error: { frequency: 150, duration: 0.25, type: 'square' },
  },
  scifi: {
    move: { frequency: 1200, duration: 0.05, type: 'sawtooth' },
    click: { frequency: 2000, duration: 0.02, type: 'sawtooth' },
    win: { notes: [800, 1000, 1200, 1600], durations: [0.1, 0.1, 0.1, 0.25], type: 'sawtooth' },
    lose: { notes: [600, 400, 200], durations: [0.15, 0.15, 0.2], type: 'sawtooth' },
    draw: { notes: [700, 700], durations: [0.12, 0.12], type: 'sawtooth' },
    achievement: { notes: [800, 1000, 1200, 1400, 1800], durations: [0.08, 0.08, 0.08, 0.08, 0.3], type: 'sawtooth' },
    error: { frequency: 180, duration: 0.2, type: 'sawtooth' },
  },
  nature: {
    move: { frequency: 300, duration: 0.15, type: 'sine' },
    click: { frequency: 500, duration: 0.08, type: 'sine' },
    win: { notes: [400, 500, 600, 800], durations: [0.2, 0.2, 0.2, 0.4], type: 'sine' },
    lose: { notes: [350, 300, 250], durations: [0.25, 0.25, 0.35], type: 'sine' },
    draw: { notes: [380, 380], durations: [0.2, 0.2], type: 'sine' },
    achievement: { notes: [400, 500, 600, 700, 900], durations: [0.15, 0.15, 0.15, 0.15, 0.5], type: 'sine' },
    error: { frequency: 220, duration: 0.35, type: 'sine' },
  },
  electronic: {
    move: { frequency: 880, duration: 0.06, type: 'triangle' },
    click: { frequency: 1500, duration: 0.03, type: 'triangle' },
    win: { notes: [660, 880, 1100, 1320], durations: [0.08, 0.08, 0.08, 0.2], type: 'triangle' },
    lose: { notes: [500, 400, 300], durations: [0.12, 0.12, 0.18], type: 'triangle' },
    draw: { notes: [550, 550], durations: [0.1, 0.1], type: 'triangle' },
    achievement: { notes: [660, 880, 1100, 1320, 1540], durations: [0.06, 0.06, 0.06, 0.06, 0.25], type: 'triangle' },
    error: { frequency: 190, duration: 0.22, type: 'triangle' },
  },
  '8bit': {
    move: { frequency: 523, duration: 0.07, type: 'square' },
    click: { frequency: 1046, duration: 0.03, type: 'square' },
    win: { notes: [523, 659, 784, 1046], durations: [0.08, 0.08, 0.08, 0.22], type: 'square' },
    lose: { notes: [392, 330, 262], durations: [0.12, 0.12, 0.22], type: 'square' },
    draw: { notes: [440, 392], durations: [0.1, 0.12], type: 'square' },
    achievement: { notes: [523, 659, 784, 1046, 1318], durations: [0.07, 0.07, 0.07, 0.07, 0.25], type: 'square' },
    error: { frequency: 140, duration: 0.2, type: 'square' },
  },
  dubstep: {
    move: { frequency: 220, duration: 0.1, type: 'sawtooth' },
    click: { frequency: 440, duration: 0.04, type: 'sawtooth' },
    win: { notes: [220, 330, 440, 660], durations: [0.1, 0.1, 0.12, 0.28], type: 'sawtooth' },
    lose: { notes: [180, 140, 100], durations: [0.15, 0.15, 0.25], type: 'sawtooth' },
    draw: { notes: [220, 220], durations: [0.12, 0.12], type: 'sawtooth' },
    achievement: { notes: [220, 330, 440, 550, 880], durations: [0.08, 0.08, 0.08, 0.1, 0.3], type: 'sawtooth' },
    error: { frequency: 110, duration: 0.25, type: 'sawtooth' },
  },
  orchestral: {
    move: { frequency: 440, duration: 0.12, type: 'triangle' },
    click: { frequency: 660, duration: 0.05, type: 'sine' },
    win: { notes: [440, 554, 659, 880], durations: [0.15, 0.15, 0.15, 0.35], type: 'triangle' },
    lose: { notes: [392, 349, 293], durations: [0.18, 0.18, 0.3], type: 'triangle' },
    draw: { notes: [440, 440], durations: [0.15, 0.15], type: 'triangle' },
    achievement: { notes: [440, 554, 659, 880, 1108], durations: [0.1, 0.1, 0.1, 0.12, 0.35], type: 'triangle' },
    error: { frequency: 185, duration: 0.28, type: 'triangle' },
  },
  glitch: {
    move: { frequency: 1400, duration: 0.04, type: 'square' },
    click: { frequency: 1900, duration: 0.02, type: 'sawtooth' },
    win: { notes: [900, 1200, 750, 1500], durations: [0.07, 0.07, 0.07, 0.2], type: 'sawtooth' },
    lose: { notes: [500, 300, 180], durations: [0.1, 0.1, 0.2], type: 'square' },
    draw: { notes: [650, 550], durations: [0.08, 0.08], type: 'square' },
    achievement: { notes: [900, 1350, 1100, 1600, 2000], durations: [0.06, 0.06, 0.06, 0.08, 0.22], type: 'sawtooth' },
    error: { frequency: 160, duration: 0.18, type: 'sawtooth' },
  },
  laser: {
    move: { frequency: 1600, duration: 0.05, type: 'sawtooth' },
    click: { frequency: 2200, duration: 0.02, type: 'sine' },
    win: { notes: [1000, 1250, 1500, 2000], durations: [0.08, 0.08, 0.08, 0.22], type: 'sawtooth' },
    lose: { notes: [700, 500, 300], durations: [0.12, 0.12, 0.2], type: 'sawtooth' },
    draw: { notes: [850, 850], durations: [0.1, 0.1], type: 'sine' },
    achievement: { notes: [1000, 1250, 1500, 1750, 2200], durations: [0.07, 0.07, 0.07, 0.08, 0.25], type: 'sawtooth' },
    error: { frequency: 210, duration: 0.2, type: 'sawtooth' },
  },
  cyberpunk: {
    move: { frequency: 740, duration: 0.07, type: 'sawtooth' },
    click: { frequency: 1320, duration: 0.03, type: 'triangle' },
    win: { notes: [587, 740, 880, 1174], durations: [0.1, 0.1, 0.1, 0.25], type: 'sawtooth' },
    lose: { notes: [440, 370, 293], durations: [0.14, 0.14, 0.24], type: 'sawtooth' },
    draw: { notes: [523, 493], durations: [0.12, 0.12], type: 'triangle' },
    achievement: { notes: [587, 740, 880, 1174, 1480], durations: [0.08, 0.08, 0.08, 0.1, 0.3], type: 'sawtooth' },
    error: { frequency: 175, duration: 0.22, type: 'sawtooth' },
  },
  lofi: {
    move: { frequency: 350, duration: 0.12, type: 'sine' },
    click: { frequency: 520, duration: 0.05, type: 'sine' },
    win: { notes: [349, 440, 523, 659], durations: [0.18, 0.18, 0.18, 0.35], type: 'sine' },
    lose: { notes: [330, 293, 246], durations: [0.2, 0.2, 0.3], type: 'sine' },
    draw: { notes: [349, 349], durations: [0.16, 0.16], type: 'sine' },
    achievement: { notes: [349, 440, 523, 659, 784], durations: [0.14, 0.14, 0.14, 0.14, 0.38], type: 'sine' },
    error: { frequency: 195, duration: 0.28, type: 'sine' },
  },
  horror: {
    move: { frequency: 260, duration: 0.12, type: 'triangle' },
    click: { frequency: 390, duration: 0.05, type: 'triangle' },
    win: { notes: [293, 349, 415, 587], durations: [0.16, 0.16, 0.16, 0.3], type: 'triangle' },
    lose: { notes: [246, 207, 164], durations: [0.22, 0.22, 0.35], type: 'sawtooth' },
    draw: { notes: [233, 220], durations: [0.18, 0.18], type: 'triangle' },
    achievement: { notes: [293, 349, 440, 523, 659], durations: [0.12, 0.12, 0.12, 0.14, 0.32], type: 'triangle' },
    error: { frequency: 130, duration: 0.3, type: 'sawtooth' },
  },
  japanese: {
    move: { frequency: 587, duration: 0.11, type: 'sine' },
    click: { frequency: 880, duration: 0.04, type: 'sine' },
    win: { notes: [523, 587, 784, 1046], durations: [0.15, 0.15, 0.15, 0.35], type: 'sine' },
    lose: { notes: [440, 392, 293], durations: [0.18, 0.18, 0.3], type: 'sine' },
    draw: { notes: [523, 523], durations: [0.15, 0.15], type: 'sine' },
    achievement: { notes: [523, 587, 784, 880, 1174], durations: [0.12, 0.12, 0.12, 0.14, 0.35], type: 'sine' },
    error: { frequency: 220, duration: 0.25, type: 'sine' },
  },
  space: {
    move: { frequency: 480, duration: 0.14, type: 'sine' },
    click: { frequency: 960, duration: 0.05, type: 'triangle' },
    win: { notes: [480, 600, 720, 960], durations: [0.16, 0.16, 0.16, 0.36], type: 'sine' },
    lose: { notes: [420, 320, 220], durations: [0.2, 0.2, 0.32], type: 'sine' },
    draw: { notes: [480, 480], durations: [0.16, 0.16], type: 'sine' },
    achievement: { notes: [480, 600, 720, 960, 1200], durations: [0.12, 0.12, 0.12, 0.14, 0.38], type: 'sine' },
    error: { frequency: 170, duration: 0.3, type: 'triangle' },
  },
  metal: {
    move: { frequency: 330, duration: 0.08, type: 'sawtooth' },
    click: { frequency: 660, duration: 0.03, type: 'square' },
    win: { notes: [330, 440, 554, 659], durations: [0.09, 0.09, 0.09, 0.24], type: 'sawtooth' },
    lose: { notes: [262, 220, 165], durations: [0.14, 0.14, 0.25], type: 'sawtooth' },
    draw: { notes: [293, 293], durations: [0.1, 0.1], type: 'square' },
    achievement: { notes: [330, 440, 554, 659, 880], durations: [0.08, 0.08, 0.08, 0.1, 0.26], type: 'sawtooth' },
    error: { frequency: 120, duration: 0.24, type: 'sawtooth' },
  },
  pop: {
    move: { frequency: 659, duration: 0.08, type: 'triangle' },
    click: { frequency: 987, duration: 0.04, type: 'sine' },
    win: { notes: [523, 659, 784, 1047], durations: [0.1, 0.1, 0.1, 0.25], type: 'triangle' },
    lose: { notes: [440, 392, 330], durations: [0.14, 0.14, 0.22], type: 'triangle' },
    draw: { notes: [523, 523], durations: [0.12, 0.12], type: 'triangle' },
    achievement: { notes: [523, 659, 784, 987, 1047], durations: [0.08, 0.08, 0.08, 0.08, 0.28], type: 'triangle' },
    error: { frequency: 230, duration: 0.22, type: 'triangle' },
  },
  tribal: {
    move: { frequency: 280, duration: 0.09, type: 'triangle' },
    click: { frequency: 420, duration: 0.04, type: 'triangle' },
    win: { notes: [280, 350, 420, 560], durations: [0.1, 0.1, 0.1, 0.25], type: 'triangle' },
    lose: { notes: [240, 200, 160], durations: [0.14, 0.14, 0.24], type: 'triangle' },
    draw: { notes: [280, 280], durations: [0.12, 0.12], type: 'triangle' },
    achievement: { notes: [280, 350, 420, 560, 700], durations: [0.08, 0.08, 0.08, 0.1, 0.28], type: 'triangle' },
    error: { frequency: 145, duration: 0.24, type: 'triangle' },
  },
  jazz: {
    move: { frequency: 493, duration: 0.1, type: 'sine' },
    click: { frequency: 740, duration: 0.04, type: 'sine' },
    win: { notes: [440, 554, 659, 784], durations: [0.14, 0.14, 0.14, 0.3], type: 'sine' },
    lose: { notes: [392, 349, 293], durations: [0.18, 0.18, 0.28], type: 'sine' },
    draw: { notes: [440, 466], durations: [0.14, 0.14], type: 'sine' },
    achievement: { notes: [440, 554, 659, 784, 987], durations: [0.1, 0.1, 0.1, 0.12, 0.32], type: 'sine' },
    error: { frequency: 210, duration: 0.24, type: 'sine' },
  },
  hiphop: {
    move: { frequency: 260, duration: 0.08, type: 'triangle' },
    click: { frequency: 600, duration: 0.03, type: 'square' },
    win: { notes: [262, 349, 440, 523], durations: [0.1, 0.1, 0.1, 0.25], type: 'triangle' },
    lose: { notes: [220, 196, 146], durations: [0.14, 0.14, 0.24], type: 'triangle' },
    draw: { notes: [262, 262], durations: [0.1, 0.1], type: 'triangle' },
    achievement: { notes: [262, 349, 440, 523, 698], durations: [0.08, 0.08, 0.08, 0.1, 0.28], type: 'triangle' },
    error: { frequency: 135, duration: 0.22, type: 'square' },
  },
};

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

class SoundSystem {
  private audioContext: AudioContext | null = null;
  private isMuted: boolean = false;
  private currentPack: SoundPack = 'default';

  constructor() {
    this.isMuted = safeStorageGet('ttt-sound-muted') === 'true';
    const savedPack = safeStorageGet('ttt-sound-pack');
    this.currentPack = savedPack && savedPack in SOUND_PACKS ? (savedPack as SoundPack) : 'default';
  }

  private getPackConfig(): SoundConfig {
    return SOUND_PACKS[this.currentPack] ?? SOUND_PACKS.default;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        const AudioCtx = window.AudioContext || (window as WebkitAudioWindow).webkitAudioContext;
        if (!AudioCtx) return null;
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }
      return this.audioContext;
    } catch {
      return null;
    }
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
    if (this.isMuted) return;

    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      const safeVol = Math.max(0.01, Math.min(1, volume));
      const safeDur = Math.max(0.02, duration);
      gainNode.gain.setValueAtTime(safeVol, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + safeDur);

      oscillator.onended = () => {
        try {
          oscillator.disconnect();
          gainNode.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + safeDur);
    } catch {
      // Audio playback blocked or unavailable
    }
  }

  private vibrate(pattern: number | number[]) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Vibration not supported or blocked
      }
    }
  }

  setSoundPack(pack: string) {
    const validPack: SoundPack = pack in SOUND_PACKS ? (pack as SoundPack) : 'default';
    this.currentPack = validPack;
    safeStorageSet('ttt-sound-pack', validPack);
  }

  getSoundPack(): SoundPack {
    return this.currentPack;
  }

  playMove() {
    const config = this.getPackConfig().move;
    this.playTone(config.frequency, config.duration, config.type, 0.2);
    this.vibrate(30);
  }

  playClick() {
    const config = this.getPackConfig().click;
    this.playTone(config.frequency, config.duration, config.type, 0.1);
    this.vibrate(15);
  }

  playWin() {
    if (this.isMuted) {
      this.vibrate([100, 50, 100, 50, 200]);
      return;
    }

    const config = this.getPackConfig().win;
    let delay = 0;
    config.notes.forEach((note, i) => {
      const dur = config.durations[i] ?? 0.15;
      setTimeout(() => this.playTone(note, dur, config.type, 0.3), delay);
      delay += dur * 1000;
    });

    this.vibrate([100, 50, 100, 50, 200]);
  }

  playLose() {
    if (this.isMuted) {
      this.vibrate([200, 100, 200]);
      return;
    }

    const config = this.getPackConfig().lose;
    let delay = 0;
    config.notes.forEach((note, i) => {
      const dur = config.durations[i] ?? 0.2;
      setTimeout(() => this.playTone(note, dur, config.type, 0.3), delay);
      delay += dur * 1000;
    });

    this.vibrate([200, 100, 200]);
  }

  playDraw() {
    if (this.isMuted) {
      this.vibrate([50, 50, 50]);
      return;
    }

    const config = this.getPackConfig().draw;
    let delay = 0;
    config.notes.forEach((note, i) => {
      const dur = config.durations[i] ?? 0.15;
      setTimeout(() => this.playTone(note, dur, config.type, 0.2), delay);
      delay += dur * 1000;
    });

    this.vibrate([50, 50, 50]);
  }

  playAchievement() {
    if (this.isMuted) {
      this.vibrate([100, 50, 100, 50, 100, 50, 200]);
      return;
    }

    const config = this.getPackConfig().achievement;
    let delay = 0;
    config.notes.forEach((note, i) => {
      const dur = config.durations[i] ?? 0.12;
      setTimeout(() => this.playTone(note, dur, config.type, 0.35), delay);
      delay += dur * 1000;
    });

    this.vibrate([100, 50, 100, 50, 100, 50, 200]);
  }

  playError() {
    const config = this.getPackConfig().error;
    this.playTone(config.frequency, config.duration, config.type, 0.25);
    this.vibrate([50, 30, 50]);
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    safeStorageSet('ttt-sound-muted', String(this.isMuted));
    return this.isMuted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    safeStorageSet('ttt-sound-muted', String(muted));
  }
}

export const soundSystem = new SoundSystem();
