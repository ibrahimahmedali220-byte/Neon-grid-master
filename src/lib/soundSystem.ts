// Sound System with Web Audio API and Vibration

export type SoundPack = 'default' | 'retro' | 'scifi' | 'nature' | 'electronic';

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
};

class SoundSystem {
  private audioContext: AudioContext | null = null;
  private isMuted: boolean = false;
  private currentPack: SoundPack = 'default';

  constructor() {
    this.isMuted = localStorage.getItem('ttt-sound-muted') === 'true';
    this.currentPack = (localStorage.getItem('ttt-sound-pack') as SoundPack) || 'default';
  }

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as WebkitAudioWindow).webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API not supported');
      }
      this.audioContext = new AudioCtx();
    }
    return this.audioContext;
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
    if (this.isMuted) return;

    try {
      const ctx = this.getAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      gainNode.gain.setValueAtTime(volume, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch (e) {
      console.log('Audio not supported');
    }
  }

  // Vibration API helper
  private vibrate(pattern: number | number[]) {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Vibration not supported or blocked
      }
    }
  }

  setSoundPack(pack: string) {
    const validPack: SoundPack = pack in SOUND_PACKS ? (pack as SoundPack) : 'default';
    this.currentPack = validPack;
    localStorage.setItem('ttt-sound-pack', validPack);
  }

  getSoundPack(): SoundPack {
    return this.currentPack;
  }

  playMove() {
    const config = SOUND_PACKS[this.currentPack].move;
    this.playTone(config.frequency, config.duration, config.type, 0.2);
    this.vibrate(30);
  }

  playClick() {
    const config = SOUND_PACKS[this.currentPack].click;
    this.playTone(config.frequency, config.duration, config.type, 0.1);
    this.vibrate(15);
  }

  playWin() {
    if (this.isMuted) {
      this.vibrate([100, 50, 100, 50, 200]);
      return;
    }

    const config = SOUND_PACKS[this.currentPack].win;
    let delay = 0;
    config.notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, config.durations[i], config.type, 0.3), delay);
      delay += config.durations[i] * 1000;
    });
    
    this.vibrate([100, 50, 100, 50, 200]);
  }

  playLose() {
    if (this.isMuted) {
      this.vibrate([200, 100, 200]);
      return;
    }

    const config = SOUND_PACKS[this.currentPack].lose;
    let delay = 0;
    config.notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, config.durations[i], config.type, 0.3), delay);
      delay += config.durations[i] * 1000;
    });
    
    this.vibrate([200, 100, 200]);
  }

  playDraw() {
    if (this.isMuted) {
      this.vibrate([50, 50, 50]);
      return;
    }

    const config = SOUND_PACKS[this.currentPack].draw;
    let delay = 0;
    config.notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, config.durations[i], config.type, 0.2), delay);
      delay += config.durations[i] * 1000;
    });
    
    this.vibrate([50, 50, 50]);
  }

  playAchievement() {
    if (this.isMuted) {
      this.vibrate([100, 50, 100, 50, 100, 50, 200]);
      return;
    }

    const config = SOUND_PACKS[this.currentPack].achievement;
    let delay = 0;
    config.notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, config.durations[i], config.type, 0.35), delay);
      delay += config.durations[i] * 1000;
    });
    
    this.vibrate([100, 50, 100, 50, 100, 50, 200]);
  }

  playError() {
    const config = SOUND_PACKS[this.currentPack].error;
    this.playTone(config.frequency, config.duration, config.type, 0.25);
    this.vibrate([50, 30, 50]);
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    localStorage.setItem('ttt-sound-muted', String(this.isMuted));
    return this.isMuted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    localStorage.setItem('ttt-sound-muted', String(muted));
  }
}

export const soundSystem = new SoundSystem();
