let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * Plays a gentle, soothing harmonic chime using Web Audio API without external audio files.
 */
export async function playGentleChime(): Promise<boolean> {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    // Soft C-major-9 ascending chime: C5, E5, G5, D6
    const notes = [
      { freq: 523.25, start: 0, duration: 1.1, gain: 0.14 },
      { freq: 659.25, start: 0.14, duration: 1.1, gain: 0.12 },
      { freq: 783.99, start: 0.28, duration: 1.25, gain: 0.11 },
      { freq: 1174.66, start: 0.44, duration: 1.4, gain: 0.07 },
    ];

    notes.forEach(({ freq, start, duration, gain }) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const amp = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.08, now + start);

      amp.gain.setValueAtTime(0.0001, now + start);
      amp.gain.exponentialRampToValueAtTime(gain, now + start + 0.03);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(amp);
      overtone.connect(overtoneGain);
      overtoneGain.connect(amp);
      amp.connect(ctx.destination);

      osc.start(now + start);
      overtone.start(now + start);
      osc.stop(now + start + duration + 0.05);
      overtone.stop(now + start + duration + 0.05);
    });

    return true;
  } catch {
    return false;
  }
}
