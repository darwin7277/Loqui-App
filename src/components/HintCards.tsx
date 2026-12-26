import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Board } from '../call/types';
import { color, radius } from '../lib/theme';
import { Icon } from './Icon';

type Props = {
  board: Board;
  playing: string | null;
  onTogglePhrase: (text: string) => void;
  onHide: () => void;
};

/** Swipeable suggestions, used in roleplays. */
export function HintCards({ board, playing, onTogglePhrase, onHide }: Props) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [swiped, setSwiped] = useState(false);
  const many = board.suggestions.length > 1;

  return (
    <View style={styles.root} testID="hints" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.top}>
        <Text style={styles.help}>{many && !swiped ? 'Glisse pour voir d’autres idées' : 'Tu peux dire'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cacher les idées" onPress={onHide} style={styles.hide}>
          <Icon name="close" size={20} color={color.muted} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          if (!width) return;
          const next = Math.round(e.nativeEvent.contentOffset.x / width);
          if (next === index) return;
          setIndex(next);
          setSwiped(true);
        }}
        style={{ flexGrow: 0 }}
      >
        {board.suggestions.map((text, i) => {
          const on = playing === text;
          return (
            <View key={text} style={{ width, paddingHorizontal: 2 }}>
              <View style={styles.card}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.phrase}>{text}</Text>
                  <Text style={styles.translation}>{board.translations[i]}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={on ? 'Arrêter' : `Écouter : ${text}`}
                  onPress={() => onTogglePhrase(text)}
                  style={styles.play}
                >
                  <Icon name={on ? 'stop' : 'play'} size={20} color={color.ink} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
      {many && (
        <View style={styles.dots}>
          {board.suggestions.map((text, i) => (
            <View key={text} style={[styles.dot, i === index && { backgroundColor: color.ink }]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 8 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  help: { fontSize: 14, color: color.muted },
  hide: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: color.paper,
  },
  phrase: { fontSize: 20, lineHeight: 27, fontWeight: '600', color: color.ink },
  translation: { fontSize: 15, lineHeight: 21, color: color.muted },
  play: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.sky,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.line },
});
