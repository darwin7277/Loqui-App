export type LessonType = 'MEMORY_MODE' | 'WHITEBOARD' | 'CLASSIC_ROLEPLAY';
export type BoardType = 'repeat' | 'answer' | 'choose' | 'quiz';

export type Board = {
  boardType: BoardType | null; // null means "repeat"
  suggestions: string[]; // English
  translations: string[]; // French
  boardTexts?: string[]; // display version, may hold ___ or [[hidden]]
  boardTranslations?: string[];
};

export type Message = { id: string; role: 'user' | 'tutor'; text: string; translation?: string };

export type Outcome = 'exited' | 'partial' | 'completed';

export type Lesson = { id: string; type: LessonType; title: string; goal: string };

/** What a tutor backend tells the app. */
export type TutorEvent =
  | { type: 'connected' }
  | { type: 'speechStarted'; id: string; text: string; translation?: string }
  | { type: 'speechProgress'; chars: number }
  | { type: 'speechFinished' }
  | { type: 'board'; board: Board | null }
  | { type: 'endCall' };

/**
 * The seam between the app and whatever powers the tutor. The demo tutor
 * implements it today; the real voice backend will implement it later.
 */
export interface TutorSession {
  start(onEvent: (event: TutorEvent) => void): void;
  /** PCM 16-bit mono at CALL.micSampleRate. */
  sendAudio(chunk: ArrayBuffer): void;
  commitTurn(): void;
  cancelTurn(): void;
  sendText(text: string): void;
  revealBoard(): void;
  /** Stop the tutor's voice right away. */
  interrupt(): void;
  stop(): void;
}
