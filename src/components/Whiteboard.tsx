import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseHidden } from '../call/board';
import type { Board } from '../call/types';
import { color, radius } from '../lib/theme';
import { Icon } from './Icon';

type Props = {
  board: Board;
  revealed: boolean;
  playing: string | null;
  onReveal: () => void;
  onTogglePhrase: (text: string) => void;
};

function Hidden({ text, covered }: { text: string; covered: boolean }) {
  return (
    <>
      {parseHidden(text).map((part, i) => {
        if (!part.hidden) return part.text;
        // Covered text is replaced, not just recoloured, so screen readers do not read it out.
        return covered ? (
          <Text key={i} style={styles.covered} accessibilityLabel="partie cachée">
            {part.text.replace(/\S/g, '\u2007')}
          </Text>
        ) : (
          <Text key={i} style={styles.uncovered}>
            {part.text}
          </Text>
        );
      })}
    </>
  );
}

export function Whiteboard({ board, revealed, playing, onReveal, onTogglePhrase }: Props) {
  const [showTranslation, setShowTranslation] = useState(true);
  const phrase = board.suggestions[0].trim();
  const text = board.boardTexts?.[0]?.trim() || phrase;
  const translation = board.boardTranslations?.[0]?.trim() || board.translations[0];
  const isQuiz = board.boardType === 'quiz';
  const isAnswer = board.boardType === 'answer';
  const isChoice = board.boardType === 'choose' && board.suggestions.length > 1;
  const covered = isQuiz && !revealed;
  const audioLocked = covered && text.includes('[[');
  const isPlaying = playing === phrase;

  return (
    <View style={styles.card} testID="whiteboard">
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        {isAnswer && <Text style={styles.small}>Tu peux dire</Text>}

        {isChoice ? (
          <View style={styles.choices}>
            {board.suggestions.map((option, i) => {
              const on = playing === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityHint="Écouter cette phrase"
                  onPress={() => onTogglePhrase(option)}
                  style={[styles.choice, on && { backgroundColor: color.ink }]}
                >
                  <Text style={[styles.choiceText, on && { color: color.paper }]}>{option}</Text>
                  {showTranslation && !!board.translations[i] && (
                    <Text style={[styles.small, on && { color: color.paper }]}>{board.translations[i]}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <>
            <Text style={styles.phrase} onPress={covered ? onReveal : undefined}>
              {isQuiz ? <Hidden text={text} covered={covered} /> : isAnswer ? text.replace(/_{3,}/g, '______') : phrase}
            </Text>
            {(showTranslation || isQuiz) && !!translation && (
              <Text style={styles.translation} onPress={covered ? onReveal : undefined}>
                {isQuiz ? <Hidden text={translation} covered={covered} /> : translation.replace(/_{3,}/g, '______')}
              </Text>
            )}
            {covered && (
              <Pressable accessibilityRole="button" onPress={onReveal} hitSlop={12}>
                <Text style={styles.reveal}>Voir la réponse</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.actions}>
        {!isChoice && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: audioLocked }}
            accessibilityLabel={isPlaying ? 'Arrêter' : 'Écouter la phrase'}
            disabled={audioLocked}
            onPress={() => onTogglePhrase(phrase)}
            style={[styles.action, audioLocked && { opacity: 0.35 }]}
          >
            <Icon name={isPlaying ? 'stop' : 'play'} size={20} color={color.ink} />
            <Text style={styles.actionText}>{isPlaying ? 'Arrêter' : 'Écouter'}</Text>
          </Pressable>
        )}
        {!isQuiz && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowTranslation(!showTranslation)}
            style={styles.action}
          >
            <Text style={styles.actionText}>{showTranslation ? 'Cacher le français' : 'Voir le français'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 440,
    minHeight: 220,
    maxHeight: '100%',
    flexShrink: 1,
    alignSelf: 'center',
    backgroundColor: color.paper,
    borderRadius: radius.card,
    padding: 16,
    gap: 12,
  },
  scroll: { flexGrow: 1, flexShrink: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  small: { fontSize: 14, color: color.muted, textAlign: 'center' },
  phrase: { fontSize: 27, lineHeight: 36, fontWeight: '600', color: color.ink, textAlign: 'center' },
  translation: { fontSize: 16, lineHeight: 23, color: color.muted, textAlign: 'center' },
  covered: { backgroundColor: color.line, color: 'transparent' },
  uncovered: { color: color.accentDark },
  reveal: { fontSize: 16, fontWeight: '600', color: color.accentDark, padding: 4 },
  choices: { alignSelf: 'stretch', gap: 8 },
  choice: { borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: color.sky },
  choiceText: { fontSize: 19, fontWeight: '600', color: color.ink, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: color.sky,
  },
  actionText: { fontSize: 15, fontWeight: '600', color: color.ink },
});
