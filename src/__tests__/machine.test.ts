import { canStopRecording, loudness } from '../audio/release';
import { parseHidden } from '../call/board';
import { CALL } from '../call/config';
import { boardIsReady, callReducer, initialCall, timeLeftLabel, type CallAction, type CallState } from '../call/machine';
import type { Board, LessonType } from '../call/types';

const run = (state: CallState, ...actions: CallAction[]) => actions.reduce(callReducer, state);
const speak = (now = 0): CallAction => ({ type: 'TUTOR_STARTED', id: `t${now}`, text: 'Hello', now });
const answer: CallAction = { type: 'USER_TURN_SENT', id: 'u', text: 'hi' };
const live = (type: LessonType, paid = false) =>
  run(initialCall(type, paid), { type: 'CONNECTED' }, speak(), { type: 'TUTOR_FINISHED' });
const board = (b: Partial<Board>): CallAction => ({
  type: 'BOARD',
  board: { boardType: 'repeat', suggestions: ['One.'], translations: ['Un.'], ...b },
});

describe('time limit', () => {
  it('starts on the first tutor audio, not on connection', () => {
    const connected = run(initialCall('WHITEBOARD', true), { type: 'CONNECTED' }, { type: 'TICK', now: 9e9 });
    expect(connected.endsAt).toBeNull();
    expect(run(connected, speak(1000), speak(5000)).endsAt).toBe(1000 + CALL.lessonMs);
  });

  it('offers paying users one extension, then ends', () => {
    const up = run(live('WHITEBOARD', true), answer, answer, { type: 'TICK', now: CALL.lessonMs });
    expect(up.dialog).toBe('timeUp');
    expect(run(up, { type: 'DIALOG_CLOSED' }).dialog).toBe('timeUp');
    const extended = run(up, { type: 'EXTEND', now: CALL.lessonMs });
    expect(extended).toMatchObject({ dialog: 'none', remainingMs: CALL.extensionMs });
    const over = run(extended, { type: 'TICK', now: CALL.lessonMs + CALL.extensionMs });
    expect(over.outcome).toBe('completed');
  });

  it('never offers free users an extension', () => {
    const over = run(live('WHITEBOARD'), answer, answer, { type: 'TICK', now: CALL.lessonMs });
    expect(over).toMatchObject({ status: 'ended', dialog: 'none', outcome: 'completed' });
  });

  it('exits without a recap when time runs out and the user barely spoke', () => {
    expect(run(live('WHITEBOARD'), { type: 'TICK', now: CALL.lessonMs }).outcome).toBe('exited');
  });
});

describe('ending', () => {
  it.each(['WHITEBOARD', 'CLASSIC_ROLEPLAY'] as const)('%s confirms below two messages', (type) => {
    const asked = run(live(type), answer, { type: 'END_PRESSED' });
    expect(asked.dialog).toBe('leave');
    expect(run(asked, { type: 'LEAVE_CONFIRMED' }).outcome).toBe('exited');
    expect(run(live(type), answer, answer, { type: 'END_PRESSED' }).outcome).toBe('completed');
  });

  it('memory lesson: partial after one message, exited after none', () => {
    const leave: CallAction[] = [{ type: 'END_PRESSED' }, { type: 'LEAVE_CONFIRMED' }];
    expect(run(live('MEMORY_MODE'), answer, ...leave).outcome).toBe('partial');
    expect(run(live('MEMORY_MODE'), ...leave).outcome).toBe('exited');
  });

  it('memory lesson: no dialog once the tutor has said goodbye', () => {
    const bye = run(live('MEMORY_MODE'), answer, { type: 'TUTOR_SAID_GOODBYE' });
    expect(run(bye, { type: 'END_PRESSED' }).outcome).toBe('completed');
    expect(run(bye, answer, { type: 'END_PRESSED' }).dialog).toBe('leave');
  });

  it('ignores everything after the end', () => {
    const over = run(live('WHITEBOARD'), answer, answer, { type: 'END_PRESSED' });
    expect(run(over, speak(), answer)).toBe(over);
  });
});

describe('whiteboard', () => {
  it('shows only when it is the user’s turn', () => {
    const s = run(live('WHITEBOARD'), board({}));
    expect(boardIsReady(s)).toBe(true);
    expect(boardIsReady(run(s, { type: 'RECORD_STARTED' }))).toBe(true);
    expect(boardIsReady(run(s, answer))).toBe(false);
    expect(boardIsReady(run(s, speak()))).toBe(false);
  });

  it('hides quiz answers again when the content changes', () => {
    const s = run(live('WHITEBOARD'), board({ boardType: 'quiz' }), { type: 'BOARD_REVEALED' });
    expect(s.boardRevealed).toBe(true);
    expect(run(s, board({ boardType: 'quiz' })).boardRevealed).toBe(false);
  });

  it('collects vocabulary without duplicates, and skips "answer" boards', () => {
    const s = run(
      live('WHITEBOARD'),
      board({}),
      board({ suggestions: ['one'] }),
      board({ boardType: 'answer', suggestions: ['Skip me'] }),
      board({ boardType: 'choose', suggestions: ['Two', 'Three'], translations: ['Deux', 'Trois'] }),
    );
    expect(s.vocabulary.map((v) => v.text)).toEqual(['One.', 'Two', 'Three']);
  });

  it('splits hidden parts', () => {
    expect(parseHidden('I [[would like]] tea')).toEqual([
      { text: 'I ', hidden: false },
      { text: 'would like', hidden: true },
      { text: ' tea', hidden: false },
    ]);
  });
});

describe('releasing the button', () => {
  it('stops at once when the user was already quiet', () => {
    expect(canStopRecording(1000, 1000, null)).toBe(true);
    expect(canStopRecording(1000, 1000, 900)).toBe(true);
  });
  it('waits for quiet, but never longer than the limit', () => {
    expect(canStopRecording(1000, 1000, 990)).toBe(false);
    expect(canStopRecording(1065, 1000, 990)).toBe(true);
    expect(canStopRecording(1100, 1000, 1090)).toBe(false);
    expect(canStopRecording(1150, 1000, 1140)).toBe(true);
  });
  it('measures loudness', () => {
    expect(loudness(new Int16Array(100).buffer)).toBe(-120);
    expect(loudness(new Int16Array(100).fill(16384).buffer)).toBeCloseTo(-6.02, 1);
  });
});

it('labels the time left', () => {
  expect(timeLeftLabel(600_000)).toBe('Encore 10 minutes');
  expect(timeLeftLabel(60_000)).toBe('Encore 1 minute');
  expect(timeLeftLabel(59_000)).toBe('Moins d’une minute');
  expect(timeLeftLabel(0)).toBe('Le temps est écoulé');
});
