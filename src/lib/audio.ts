let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

interface ToneOptions {
  frequency: number;
  endFrequency?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
  delay?: number;
  cutoff?: number;
}

function playTone({
  frequency,
  endFrequency,
  duration,
  type = 'triangle',
  volume = 0.06,
  delay = 0,
  cutoff = 2800,
}: ToneOptions) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (typeof endFrequency === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + duration);
  }

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Subtle ascending ping when an individual checklist step turns green. */
export function playStepComplete(enabled: boolean, stepIndex = 0) {
  if (!enabled) return;
  const freq = 587.33 + Math.min(stepIndex, 4) * 74;
  playTone({ frequency: freq, duration: 0.11, type: 'sine', volume: 0.045, cutoff: 3200 });
}

/** Bright rising chord when every step passes and a bug is fixed. */
export function playBugFixed(enabled: boolean, streak = 1) {
  if (!enabled) return;
  const shift = Math.min(streak - 1, 5) * 20;
  playTone({ frequency: 523.25 + shift, duration: 0.16, type: 'triangle', volume: 0.065, delay: 0 });
  playTone({ frequency: 659.25 + shift, duration: 0.18, type: 'triangle', volume: 0.06, delay: 0.06 });
  playTone({ frequency: 783.99 + shift, duration: 0.28, type: 'sine', volume: 0.065, delay: 0.12 });
}

/** Soft low muted descending tone for incorrect verification attempts or regressions. */
export function playIncorrectAttempt(enabled: boolean) {
  if (!enabled) return;
  playTone({
    frequency: 220,
    endFrequency: 165,
    duration: 0.16,
    type: 'sawtooth',
    volume: 0.045,
    delay: 0,
    cutoff: 900,
  });
  playTone({
    frequency: 175,
    endFrequency: 125,
    duration: 0.22,
    type: 'triangle',
    volume: 0.055,
    delay: 0.09,
    cutoff: 750,
  });
}

/** Celebratory transition flourish when advancing past a completed bug level. */
export function playLevelComplete(enabled: boolean) {
  if (!enabled) return;
  playTone({ frequency: 440, duration: 0.14, type: 'triangle', volume: 0.05, delay: 0 });
  playTone({ frequency: 554.37, duration: 0.14, type: 'triangle', volume: 0.05, delay: 0.06 });
  playTone({ frequency: 659.25, duration: 0.24, type: 'sine', volume: 0.06, delay: 0.12 });
}

/** Grand ascending arpeggio when every bug level in the run is solved. */
export function playVictory(enabled: boolean) {
  if (!enabled) return;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx, arr) => {
    playTone({
      frequency: freq,
      duration: idx === arr.length - 1 ? 0.48 : 0.18,
      type: idx === arr.length - 1 ? 'sine' : 'triangle',
      volume: 0.065,
      delay: idx * 0.08,
      cutoff: 3600,
    });
  });
}

export function playHintTone(enabled: boolean) {
  if (!enabled) return;
  playTone({ frequency: 493.88, duration: 0.12, type: 'sine', volume: 0.045, delay: 0 });
  playTone({ frequency: 659.25, duration: 0.16, type: 'sine', volume: 0.04, delay: 0.06 });
}

export function playResetTone(enabled: boolean) {
  if (!enabled) return;
  playTone({
    frequency: 420,
    endFrequency: 240,
    duration: 0.14,
    type: 'sine',
    volume: 0.04,
    cutoff: 1800,
  });
}

export function playButtonClick(enabled: boolean) {
  if (!enabled) return;
  playTone({ frequency: 380, duration: 0.045, type: 'sine', volume: 0.03, cutoff: 2400 });
}

// Legacy aliases kept so App.tsx imports stay concise
export const playCorrectAnswer = playBugFixed;
export const playWrongAnswer = playIncorrectAttempt;
