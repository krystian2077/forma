import { useWindowDimensions } from 'react-native';

const LARGE_TEXT = 1.3;

/** Whether the text is so large that things side by side should stand one under another. */
export const useLargeText = (): boolean => useWindowDimensions().fontScale > LARGE_TEXT;
