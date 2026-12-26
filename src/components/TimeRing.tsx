import Svg, { Circle } from 'react-native-svg';
import { color } from '../lib/theme';

export function TimeRing({ progress }: { progress: number }) {
  const r = 10;
  const length = 2 * Math.PI * r;
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Circle cx={13} cy={13} r={r} stroke={color.line} strokeWidth={4} fill="none" />
      <Circle
        cx={13}
        cy={13}
        r={r}
        stroke={color.ink}
        strokeWidth={4}
        fill="none"
        strokeDasharray={[length, length]}
        strokeDashoffset={length * Math.min(1, Math.max(0, progress))}
        transform="rotate(-90 13 13)"
      />
    </Svg>
  );
}
