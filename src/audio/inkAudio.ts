// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Procedural Web Audio Soundscape & SFX
// Owned exclusively by @art-audio
// ============================================================================

import type { AmbienceMood, InkAudioController, SoundCue, StoryAct } from '../types/game';

/** D-minor / Chinese Yu-mode pentatonic frequencies (Hz) for lonely guqin plucks */
const PENTATONIC_ROAD = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
/** Act 2 骸原: somber low-register D-Phrygian / pentatonic shadow scale */
const PENTATONIC_ACT2_HAIYUAN = [98.0, 110.0, 130.81, 146.83, 155.56, 196.0, 220.0, 261.63, 293.66];
/** Act 3 源頭之井: luminous high crystalline fifth/octave harmonics */
const PENTATONIC_ACT3_WELL = [220.0, 293.66, 329.63, 440.0, 587.33, 659.25, 880.0, 1174.66];
const PENTATONIC_CAMP = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const PENTATONIC_COMBAT = [110.0, 130.81, 146.83, 164.81, 174.61, 220.0, 261.63];
const PENTATONIC_WELL = [146.83, 220.0, 293.66, 440.0, 587.33, 659.25, 880.0];

class ProceduralInkAudio implements InkAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private ambienceReverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;

  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  private pluckTimer: number | null = null;
  private secondaryTimer: number | null = null;

  private currentMood: AmbienceMood = 'silent';
  private currentAct: StoryAct = 1;
  private muted = false;
  private volume = 0.72;
  private bgmVolume = 0.65;
  private sfxVolume = 0.85;
  private unlocked = false;
  private gestureHooked = false;

  constructor() {
    this.hookFirstGesture();
  }

  private hookFirstGesture(): void {
    if (this.gestureHooked || typeof window === 'undefined') return;
    this.gestureHooked = true;
    const onGesture = () => {
      this.unlock();
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
  }

  private computeAmbienceBusGain(): number {
    return this.bgmVolume * 0.68;
  }

  private computeSfxBusGain(): number {
    return this.sfxVolume * 1.03;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.2;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;

      const sfx = ctx.createGain();
      sfx.gain.value = this.computeSfxBusGain();

      const ambience = ctx.createGain();
      ambience.gain.value = this.computeAmbienceBusGain();

      // Lightweight warm feedback delay network acting as temple/paper-hall reverb
      // Separate SFX and BGM sends ensure independent volume sliders never leak wet tails
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.34 * this.sfxVolume;

      const ambienceReverbSend = ctx.createGain();
      ambienceReverbSend.gain.value = 0.36 * this.bgmVolume;

      const delayA = ctx.createDelay(1.0);
      delayA.delayTime.value = 0.23;
      const delayB = ctx.createDelay(1.0);
      delayB.delayTime.value = 0.37;
      const fbA = ctx.createGain();
      fbA.gain.value = 0.36;
      const fbB = ctx.createGain();
      fbB.gain.value = 0.31;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2100;

      reverbSend.connect(delayA);
      reverbSend.connect(delayB);
      ambienceReverbSend.connect(delayA);
      ambienceReverbSend.connect(delayB);
      delayA.connect(damp);
      delayB.connect(damp);
      damp.connect(fbA);
      fbA.connect(delayB);
      damp.connect(fbB);
      fbB.connect(delayA);
      damp.connect(compressor);

      sfx.connect(compressor);
      ambience.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      this.masterGain = master;
      this.sfxGain = sfx;
      this.ambienceGain = ambience;
      this.reverbSend = reverbSend;
      this.ambienceReverbSend = ambienceReverbSend;
      this.noiseBuffer = this.createOrganicNoiseBuffer(ctx);

      this.initWindBed(ctx);
      this.initWellDrone(ctx);

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  /** Creates a soft pink-tinted 3-second noise buffer for paper, wind, and brush strokes */
  private createOrganicNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private initWindBed(ctx: AudioContext): void {
    if (!this.noiseBuffer || !this.ambienceGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);

    src.start();
    lfo.start();

    this.windSource = src;
    this.windFilter = filter;
    this.windGain = gain;
    this.windLfo = lfo;
  }

  private initWellDrone(ctx: AudioContext): void {
    if (!this.ambienceGain) return;
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 73.42; // D2

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 110.0; // A2

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);

    oscA.start();
    oscB.start();

    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.droneGain = gain;
  }

  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.currentMood !== 'silent') {
      this.applyAmbienceMood(this.currentMood, this.currentAct);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, now, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.ambienceGain) {
        this.ambienceGain.gain.setTargetAtTime(this.computeAmbienceBusGain(), now, 0.04);
      }
      if (this.ambienceReverbSend) {
        this.ambienceReverbSend.gain.setTargetAtTime(0.36 * this.bgmVolume, now, 0.04);
      }
    }
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.computeSfxBusGain(), now, 0.04);
      }
      if (this.reverbSend) {
        this.reverbSend.gain.setTargetAtTime(0.34 * this.sfxVolume, now, 0.04);
      }
    }
  }

  public setAmbience(mood: AmbienceMood, act?: StoryAct): void {
    const nextAct = act ?? this.currentAct;
    if (this.currentMood === mood && this.currentAct === nextAct && this.pluckTimer !== null) {
      return;
    }
    this.currentMood = mood;
    this.currentAct = nextAct;
    if (!this.unlocked && !this.ctx) {
      // Remember mood & act; it will begin gracefully upon first user interaction
      return;
    }
    this.applyAmbienceMood(mood, nextAct);
  }

  private clearAmbienceTimers(): void {
    if (this.pluckTimer !== null) {
      window.clearTimeout(this.pluckTimer);
      this.pluckTimer = null;
    }
    if (this.secondaryTimer !== null) {
      window.clearTimeout(this.secondaryTimer);
      this.secondaryTimer = null;
    }
  }

  private applyAmbienceMood(mood: AmbienceMood, act: StoryAct): void {
    this.clearAmbienceTimers();
    const ctx = this.ensureContext();
    if (!ctx || !this.windGain || !this.windFilter || !this.droneGain) return;

    const now = ctx.currentTime;
    const moodProfile: Record<
      AmbienceMood,
      { windGain: number; windFreq: number; droneGain: number }
    > = {
      title: { windGain: 0.24, windFreq: 380, droneGain: 0.025 },
      road:
        act === 2
          ? { windGain: 0.31, windFreq: 255, droneGain: 0.036 } // Act 2 骸原: heavier dark wind
          : act === 3
          ? { windGain: 0.19, windFreq: 325, droneGain: 0.058 } // Act 3 源頭之井: deep serene resonance
          : { windGain: 0.28, windFreq: 430, droneGain: 0.015 }, // Act 1 白紙荒路: open road breeze
      combat:
        act === 2
          ? { windGain: 0.23, windFreq: 190, droneGain: 0.056 }
          : act === 3
          ? { windGain: 0.18, windFreq: 245, droneGain: 0.068 }
          : { windGain: 0.2, windFreq: 215, droneGain: 0.045 },
      camp: { windGain: 0.14, windFreq: 290, droneGain: 0.02 },
      well: { windGain: 0.18, windFreq: 310, droneGain: 0.075 },
      silent: { windGain: 0.0001, windFreq: 280, droneGain: 0.0001 },
    };

    // Tune drone harmony subtly per Act (Act 1 fifth D2+A2, Act 2 somber minor third D2+F2, Act 3 mirror octave D2+D3)
    if (this.droneOscA && this.droneOscB) {
      this.droneOscA.frequency.setTargetAtTime(73.42, now, 0.8);
      const secondTone =
        mood === 'well' || act === 3 ? 146.83 : act === 2 ? 87.31 : 110.0;
      this.droneOscB.frequency.setTargetAtTime(secondTone, now, 0.8);
    }

    const profile = moodProfile[mood];
    this.windGain.gain.setTargetAtTime(profile.windGain, now, 0.6);
    this.windFilter.frequency.setTargetAtTime(profile.windFreq, now, 0.6);
    this.droneGain.gain.setTargetAtTime(profile.droneGain, now, 0.8);

    if (mood === 'silent') return;

    // Schedule act-differentiated pentatonic guqin / bone-bell / water-harmonic phrases
    const schedulePluck = () => {
      if (this.currentMood !== mood || this.currentAct !== act) return;
      if (!this.muted && this.bgmVolume > 0.001 && this.ctx && this.ctx.state === 'running') {
        this.playAmbiencePhrase(mood, act);
      }
      const [minMs, maxMs] =
        mood === 'combat'
          ? [1900, 3200]
          : mood === 'camp'
          ? [2400, 4400]
          : mood === 'well' || act === 3
          ? [3000, 5200]
          : act === 2
          ? [2600, 4800]
          : [2800, 5400];
      const delay = minMs + Math.random() * (maxMs - minMs);
      this.pluckTimer = window.setTimeout(schedulePluck, delay);
    };
    this.pluckTimer = window.setTimeout(schedulePluck, 700 + Math.random() * 1100);

    // Secondary texture:
    // - camp: soft hearth crackle
    // - well or Act 3 road/combat: mirror water droplet & crystalline well shimmer
    // - Act 2 road/combat: somber low 骸原 bone-bell resonance
    // - title or Act 1 road: sparse distant courier bronze bell
    const scheduleSecondary = () => {
      if (this.currentMood !== mood || this.currentAct !== act) return;
      if (!this.muted && this.bgmVolume > 0.001 && this.ctx && this.ctx.state === 'running') {
        if (mood === 'camp') {
          this.playSoftCrackle();
        } else if (mood === 'well' || (act === 3 && mood !== 'title')) {
          if (Math.random() < 0.62) {
            this.playWaterDrop();
          } else {
            this.playWellHarmonic(0.062);
          }
        } else if (act === 2 && (mood === 'road' || mood === 'combat')) {
          if (Math.random() < 0.65) {
            this.playBoneBell(mood === 'combat' ? 0.09 : 0.07);
          }
        } else if (mood === 'title' && Math.random() < 0.45) {
          this.playDistantBell(0.06);
        } else if (act === 1 && mood === 'road' && Math.random() < 0.35) {
          this.playDistantBell(0.045);
        }
      }
      const wait =
        mood === 'camp'
          ? 900 + Math.random() * 1900
          : act === 2 && mood !== 'title'
          ? 3800 + Math.random() * 4400
          : 4200 + Math.random() * 4800;
      this.secondaryTimer = window.setTimeout(scheduleSecondary, wait);
    };
    this.secondaryTimer = window.setTimeout(scheduleSecondary, 1600);
  }

  private playAmbiencePhrase(mood: AmbienceMood, act: StoryAct): void {
    const scale =
      mood === 'camp'
        ? PENTATONIC_CAMP
        : mood === 'well'
        ? PENTATONIC_WELL
        : mood === 'combat'
        ? act === 2
          ? PENTATONIC_ACT2_HAIYUAN.slice(0, 6)
          : PENTATONIC_COMBAT
        : act === 2 && mood === 'road'
        ? PENTATONIC_ACT2_HAIYUAN
        : act === 3 && mood === 'road'
        ? PENTATONIC_ACT3_WELL
        : PENTATONIC_ROAD;

    const idx = Math.floor(Math.random() * scale.length);
    const freq = scale[idx];

    // Act 3 crystalline well harmonics blend guqin with glassy overtone chimes
    if ((mood === 'well' || (act === 3 && mood === 'road')) && Math.random() < 0.48) {
      this.playWellHarmonic(0.072, freq);
      return;
    }

    const amp = mood === 'combat' ? 0.13 : mood === 'well' ? 0.11 : act === 2 ? 0.125 : 0.12;
    const dur = mood === 'well' || act === 3 ? 3.2 : act === 2 ? 2.7 : 2.3;
    const mutedWood = mood === 'combat' || (act === 2 && mood === 'road');
    this.playGuqinPluck(freq, amp, dur, mutedWood);

    // Occasional poetic grace note / answering interval
    if (Math.random() < (mood === 'camp' ? 0.55 : act === 3 ? 0.45 : 0.35)) {
      const nextIdx = Math.max(0, Math.min(scale.length - 1, idx + (Math.random() < 0.5 ? 2 : -1)));
      const offsetMs = mood === 'combat' ? 360 : act === 2 ? 640 + Math.random() * 380 : 520 + Math.random() * 380;
      window.setTimeout(() => {
        if (this.currentMood === mood && this.currentAct === act && !this.muted && this.bgmVolume > 0.001) {
          this.playGuqinPluck(scale[nextIdx], amp * 0.72, 2.5, act === 2);
        }
      }, offsetMs);
    }
  }

  /** Expressive guqin / koto string pluck with warm overtone rolloff and micro-slide */
  private playGuqinPluck(freq: number, gainAmt: number, duration: number, mutedWood = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    // Subtle guqin finger-slide upward into pitch
    osc.frequency.setValueAtTime(freq * 0.992, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.055);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(mutedWood ? 1050 : 2400, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + duration * 0.85);
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainAmt, now + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.value = mutedWood ? 0.16 : 0.24;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.ambienceGain);
    if (this.ambienceReverbSend) env.connect(this.ambienceReverbSend);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.05);
    harmonic.stop(now + duration + 0.05);
  }

  /** Act 2 骸原 somber hollow bone-bell resonance with dry ritual overtones */
  private playBoneBell(level = 0.075): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    const roots = [146.83, 174.61, 196.0, 220.0];
    const base = roots[Math.floor(Math.random() * roots.length)];
    // Dry hollow bone/stone chime ratios (slightly flat dark inharmonics)
    const partials: Array<[number, number, number]> = [
      [1.0, 1.0, 2.8],
      [1.498, 0.42, 2.1],
      [2.38, 0.26, 1.25],
      [3.12, 0.12, 0.72],
    ];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1180, now);
    lp.frequency.exponentialRampToValueAtTime(340, now + 2.4);
    lp.connect(this.ambienceGain);
    if (this.ambienceReverbSend) lp.connect(this.ambienceReverbSend);

    for (const [ratio, weight, dur] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(level * weight, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env);
      env.connect(lp);
      osc.start(now);
      osc.stop(now + dur + 0.06);
    }

    // Dry hollow bone clack transient
    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 920;
      bp.Q.value = 5.2;
      const cEnv = ctx.createGain();
      cEnv.gain.setValueAtTime(0.0001, now);
      cEnv.gain.linearRampToValueAtTime(level * 0.65, now + 0.003);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      click.connect(bp);
      bp.connect(cEnv);
      cEnv.connect(lp);
      click.start(now, 0.4, 0.05);
    }
  }

  /** Act 3 源頭之井 crystalline mirror-water harmonic chime */
  private playWellHarmonic(level = 0.068, forcedFreq?: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    const base =
      forcedFreq ??
      PENTATONIC_ACT3_WELL[Math.floor(Math.random() * PENTATONIC_ACT3_WELL.length)];

    const ratios: Array<[number, number, number]> = [
      [1.0, 1.0, 3.6],
      [2.0, 0.34, 2.7],
      [3.0, 0.14, 1.9],
    ];

    for (const [ratio, weight, dur] of ratios) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(level * weight, now + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(this.ambienceGain);
      if (this.ambienceReverbSend) env.connect(this.ambienceReverbSend);
      osc.start(now);
      osc.stop(now + dur + 0.06);
    }
  }

  private playSoftCrackle(): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.ambienceGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600 + Math.random() * 2000;
    filter.Q.value = 3.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.075, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.ambienceGain);

    src.start(now, Math.random() * 2.0, 0.05);
  }

  private playWaterDrop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 780 + Math.random() * 440;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.085);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(env);
    env.connect(this.ambienceGain);
    if (this.ambienceReverbSend) env.connect(this.ambienceReverbSend);

    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playDistantBell(level = 0.08): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    this.synthesizeBell(ctx, this.ambienceGain, 783.99, level, 3.0, this.ambienceReverbSend);
  }

  /** Core additive inharmonic bronze courier bell synthesis */
  private synthesizeBell(
    ctx: AudioContext,
    dest: AudioNode,
    fundamental: number,
    amplitude: number,
    decay: number,
    wetSend: GainNode | null = this.reverbSend
  ): void {
    const now = ctx.currentTime;
    // Authentic small bronze bell partial ratios + beating twin fundamental
    const partials: Array<[number, number, number]> = [
      [1.0, 1.0, decay],
      [1.0032, 0.65, decay * 0.95], // warm acoustic shimmer beating
      [2.0, 0.42, decay * 0.68],
      [2.756, 0.28, decay * 0.48],
      [4.07, 0.14, decay * 0.3],
      [5.404, 0.07, decay * 0.18],
    ];

    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(dest);
    if (wetSend) bus.connect(wetSend);

    for (const [ratio, weight, dur] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratio, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amplitude * weight, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(bus);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    // Crisp metallic clapper transient
    if (this.noiseBuffer) {
      const strike = ctx.createBufferSource();
      strike.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fundamental * 3.4;
      bp.Q.value = 4.5;
      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, now);
      sEnv.gain.linearRampToValueAtTime(amplitude * 0.55, now + 0.002);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

      strike.connect(bp);
      bp.connect(sEnv);
      sEnv.connect(bus);
      strike.start(now, 0.2, 0.04);
    }
  }

  public play(cue: SoundCue): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.unlocked = true;
    if (this.sfxVolume <= 0.001) return;

    const now = ctx.currentTime;
    const dest = this.sfxGain;

    switch (cue) {
      case 'bell': {
        // Ling's iconic resonant courier bell — clear, haunting, protective
        this.synthesizeBell(ctx, dest, 880, 0.24, 2.9);
        break;
      }

      case 'brush': {
        // Wet sumi-e bristle stroke across textured xuan paper
        if (!this.noiseBuffer) break;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(750, now);
        bp.frequency.exponentialRampToValueAtTime(2200, now + 0.065);
        bp.frequency.exponentialRampToValueAtTime(620, now + 0.19);
        bp.Q.value = 1.5;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.32, now + 0.024);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

        src.connect(bp);
        bp.connect(env);
        env.connect(dest);
        src.start(now, Math.random() * 1.5, 0.24);
        break;
      }

      case 'page_turn': {
        // Delicate dry rice-paper rustle
        if (!this.noiseBuffer) break;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(1600, now);
        hp.frequency.exponentialRampToValueAtTime(3200, now + 0.05);
        hp.frequency.exponentialRampToValueAtTime(1200, now + 0.14);
        hp.Q.value = 1.1;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.18, now + 0.022);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

        src.connect(hp);
        hp.connect(env);
        env.connect(dest);
        src.start(now, Math.random() * 1.8, 0.18);
        break;
      }

      case 'lantern': {
        // Soft warm paper-lantern ignition puff + crystalline glass shimmer
        if (this.noiseBuffer) {
          const puff = ctx.createBufferSource();
          puff.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(240, now);
          bp.frequency.exponentialRampToValueAtTime(860, now + 0.18);
          bp.frequency.exponentialRampToValueAtTime(360, now + 0.42);
          bp.Q.value = 1.3;
          const pEnv = ctx.createGain();
          pEnv.gain.setValueAtTime(0.0001, now);
          pEnv.gain.linearRampToValueAtTime(0.26, now + 0.05);
          pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
          puff.connect(bp);
          bp.connect(pEnv);
          pEnv.connect(dest);
          puff.start(now, 0.3, 0.5);
        }

        const shimmerFreqs = [659.25, 987.77, 1318.51];
        shimmerFreqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + idx * 0.055);
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, now + idx * 0.055);
          env.gain.linearRampToValueAtTime(0.075 / (idx + 1), now + idx * 0.055 + 0.04);
          env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 1.05);
          osc.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);
          osc.start(now + idx * 0.055);
          osc.stop(now + idx * 0.055 + 1.1);
        });
        break;
      }

      case 'whisper': {
        // Eerie Blank Beast hollow formant breath sigh
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;

          const f1 = ctx.createBiquadFilter();
          f1.type = 'bandpass';
          f1.frequency.setValueAtTime(560, now);
          f1.frequency.exponentialRampToValueAtTime(380, now + 0.72);
          f1.Q.value = 5.5;

          const f2 = ctx.createBiquadFilter();
          f2.type = 'bandpass';
          f2.frequency.setValueAtTime(1420, now);
          f2.frequency.exponentialRampToValueAtTime(980, now + 0.72);
          f2.Q.value = 6.0;

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.35, now + 0.14);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

          src.connect(f1);
          src.connect(f2);
          f1.connect(env);
          f2.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);
          src.start(now, 0.5, 0.85);
        }

        const ghost = ctx.createOscillator();
        ghost.type = 'sine';
        ghost.frequency.setValueAtTime(295, now);
        ghost.frequency.exponentialRampToValueAtTime(218, now + 0.72);
        const gEnv = ctx.createGain();
        gEnv.gain.setValueAtTime(0.0001, now);
        gEnv.gain.linearRampToValueAtTime(0.06, now + 0.16);
        gEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
        ghost.connect(gEnv);
        gEnv.connect(dest);
        ghost.start(now);
        ghost.stop(now + 0.8);
        break;
      }

      case 'ink_mend': {
        // Liquid sumi droplet + gentle ascending restoration fifth
        const drop = ctx.createOscillator();
        drop.type = 'sine';
        drop.frequency.setValueAtTime(390, now);
        drop.frequency.exponentialRampToValueAtTime(840, now + 0.085);
        const dEnv = ctx.createGain();
        dEnv.gain.setValueAtTime(0.0001, now);
        dEnv.gain.linearRampToValueAtTime(0.18, now + 0.01);
        dEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        drop.connect(dEnv);
        dEnv.connect(dest);
        if (this.reverbSend) dEnv.connect(this.reverbSend);
        drop.start(now);
        drop.stop(now + 0.28);

        [293.66, 440.0, 587.33].forEach((freq, i) => {
          const t = now + 0.05 + i * 0.085;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          const flt = ctx.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 1800;
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.11, t + 0.015);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
          osc.connect(flt);
          flt.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);
          osc.start(t);
          osc.stop(t + 0.9);
        });
        break;
      }

      case 'ink_spend': {
        // Spending your own life-ink: descending hollow droplet + soft brush exhale
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.14);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.15, now + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        osc.connect(env);
        env.connect(dest);
        if (this.reverbSend) env.connect(this.reverbSend);
        osc.start(now);
        osc.stop(now + 0.3);

        if (this.noiseBuffer) {
          const n = ctx.createBufferSource();
          n.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1100, now);
          bp.frequency.exponentialRampToValueAtTime(480, now + 0.16);
          const nEnv = ctx.createGain();
          nEnv.gain.setValueAtTime(0.0001, now);
          nEnv.gain.linearRampToValueAtTime(0.14, now + 0.02);
          nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          n.connect(bp);
          bp.connect(nEnv);
          nEnv.connect(dest);
          n.start(now, 0.7, 0.2);
        }
        break;
      }

      case 'hit': {
        // Tactile sumi ink-impact thud + splatter snap
        const thud = ctx.createOscillator();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(155, now);
        thud.frequency.exponentialRampToValueAtTime(44, now + 0.12);
        const tEnv = ctx.createGain();
        tEnv.gain.setValueAtTime(0.0001, now);
        tEnv.gain.linearRampToValueAtTime(0.36, now + 0.005);
        tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        thud.connect(tEnv);
        tEnv.connect(dest);
        thud.start(now);
        thud.stop(now + 0.18);

        if (this.noiseBuffer) {
          const snap = ctx.createBufferSource();
          snap.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1450;
          bp.Q.value = 0.9;
          const sEnv = ctx.createGain();
          sEnv.gain.setValueAtTime(0.0001, now);
          sEnv.gain.linearRampToValueAtTime(0.28, now + 0.004);
          sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
          snap.connect(bp);
          bp.connect(sEnv);
          sEnv.connect(dest);
          snap.start(now, 1.1, 0.12);
        }
        break;
      }

      case 'curse': {
        // Haunting tritone dissonant bell + scratching dry-nib scrape
        const notes = [293.66, 415.3]; // D4 + Ab4 tritone
        notes.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now + idx * 0.04);
          osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.65);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1350, now);
          lp.frequency.exponentialRampToValueAtTime(340, now + 0.65);

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, now + idx * 0.04);
          env.gain.linearRampToValueAtTime(0.09, now + idx * 0.04 + 0.03);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

          osc.connect(lp);
          lp.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);
          osc.start(now + idx * 0.04);
          osc.stop(now + 0.76);
        });
        break;
      }

      case 'camp_fire': {
        // Warm crackling hearth spark + comforting harmonic pair
        this.playSoftCrackle();
        [293.66, 392.0, 587.33].forEach((f, i) => {
          const t = now + i * 0.09;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.085, t + 0.03);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          osc.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);
          osc.start(t);
          osc.stop(t + 1.15);
        });
        break;
      }

      case 'gold_return': {
        // SACRED EVENT 1 — 「金色一瞬」: Deep temple bell + luminous D-major pentatonic swell
        this.synthesizeBell(ctx, dest, 293.66, 0.24, 4.2); // Deep temple D4
        window.setTimeout(() => {
          if (!this.muted && this.ctx) {
            this.synthesizeBell(this.ctx, dest, 880.0, 0.16, 3.6); // Radiant A5 courier overtone
          }
        }, 260);

        const goldenNotes = [293.66, 369.99, 440.0, 493.88, 587.33, 739.99, 880.0, 1174.66];
        goldenNotes.forEach((freq, i) => {
          const t = now + 0.08 + i * 0.14;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);

          const shimmer = ctx.createOscillator();
          shimmer.type = 'sine';
          shimmer.frequency.setValueAtTime(freq * 2, t);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(3600, t);
          lp.frequency.exponentialRampToValueAtTime(900, t + 2.6);

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.115, t + 0.035);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);

          const sGain = ctx.createGain();
          sGain.gain.value = 0.22;

          osc.connect(lp);
          shimmer.connect(sGain);
          sGain.connect(lp);
          lp.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);

          osc.start(t);
          shimmer.start(t);
          osc.stop(t + 2.9);
          shimmer.stop(t + 2.9);
        });

        // Warm breathy harmonic choir pad (D3 + A3 + F#4)
        [146.83, 220.0, 369.99].forEach((freq) => {
          const pad = ctx.createOscillator();
          pad.type = 'sine';
          pad.frequency.setValueAtTime(freq, now);
          const pEnv = ctx.createGain();
          pEnv.gain.setValueAtTime(0.0001, now);
          pEnv.gain.linearRampToValueAtTime(0.08, now + 0.85);
          pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
          pad.connect(pEnv);
          pEnv.connect(dest);
          if (this.reverbSend) pEnv.connect(this.reverbSend);
          pad.start(now);
          pad.stop(now + 4.2);
        });
        break;
      }

      case 'green_sprout': {
        // SACRED EVENT 2 — 「陪伴結局」: Delicate blooming Gmaj9 harp/celesta cascade
        const sproutNotes = [392.0, 493.88, 587.33, 739.99, 880.0, 987.77, 1174.66, 1479.98];
        sproutNotes.forEach((freq, i) => {
          const t = now + 0.06 + i * 0.19;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);

          const over = ctx.createOscillator();
          over.type = 'triangle';
          over.frequency.setValueAtTime(freq * 1.5, t);
          const overGain = ctx.createGain();
          overGain.gain.value = 0.08;

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.11, t + 0.025);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);

          osc.connect(env);
          over.connect(overGain);
          overGain.connect(env);
          env.connect(dest);
          if (this.reverbSend) env.connect(this.reverbSend);

          osc.start(t);
          over.start(t);
          osc.stop(t + 3.2);
          over.stop(t + 3.2);
        });

        // Soft organic spring breeze pad (G3 + D4 + A4)
        [196.0, 293.66, 440.0].forEach((freq) => {
          const pad = ctx.createOscillator();
          pad.type = 'sine';
          pad.frequency.setValueAtTime(freq, now + 0.2);
          const pEnv = ctx.createGain();
          pEnv.gain.setValueAtTime(0.0001, now + 0.2);
          pEnv.gain.linearRampToValueAtTime(0.065, now + 1.4);
          pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
          pad.connect(pEnv);
          pEnv.connect(dest);
          if (this.reverbSend) pEnv.connect(this.reverbSend);
          pad.start(now + 0.2);
          pad.stop(now + 4.9);
        });
        break;
      }
    }
  }
}

export const inkAudio: InkAudioController = new ProceduralInkAudio();
