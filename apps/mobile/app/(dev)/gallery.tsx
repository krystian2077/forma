import type * as Devtools from '@/features/devtools';

// The require sits in a dead branch of production builds, so Metro drops the whole gallery.
export default __DEV__
  ? (require('@/features/devtools') as typeof Devtools).GalleryScreen
  : () => null;
