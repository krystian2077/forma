/* global jest */
// Native views are replaced by host elements: tests check our behavior, not Apple's rendering.
jest.mock('expo-blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@expo/ui/swift-ui', () => ({
  Host: 'Host',
  Picker: 'Picker',
  Text: 'Text',
  Toggle: 'Toggle',
}));
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  labelsHidden: () => null,
  pickerStyle: () => null,
  tag: () => null,
  tint: () => null,
}));
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  DashPathEffect: 'DashPathEffect',
  Line: 'Line',
  Path: 'Path',
  useCanvasRef: () => ({ current: null }),
  vec: (x, y) => ({ x, y }),
}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Path: 'Path' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 54, right: 0, bottom: 34, left: 0 }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: () => undefined, push: () => undefined }),
}));
