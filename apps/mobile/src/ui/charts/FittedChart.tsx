import { useState } from 'react';
import { View } from 'react-native';

import { MiniChart } from './MiniChart';

interface FittedChartProps {
  readonly values: readonly number[];
  readonly height: number;
  readonly accessibilityLabel: string;
}

/** A small chart as wide as the place it is in. */
export function FittedChart({ values, height, accessibilityLabel }: FittedChartProps) {
  const [width, setWidth] = useState(0);
  return (
    <View
      style={{ height }}
      onLayout={({ nativeEvent }) => setWidth(Math.floor(nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <MiniChart
          values={values}
          width={width}
          height={height}
          accessibilityLabel={accessibilityLabel}
        />
      ) : null}
    </View>
  );
}
