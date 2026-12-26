import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
} from 'expo-audio';
import { useCallback, useRef } from 'react';
import { CALL } from '../call/config';

export type Mic = {
  /** Asks for permission and sets up the audio session. False if refused. */
  prepare(): Promise<boolean>;
  start(): Promise<void>;
  stop(): void;
};

export function useMic(onChunk: (chunk: ArrayBuffer) => void): Mic {
  const handler = useRef(onChunk);
  handler.current = onChunk;

  const { stream } = useAudioStream({
    sampleRate: CALL.micSampleRate,
    channels: 1,
    encoding: 'int16',
    onBuffer: (buffer) => handler.current(buffer.data),
  });

  const prepare = useCallback(async () => {
    const current = await getRecordingPermissionsAsync();
    const { granted } = current.granted ? current : await requestRecordingPermissionsAsync();
    if (!granted) return false;
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    return true;
  }, []);
  const start = useCallback(() => stream.start(), [stream]);
  const stop = useCallback(() => {
    if (stream.isStreaming) stream.stop();
  }, [stream]);

  return { prepare, start, stop };
}
