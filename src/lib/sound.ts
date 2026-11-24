/**
 * 갯벌의 소리. 녹음 없이 브라우저에서 합성하는 환경음(바람, 파도, 갯벌 거품, 날갯짓)과
 * 라이선스를 확인한 실제 울음소리 재생을 맡는다.
 * 브라우저 자동 재생 정책 때문에 사용자가 소리를 켠 뒤에만 AudioContext를 만든다.
 */

export interface SoundView {
  /** 지구 중심에서 카메라까지 거리 (1 = 지표) */
  distance: number;
  /** 카메라가 서해 갯벌 가까이 있는 정도 0~1 */
  coast: number;
}

function noiseBuffer(ctx: AudioContext, seconds: number, brown = false): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buffer;
}

class Engine {
  ctx: AudioContext;
  master: GainNode;
  private wind: GainNode;
  private windFilter: BiquadFilterNode;
  private surf: GainNode;
  private surfSwell: GainNode;
  private flats: GainNode;
  private white: AudioBuffer;
  private wingTimer = 0;
  private flatsTimer = 0;
  private swellTimer = 0;
  private callEl: HTMLAudioElement | null = null;
  private callSource: MediaElementAudioSourceNode | null = null;

  constructor() {
    this.ctx = new AudioContext();
    const ctx = this.ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp).connect(ctx.destination);

    this.white = noiseBuffer(ctx, 2);
    const brown = noiseBuffer(ctx, 6, true);

    // 높은 하늘의 바람: 띠 통과 잡음의 중심 주파수가 천천히 흔들린다
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.white;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 520;
    this.windFilter.Q.value = 0.9;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.07;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 260;
    windLfo.connect(windLfoGain).connect(this.windFilter.frequency);
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    windSrc.connect(this.windFilter).connect(this.wind).connect(this.master);
    windSrc.start();
    windLfo.start();

    // 밀려오는 물결: 낮은 잡음이 7~11초 주기로 부풀었다 빠진다
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = brown;
    surfSrc.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = "lowpass";
    surfFilter.frequency.value = 900;
    this.surfSwell = ctx.createGain();
    this.surfSwell.gain.value = 0.4;
    this.surf = ctx.createGain();
    this.surf.gain.value = 0;
    surfSrc.connect(surfFilter).connect(this.surfSwell).connect(this.surf).connect(this.master);
    surfSrc.start();
    this.swell();

