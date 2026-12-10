import type { ThemeChoice } from '@forma/design';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { effects } from '@forma/design';

import {
  AccentSurface,
  MotionProvider,
  Symbol,
  Text,
  ThemeProvider,
  type MotionLevel,
} from './index';

interface Node {
  readonly type: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly children: readonly (Node | string)[] | null;
}

const symbolsIn = (node: Node | string): string[] =>
  typeof node === 'string'
    ? []
    : [
        ...(node.type === 'SymbolView' ? [node.props['tintColor'] as string] : []),
        ...(node.children ?? []).flatMap(symbolsIn),
      ];

const tints = () => {
  const tree = screen.toJSON() as Node | Node[] | null;
  return (Array.isArray(tree) ? tree : tree ? [tree] : []).flatMap(symbolsIn);
};

function Screen({ level }: { readonly level: MotionLevel }) {
  const [choice, setChoice] = useState<ThemeChoice>({ accent: 'blue', background: 'black' });
  return (
    <MotionProvider level={level}>
      <ThemeProvider choice={choice} onChange={(patch) => setChoice({ ...choice, ...patch })}>
        <Symbol name="star.fill" size={15} color="accent" />
        <Text onPress={() => setChoice({ ...choice, accent: 'mint' })}>mint</Text>
      </ThemeProvider>
    </MotionProvider>
  );
}

describe('an icon in the accent', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('fades the old color out over the new one, then keeps only the new one', async () => {
    await render(<Screen level="full" />);
    expect(tints()).toEqual(['#3D7BFF']);
    await fireEvent.press(screen.getByText('mint'));
    expect(tints()).toEqual(['#63E6E2', '#3D7BFF']);
    await act(() => jest.advanceTimersByTime(1000));
    expect(tints()).toEqual(['#63E6E2']);
  });

  it('changes at once without animations', async () => {
    await render(<Screen level="none" />);
    await fireEvent.press(screen.getByText('mint'));
    expect(tints()).toEqual(['#63E6E2']);
  });
});

describe('a surface in the accent', () => {
  it('has a glow of the animated accent, so it changes together with the fill', async () => {
    await render(
      <MotionProvider level="full">
        <ThemeProvider choice={{ accent: 'blue', background: 'black' }} onChange={() => undefined}>
          <AccentSurface cornerRadius={12} shadow={effects.primaryShadow} />
        </ThemeProvider>
      </MotionProvider>,
    );
    const tree = screen.toJSON() as Node;
    const { jestAnimatedStyle } = tree.props as {
      jestAnimatedStyle?: { value: { boxShadow?: string; backgroundColor?: string } };
    };
    expect(jestAnimatedStyle?.value.boxShadow).toContain(jestAnimatedStyle?.value.backgroundColor);
  });
});
