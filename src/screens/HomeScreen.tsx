import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEMO_LESSONS, type DemoLesson } from '../call/demoLessons';
import { color, radius } from '../lib/theme';

type Props = { paid: boolean; onPaidChange: (paid: boolean) => void; onStart: (lesson: DemoLesson) => void };

/** Temporary launcher for the call screen. The real home screen is not designed yet. */
export function HomeScreen({ paid, onPaidChange, onStart }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}
    >
      <Text style={styles.title} accessibilityRole="header">
        On parle anglais ?
      </Text>
      {DEMO_LESSONS.map((lesson) => (
        <Pressable
          key={lesson.id}
          accessibilityRole="button"
          onPress={() => onStart(lesson)}
          style={({ pressed }) => [styles.lesson, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.lessonTitle}>{lesson.title}</Text>
          <Text style={styles.goal}>{lesson.goal}</Text>
        </Pressable>
      ))}
      <View style={styles.dev}>
        <Text style={styles.goal}>Test : compte payant</Text>
        <Switch accessibilityLabel="Compte payant" value={paid} onValueChange={onPaidChange} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.sky },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', color: color.ink, marginBottom: 12 },
  lesson: { padding: 20, gap: 4, borderRadius: radius.card, backgroundColor: color.paper },
  lessonTitle: { fontSize: 20, fontWeight: '600', color: color.ink },
  goal: { fontSize: 15, color: color.muted },
  dev: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
});
