export type SfxName = "light" | "heavy" | "block" | "special" | "ko" | "ui" | "round" | "jump";

/** Effetti sonori sintetizzati con Web Audio API (nessun file esterno). */
class Sfx {
  private ctx: AudioContext | null = null;

  /** Da chiamare su un gesto dell'utente (pulsante Play). */
  unlock() {
    if (typeof window === "undefined") return;
    try {
      if (!this.ctx) this.ctx = new AudioContext();
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private tone(freq: number, to: number, dur: number, type: OscillatorType, vol: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.buffer = buf;
    src.connect(gain).connect(ctx.destination);
    src.start();
  }

  play(name: SfxName) {
    if (!this.ctx || this.ctx.state !== "running") return;
    switch (name) {
      case "light":
        this.noise(0.07, 0.25);
        this.tone(200, 90, 0.09, "square", 0.12);
        break;
      case "heavy":
        this.noise(0.16, 0.4);
        this.tone(130, 45, 0.2, "square", 0.2);
        break;
      case "block":
        this.tone(760, 520, 0.07, "triangle", 0.18);
        break;
      case "special":
        this.tone(260, 1100, 0.28, "sawtooth", 0.14);
        break;
      case "ko":
        this.noise(0.3, 0.4);
        this.tone(220, 35, 0.8, "sawtooth", 0.22);
        break;
      case "ui":
        this.tone(660, 880, 0.06, "triangle", 0.12);
        break;
      case "round":
        this.tone(440, 660, 0.25, "triangle", 0.16);
        break;
      case "jump":
        this.tone(300, 520, 0.08, "sine", 0.06);
        break;
    }
  }
}

export const sfx = new Sfx();
