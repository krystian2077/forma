/** How the person stood: comparing makes sense only within one pose. */
export type Pose = 'front' | 'side' | 'back';

export const POSES: readonly Pose[] = ['front', 'side', 'back'];

/** A photo of the body. It never leaves the phone (product rule 7). */
export interface BodyPhoto {
  readonly id: string;
  /** The day it was taken, YYYY-MM-DD. */
  readonly date: string;
  readonly uri: string;
  readonly pose: Pose;
}

export interface PhotoPair {
  readonly before: BodyPhoto;
  readonly after: BodyPhoto;
}

const ofPose = (photos: readonly BodyPhoto[], pose: Pose) =>
  photos.filter((photo) => photo.pose === pose);

/** The first and the latest photo of a pose, the oldest first; null with fewer than two. */
export function pairToCompare(photos: readonly BodyPhoto[], pose: Pose): PhotoPair | null {
  const same = ofPose(photos, pose);
  const [before] = same;
  const after = same.at(-1);
  return before && after && same.length > 1 ? { before, after } : null;
}

/** The photo of the same pose before (-1) or after (1) the given one; null at an end. */
export function stepPhoto(
  photos: readonly BodyPhoto[],
  id: string,
  step: -1 | 1,
): BodyPhoto | null {
  const current = photos.find((photo) => photo.id === id);
  if (!current) return null;
  const same = ofPose(photos, current.pose);
  return same[same.indexOf(current) + step] ?? null;
}
