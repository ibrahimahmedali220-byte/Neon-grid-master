// Kids-friendly background music using Web Audio API
class KidsBackgroundMusic {
  private audioContext: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: ReturnType<typeof setTimeout> | null = null;
  private gainNode: GainNode | null = null;
  private currentNoteIndex = 0;

  // Playful melody notes (C major pentatonic scale - happy sounding)
  private readonly melody = [
    523, 587, 659, 784, 880, // C5 D5 E5 G5 A5
    784, 659, 587, 523, 659, // G5 E5 D5 C5 E5
    784, 880, 784, 659, 523, // G5 A5 G5 E5 C5
    587, 659, 784, 659, 523, // D5 E5 G5 E5 C5
  ];

  private readonly durations = [
    300, 300, 300, 300, 600,
    300, 300, 300, 300, 600,
    300, 300, 300, 300, 600,
    300, 300, 300, 300, 600,
  ];

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = 0.08; // Very soft
      this.gainNode.connect(this.audioContext.destination);
    }
    return this.audioContext;
  }

  private playNote(frequency: number, duration: number) {
    try {
      const ctx = this.getContext();
      if (!this.gainNode) return;

      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.connect(noteGain);
      noteGain.connect(this.gainNode);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);

      const durationSec = duration / 1000;
      noteGain.gain.setValueAtTime(0.3, ctx.currentTime);
      noteGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + durationSec * 0.9);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + durationSec);
    } catch {
      // Audio not supported
    }
  }

  private scheduleNext() {
    if (!this.isPlaying) return;

    const note = this.melody[this.currentNoteIndex];
    const duration = this.durations[this.currentNoteIndex];

    this.playNote(note, duration);

    this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melody.length;

    this.intervalId = setTimeout(() => this.scheduleNext(), duration);
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentNoteIndex = 0;
    this.scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }
}

export const kidsMusic = new KidsBackgroundMusic();
