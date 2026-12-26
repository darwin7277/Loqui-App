import type { LessonType } from './types';

/** Every tunable timing of the call. Values come from SPEC.md, section 1. */
const lessonSeconds = Number(process.env.EXPO_PUBLIC_LESSON_SECONDS);

export const CALL = {
  /** EXPO_PUBLIC_LESSON_SECONDS shortens lessons, to test the time limit by hand. */
  lessonMs: lessonSeconds > 0 ? lessonSeconds * 1000 : 10 * 60 * 1000,
  extensionMs: 3 * 60 * 1000,
  goodbyeDelayMs: 500,

  shortPressMs: 500,
  shortPressHintMs: 2000,
  cancelDistance: 0.7,

  releaseRecentVoiceMs: 50,
  releaseQuietMs: 75,
  releaseMaxMs: 150,
  releasePollMs: 25,
  voiceThresholdDb: -45,

  micSampleRate: 24000,
  toggleMessageMs: 1500,
};

export const MIN_USER_MESSAGES: Record<LessonType, number> = {
  MEMORY_MODE: 1,
  WHITEBOARD: 2,
  CLASSIC_ROLEPLAY: 2,
};

export const CONNECTING_MESSAGES: [afterSeconds: number, text: string][] = [
  [0, 'On se prépare'],
  [4, 'C’est un peu plus long que prévu'],
  [10, 'Le serveur a du mal, on continue d’essayer'],
];

export const HELP_PHRASES = ['Can you say that slower?', 'Can you explain?', 'Can you repeat that?'];
