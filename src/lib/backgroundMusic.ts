/**
 * Background Music System
 * Plays looping background music purely via Web Audio API (no HTMLAudioElement),
 * so Android/iOS browsers never spawn a system notification/lock-screen media player.
 * Automatically pauses when the app is hidden/backgrounded and resumes on return.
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

function clearOsMediaSession(): void {
  try {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
    }
  } catch {
    // Ignore unsupported MediaSession API
  }
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || (window as WebkitAudioWindow).webkitAudioContext || null;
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
    const AudioCtx = getAudioContextConstructor();
    if (!melody || !AudioCtx) return;

    try {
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

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.isPlaying && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private activeTrackFile: string | null = null;
  private isBufferPlaying = false;
  private isMuted: boolean = false;
  private volume: number = 0.5;
  private currentTrackId: string = DEFAULT_TRACK_ID;
  private synthPlayer = new SynthMusicPlayer();
  private isSynthTrack = false;
  private playToken = 0;
  private stopTimeout: ReturnType<typeof setTimeout> | null = null;
  private visibilityBound = false;

  constructor() {
    this.loadPreferences();
    this.bindLifecycleListeners();
  }

  private bindLifecycleListeners(): void {
    if (this.visibilityBound || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    this.visibilityBound = true;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        this.suspendForBackground();
      } else {
        this.resumeFromBackground();
      }
    };

    const handlePageHide = () => {
      this.suspendForBackground();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
  }

  private suspendForBackground(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    this.synthPlayer.suspend();
    clearOsMediaSession();
  }

  private resumeFromBackground(): void {
    if (this.isMuted) return;
    if (this.isSynthTrack) {
      this.synthPlayer.resume();
      return;
    }
    if (this.ctx && this.isBufferPlaying && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private clearStopTimeout(): void {
    if (this.stopTimeout) {
      clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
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

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.ctx.state !== 'closed') {
      return this.ctx;
    }
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return null;

    try {
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0;
      this.gainNode.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      this.ctx = null;
      this.gainNode = null;
      return null;
    }
  }

  private stopBufferNodeImmediately(): void {
    this.clearStopTimeout();
    if (this.sourceNode) {
      try {
        this.sourceNode.onended = null;
        this.sourceNode.stop();
      } catch {
        // Ignore already stopped source
      }
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.sourceNode = null;
    }
    this.isBufferPlaying = false;
    this.activeTrackFile = null;
  }

  private async loadTrackBuffer(file: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(file);
    if (cached) return cached;

    try {
      const response = await fetch(file);
      if (!response.ok) return null;
      const arrayBuffer = await response.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      this.bufferCache.set(file, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  getCurrentTrack(): MusicTrack {
    return MUSIC_TRACKS.find((t) => t.id === this.currentTrackId) || MUSIC_TRACKS[0];
  }

  getTracks(): MusicTrack[] {
    return MUSIC_TRACKS;
  }

  async setTrack(trackId: string): Promise<void> {
    const trackExists = MUSIC_TRACKS.some((t) => t.id === trackId);
    if (!trackExists) return;

    const wasPlaying = this.getIsPlaying();
    this.currentTrackId = trackId;
    this.savePreferences();

    this.playToken++;
    this.stopBufferNodeImmediately();
    this.synthPlayer.stop();

    if (wasPlaying || !this.isMuted) {
      if (!this.isMuted) await this.start();
    }
  }

  async start(): Promise<void> {
    if (this.isMuted) return;

    const track = this.getCurrentTrack();
    this.isSynthTrack = track.file.startsWith('SYNTH:');

    if (this.isSynthTrack) {
      this.stopBufferNodeImmediately();
      if (this.synthPlayer.getIsPlaying()) return;
      const type = track.file.replace('SYNTH:', '');
      this.synthPlayer.start(type, this.volume);
      return;
    }

    this.synthPlayer.stop();

    // Already playing this exact track — resume cleanly if suspended, never restart with a fade glitch
    if (this.isBufferPlaying && this.activeTrackFile === track.file && this.ctx && this.gainNode) {
      this.clearStopTimeout();
      if (this.ctx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
        try {
          await this.ctx.resume();
        } catch {
          // Autoplay still locked until user gesture
        }
      }
      this.rampGainTo(clampVolume(this.volume), 0.35);
      return;
    }

    const token = ++this.playToken;
    const ctx = this.ensureContext();
    if (!ctx || !this.gainNode) return;

    try {
      if (ctx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
        await ctx.resume();
      }
    } catch {
      // Autoplay blocked until next user gesture
      return;
    }

    const buffer = await this.loadTrackBuffer(track.file, ctx);
    if (!buffer || token !== this.playToken || this.isMuted) return;
    if (!this.ctx || !this.gainNode || this.ctx.state === 'closed') return;

    this.stopBufferNodeImmediately();
    clearOsMediaSession();

    try {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(this.gainNode);

      const now = this.ctx.currentTime;
      const targetVol = clampVolume(this.volume);
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(0, now);
      this.gainNode.gain.linearRampToValueAtTime(targetVol, now + 0.6);

      source.start(0);
      this.sourceNode = source;
      this.activeTrackFile = track.file;
      this.isBufferPlaying = true;

      if (typeof document !== 'undefined' && document.hidden) {
        this.suspendForBackground();
      }
    } catch {
      this.stopBufferNodeImmediately();
    }
  }

  private rampGainTo(targetVol: number, durationSec: number): void {
    if (!this.ctx || !this.gainNode || this.ctx.state === 'closed') return;
    try {
      const now = this.ctx.currentTime;
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
      this.gainNode.gain.linearRampToValueAtTime(clampVolume(targetVol), now + durationSec);
    } catch {
      // Ignore scheduling errors
    }
  }

  stop(): void {
    this.playToken++;
    this.clearStopTimeout();

    if (this.isSynthTrack) {
      this.synthPlayer.stop();
      return;
    }

    if (!this.sourceNode || !this.ctx || !this.gainNode || this.ctx.state !== 'running') {
      this.stopBufferNodeImmediately();
      this.synthPlayer.stop();
      return;
    }

    this.rampGainTo(0, 0.3);
    this.stopTimeout = setTimeout(() => {
      this.stopBufferNodeImmediately();
      this.synthPlayer.stop();
    }, 320);
  }

  toggle(): boolean {
    this.isMuted = !this.isMuted;
    this.savePreferences();
    if (this.isMuted) this.stop();
    else void this.start();
    return !this.isMuted;
  }

  setMuted(muted: boolean): void {
    if (this.isMuted === muted) return;
    this.isMuted = muted;
    this.savePreferences();
    if (muted) this.stop();
    else void this.start();
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  setVolume(volume: number): void {
    this.volume = clampVolume(volume);
    this.savePreferences();
    if (!this.isMuted) {
      this.rampGainTo(this.volume, 0.08);
      this.synthPlayer.setVolume(this.volume);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  getIsPlaying(): boolean {
    if (this.isSynthTrack) return this.synthPlayer.getIsPlaying();
    return this.isBufferPlaying && !this.isMuted && this.ctx?.state === 'running';
  }

  async initialize(): Promise<void> {
    if (!this.isMuted) await this.start();
  }

  destroy(): void {
    this.playToken++;
    this.stopBufferNodeImmediately();
    this.synthPlayer.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.gainNode = null;
    this.bufferCache.clear();
  }
}

export const backgroundMusic = new BackgroundMusicPlayer();
