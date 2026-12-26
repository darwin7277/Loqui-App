import type { Mic } from './useMic';

/** The browser build is only a preview of the screens: expo-audio has no web microphone stream. */
const silentMic: Mic = {
  prepare: async () => true,
  start: async () => {},
  stop: () => {},
};

export function useMic(_onChunk: (chunk: ArrayBuffer) => void): Mic {
  return silentMic;
}
