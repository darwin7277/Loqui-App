import { speakEnglish, stopSpeaking } from '../audio/speech';
import type { DemoLesson, DemoLine } from './demoLessons';
import type { TutorEvent, TutorSession } from './types';

const CONNECT_MS = 800;
const REPLY_MS = 900;

/**
 * A scripted tutor that uses the phone's own voice. It does NOT listen: any
 * answer moves to the next line. Replace it with the real voice backend.
 */
export function createDemoTutor(lesson: DemoLesson): TutorSession {
  let emit: (event: TutorEvent) => void = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let index = 0;
  let count = 0;
  let stopped = false;

  const current = (): DemoLine => lesson.lines[index] ?? lesson.closing;

  const later = (ms: number, run: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!stopped) run();
    }, ms);
  };

  const say = (line: DemoLine, rate = 1) => {
    emit({ type: 'board', board: line.board ?? null });
    if (line === lesson.closing && lesson.type === 'MEMORY_MODE') emit({ type: 'endCall' });
    speakEnglish(line.text, rate, {
      onStart: () =>
        emit({
          type: 'speechStarted',
          id: `tutor-${count++}`,
          text: line.text,
          translation: line.translation,
        }),
      onProgress: (chars) => emit({ type: 'speechProgress', chars }),
      onDone: () => emit({ type: 'speechFinished' }),
    });
  };

  return {
    start(onEvent) {
      emit = onEvent;
      later(CONNECT_MS, () => {
        emit({ type: 'connected' });
        say(current());
      });
    },
    sendAudio() {},
    commitTurn() {
      later(REPLY_MS, () => {
        index = Math.min(index + 1, lesson.lines.length);
        say(current());
      });
    },
    cancelTurn() {},
    sendText(text) {
      const line = current();
      later(REPLY_MS, () => {
        if (/slower/i.test(text)) say(line, 0.6);
        else if (/explain/i.test(text) && line.translation)
          say({ ...line, text: `In other words: ${line.board?.suggestions[0] ?? line.text}` });
        else say(line);
      });
    },
    revealBoard() {},
    interrupt() {
      stopSpeaking();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      stopSpeaking();
    },
  };
}
