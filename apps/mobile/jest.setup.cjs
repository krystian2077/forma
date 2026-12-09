/* global jest */
// Native views are replaced by host elements: tests check our behavior, not Apple's rendering.
jest.mock('expo-blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@expo/ui/swift-ui', () => ({
  DatePicker: 'DatePicker',
  Host: 'Host',
  Picker: 'Picker',
  Text: 'Text',
  Toggle: 'Toggle',
}));
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  datePickerStyle: () => null,
  disabled: (disabled) => ({ disabled }),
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
  Skia: {
    PathBuilder: {
      Make: () => ({
        addArc: () => undefined,
        moveTo: () => undefined,
        lineTo: () => undefined,
        close: () => undefined,
        build: () => null,
      }),
    },
    XYWHRect: () => null,
  },
  useCanvasRef: () => ({ current: null }),
  vec: (x, y) => ({ x, y }),
}));
// Its gestures need the UI runtime of a phone.
jest.mock('react-native-gesture-handler', () => {
  const pan = new Proxy({}, { get: () => () => pan });
  return {
    Gesture: { Pan: () => pan, LongPress: () => pan },
    GestureDetector: ({ children }) => children,
    GestureHandlerRootView: 'GestureHandlerRootView',
  };
});
jest.mock('expo-alternate-app-icons', () => ({
  supportsAlternateIcons: true,
  getAppIconName: jest.fn(() => null),
  setAlternateAppIcon: jest.fn(async (name) => name),
}));
// Shortcuts of the iPhone: tests hand the queue to the handler themselves.
jest.mock('expo-app-intents', () => ({
  isAvailable: () => false,
  useAppIntents: jest.fn(),
  removePendingInvocationAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: () => Promise.resolve(),
  deactivateKeepAwake: () => Promise.resolve(),
}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Path: 'Path' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 54, right: 0, bottom: 34, left: 0 }),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    back: () => undefined,
    push: () => undefined,
    replace: () => undefined,
    navigate: () => undefined,
    dismissTo: () => undefined,
  }),
}));

// Widgets live outside the app; in tests there is nothing to show them on.
jest.mock('@/platform/widgets/surfaces', () => ({
  surfaces: { today: () => undefined, workout: () => undefined, rest: () => undefined },
}));
