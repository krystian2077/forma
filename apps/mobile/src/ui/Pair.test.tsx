import { render, screen } from '@testing-library/react-native';
import { Dimensions, View } from 'react-native';

import { Pair } from './Pair';

const show = async (fontScale: number) => {
  const window = { width: 375, height: 667, scale: 2, fontScale };
  Dimensions.set({ window, screen: window });
  await render(
    <Pair>
      <View testID="first" />
      <View testID="second" />
    </Pair>,
  );
  return screen.getByTestId('first').parent?.parent;
};

it.each([
  [1, 'row' as const],
  [1.3, 'row' as const],
  [1.6, 'column' as const],
])('with text ×%s the parts make a %s', async (fontScale, direction) => {
  expect(await show(fontScale)).toHaveStyle({ flexDirection: direction });
});
