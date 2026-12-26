import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, radius } from '../lib/theme';

type Props = {
  visible: boolean;
  title: string;
  /** Leave out when the user has to choose. */
  onDismiss?: () => void;
  children: ReactNode;
};

export function Sheet({ visible, title, onDismiss, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onDismiss?.()}>
      <View style={styles.fill}>
        <Pressable
          style={styles.backdrop}
          onPress={onDismiss}
          accessible={!!onDismiss}
          accessibilityLabel={onDismiss ? 'Fermer' : undefined}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,48,60,0.45)' },
  sheet: {
    maxHeight: '80%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: color.paper,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: 24,
    gap: 12,
  },
  title: { fontSize: 24, fontWeight: '700', color: color.ink },
});
