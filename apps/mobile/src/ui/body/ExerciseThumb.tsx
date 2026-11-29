import { radius } from '@forma/design';
import { StyleSheet, View } from 'react-native';

import { verticalGradient } from '../theme/css';
import { makeStyles } from '../theme/makeStyles';
import { cropFor, sideFor, type Highlights } from './bodyGeometry';
import { BodyFigure } from './BodyMap';

const SIZE = 48;
const FIGURE = 40;

/** A close-up of the trained muscle. Decorative: the row around it names the exercise. */
export function ExerciseThumb({ main, helping }: Highlights) {
  const styles = useStyles();
  const [first] = main;
  return (
    <View style={styles.tile} accessibilityElementsHidden>
      <BodyFigure
        side={sideFor(first)}
        width={FIGURE}
        height={FIGURE}
        viewBox={cropFor(first)}
        main={main}
        helping={helping}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.thumb,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: verticalGradient(colors.exerciseThumb),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.exerciseThumbBorder,
  },
}));
