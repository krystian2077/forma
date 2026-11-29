/** The primitive vibrations a device can play. */
export interface HapticEngine {
  light(): Promise<void>;
  medium(): Promise<void>;
  heavy(): Promise<void>;
  selection(): Promise<void>;
  success(): Promise<void>;
  warning(): Promise<void>;
}
