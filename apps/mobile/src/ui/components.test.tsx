import { effects, type ThemeChoice } from '@forma/design';
import { useState, type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { StyleSheet } from 'react-native';

import type { Haptics } from '@/core/application/Haptics';

import {
  BackButton,
  Chip,
  DayChip,
  HapticsProvider,
  ListGroup,
  ListRow,
  MotionProvider,
  PrimaryButton,
  ProgressSegments,
  Segmented,
  Sheet,
  StatTile,
  TabBar,
  Text,
  TextButton,
  ThemeProvider,
  Toggle,
  useTheme,
  useThemeControls,
  type TabBarItem,
} from './index';

interface ReactTestJson {
  readonly type: string;
  readonly props: Readonly<Record<string, unknown>>;
}

const createRecordingHaptics = () => {
  const played: (keyof Haptics)[] = [];
  const on = (name: keyof Haptics) => () => {
    played.push(name);
  };
  const haptics: Haptics = {
    press: on('press'),
    selection: on('selection'),
    setSaved: on('setSaved'),
    record: on('record'),
    restEnd: on('restEnd'),
    workoutEnd: on('workoutEnd'),
    success: on('success'),
    timerEnd: on('timerEnd'),
    error: on('error'),
  };
  return { haptics, played };
};

describe('a disabled button', () => {
  it.each(['full', 'calm', 'none'] as const)('is dimmed with %s animations', async (level) => {
    await render(
      <MotionProvider level={level}>
        <PrimaryButton label="Zapisz" isDisabled />
      </MotionProvider>,
    );
    const style = StyleSheet.flatten(screen.getByRole('button').props['style']);
    const { jestAnimatedStyle } = screen.getByRole('button').props as {
      jestAnimatedStyle?: { value: { opacity?: number } };
    };
    expect(jestAnimatedStyle?.value.opacity ?? style.opacity).toBe(effects.disabledOpacity);
  });
});

describe('PrimaryButton', () => {
  it('acts and vibrates once when pressed', async () => {
    const { haptics, played } = createRecordingHaptics();
    const onPress = jest.fn();
    await render(
      <HapticsProvider haptics={haptics}>
        <PrimaryButton label="Zapisz serię" onPress={onPress} />
      </HapticsProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Zapisz serię' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(played).toEqual(['press']);
  });

  it('ignores presses and says so to VoiceOver when disabled', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Zapisz serię" onPress={onPress} isDisabled />);
    const button = screen.getByRole('button', { name: 'Zapisz serię', disabled: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('TextButton', () => {
  const symbols = () => JSON.stringify(screen.toJSON()).match(/"name":"[^"]+"/g) ?? [];

  it('marks a destructive action with a trash, since a red accent has the same color', async () => {
    await render(<TextButton label="Usuń trening" isDestructive />);
    expect(symbols()).toEqual(['"name":"trash"']);
    expect(screen.getByRole('button', { name: 'Usuń trening' })).toBeTruthy();
  });

  it('keeps an ordinary action free of it', async () => {
    await render(<TextButton label="Pusty trening" />);
    expect(symbols()).toEqual([]);
  });
});

describe('selection controls', () => {
  it('a chip exposes whether it is selected', async () => {
    await render(<Chip label="Polecane" isSelected onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Polecane', selected: true })).toBeTruthy();
  });

  it('a day chip is read in full, not as an abbreviation', async () => {
    await render(
      <DayChip
        label="Pn"
        caption="Góra"
        accessibilityLabel="poniedziałek"
        isSelected={false}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'poniedziałek, Góra' })).toBeTruthy();
  });
});

describe('ListRow', () => {
  it('reads title, subtitle and value as one button', async () => {
    const onPress = jest.fn();
    await render(
      <ListGroup>
        <ListRow title="Przerwa" subtitle="między seriami" value="6:00" onPress={onPress} />
      </ListGroup>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Przerwa, między seriami, 6:00' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not a button when there is nowhere to go', async () => {
    await render(<ListRow title="Wersja" value="0.1.0" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('native controls', () => {
  // Without it SwiftUI pushes a control down when it scrolls under the status bar.
  const ignoresSafeArea = () => JSON.stringify(screen.toJSON()).includes('"ignoreSafeArea":"all"');

  it('a toggle stays in place while scrolling under the status bar', async () => {
    await render(<Toggle accessibilityLabel="Ekran nie gaśnie" isOn onChange={jest.fn()} />);
    expect(ignoresSafeArea()).toBe(true);
  });

  it('a segmented control stays in place while scrolling under the status bar', async () => {
    const options = [{ value: 'kg', label: 'kg' }];
    await render(
      <Segmented
        accessibilityLabel="Jednostki"
        options={options}
        value="kg"
        onChange={jest.fn()}
      />,
    );
    expect(ignoresSafeArea()).toBe(true);
  });
});

describe('Sheet', () => {
  // react-native-screens lays the list out below the header only for exactly these two views.
  it('is one solid header followed by the scroll view', async () => {
    await render(
      <Sheet title="Dodaj kartę" closeLabel="Zamknij" onClose={jest.fn()}>
        <Text>treść</Text>
      </Sheet>,
    );
    // The renderer wraps several roots in one unnamed node.
    const wrapper = screen.toJSON() as unknown as { readonly children: readonly ReactTestJson[] };
    const root = wrapper.children;
    expect(root.map(({ type }) => type)).toEqual(['View', 'RCTScrollView']);
    expect(root[0]?.props['collapsable']).toBe(false);
  });

  it('closes with its button', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet title="Dodaj kartę" closeLabel="Zamknij" onClose={onClose}>
        <Text>treść</Text>
      </Sheet>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Zamknij' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('spoken values', () => {
  it('progress reports how many segments are done', async () => {
    await render(<ProgressSegments total={5} completed={2} accessibilityLabel="Ćwiczenia" />);
    const bar = screen.getByRole('progressbar', { name: 'Ćwiczenia' });
    expect(bar.props['accessibilityValue']).toEqual({ min: 0, max: 5, now: 2 });
  });

  it('a stat tile reads label, value and unit together', async () => {
    await render(<StatTile label="Waga" value="61,4" unit="kg" />);
    expect(screen.getByLabelText('Waga, 61,4 kg')).toBeTruthy();
  });

  it('back says where it leads', async () => {
    await render(<BackButton accessibilityLabel="Wstecz: Ustawienia" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Wstecz: Ustawienia' })).toBeTruthy();
  });
});

describe('TabBar', () => {
  const items: readonly TabBarItem[] = [
    { key: 'workout', label: 'Trening', symbol: 'dumbbell.fill' },
    { key: 'plan', label: 'Plan', symbol: 'list.bullet.rectangle' },
    { key: 'history', label: 'Historia', symbol: 'chart.xyaxis.line' },
  ];
  const supplements: TabBarItem = { key: 'extra', label: 'Suplementy', symbol: 'pills.fill' };

  it('marks the active tab and reports the chosen one', async () => {
    const onSelect = jest.fn();
    await render(<TabBar items={items} activeKey="workout" onSelect={onSelect} />);
    expect(screen.getByRole('tab', { name: 'Trening', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(onSelect).toHaveBeenCalledWith('plan');
  });

  it('shows a fourth tab only when a module provides it', async () => {
    const view = await render(<TabBar items={items} activeKey="workout" onSelect={jest.fn()} />);
    expect(screen.queryByRole('tab', { name: 'Suplementy' })).toBeNull();
    await view.rerender(
      <TabBar items={[...items, supplements]} activeKey="workout" onSelect={jest.fn()} />,
    );
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });
});

describe('ThemeProvider', () => {
  function Root({ children }: { readonly children: ReactNode }) {
    const [choice, setChoice] = useState<ThemeChoice>({ accent: 'blue', background: 'black' });
    const change = (patch: Partial<ThemeChoice>) => setChoice((now) => ({ ...now, ...patch }));
    return (
      <ThemeProvider choice={choice} onChange={change}>
        {children}
      </ThemeProvider>
    );
  }

  function Probe() {
    const { colors } = useTheme();
    const { change } = useThemeControls();
    return <Text onPress={() => change({ accent: 'mint' })}>{colors.accent}</Text>;
  }

  it('starts blue and recomputes every color after a change of accent', async () => {
    await render(
      <Root>
        <Probe />
      </Root>,
    );
    await fireEvent.press(screen.getByText('#3D7BFF'));
    expect(screen.getByText('#63E6E2')).toBeTruthy();
  });
});
