import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/platform/i18n/i18n';

import { ContainerContext } from './ContainerProvider';
import { ScreenErrorBoundary } from './ScreenErrorBoundary';

const error = new Error('broken screen');

describe('a broken screen', () => {
  it('reports itself and offers another try', async () => {
    const report = jest.fn();
    const retry = jest.fn(() => Promise.resolve());
    await render(
      <ContainerContext value={{ errors: { report } } as never}>
        <ScreenErrorBoundary error={error} retry={retry} />
      </ContainerContext>,
    );
    expect(report.mock.calls).toEqual([[error]]);
    await fireEvent.press(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/broken screen/)).toBeNull();
  });

  it('can be shown even when nothing else works', async () => {
    await render(<ScreenErrorBoundary error={error} retry={() => Promise.resolve()} />);
    expect(screen.getByText('Coś poszło nie tak')).toBeTruthy();
  });
});
