// Synthesized sound (no audio files). Browsers allow audio only after a key press or click, so call
// unlockSound() from the first input handler.
import { saved } from './storage';

let audio: AudioContext | null = null;
let muted: boolean = saved.get('muted', false);

export function unlockSound(): void {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no audio */ }
}
export const isMuted = () => muted;
export function toggleMute(): boolean { muted = !muted; saved.set('muted', muted); return muted; }

export function sound(freq = 440, seconds = 0.1, type: OscillatorType = 'square', slideTo = freq, volume = 0.15): void {
  if (muted || !audio || audio.state !== 'running') return;
  const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + seconds);
}

/** Noise for knocks and thuds: lower `tone` sounds duller. */
export function noise(seconds = 0.15, volume = 0.2, tone = 2000): void {
  if (muted || !audio || audio.state !== 'running') return;
  const t = audio.currentTime, buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = tone;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(t);
}
