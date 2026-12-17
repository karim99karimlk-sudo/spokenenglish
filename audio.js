// Lightweight Web Audio API sound effects synthesizer (zero external assets)
window.PhonemeAudio = (() => {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      try {
        this.muted = localStorage.getItem("phoneme_muted") === "true";
      } catch {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem("phoneme_muted", String(this.muted));
      } catch {
        // ignore
      }
      if (!this.muted) this.playTick();
      return this.muted;
    }

    tone(freq, duration = 0.12, type = "sine", gainVal = 0.12, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playTick() {
      this.tone(520, 0.055, "triangle", 0.07);
    }

    playCorrect(streak = 1) {
      const semitoneBoost = Math.min(streak - 1, 8);
      const base = 440 * Math.pow(2, semitoneBoost / 12);
      this.tone(base, 0.14, "triangle", 0.13, 0);
      this.tone(base * 1.25, 0.18, "sine", 0.11, 0.065);
    }

    playWrong() {
      this.tone(210, 0.16, "sawtooth", 0.08, 0);
      this.tone(165, 0.22, "sawtooth", 0.07, 0.09);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.tone(n, 0.24, "triangle", 0.12, idx * 0.085);
      });
    }

    playTickUrgent() {
      this.tone(880, 0.045, "sine", 0.06);
    }
  }

  return new SoundEngine();
})();
