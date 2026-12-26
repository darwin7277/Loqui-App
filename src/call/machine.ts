import { CALL, MIN_USER_MESSAGES } from './config';
import type { Board, LessonType, Message, Outcome } from './types';

/** The rules of a call (SPEC.md 1.8, 1.9, 2.3, 2.5), with no timers, audio or UI. */
export type CallState = {
  lessonType: LessonType;
  paid: boolean;
  status: 'connecting' | 'connected' | 'ended';
  messages: Message[];
  board: Board | null;
  boardRevealed: boolean;
  vocabulary: { text: string; translation: string }[];
  tutorSpeaking: boolean;
  spokenChars: number;
  recording: boolean;
  waitingForReply: boolean;
  tutorSaidGoodbye: boolean;
  startedAt: number | null;
  endsAt: number | null;
  spanMs: number;
  remainingMs: number;
  extended: boolean;
  dialog: 'none' | 'leave' | 'timeUp';
  outcome: Outcome | null;
};

export type CallAction =
  | { type: 'CONNECTED' }
  | { type: 'TUTOR_STARTED'; id: string; text: string; translation?: string; now: number }
  | { type: 'TUTOR_PROGRESS'; chars: number }
  | { type: 'TUTOR_FINISHED' }
  | { type: 'TUTOR_SAID_GOODBYE' }
  | { type: 'BOARD'; board: Board | null }
  | { type: 'BOARD_REVEALED' }
  | { type: 'RECORD_STARTED' }
  | { type: 'RECORD_CANCELLED' }
  | { type: 'USER_TURN_SENT'; id: string; text: string }
  | { type: 'TICK'; now: number }
  | { type: 'EXTEND'; now: number }
  | { type: 'END_PRESSED' }
  | { type: 'LEAVE_CONFIRMED' }
  | { type: 'DIALOG_CLOSED' }
  | { type: 'FINISH' };

export function initialCall(lessonType: LessonType, paid: boolean): CallState {
  return {
    lessonType,
    paid,
    status: 'connecting',
    messages: [],
    board: null,
    boardRevealed: false,
    vocabulary: [],
    tutorSpeaking: false,
    spokenChars: 0,
    recording: false,
    waitingForReply: false,
    tutorSaidGoodbye: false,
    startedAt: null,
    endsAt: null,
    spanMs: CALL.lessonMs,
    remainingMs: CALL.lessonMs,
    extended: false,
    dialog: 'none',
    outcome: null,
  };
}

export const countUserMessages = (state: CallState) =>
  state.messages.filter((m) => m.role === 'user').length;

const hasEnoughMessages = (state: CallState) =>
  countUserMessages(state) >= MIN_USER_MESSAGES[state.lessonType];

function end(state: CallState, outcome: Outcome): CallState {
  return {
    ...state,
    status: 'ended',
    dialog: 'none',
    recording: false,
    tutorSpeaking: false,
    waitingForReply: false,
    outcome,
  };
}

const finish = (state: CallState) => end(state, hasEnoughMessages(state) ? 'completed' : 'exited');

const normalise = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function collectVocabulary(state: CallState, board: Board) {
  if (board.boardType === 'answer') return state.vocabulary;
  const texts = board.boardType === 'choose' ? board.suggestions : board.suggestions.slice(0, 1);
  const known = new Set(state.vocabulary.map((v) => normalise(v.text)));
  const added = texts.flatMap((text, i) => {
    const key = normalise(text);
    if (!key || known.has(key)) return [];
    known.add(key);
    return [{ text, translation: board.translations[i] ?? '' }];
  });
  return [...state.vocabulary, ...added];
}

export function callReducer(state: CallState, action: CallAction): CallState {
  if (state.status === 'ended') return state;

  switch (action.type) {
    case 'CONNECTED':
      return { ...state, status: 'connected' };

    case 'TUTOR_STARTED': {
      // The clock starts on the tutor's first audio, not on connection.
      const clock =
        state.endsAt === null
          ? { startedAt: action.now, endsAt: action.now + state.spanMs, remainingMs: state.spanMs }
          : {};
      const { id, text, translation } = action;
      return {
        ...state,
        ...clock,
        tutorSpeaking: true,
        spokenChars: 0,
        waitingForReply: false,
        messages: [...state.messages, { id, role: 'tutor', text, translation }],
      };
    }

    case 'TUTOR_PROGRESS':
      return state.tutorSpeaking && action.chars > state.spokenChars
        ? { ...state, spokenChars: action.chars }
        : state;

    case 'TUTOR_FINISHED':
      return { ...state, tutorSpeaking: false };

    case 'TUTOR_SAID_GOODBYE':
      return { ...state, tutorSaidGoodbye: true };

    case 'BOARD':
      return {
        ...state,
        board: action.board,
        boardRevealed: false,
        vocabulary: action.board ? collectVocabulary(state, action.board) : state.vocabulary,
      };

    case 'BOARD_REVEALED':
      return { ...state, boardRevealed: true };

    case 'RECORD_STARTED':
      return { ...state, recording: true, tutorSpeaking: false };

    case 'RECORD_CANCELLED':
      return { ...state, recording: false };

    case 'USER_TURN_SENT':
      return {
        ...state,
        recording: false,
        tutorSpeaking: false,
        waitingForReply: true,
        tutorSaidGoodbye: false,
        messages: [...state.messages, { id: action.id, role: 'user', text: action.text }],
      };

    case 'TICK': {
      if (state.endsAt === null) return state;
      const remainingMs = Math.max(0, state.endsAt - action.now);
      if (remainingMs > 0) return { ...state, remainingMs };
      if (state.dialog === 'timeUp') return state;
      if (state.paid && !state.extended) return { ...state, remainingMs, dialog: 'timeUp' };
      return finish({ ...state, remainingMs });
    }

    case 'EXTEND':
      if (state.dialog !== 'timeUp') return state;
      return {
        ...state,
        dialog: 'none',
        extended: true,
        spanMs: CALL.extensionMs,
        remainingMs: CALL.extensionMs,
        endsAt: action.now + CALL.extensionMs,
      };

    case 'END_PRESSED': {
      const mustConfirm =
        state.lessonType === 'MEMORY_MODE'
          ? !state.tutorSaidGoodbye || !hasEnoughMessages(state)
          : !hasEnoughMessages(state);
      return mustConfirm ? { ...state, dialog: 'leave' } : finish(state);
    }

    case 'LEAVE_CONFIRMED':
      return end(
        state,
        state.lessonType === 'MEMORY_MODE' && hasEnoughMessages(state) ? 'partial' : 'exited',
      );

    case 'DIALOG_CLOSED':
      // The time-up sheet needs a choice: extend or finish.
      return state.dialog === 'leave' ? { ...state, dialog: 'none' } : state;

    case 'FINISH':
      return finish(state);
  }
}

/** A board is waiting for the user, whether or not they have hidden it. */
export const boardIsReady = (state: CallState) =>
  state.status === 'connected' &&
  !!state.board?.suggestions.length &&
  !state.tutorSpeaking &&
  !state.waitingForReply;

export function timeLeftLabel(ms: number): string {
  if (ms <= 0) return 'Le temps est écoulé';
  if (ms < 60_000) return 'Moins d’une minute';
  const minutes = Math.ceil(ms / 60_000);
  return `Encore ${minutes} minute${minutes > 1 ? 's' : ''}`;
}
