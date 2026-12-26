import { Pressable, StyleSheet, Text } from 'react-native';
import { color, radius } from '../lib/theme';

type Props = { label: string; onPress: () => void; secondary?: boolean };

export function Button({ label, onPress, secondary }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.label, secondary && { color: color.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    backgroundColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: color.soft },
  label: { color: color.paper, fontSize: 17, fontWeight: '600' },
});
