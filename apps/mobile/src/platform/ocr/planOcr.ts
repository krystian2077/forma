import { requireOptionalNativeModule } from 'expo';

/** Fits the PaperReader port of onboarding; the platform knows no features. */
interface Piece {
  readonly text: string;
  /** From the left and from the top, in parts of the photo. */
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

interface PlanOcrModule {
  recognize(uri: string): Promise<readonly Piece[]>;
}

// Missing in Expo Go and in the browser: the photo row is then not shown at all.
const native = requireOptionalNativeModule<PlanOcrModule>('PlanOcr');

export const planOcr = {
  isAvailable: (): boolean => native !== null,
  recognize: (uri: string): Promise<readonly Piece[]> =>
    native ? native.recognize(uri) : Promise.resolve([]),
};
