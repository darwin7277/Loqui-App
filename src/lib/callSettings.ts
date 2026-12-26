import AsyncStorage from '@react-native-async-storage/async-storage';

/** null means the user has never chosen, so the lesson decides. */
export type CallSettings = {
  whiteboard: boolean | null;
  subtitles: boolean | null;
  hasUsedVoice: boolean;
};

const KEY = 'loqui.callSettings';
export const DEFAULT_SETTINGS: CallSettings = { whiteboard: null, subtitles: null, hasUsedVoice: false };

export async function loadCallSettings(): Promise<CallSettings> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveCallSettings(settings: CallSettings) {
  AsyncStorage.setItem(KEY, JSON.stringify(settings)).catch(() => {});
}
