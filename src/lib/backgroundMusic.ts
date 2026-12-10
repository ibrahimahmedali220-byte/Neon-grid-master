/**
 * Background Music System
 * Handles non-stop looping background music with fade effects and volume control.
 * Hardened against NaN volume exceptions, Web Audio node leaks, and interval leaks.
 */

export interface MusicTrack {
  id: string;
  name: string;
  file: string;
}

type WebkitAudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'relaxing-calm',
    name: '🎵 Relaxing Calm',
    file: '/audio/relaxing-calm.m4a',
  },
  {
    id: 'playful-kids',
    name: '🎪 Playful Kids',
    file: 'SYNTH:playful',
  },
  {
    id: 'happy-adventure',
    name: '🌈 Happy Adventure',
    file: 'SYNTH:adventure',
  },
  {
    id: 'gentle-lullaby',
    name: '🌙 Gentle Lullaby',
    file: 'SYNTH:lullaby',
  },
];

const DEFAULT_TRACK_ID = 'relaxing-calm';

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
    // Ignore storage quota or private browsing errors
  }
}

function clampVolume(vol: number): number {
  if (!Number.isFinite(vol)) return 0.5;
  return Math.max(0, Math.min(1, vol));
}

class SynthMusicPlayer {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;

  private melodies: Record<string, { notes: number[]; tempo: number; waveform: OscillatorType }> = {
    playful: {
      notes: [523, 587, 659, 698, 784, 698, 659, 587, 523, 440, 494, 523, 587, 659, 784, 880],
      tempo: 250,
      waveform: 'triangle',
    },
    adventure: {
      notes: [392, 440, 494, 523, 587, 659, 587, 523, 494, 523, 587, 659, 784, 659, 587, 494],
      tempo: 300,
      waveform: 'sine',
    },
    lullaby: {
      notes: [262, 330, 392, 330, 262, 330, 392, 523, 494, 440, 392, 330, 262, 294, 330, 262],
      tempo: 500,
      waveform: 'sine',
    },
  };

