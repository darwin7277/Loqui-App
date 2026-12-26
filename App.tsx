import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { DemoLesson } from './src/call/demoLessons';
import type { CallState } from './src/call/machine';
import { color } from './src/lib/theme';
import { CallScreen } from './src/screens/CallScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { RecapScreen } from './src/screens/RecapScreen';

type Route =
  | { name: 'home' }
  | { name: 'call'; lesson: DemoLesson }
  | { name: 'recap'; call: CallState; durationMs: number };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [paid, setPaid] = useState(false);

  const goHome = useCallback(() => setRoute({ name: 'home' }), []);
  const onEnded = useCallback((call: CallState) => {
    if (call.outcome === 'exited') return setRoute({ name: 'home' });
    setRoute({ name: 'recap', call, durationMs: Date.now() - (call.startedAt ?? Date.now()) });
  }, []);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: color.sky }}>
        {route.name === 'home' && (
          <HomeScreen paid={paid} onPaidChange={setPaid} onStart={(lesson) => setRoute({ name: 'call', lesson })} />
        )}
        {route.name === 'call' && (
          <CallScreen lesson={route.lesson} paid={paid} onEnded={onEnded} onBack={goHome} />
        )}
        {route.name === 'recap' && <RecapScreen call={route.call} durationMs={route.durationMs} onDone={goHome} />}
      </View>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
