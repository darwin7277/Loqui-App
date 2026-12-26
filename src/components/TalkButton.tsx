import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { CALL } from '../call/config';
import { color } from '../lib/theme';
import { Icon } from './Icon';

export type OrbMode = 'loading' | 'idle' | 'recording' | 'thinking' | 'speaking';

type Props = {
  mode: OrbMode;
  size: number;
  disabled: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
  onCancel: () => void;
  onOutsideChange: (outside: boolean) => void;
};

const buzz = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

export function TalkButton({ mode, size, disabled, onPressIn, onPressOut, onCancel, onOutsideChange }: Props) {
  const view = useRef<ComponentRef<typeof View>>(null);
  const centre = useRef({ x: 0, y: 0 });
  const outside = useRef(false);
  const [held, setHeld] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;

  const pulsing = mode !== 'idle';
  useEffect(() => {
    if (!pulsing) return pulse.setValue(0);
    const half = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: mode === 'speaking' ? 420 : 750,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]));
    loop.start();
    return () => loop.stop();
  }, [mode, pulsing, pulse]);

  const setOutside = (next: boolean) => {
    if (outside.current === next) return;
    outside.current = next;
    onOutsideChange(next);
    if (next) buzz();
  };
  const isOutside = (e: GestureResponderEvent) =>
    Math.hypot(e.nativeEvent.pageX - centre.current.x, e.nativeEvent.pageY - centre.current.y) >
    size * CALL.cancelDistance;

  const grant = (e: GestureResponderEvent) => {
    // Until the measure comes back, the finger is a good enough centre.
    centre.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    view.current?.measureInWindow((x, y, width, height) => {
      if (width) centre.current = { x: x + width / 2, y: y + height / 2 };
    });
    setHeld(true);
    buzz();
    onPressIn();
  };
  const finish = (cancelled: boolean) => {
    setHeld(false);
    setOutside(false);
    if (cancelled) onCancel();
    else onPressOut();
  };

  const recording = mode === 'recording';
  return (
    <View
      ref={view}
      testID="talk-button"
      accessible
      accessibilityRole="button"
      accessibilityLabel={recording ? 'Envoyer ma réponse' : 'Parler'}
      accessibilityHint="Maintiens pour parler, relâche pour envoyer"
      accessibilityState={{ disabled }}
      // A screen reader cannot hold: one double tap starts, the next sends.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => (recording ? onPressOut() : onPressIn())}
      onStartShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={(e) => setOutside(isOutside(e))}
      onResponderRelease={(e) => finish(isOutside(e))}
      onResponderTerminate={() => finish(true)}
      style={[styles.touch, { width: size * 1.3, height: size * 1.3 }]}
    >
      <Animated.View
        style={[
          styles.halo,
          {
            width: size * 1.15,
            height: size * 1.15,
            borderRadius: size,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, 0.28] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.1] }) }],
          },
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: recording ? color.accentDark : disabled ? color.muted : color.accent,
          transform: [{ scale: held ? 0.94 : 1 }],
        }}
      >
        <Icon name="mic" size={size * 0.36} color={color.onAccent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  touch: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', backgroundColor: color.accent },
});
