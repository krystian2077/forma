import { accentColors, palettes } from '@forma/design';
import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

/** Already in words: the widget runs without the app, its texts and its clock. */
export interface TodayProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly meta: string;
  readonly week: string;
  /** Of the person's theme, so that the widget looks like the app. */
  readonly colors: {
    readonly bg: string;
    readonly text: string;
    readonly accent: string;
    readonly dim: string;
  };
}

/** Dziś on the home screen: what is next and how the week goes. Opens the app at a tap. */
function Today(props: TodayProps, environment: WidgetEnvironment) {
  'widget';
  const isSmall = environment.widgetFamily === 'systemSmall';
  return (
    <VStack alignment="leading" modifiers={[containerBackground(props.colors.bg, 'widget')]}>
      <Text
        modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(props.colors.accent)]}
      >
        {props.eyebrow}
      </Text>
      <Text
        modifiers={[
          font({ size: isSmall ? 20 : 24, weight: 'bold' }),
          foregroundStyle(props.colors.text),
        ]}
      >
        {props.title}
      </Text>
      <Text modifiers={[font({ size: 13 }), foregroundStyle(props.colors.dim)]}>{props.meta}</Text>
      <Spacer />
      <HStack>
        <Text
          modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(props.colors.dim)]}
        >
          {props.week}
        </Text>
      </HStack>
    </VStack>
  );
}

export const todayWidget = createWidget<TodayProps>('Today', Today, {
  eyebrow: 'FORMA',
  title: '',
  meta: '',
  week: '',
  colors: {
    bg: palettes.black.bg,
    text: palettes.black.text,
    accent: accentColors('blue', 'dark').accent,
    dim: palettes.black.textSecondary,
  },
});
