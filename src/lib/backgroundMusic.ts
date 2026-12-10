 /**
  * Background Music System
  * Handles non-stop looping background music with fade effects and volume control
  * Supports multiple tracks with user selection
  */
 
 export interface MusicTrack {
   id: string;
   name: string;
   file: string;
 }
 
 // Available ringtones - Kids-friendly music only
 export const MUSIC_TRACKS: MusicTrack[] = [
   {
     id: 'relaxing-calm',
     name: '🎵 Relaxing Calm',
     file: '/audio/relaxing-calm.m4a'
   },
   {
     id: 'playful-kids',
     name: '🎪 Playful Kids',
     file: 'SYNTH:playful'
   },
   {
     id: 'happy-adventure',
     name: '🌈 Happy Adventure',
     file: 'SYNTH:adventure'
   },
   {
     id: 'gentle-lullaby',
     name: '🌙 Gentle Lullaby',
     file: 'SYNTH:lullaby'
   },
 ];
 
 const DEFAULT_TRACK_ID = 'relaxing-calm';

// Synthesized music generator for kids-friendly tracks
class SynthMusicPlayer {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;

  private melodies: Record<string, { notes: number[]; tempo: number; waveform: OscillatorType }> = {
    playful: {
      notes: [523, 587, 659, 698, 784, 698, 659, 587, 523, 440, 494, 523, 587, 659, 784, 880],
      tempo: 250,
      waveform: 'triangle'
    },
    adventure: {
      notes: [392, 440, 494, 523, 587, 659, 587, 523, 494, 523, 587, 659, 784, 659, 587, 494],
      tempo: 300,
      waveform: 'sine'
    },
    lullaby: {
      notes: [262, 330, 392, 330, 262, 330, 392, 523, 494, 440, 392, 330, 262, 294, 330, 262],
      tempo: 500,
      waveform: 'sine'
    }
  };

  start(type: string, volume: number) {
    this.stop();
    const melody = this.melodies[type];
    if (!melody) return;

    this.ctx = new AudioContext();
    this.gainNode = this.ctx.createGain();
    this.gainNode.connect(this.ctx.destination);
    this.gainNode.gain.value = volume * 0.15; // Keep synth quiet
    this.isPlaying = true;

    let noteIndex = 0;
    const playNote = () => {
      if (!this.ctx || !this.gainNode || !this.isPlaying) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = melody.waveform;
      osc.frequency.value = melody.notes[noteIndex % melody.notes.length];
      noteGain.gain.setValueAtTime(0, this.ctx.currentTime);
      noteGain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 0.05);
      noteGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + (melody.tempo / 1000) * 0.8);
      osc.connect(noteGain);
      noteGain.connect(this.gainNode!);
      osc.start();
      osc.stop(this.ctx.currentTime + (melody.tempo / 1000));
      noteIndex++;
    };

    playNote();
    this.intervalId = setInterval(playNote, melody.tempo);
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
    this.gainNode = null;
  }

  setVolume(vol: number) {
    if (this.gainNode) this.gainNode.gain.value = vol * 0.15;
  }

  getIsPlaying() { return this.isPlaying; }
}

class BackgroundMusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.5;
  private isInitialized: boolean = false;
  private currentTrackId: string = DEFAULT_TRACK_ID;
  private synthPlayer = new SynthMusicPlayer();
  private isSynthTrack = false;

  constructor() {
    this.loadPreferences();
  }

  private loadPreferences(): void {
    const savedMuted = localStorage.getItem('ttt-music-muted');
    const savedVolume = localStorage.getItem('ttt-music-volume');
    const savedTrack = localStorage.getItem('ttt-music-track');

    if (savedMuted !== null) this.isMuted = savedMuted === 'true';
    if (savedVolume !== null) this.volume = parseFloat(savedVolume);
    if (savedTrack !== null) {
      const trackExists = MUSIC_TRACKS.some(t => t.id === savedTrack);
      this.currentTrackId = trackExists ? savedTrack : DEFAULT_TRACK_ID;
    }
  }

  private savePreferences(): void {
    localStorage.setItem('ttt-music-muted', String(this.isMuted));
    localStorage.setItem('ttt-music-volume', String(this.volume));
    localStorage.setItem('ttt-music-track', this.currentTrackId);
  }

  getCurrentTrack(): MusicTrack {
    return MUSIC_TRACKS.find(t => t.id === this.currentTrackId) || MUSIC_TRACKS[0];
  }

  getTracks(): MusicTrack[] {
    return MUSIC_TRACKS;
  }

  private initAudio(forceNewTrack: boolean = false): void {
    if (this.isInitialized && !forceNewTrack) return;

    // Cleanup
    this.synthPlayer.stop();
    if (this.audio) { this.audio.pause(); this.audio.src = ''; }

    const track = this.getCurrentTrack();
    this.isSynthTrack = track.file.startsWith('SYNTH:');

    if (!this.isSynthTrack) {
      this.audio = new Audio(track.file);
      this.audio.loop = true;
      this.audio.volume = this.isMuted ? 0 : this.volume;
      this.audio.preload = 'auto';
      this.audio.addEventListener('error', (e) => console.log('Audio error:', e));
    } else {
      this.audio = null;
    }

    this.isInitialized = true;
  }

  async setTrack(trackId: string): Promise<void> {
    const trackExists = MUSIC_TRACKS.some(t => t.id === trackId);
    if (!trackExists) return;

    const wasPlaying = this.getIsPlaying();
    this.currentTrackId = trackId;
    this.savePreferences();

    // Stop current
    this.synthPlayer.stop();
    if (this.audio) { this.audio.pause(); }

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
    } catch (e) {
      console.log('Audio autoplay blocked');
    }
  }

  private fadeIn(): void {
    if (!this.audio) return;
    let currentVol = 0;
    const targetVol = this.volume;
    const step = targetVol / 20;
    const fadeInterval = setInterval(() => {
      if (currentVol < targetVol) {
        currentVol = Math.min(currentVol + step, targetVol);
        if (this.audio) this.audio.volume = currentVol;
      } else clearInterval(fadeInterval);
    }, 50);
  }

  private fadeOut(callback?: () => void): void {
    if (this.isSynthTrack) { this.synthPlayer.stop(); callback?.(); return; }
    if (!this.audio) { callback?.(); return; }
    let currentVol = this.audio.volume;
    const step = currentVol / 10;
    const fadeInterval = setInterval(() => {
      if (currentVol > 0.01) {
        currentVol = Math.max(currentVol - step, 0);
        if (this.audio) this.audio.volume = currentVol;
      } else {
        clearInterval(fadeInterval);
        if (this.audio) this.audio.volume = 0;
        callback?.();
      }
    }, 50);
  }

  stop(): void {
    this.fadeOut(() => {
      if (this.audio) this.audio.pause();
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

  getMuted(): boolean { return this.isMuted; }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.savePreferences();
    if (!this.isMuted) {
      if (this.audio) this.audio.volume = this.volume;
      this.synthPlayer.setVolume(this.volume);
    }
  }

  getVolume(): number { return this.volume; }

  getIsPlaying(): boolean {
    if (this.isSynthTrack) return this.synthPlayer.getIsPlaying();
    return this.audio ? !this.audio.paused && !this.isMuted : false;
  }

  async initialize(): Promise<void> {
    if (!this.isMuted) await this.start();
  }

  destroy(): void {
    this.synthPlayer.stop();
    if (this.audio) { this.audio.pause(); this.audio.src = ''; this.audio = null; }
    this.isInitialized = false;
  }
}

export const backgroundMusic = new BackgroundMusicPlayer();