    // 썰물 뒤 갯벌에서 톡톡 터지는 작은 거품 소리
    this.flats = ctx.createGain();
    this.flats.gain.value = 0;
    this.flats.connect(this.master);
    this.popLoop();
  }

  private swell = () => {
    const now = this.ctx.currentTime;
    const period = 7 + Math.random() * 4;
    const g = this.surfSwell.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0.9 + Math.random() * 0.3, now + period * 0.4);
    g.linearRampToValueAtTime(0.25, now + period);
    this.swellTimer = window.setTimeout(this.swell, period * 1000);
  };

  private popLoop = () => {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = now + Math.random() * 0.25;
      const src = ctx.createBufferSource();
      src.buffer = this.white;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2400 + Math.random() * 3200;
      bp.Q.value = 9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.5, t + 0.002);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.03);
      src.connect(bp).connect(env).connect(this.flats);
      src.start(t, Math.random() * 1.5, 0.08);
    }
    this.flatsTimer = window.setTimeout(this.popLoop, 90 + Math.random() * 420);
  };

  /** 카메라 높이에 따라 바람과 물소리를 섞는다. 서해 가까이 내려가면 갯벌 거품 소리가 난다 */
  setView(view: SoundView) {
    const alt = Math.max(0, view.distance - 1);
    const high = Math.min(1, alt / 2.2);
    const now = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime(0.05 + high * 0.16, now, 0.6);
    this.windFilter.Q.setTargetAtTime(0.7 + high * 1.2, now, 0.6);
    this.surf.gain.setTargetAtTime(0.03 + (1 - high) * 0.16, now, 0.6);
    this.flats.gain.setTargetAtTime(view.coast * (1 - high) * 0.06, now, 0.8);
  }

  /** 날갯짓: 초당 rate 번 부드러운 바람 소리. rate 0이면 멈춘다 */
  setWingbeat(rate: number, level = 1) {
    window.clearTimeout(this.wingTimer);
    if (rate <= 0) return;
    const beat = () => {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.white;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(700, t);
      lp.frequency.exponentialRampToValueAtTime(220, t + 0.16);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.14 * level, t + 0.035);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      src.connect(lp).connect(env).connect(this.master);
      src.start(t, Math.random() * 1.5, 0.25);
      this.wingTimer = window.setTimeout(beat, 1000 / rate);
    };
    beat();
  }

  /** 물때표 눈금을 지날 때 나는 짧은 나무 소리 */
  tick(strong = false) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(strong ? 660 : 990, t);
    osc.frequency.exponentialRampToValueAtTime(strong ? 420 : 760, t + 0.06);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(strong ? 0.12 : 0.05, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playCall(src: string, onEnd: () => void): HTMLAudioElement {
    this.stopCall();
    const el = new Audio(src);
    el.crossOrigin = "anonymous";
    this.callEl = el;
    this.callSource = this.ctx.createMediaElementSource(el);
    const gain = this.ctx.createGain();
    gain.gain.value = 1.6;
    this.callSource.connect(gain).connect(this.master);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", onEnd);
    el.play().catch(onEnd);
    return el;
  }

  stopCall() {
    if (this.callEl) {
      this.callEl.pause();
      this.callEl.src = "";
      this.callEl = null;
    }
    this.callSource?.disconnect();
    this.callSource = null;
  }

  setEnabled(on: boolean) {
    const now = this.ctx.currentTime;
    if (on && this.ctx.state === "suspended") void this.ctx.resume();
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(on ? 1 : 0, now + (on ? 1.2 : 0.3));
    if (!on) {
      this.stopCall();
      this.setWingbeat(0);
    }
  }
}

type Listener = (state: SoundState) => void;

export interface SoundState {
  enabled: boolean;
  /** 재생 중인 울음소리의 종 id */
  playing: string | null;
}

const STORAGE_KEY = "birds:sound";

/** 앱 전체가 하나를 함께 쓴다 */
class SoundController {
  private engine: Engine | null = null;
  private state: SoundState = { enabled: false, playing: null };
  private listeners = new Set<Listener>();
  private view: SoundView = { distance: 3.6, coast: 0 };
  private wing = { rate: 0, level: 1 };

  get snapshot() {
    return this.state;
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(next: Partial<SoundState>) {
    this.state = { ...this.state, ...next };
    this.listeners.forEach((l) => l(this.state));
  }

  /** 지난 방문에서 소리를 켜 두었는지. 켜려면 여전히 사용자 동작이 필요하다 */
  get remembered() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "on";
    } catch {
      return false;
    }
  }

  setEnabled(on: boolean) {
    if (on && !this.engine) this.engine = new Engine();
    try {
      localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {}
    if (!this.engine) return this.set({ enabled: false });
    this.engine.setEnabled(on);
    if (on) {
      this.engine.setView(this.view);
      this.engine.setWingbeat(this.wing.rate, this.wing.level);
    }
    this.set({ enabled: on, playing: on ? this.state.playing : null });
  }

  setView(view: SoundView) {
    this.view = view;
    if (this.state.enabled) this.engine?.setView(view);
  }

  setWingbeat(rate: number, level = 1) {
    if (this.wing.rate === rate && this.wing.level === level) return;
    this.wing = { rate, level };
    if (this.state.enabled) this.engine?.setWingbeat(rate, level);
  }

  tick(strong = false) {
    if (this.state.enabled) this.engine?.tick(strong);
  }

  /** 울음소리 재생. 소리가 꺼져 있으면 켠다 (버튼을 누른 사용자 동작 안에서 부른다) */
  playCall(speciesId: string, src: string) {
    if (!this.state.enabled) this.setEnabled(true);
    if (!this.engine) return;
    this.set({ playing: speciesId });
    this.engine.playCall(src, () => {
      if (this.state.playing === speciesId) this.set({ playing: null });
    });
  }

  stopCall() {
    this.engine?.stopCall();
    this.set({ playing: null });
  }
}

export const sound = new SoundController();
