import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countUserMessages, type CallState } from '../call/machine';
import { Button } from '../components/Button';
import { color, radius } from '../lib/theme';

type Props = { call: CallState; durationMs: number; onDone: () => void };

export function RecapScreen({ call, durationMs, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const answers = countUserMessages(call);
  const minutes = Math.max(1, Math.round(durationMs / 60_000));
  const title =
    call.outcome === 'partial'
      ? 'C’est un bon début'
      : call.lessonType === 'CLASSIC_ROLEPLAY'
        ? 'Jeu de rôle terminé'
        : 'Leçon terminée';

  return (
    <View style={[styles.root, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12 }}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.stats}>
          Tu as répondu {answers} fois en {minutes} min.
        </Text>
        {call.vocabulary.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.heading}>Tes phrases du jour</Text>
            {call.vocabulary.map((v) => (
              <View key={v.text} style={{ gap: 2 }}>
                <Text style={styles.phrase}>{v.text}</Text>
                <Text style={styles.translation}>{v.translation}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <Button label="Retour à l’accueil" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    gap: 16,
    backgroundColor: color.sky,
  },
  title: { fontSize: 32, fontWeight: '700', color: color.ink },
  stats: { fontSize: 17, color: color.muted },
  card: { marginTop: 12, padding: 20, gap: 16, borderRadius: radius.card, backgroundColor: color.paper },
  heading: { fontSize: 15, fontWeight: '600', color: color.muted },
  phrase: { fontSize: 18, fontWeight: '600', color: color.ink },
  translation: { fontSize: 15, color: color.muted },
});
