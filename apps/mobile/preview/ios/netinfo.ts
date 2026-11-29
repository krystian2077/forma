const online = { isConnected: !new URLSearchParams(window.location.search).has('offline') };

export const useNetInfo = () => online;

const NetInfo = {
  addEventListener(listener: (state: typeof online) => void) {
    listener(online);
    return () => undefined;
  },
};

export default NetInfo;
