import { Canvas, useCanvasRef, type CanvasProps } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { AppState } from 'react-native';

export type SkiaCanvasProps = Omit<CanvasProps, 'ref'>;

/**
 * The only Canvas of the app. iOS can drop a drawing while the app is in the background, and Skia
 * loses the redraw it requests then, so a still drawing would stay empty after the return.
 */
export function SkiaCanvas(props: SkiaCanvasProps) {
  const canvas = useCanvasRef();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') canvas.current?.redraw();
    });
    return () => subscription.remove();
  }, [canvas]);
  return <Canvas {...props} ref={canvas} />;
}
