/** iPhone 16 Pro, or with `?phone=se` the smallest one that still gets updates. */
const isSmall = new URLSearchParams(window.location.search).get('phone') === 'se';
const insets = isSmall
  ? { top: 20, right: 0, bottom: 0, left: 0 }
  : { top: 62, right: 0, bottom: 34, left: 0 };

export const useSafeAreaInsets = () => insets;
