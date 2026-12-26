import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CALL, CONNECTING_MESSAGES, HELP_PHRASES } from '../call/config';
import { createDemoTutor } from '../call/demoTutor';
import type { DemoLesson } from '../call/demoLessons';
import { countUserMessages, timeLeftLabel, type CallState } from '../call/machine';
import { useCall } from '../call/useCall';
import { Button } from '../components/Button';
import { HintCards } from '../components/HintCards';
import { Icon, type IconName } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { TalkButton, type OrbMode } from '../components/TalkButton';
import { TimeRing } from '../components/TimeRing';
import { Whiteboard } from '../components/Whiteboard';
import { color, radius } from '../lib/theme';

type Props = { lesson: DemoLesson; paid: boolean; onEnded: (call: CallState) => void; onBack: () => void };

export function CallScreen({ lesson, paid, onEnded, onBack }: Props) {
  const call = useCall(lesson, paid, () => createDemoTutor(lesson));
  const { state } = call;
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [outside, setOutside] = useState(false);
  const [panel, setPanel] = useState<'none' | 'help' | 'transcript' | 'time'>('none');
  const [toggleMessage, setToggleMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toggleMessage) return;
    const timer = setTimeout(() => setToggleMessage(null), CALL.toggleMessageMs);
    return () => clearTimeout(timer);
  }, [toggleMessage]);

  const ended = state.status === 'ended';
  const endedOnce = useRef(false);
  useEffect(() => {
    if (!ended || endedOnce.current) return;
    endedOnce.current = true;
    onEnded(state);
  }, [ended, state, onEnded]);

  // Two modals cannot be open at once on iOS.
  useEffect(() => {
    if (state.dialog !== 'none') setPanel('none');
  }, [state.dialog]);

  const { pressEnd } = call;
  const backAction = useRef(() => {});
  backAction.current = call.micProblem ? onBack : pressEnd;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      backAction.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  if (call.micProblem) {
    const refused = call.micProblem === 'refused';
    return (
      <View style={[styles.root, styles.problem, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.problemTitle}>{refused ? 'Le micro est bloqué' : 'Le micro n’a pas démarré'}</Text>
        <Text style={styles.problemText}>
          {refused
            ? 'Autorise le micro dans les réglages de ton téléphone, puis réessaie.'
            : 'Ferme les autres applis qui utilisent le micro, puis réessaie.'}
        </Text>
        {refused && Platform.OS !== 'web' && (
          <Button label="Ouvrir les réglages" onPress={() => Linking.openSettings()} />
        )}
        <Button label="Réessayer" onPress={call.retry} secondary={refused} />
        <Button label="Retour" onPress={onBack} secondary />
      </View>
    );
  }

  const last = state.messages.at(-1);
  const mode: OrbMode =
    state.status === 'connecting'
      ? 'loading'
      : state.recording
        ? 'recording'
        : state.waitingForReply
          ? 'thinking'
          : state.tutorSpeaking
            ? 'speaking'
            : 'idle';

  const boardVisible = call.boardReady && call.boardShown && !!state.board;
  const subtitle = call.subtitlesShown && state.tutorSpeaking && last?.role === 'tutor' ? last.text : null;
  const firstUse = call.showFirstUseHint && mode === 'idle';

  const status = toggleMessage
    ? toggleMessage
    : outside
      ? 'Relâche pour annuler'
      : call.shortPress
        ? 'Maintiens le bouton pendant que tu parles'
        : mode === 'recording'
          ? 'Je t’écoute, relâche pour envoyer'
          : mode === 'thinking'
            ? 'Je réfléchis'
            : firstUse
              ? 'Maintiens le bouton pour parler'
              : ' ';

  const orbSize = Math.min(130, height * 0.17) * (boardVisible ? 0.8 : 1);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {lesson.title}
          </Text>
          <Text style={styles.demo}>Démo : le tuteur suit un script</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={timeLeftLabel(state.remainingMs)}
          onPress={() => setPanel('time')}
          style={styles.headerButton}
        >
          <TimeRing progress={1 - state.remainingMs / state.spanMs} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voir la conversation"
          onPress={() => setPanel('transcript')}
          style={styles.headerButton}
        >
          <Icon name="transcript" color={color.ink} />
        </Pressable>
      </View>

      <View style={styles.stage}>
        {state.status === 'connecting' && <ConnectingMessage />}
        {subtitle && (
          <Text style={styles.subtitle} testID="subtitle">
            {subtitle.slice(0, state.spokenChars)}
            <Text style={{ color: color.line }}>{subtitle.slice(state.spokenChars)}</Text>
          </Text>
        )}
        {boardVisible &&
          (state.lessonType === 'CLASSIC_ROLEPLAY' ? (
            <HintCards
              key={state.board!.suggestions.join('|')}
              board={state.board!}
              playing={call.playing}
              onTogglePhrase={call.togglePhrase}
              onHide={() => call.setBoardShown(false)}
            />
          ) : (
            <Whiteboard
              key={state.board!.suggestions.join('|')}
              board={state.board!}
              revealed={state.boardRevealed}
              playing={call.playing}
              onReveal={call.revealBoard}
              onTogglePhrase={call.togglePhrase}
            />
          ))}
      </View>

      <View style={styles.orb}>
        <TalkButton
          mode={mode}
          size={orbSize}
          disabled={state.status !== 'connected' || state.waitingForReply}
          onPressIn={call.pressIn}
          onPressOut={call.pressOut}
          onCancel={call.pressCancel}
          onOutsideChange={setOutside}
        />
        <Text style={[styles.status, outside && { color: color.accentDark }]} accessibilityLiveRegion="polite">
          {status}
        </Text>
      </View>

      <View style={styles.controls}>
        <Control
          icon="board"
          label="Tableau"
          on={call.boardShown}
          dot={call.boardReady && !call.boardShown}
          onPress={() => {
            setToggleMessage(call.boardShown ? 'Tableau caché' : 'Tableau affiché');
            call.setBoardShown(!call.boardShown);
          }}
        />
        <Control icon="help" label="Aide" onPress={() => setPanel('help')} />
        <Control
          icon="subtitles"
          label="Sous-titres"
          on={call.subtitlesShown}
          onPress={() => {
            setToggleMessage(call.subtitlesShown ? 'Sous-titres cachés' : 'Sous-titres affichés');
            call.setSubtitlesShown(!call.subtitlesShown);
          }}
        />
        <Control icon="close" label="Terminer" onPress={pressEnd} />
      </View>

      <Sheet visible={panel === 'help'} title="Demander au tuteur" onDismiss={() => setPanel('none')}>
        {HELP_PHRASES.map((phrase) => (
          <Button
            key={phrase}
            label={phrase}
            secondary
            onPress={() => {
              setPanel('none');
              call.sendText(phrase);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={panel === 'time'} title={timeLeftLabel(state.remainingMs)} onDismiss={() => setPanel('none')}>
        <Text style={styles.sheetText}>Les leçons sont courtes exprès : on reste concentré du début à la fin.</Text>
      </Sheet>

      <Sheet visible={panel === 'transcript'} title="La conversation" onDismiss={() => setPanel('none')}>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10 }}>
          {state.messages.length === 0 && <Text style={styles.sheetText}>Rien pour l’instant.</Text>}
          {state.messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.role === 'user' && styles.userBubble]}>
              <Text style={[styles.bubbleText, m.role === 'user' && { color: color.paper }]}>{m.text}</Text>
              {m.translation && <Text style={styles.bubbleTranslation}>{m.translation}</Text>}
            </View>
          ))}
        </ScrollView>
      </Sheet>

      <Sheet visible={state.dialog === 'leave'} title="Quitter la leçon ?" onDismiss={call.closeDialog}>
        <Text style={styles.sheetText}>
          {state.lessonType === 'MEMORY_MODE' && countUserMessages(state) > 0
            ? 'La leçon n’est pas finie. Tu verras quand même un petit bilan.'
            : 'Si tu pars maintenant, cette leçon ne comptera pas.'}
        </Text>
        <Button label="Continuer la leçon" onPress={call.closeDialog} />
        <Button label="Quitter" onPress={call.confirmLeave} secondary />
      </Sheet>

      <Sheet visible={state.dialog === 'timeUp'} title="On continue encore un peu ?">
        <Text style={styles.sheetText}>Le temps est écoulé, mais tu peux ajouter 3 minutes pour finir.</Text>
        <Button label="Ajouter 3 minutes" onPress={call.extend} />
        <Button label="Terminer la leçon" onPress={call.finish} secondary />
      </Sheet>
    </View>
  );
}

