import Svg, { Path } from 'react-native-svg';

const PATHS = {
  board: 'M4 5h16v11H4zM12 16v4M8 20h8',
  help: 'M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.4M12 17.5v.1',
  subtitles: 'M3 6h18v12H3zM7 14h5M15 14h2M7 10.5h2M12 10.5h5',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5.5v13l10-6.5z',
  stop: 'M7 7h10v10H7z',
  transcript: 'M5 6h14M5 12h14M5 18h9',
  mic: 'M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
