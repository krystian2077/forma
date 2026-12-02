import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';

/** Already in words, as everything a Live Activity shows without the app. */
export interface WorkoutActivityProps {
  readonly name: string;
  readonly exercise: string;
  readonly set: string;
  /** Milliseconds; the end of the rest, counted down by the system itself. Null without one. */
  readonly restEndsAt: number | null;
  readonly accent: string;
  readonly dim: string;
}

function Rest({ endsAt, accent }: { readonly endsAt: number | null; readonly accent: string }) {
  'widget';
  return endsAt === null ? null : (
    <Text
      date={new Date(endsAt)}
      dateStyle="timer"
      modifiers={[
        font({ size: 17, weight: 'semibold', design: 'rounded' }),
        foregroundStyle(accent),
      ]}
    />
  );
}

/** The workout on the lock screen and in the Dynamic Island: exercise, set, rest. */
export const workoutActivity = createLiveActivity<WorkoutActivityProps>('Workout', (props) => {
  'widget';
  return {
    banner: (
      <HStack>
        <VStack alignment="leading">
          <Text modifiers={[font({ size: 13 }), foregroundStyle(props.dim)]}>{props.name}</Text>
          <Text modifiers={[font({ size: 17, weight: 'bold' })]}>{props.exercise}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(props.dim)]}>{props.set}</Text>
        </VStack>
        <Spacer />
        <Rest endsAt={props.restEndsAt} accent={props.accent} />
      </HStack>
    ),
    compactLeading: <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{props.set}</Text>,
    compactTrailing: <Rest endsAt={props.restEndsAt} accent={props.accent} />,
    minimal: <Rest endsAt={props.restEndsAt} accent={props.accent} />,
    expandedLeading: <Text modifiers={[font({ size: 15, weight: 'bold' })]}>{props.exercise}</Text>,
    expandedTrailing: <Rest endsAt={props.restEndsAt} accent={props.accent} />,
    expandedBottom: (
      <Text modifiers={[font({ size: 13 }), foregroundStyle(props.dim)]}>{props.set}</Text>
    ),
  };
});
