import * as Speech from 'expo-speech';

type Handlers = { onStart?: () => void; onProgress?: (chars: number) => void; onDone?: () => void };

const CHARS_PER_SECOND = 14;
const START_TIMEOUT_MS = 1500;

let stopCurrent: (() => void) | null = null;

/**
 * Speaks English with the phone's own voice. If the phone has no working voice,
 * it runs silently for the same duration so the lesson still advances.
 * Starting a new phrase, or stopSpeaking(), drops the previous one without onDone.
 */
export function speakEnglish(text: string, rate: number, handlers: Handlers = {}) {
  stopSpeaking();
  let active = true;
  let startedAt = 0;
  let ticker: ReturnType<typeof setInterval> | undefined;
  const expectedMs = (text.length / CHARS_PER_SECOND / rate) * 1000;

  const cleanUp = () => {
    active = false;
    clearInterval(ticker);
    clearTimeout(startTimer);
    if (stopCurrent === cleanUp) stopCurrent = null;
  };
  const done = () => {
    if (!active) return;
    cleanUp();
    handlers.onProgress?.(text.length);
    handlers.onDone?.();
  };
  const begin = (silent: boolean) => {
    if (!active || startedAt) return;
    startedAt = Date.now();
    clearTimeout(startTimer);
    handlers.onStart?.();
    ticker = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      handlers.onProgress?.(Math.min(text.length, Math.floor((elapsed / expectedMs) * text.length)));
      // Some engines never report the end, so do not wait for it forever.
      if (elapsed > (silent ? expectedMs : expectedMs * 2 + 3000)) done();
    }, 100);
  };
  const beginSilently = () => {
    if (!active || startedAt) return;
    Speech.stop();
    begin(true);
  };

  const startTimer = setTimeout(beginSilently, START_TIMEOUT_MS);
  stopCurrent = cleanUp;
  Speech.speak(text, {
    language: 'en-US',
    rate,
    onStart: () => begin(false),
    onDone: () => {
      if (startedAt) done();
    },
    onError: () => (startedAt ? done() : beginSilently()),
  });
}

export function stopSpeaking() {
  if (!stopCurrent) return;
  stopCurrent();
  Speech.stop();
}
