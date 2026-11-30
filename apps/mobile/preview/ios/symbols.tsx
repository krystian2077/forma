import { View, type ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Rough outlines: enough to see that the right symbol stands in the right place. */
const PATHS: Record<string, string> = {
  checkmark: 'M5 13 L10 18 L19 7',
  'chevron.right': 'M9 5 L16 12 L9 19',
  'chevron.left': 'M15 5 L8 12 L15 19',
  'chevron.down': 'M5 9 L12 16 L19 9',
  'arrow.up': 'M12 20 V4 M6 10 L12 4 L18 10',
  'arrow.down': 'M12 4 V20 M6 14 L12 20 L18 14',
  'arrow.uturn.left': 'M8 5 L4 9 L8 13 M4 9 H15 A5 5 0 0 1 15 19 H9',
  'arrow.triangle.swap': 'M4 8 H19 L15 4 M20 16 H5 L9 20',
  ellipsis: 'M5 12 H5.1 M12 12 H12.1 M19 12 H19.1',
  'info.circle': 'M12 3 A9 9 0 1 1 11.9 3 M12 11 V17 M12 7.5 V7.6',
  'delete.left': 'M9 5 H21 V19 H9 L3 12 Z M12 9 L17 15 M17 9 L12 15',
  'line.3.horizontal': 'M4 7 H20 M4 12 H20 M4 17 H20',
  'slider.horizontal.3': 'M4 7 H20 M4 12 H20 M4 17 H20 M15 5 V9 M8 10 V14 M16 15 V19',
  'play.fill': 'M8 5 L19 12 L8 19 Z',
  'line.3.horizontal.decrease': 'M4 7 H20 M7 12 H17 M10 17 H14',
  person: 'M12 4 A4 4 0 1 1 11.9 4 M4 21 A8 8 0 0 1 20 21',
  'person.fill': 'M12 4 A4 4 0 1 1 11.9 4 M4 21 A8 8 0 0 1 20 21 Z',
  'square.grid.2x2':
    'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z',
  'circle.lefthalf.filled': 'M12 4 A8 8 0 1 1 11.9 4 M12 4 V20',
  'waveform.path': 'M3 12 H7 L10 5 L14 19 L17 12 H21',
  iphone: 'M7 3 H17 V21 H7 Z',
  'icloud.fill': 'M7 18 A4 4 0 0 1 7 10 A5 5 0 0 1 17 10 A4 4 0 0 1 17 18 Z',
  questionmark: 'M9 8 A3 3 0 1 1 12 12 V14 M12 18 V18.1',
  ruler: 'M4 15 L15 4 L20 9 L9 20 Z',
  'scalemass.fill': 'M7 9 H17 L20 20 H4 Z M12 4 A2.5 2.5 0 1 1 11.9 4',
  target: 'M12 4 A8 8 0 1 1 11.9 4 M12 9 A3 3 0 1 1 11.9 9',
  'gearshape.fill': 'M12 5 A7 7 0 1 1 11.9 5',
  'apple.logo': 'M12 7 A6 7 0 1 0 12.1 7 M12 6 L14 3',
  'arrow.down.to.line': 'M12 4 V15 M7 11 L12 16 L17 11 M5 20 H19',
  'arrow.triangle.2.circlepath': 'M5 12 A7 7 0 0 1 18 8 M19 12 A7 7 0 0 1 6 16',
  'rectangle.portrait.and.arrow.right': 'M14 4 H5 V20 H14 M10 12 H20 M17 9 L20 12 L17 15',
  'arrow.counterclockwise': 'M5 12 A7 7 0 1 0 8 6 M5 4 V9 H10',
  pencil: 'M4 20 L5 15 L16 4 L20 8 L9 19 Z',
  'doc.on.clipboard': 'M7 5 H17 V20 H7 Z M10 3 H14 V6 H10 Z',
  'bell.fill': 'M6 17 V11 A6 6 0 0 1 18 11 V17 Z M10 20 H14',
  minus: 'M5 12 H19',
  plus: 'M5 12 H19 M12 5 V19',
  xmark: 'M6 6 L18 18 M18 6 L6 18',
  repeat:
    'M17 2 L21 6 L17 10 M3 11 V9 A3 3 0 0 1 6 6 H21 M7 22 L3 18 L7 14 M21 13 V15 A3 3 0 0 1 18 18 H3',
  trophy:
    'M8 4 H16 V10 A4 4 0 0 1 8 10 Z M8 6 H4 A4 4 0 0 0 8 10 M16 6 H20 A4 4 0 0 1 16 10 M12 14 V20 M8 20 H16',
  trash: 'M5 7 H19 M9 7 V4 H15 V7 M7 7 L8 20 H16 L17 7',
  sparkle: 'M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z',
  'dumbbell.fill': 'M4 9 V15 M7 6 V18 M17 6 V18 M20 9 V15 M7 12 H17',
  'list.bullet.rectangle': 'M4 4 H20 V20 H4 Z M8 9 H16 M8 12 H16 M8 15 H16',
  'chart.xyaxis.line': 'M4 4 V20 H20 M7 15 L11 10 L14 13 L19 7',
  magnifyingglass: 'M10.5 4 A6.5 6.5 0 1 1 10.4 4 M15.5 15.5 L20 20',
  'exclamationmark.triangle': 'M12 4 L21 20 H3 Z M12 10 V14 M12 17 V17.1',
  'wifi.slash': 'M4 9 A12 12 0 0 1 20 9 M7 13 A7 7 0 0 1 17 13 M12 18 V18.1 M4 3 L20 21',
  'trophy.fill': 'M8 4 H16 V10 A4 4 0 0 1 8 10 Z M12 14 V20 M8 20 H16',
  calendar: 'M4 6 H20 V20 H4 Z M4 10 H20 M8 3 V7 M16 3 V7',
  timer: 'M12 6 A7 7 0 1 1 11.9 6 M12 13 V9 M9 3 H15',
  'forward.end': 'M6 5 L15 12 L6 19 Z M18 5 V19',
};
const UNKNOWN = 'M4 4 H20 V20 H4 Z';

interface SymbolViewProps {
  readonly name: string;
  readonly size?: number;
  readonly tintColor?: ColorValue;
}

export const SymbolView = ({ name, size = 24, tintColor = 'white' }: SymbolViewProps) => (
  // In a browser a drawing without a position of its own lies below the glass.
  <View>
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={PATHS[name] ?? UNKNOWN}
        stroke={tintColor}
        strokeWidth={name === 'ellipsis' ? 3.5 : 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={name.endsWith('.fill') ? tintColor : 'none'}
      />
    </Svg>
  </View>
);
