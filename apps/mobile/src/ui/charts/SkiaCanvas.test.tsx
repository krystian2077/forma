import { act, render } from '@testing-library/react-native';
import type * as React from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { SkiaCanvas } from './SkiaCanvas';

const mockRedraw = jest.fn();

// The factory is hoisted above the imports, so it reaches React through jest itself.
jest.mock('@shopify/react-native-skia', () => {
  const react = jest.requireActual<typeof React>('react');
  return {
    Canvas: ({ ref }: { ref: React.Ref<{ redraw: () => void }> }) => {
      react.useImperativeHandle(ref, () => ({ redraw: mockRedraw }));
      return null;
    },
    useCanvasRef: () => react.useRef(null),
  };
});

const style = { width: 10, height: 10 };

describe('SkiaCanvas', () => {
  let emit: (state: AppStateStatus) => void = () => undefined;
  const remove = jest.fn();

  beforeEach(() => {
    mockRedraw.mockClear();
    remove.mockClear();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
      if (event === 'change') emit = listener as (state: AppStateStatus) => void;
      return { remove };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('draws again when the app returns from the background', async () => {
    await render(<SkiaCanvas style={style} />);
    await act(async () => emit('background'));
    expect(mockRedraw).not.toHaveBeenCalled();
    await act(async () => emit('active'));
    expect(mockRedraw).toHaveBeenCalledTimes(1);
  });

  it('stops listening when it leaves the screen', async () => {
    const view = await render(<SkiaCanvas style={style} />);
    await view.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
