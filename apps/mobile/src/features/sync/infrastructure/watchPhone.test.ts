import { AppState } from 'react-native';

import { watchPhone } from './watchPhone';

const mockStop = jest.fn();
const mockListeners: ((state: { isConnected: boolean | null }) => void)[] = [];
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: (listener: (typeof mockListeners)[number]) => {
      mockListeners.push(listener);
      return mockStop;
    },
  },
}));

describe('watchPhone', () => {
  it('tells when the app comes back and when the connection returns, until stopped', () => {
    const remove = jest.fn();
    const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
    const onOpportunity = jest.fn();
    const stop = watchPhone(onOpportunity);
    const network = (isConnected: boolean | null) =>
      mockListeners.forEach((listener) => listener({ isConnected }));
    const app = listen.mock.calls[0]?.[1];

    network(null);
    network(true);
    app?.('background');
    expect(onOpportunity).not.toHaveBeenCalled();

    app?.('active');
    network(false);
    expect(onOpportunity).toHaveBeenCalledTimes(1);
    network(true);
    expect(onOpportunity).toHaveBeenCalledTimes(2);

    stop();
    expect(mockStop).toHaveBeenCalled();
    expect(remove).toHaveBeenCalled();
  });
});