function ConnectingMessage() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const text = CONNECTING_MESSAGES.findLast(([after]) => seconds >= after)?.[1];
  return <Text style={styles.connecting}>{text}…</Text>;
}

type ControlProps = { icon: IconName; label: string; on?: boolean; dot?: boolean; onPress: () => void };

function Control({ icon, label, on, dot, onPress }: ControlProps) {
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityState={on === undefined ? undefined : { checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.control}
    >
      <View style={[styles.controlIcon, on && { backgroundColor: color.ink }]}>
        <Icon name={icon} color={on ? color.paper : color.ink} />
        {dot && <View style={styles.dot} testID="board-dot" />}
      </View>
      <Text style={styles.controlLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.sky, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: color.ink },
  demo: { fontSize: 13, color: color.muted },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, justifyContent: 'center', paddingVertical: 12, overflow: 'hidden' },
  connecting: { fontSize: 18, color: color.muted, textAlign: 'center' },
  subtitle: { fontSize: 24, lineHeight: 34, fontWeight: '600', color: color.ink, textAlign: 'center' },
  orb: { alignItems: 'center' },
  status: { minHeight: 24, marginTop: 4, fontSize: 16, color: color.muted, textAlign: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 16 },
  control: { flex: 1, maxWidth: 96, alignItems: 'center', gap: 6 },
  controlIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.paper,
  },
  controlLabel: { fontSize: 13, color: color.ink },
  dot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: color.sky,
    backgroundColor: color.accent,
  },
  sheetText: { fontSize: 16, lineHeight: 23, color: color.muted, marginBottom: 4 },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    padding: 12,
    gap: 4,
    borderRadius: radius.card,
    borderBottomLeftRadius: 6,
    backgroundColor: color.sky,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: 6,
    backgroundColor: color.ink,
  },
  bubbleText: { fontSize: 16, lineHeight: 22, color: color.ink },
  bubbleTranslation: { fontSize: 14, lineHeight: 20, color: color.muted },
  problem: { justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  problemTitle: { fontSize: 26, fontWeight: '700', color: color.ink },
  problemText: { fontSize: 17, lineHeight: 25, color: color.muted, marginBottom: 12 },
});
