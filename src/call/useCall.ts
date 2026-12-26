import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { canStopRecording, loudness } from '../audio/release';
import { speakEnglish, stopSpeaking } from '../audio/speech';
import { useMic } from '../audio/useMic';
import { DEFAULT_SETTINGS, loadCallSettings, saveCallSettings, type CallSettings } from '../lib/callSettings';
import { track } from '../lib/track';
import { CALL } from './config';
import { boardIsReady, callReducer, countUserMessages, initialCall } from './machine';
import type { Lesson, TutorEvent, TutorSession } from './types';

/** Shown in place of the user's words until a backend sends a transcript. */
export const VOICE_PLACEHOLDER = 'Ta réponse à voix haute';

export function useCall(lesson: Lesson, paid: boolean, createTutor: () => TutorSession) {
  const [state, dispatch] = useReducer(callReducer, undefined, () => initialCall(lesson.type, paid));
  const [micProblem, setMicProblem] = useState<'refused' | 'failed' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [settings, setSettings] = useState<CallSettings>(DEFAULT_SETTINGS);
  const [playing, setPlaying] = useState<string | null>(null);
  const [shortPress, setShortPress] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const tutor = useRef<TutorSession | null>(null);
  const userTurns = useRef(0);

  // Recording: `press` changes on every press, so late async work can tell it is outdated.
  const press = useRef({ id: 0, active: false, startedAt: 0 });
  const lastVoiceAt = useRef<number | null>(null);
  const releaseTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const mic = useMic((chunk) => {
    if (!press.current.active) return;
    if (loudness(chunk) > CALL.voiceThresholdDb) lastVoiceAt.current = Date.now();
    tutor.current?.sendAudio(chunk);
  });

  const stopPhrase = useCallback(() => {
    setPlaying(null);
    stopSpeaking();
  }, []);

  // One tutor session per call.
  useEffect(() => {
    let cancelled = false;
    const onEvent = (event: TutorEvent) => {
      if (cancelled) return;
      switch (event.type) {
        case 'connected':
          track('lesson_started', { lesson_type: lesson.type });
          return dispatch({ type: 'CONNECTED' });
        case 'speechStarted':
          return dispatch({ ...event, type: 'TUTOR_STARTED', now: Date.now() });
        case 'speechProgress':
          return dispatch({ type: 'TUTOR_PROGRESS', chars: event.chars });
        case 'speechFinished':
          return dispatch({ type: 'TUTOR_FINISHED' });
        case 'board':
          return dispatch({ type: 'BOARD', board: event.board });
        case 'endCall':
          return dispatch({ type: 'TUTOR_SAID_GOODBYE' });
      }
    };

    (async () => {
      const saved = await loadCallSettings();
      if (cancelled) return;
      setSettings(saved);
      try {
        const granted = await mic.prepare();
        if (cancelled) return;
        if (!granted) return setMicProblem('refused');
      } catch {
        if (!cancelled) setMicProblem('failed');
        return;
      }
      setMicProblem(null);
      tutor.current = createTutor();
      tutor.current.start(onEvent);
    })();

    return () => {
      cancelled = true;
      tutor.current?.stop();
      tutor.current = null;
    };
    // The session must not restart when callbacks change identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  useEffect(() => {
    activateKeepAwakeAsync('call').catch(() => {});
    return () => {
      Promise.resolve(deactivateKeepAwake('call')).catch(() => {});
      clearInterval(releaseTimer.current);
      clearTimeout(hintTimer.current);
      stopSpeaking();
    };
  }, []);

  const ended = state.status === 'ended';

  useEffect(() => {
    if (ended) return;
    const timer = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 500);
    return () => clearInterval(timer);
  }, [ended]);

  // The tutor's goodbye plays to the end, then the lesson closes by itself.
  useEffect(() => {
    if (lesson.type !== 'MEMORY_MODE' || !state.tutorSaidGoodbye || state.tutorSpeaking) return;
    if (state.messages.at(-1)?.role !== 'tutor' || state.recording) return;
    const timer = setTimeout(() => dispatch({ type: 'FINISH' }), CALL.goodbyeDelayMs);
    return () => clearTimeout(timer);
  }, [lesson.type, state.tutorSaidGoodbye, state.tutorSpeaking, state.messages, state.recording]);

  useEffect(() => {
    if (!ended) return;
    const last = stateRef.current;
    press.current = { ...press.current, active: false };
    clearInterval(releaseTimer.current);
    mic.stop();
    tutor.current?.stop();
    stopPhrase();
    track('lesson_ended', {
      lesson_type: last.lessonType,
      outcome: last.outcome,
      duration_s: last.startedAt === null ? 0 : Math.round((Date.now() - last.startedAt) / 1000),
      user_messages: countUserMessages(last),
    });
  }, [ended, mic.stop, stopPhrase]);

  const updateSettings = (change: Partial<CallSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    saveCallSettings(next);
  };

  const stopRecording = () => {
    clearInterval(releaseTimer.current);
    releaseTimer.current = undefined;
    press.current.active = false;
    mic.stop();
  };

  const pressIn = async () => {
    if (stateRef.current.status !== 'connected' || stateRef.current.waitingForReply) return;
    setShortPress(false);
    // Pressed again during the release grace: carry on with the same recording.
    if (releaseTimer.current !== undefined) {
      clearInterval(releaseTimer.current);
      releaseTimer.current = undefined;
      return;
    }
    const id = press.current.id + 1;
    press.current = { id, active: true, startedAt: Date.now() };
    lastVoiceAt.current = null;
    stopPhrase();
    tutor.current?.interrupt();
    dispatch({ type: 'RECORD_STARTED' });
    try {
      await mic.start();
      // Released before the microphone had finished opening.
      if (press.current.id === id && !press.current.active) mic.stop();
    } catch {
      if (press.current.id !== id) return;
      stopRecording();
      dispatch({ type: 'RECORD_CANCELLED' });
      setMicProblem('failed');
    }
  };

  const pressOut = () => {
    if (!press.current.active || releaseTimer.current !== undefined) return;
    const releasedAt = Date.now();

    // A tap is not an answer: explain the gesture instead of sending silence.
    if (releasedAt - press.current.startedAt < CALL.shortPressMs) {
      pressCancel();
      setShortPress(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setShortPress(false), CALL.shortPressHintMs);
      return;
    }

    const send = () => {
      stopRecording();
      tutor.current?.commitTurn();
      dispatch({ type: 'USER_TURN_SENT', id: `user-${userTurns.current++}`, text: VOICE_PLACEHOLDER });
      if (!settings.hasUsedVoice) updateSettings({ hasUsedVoice: true });
    };
    if (canStopRecording(releasedAt, releasedAt, lastVoiceAt.current)) return send();
    releaseTimer.current = setInterval(() => {
      if (canStopRecording(Date.now(), releasedAt, lastVoiceAt.current)) send();
    }, CALL.releasePollMs);
  };

  const pressCancel = () => {
    if (!press.current.active) return;
    stopRecording();
    tutor.current?.cancelTurn();
    dispatch({ type: 'RECORD_CANCELLED' });
  };

  const sendText = (text: string) => {
    if (state.status !== 'connected' || state.waitingForReply || state.recording) return;
    stopPhrase();
    tutor.current?.interrupt();
    tutor.current?.sendText(text);
    dispatch({ type: 'USER_TURN_SENT', id: `user-${userTurns.current++}`, text });
  };

  const revealBoard = () => {
    dispatch({ type: 'BOARD_REVEALED' });
    tutor.current?.revealBoard();
    track('whiteboard_revealed', { type: state.board?.boardType ?? 'repeat' });
  };

  const togglePhrase = (text: string) => {
    if (playing === text) return stopPhrase();
    setPlaying(text);
    speakEnglish(text, 0.9, { onDone: () => setPlaying(null) });
  };

  const boardShown = settings.whiteboard ?? true;
  const subtitlesShown = settings.subtitles ?? lesson.type === 'CLASSIC_ROLEPLAY';

  return {
    state,
    micProblem,
    shortPress,
    playing,
    boardReady: boardIsReady(state),
    boardShown,
    subtitlesShown,
    showFirstUseHint: !settings.hasUsedVoice,
    retry: () => {
      setMicProblem(null);
      setAttempt((n) => n + 1);
    },
    pressIn,
    pressOut,
    pressCancel,
    sendText,
    revealBoard,
    togglePhrase,
    setBoardShown: (shown: boolean) => updateSettings({ whiteboard: shown }),
    setSubtitlesShown: (shown: boolean) => updateSettings({ subtitles: shown }),
    pressEnd: () => dispatch({ type: 'END_PRESSED' }),
    confirmLeave: () => dispatch({ type: 'LEAVE_CONFIRMED' }),
    closeDialog: () => dispatch({ type: 'DIALOG_CLOSED' }),
    extend: () => dispatch({ type: 'EXTEND', now: Date.now() }),
    finish: () => dispatch({ type: 'FINISH' }),
  };
}

export type Call = ReturnType<typeof useCall>;