  start(type: string, volume: number) {
    this.stop();
    const melody = this.melodies[type];
    if (!melody || typeof window === 'undefined') return;

    try {
      const AudioCtx = window.AudioContext || (window as WebkitAudioWindow).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.connect(this.ctx.destination);
      this.gainNode.gain.value = clampVolume(volume) * 0.15;
      this.isPlaying = true;

      let noteIndex = 0;
      const playNote = () => {
        if (!this.ctx || !this.gainNode || !this.isPlaying || this.ctx.state === 'closed') return;
        if (typeof document !== 'undefined' && document.hidden) return;
        try {
          if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          osc.type = melody.waveform;
          osc.frequency.value = melody.notes[noteIndex % melody.notes.length];
          const now = this.ctx.currentTime;
          const durSec = melody.tempo / 1000;
          noteGain.gain.setValueAtTime(0, now);
          noteGain.gain.linearRampToValueAtTime(1, now + 0.05);
          noteGain.gain.linearRampToValueAtTime(0, now + durSec * 0.8);
          osc.connect(noteGain);
          noteGain.connect(this.gainNode);
          osc.onended = () => {
            try {
              osc.disconnect();
              noteGain.disconnect();
            } catch {
              // Ignore cleanup errors
            }
          };
          osc.start(now);
          osc.stop(now + durSec);
          noteIndex++;
        } catch {
          // Ignore transient audio scheduling errors
        }
      };

      playNote();
      this.intervalId = setInterval(playNote, melody.tempo);
    } catch {
      this.stop();
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.gainNode = null;
  }

  setVolume(vol: number) {
    if (this.gainNode) {
      this.gainNode.gain.value = clampVolume(vol) * 0.15;
    }
  }

  getIsPlaying() {
    return this.isPlaying;
  }
}

class BackgroundMusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.5;
  private isInitialized: boolean = false;
  private currentTrackId: string = DEFAULT_TRACK_ID;
  private synthPlayer = new SynthMusicPlayer();
  private isSynthTrack = false;
  private fadeInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.loadPreferences();
  }

  private clearFade(): void {
    if (this.fadeInterval) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
  }

  private loadPreferences(): void {
    const savedMuted = safeStorageGet('ttt-music-muted');
    const savedVolume = safeStorageGet('ttt-music-volume');
    const savedTrack = safeStorageGet('ttt-music-track');

    if (savedMuted !== null) this.isMuted = savedMuted === 'true';
    if (savedVolume !== null) this.volume = clampVolume(parseFloat(savedVolume));
    if (savedTrack !== null) {
      const trackExists = MUSIC_TRACKS.some((t) => t.id === savedTrack);
      this.currentTrackId = trackExists ? savedTrack : DEFAULT_TRACK_ID;
    }
  }

  private savePreferences(): void {
    safeStorageSet('ttt-music-muted', String(this.isMuted));
    safeStorageSet('ttt-music-volume', String(this.volume));
    safeStorageSet('ttt-music-track', this.currentTrackId);
  }

  getCurrentTrack(): MusicTrack {
    return MUSIC_TRACKS.find((t) => t.id === this.currentTrackId) || MUSIC_TRACKS[0];
  }

  getTracks(): MusicTrack[] {
    return MUSIC_TRACKS;
  }

  private initAudio(forceNewTrack: boolean = false): void {
    if (this.isInitialized && !forceNewTrack) return;

    this.clearFade();
    this.synthPlayer.stop();
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.src = '';
      } catch {
        // Ignore cleanup errors
      }
    }

    const track = this.getCurrentTrack();
    this.isSynthTrack = track.file.startsWith('SYNTH:');

    if (!this.isSynthTrack && typeof Audio !== 'undefined') {
      try {
        this.audio = new Audio(track.file);
        this.audio.loop = true;
        this.audio.volume = this.isMuted ? 0 : clampVolume(this.volume);
        this.audio.preload = 'none';
      } catch {
        this.audio = null;
      }
    } else {
      this.audio = null;
    }

    this.isInitialized = true;
  }

  async setTrack(trackId: string): Promise<void> {
    const trackExists = MUSIC_TRACKS.some((t) => t.id === trackId);
    if (!trackExists) return;

    const wasPlaying = this.getIsPlaying();
    this.currentTrackId = trackId;
    this.savePreferences();

    this.clearFade();
    this.synthPlayer.stop();
    if (this.audio) {
      try {
        this.audio.pause();
      } catch {
        // Ignore
      }
    }

    this.isInitialized = false;
    if (wasPlaying || !this.isMuted) {
      this.initAudio(true);
      if (!this.isMuted) await this.start();
    } else {
      this.initAudio(true);
    }
  }

  async start(): Promise<void> {
    if (this.isMuted) return;
    this.initAudio();

    if (this.isSynthTrack) {
      const type = this.getCurrentTrack().file.replace('SYNTH:', '');
      this.synthPlayer.start(type, this.volume);
      return;
    }

    if (!this.audio) return;
    try {
      this.audio.volume = 0;
      await this.audio.play();
      this.fadeIn();
    } catch {
      // Autoplay blocked by browser policy
    }
  }

  private fadeIn(): void {
    this.clearFade();
    if (!this.audio) return;
    const targetVol = clampVolume(this.volume);
    if (targetVol <= 0.01) {
      this.audio.volume = targetVol;
      return;
    }
    let currentVol = 0;
    const step = Math.max(0.01, targetVol / 20);
    this.fadeInterval = setInterval(() => {
      if (!this.audio) {
        this.clearFade();
        return;
      }
      if (currentVol < targetVol) {
        currentVol = Math.min(currentVol + step, targetVol);
        this.audio.volume = clampVolume(currentVol);
      } else {
        this.clearFade();
      }
    }, 50);
  }

  private fadeOut(callback?: () => void): void {
    this.clearFade();
    if (this.isSynthTrack) {
      this.synthPlayer.stop();
      callback?.();
      return;
    }
    if (!this.audio) {
      callback?.();
      return;
    }
    let currentVol = clampVolume(this.audio.volume);
    if (currentVol <= 0.01) {
      this.audio.volume = 0;
      callback?.();
      return;
    }
    const step = Math.max(0.01, currentVol / 10);
    this.fadeInterval = setInterval(() => {
      if (!this.audio) {
        this.clearFade();
        callback?.();
        return;
      }
      if (currentVol > 0.01) {
        currentVol = Math.max(currentVol - step, 0);
        this.audio.volume = clampVolume(currentVol);
      } else {
        this.clearFade();
        this.audio.volume = 0;
        callback?.();
      }
    }, 50);
  }

  stop(): void {
    this.fadeOut(() => {
      if (this.audio) {
        try {
          this.audio.pause();
        } catch {
          // Ignore
        }
      }
      this.synthPlayer.stop();
    });
  }

  toggle(): boolean {
    this.isMuted = !this.isMuted;
    this.savePreferences();
    if (this.isMuted) this.stop();
    else this.start();
    return !this.isMuted;
  }

  setMuted(muted: boolean): void {
    if (this.isMuted === muted) return;
    this.isMuted = muted;
    this.savePreferences();
    if (muted) this.stop();
    else this.start();
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  setVolume(volume: number): void {
    this.volume = clampVolume(volume);
    this.savePreferences();
    if (!this.isMuted) {
      if (this.audio) this.audio.volume = this.volume;
      this.synthPlayer.setVolume(this.volume);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  getIsPlaying(): boolean {
    if (this.isSynthTrack) return this.synthPlayer.getIsPlaying();
    return this.audio ? !this.audio.paused && !this.isMuted : false;
  }

  async initialize(): Promise<void> {
    if (!this.isMuted) await this.start();
  }

  destroy(): void {
    this.clearFade();
    this.synthPlayer.stop();
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.src = '';
      } catch {
        // Ignore
      }
      this.audio = null;
    }
    this.isInitialized = false;
  }
}

export const backgroundMusic = new BackgroundMusicPlayer();
