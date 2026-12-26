import { CALL } from '../call/config';

/**
 * After the button is released, keep recording a little if the user was still
 * talking, so the last word is not cut.
 */
export function canStopRecording(now: number, releasedAt: number, lastVoiceAt: number | null): boolean {
  if (lastVoiceAt === null || releasedAt - lastVoiceAt > CALL.releaseRecentVoiceMs) return true;
  return now - lastVoiceAt >= CALL.releaseQuietMs || now - releasedAt >= CALL.releaseMaxMs;
}

/** Loudness of a PCM 16-bit chunk, in dBFS. */
export function loudness(chunk: ArrayBuffer): number {
  const samples = new Int16Array(chunk, 0, Math.floor(chunk.byteLength / 2));
  if (samples.length === 0) return -120;
  let sum = 0;
  for (const s of samples) sum += s * s;
  const rms = Math.sqrt(sum / samples.length) / 32768;
  return rms > 0 ? 20 * Math.log10(rms) : -120;
}
