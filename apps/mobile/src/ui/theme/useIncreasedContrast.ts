import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** iOS "Increase Contrast". React Native reports it as "darker system colors". */
export function useIncreasedContrast(): boolean {
  const [isIncreased, setIsIncreased] = useState(false);
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isDarkerSystemColorsEnabled().then(
      (value) => {
        if (isMounted) setIsIncreased(value);
      },
      // Unsupported platform: the regular borders are a correct fallback.
      () => undefined,
    );
    const subscription = AccessibilityInfo.addEventListener(
      'darkerSystemColorsChanged',
      setIsIncreased,
    );
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);
  return isIncreased;
}
