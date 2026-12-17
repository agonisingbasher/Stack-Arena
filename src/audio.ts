export type Settings = { effects: boolean; music: boolean; volume: number };
export const soundKey = "stack-arena.sound.v1";
export const defaults: Settings = { effects: true, music: false, volume: 40 };
export function readSettings(): Settings {
  try {
    const p = JSON.parse(localStorage.getItem(soundKey) ?? "null");
    if (
      typeof p?.effects === "boolean" &&
      typeof p.music === "boolean" &&
      Number.isInteger(p.volume) &&
      p.volume >= 0 &&
      p.volume <= 100
    )
      return { effects: p.effects, music: p.music, volume: p.volume };
  } catch {
    /* Private mode or malformed data. */
  }
  return { ...defaults };
}

export type Cue = "hit" | "miss" | "tick";
export class Synth {
  settings = readSettings();
  private ctx?: AudioContext;
  private fx?: GainNode;
  private bg?: GainNode;
  private loop?: number;
  private step = 0;
  private level() {
    const gain = this.settings.volume / 100;
    if (this.fx) this.fx.gain.value = this.settings.effects ? gain : 0;
    if (this.bg) this.bg.gain.value = this.settings.music ? gain : 0;
  }
  configure(p: Settings) {
    this.settings = p;
    try {
      localStorage.setItem(soundKey, JSON.stringify(p));
    } catch {
      /* Keep in memory. */
    }
    this.level();
    this.sync();
  }
  // Called only inside an input gesture. Never construct or resume on page load.
  unlock() {
    try {
      if (!this.ctx) {
        const c = new AudioContext();
        this.fx = c.createGain();
        this.bg = c.createGain();
        this.fx.connect(c.destination);
        this.bg.connect(c.destination);
        this.ctx = c;
        this.level();
        c.onstatechange = () => this.sync();
      }
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
      this.sync();
    } catch {
      /* Audio is optional, including in embedded browsers. */
    }
  }
  private tone(
    bus: GainNode | undefined,
    hz: number,
    duration: number,
    peak: number,
    delay = 0,
  ) {
    const c = this.ctx;
    if (!c || !bus || c.state !== "running" || document.hidden) return;
    const osc = c.createOscillator(),
      env = c.createGain();
    const at = c.currentTime + delay;
    osc.frequency.value = hz;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(peak, at + Math.min(duration / 4, 0.04));
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env).connect(bus);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(at);
    osc.stop(at + duration + 0.01);
  }
  play(cue: Cue) {
    if (!this.settings.effects || !this.settings.volume) return;
    if (cue === "tick") this.tone(this.fx, 880, 0.065, 0.085);
    else {
      const [a, b] = cue === "hit" ? [523, 784] : [330, 220];
      this.tone(this.fx, a, 0.19, 0.17);
      this.tone(this.fx, b, 0.29, 0.16, 0.115);
    }
  }
  sync() {
    if (
      !this.settings.music ||
      !this.settings.volume ||
      document.hidden ||
      this.ctx?.state !== "running"
    ) {
      window.clearInterval(this.loop);
      this.loop = undefined;
      return;
    }
    if (this.loop !== undefined) return;
    const notes = [
      196, 247, 294, 370, 330, 294, 247, 220, 165, 247, 294, 330, 220, 294, 370,
      247,
    ];
    const beat = () =>
      this.tone(this.bg, notes[this.step++ % notes.length], 1.55, 0.042);
    beat();
    this.loop = window.setInterval(beat, 1180);
  }
  dispose() {
    window.clearInterval(this.loop);
    this.loop = undefined;
    if (this.ctx) {
      this.ctx.onstatechange = null;
      void this.ctx.close().catch(() => {});
      this.ctx = undefined;
    }
  }
}
