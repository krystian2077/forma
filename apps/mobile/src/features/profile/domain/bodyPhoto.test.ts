import { pairToCompare, stepPhoto, type BodyPhoto } from './bodyPhoto';

const photo = (id: string, date: string, pose: BodyPhoto['pose'] = 'front'): BodyPhoto => ({
  id,
  date,
  uri: `file:///${id}.jpg`,
  pose,
});

describe('photos to compare', () => {
  it('are the first and the latest of one pose', () => {
    const photos = [
      photo('a', '2026-11-02'),
      photo('s', '2026-11-03', 'side'),
      photo('b', '2026-11-16'),
      photo('c', '2026-11-30'),
    ];

    expect(pairToCompare(photos, 'front')).toEqual({ before: photos[0], after: photos[3] });
  });

  it('need two photos of the pose', () => {
    const photos = [photo('a', '2026-11-02'), photo('s', '2026-11-03', 'side')];

    expect(pairToCompare(photos, 'front')).toBeNull();
    expect(pairToCompare([], 'back')).toBeNull();
  });
});

describe('stepping through photos of one pose', () => {
  const photos = [
    photo('a', '2026-11-02'),
    photo('s', '2026-11-03', 'side'),
    photo('b', '2026-11-16'),
    photo('c', '2026-11-30'),
  ];

  it('skips the other poses', () => {
    expect(stepPhoto(photos, 'a', 1)?.id).toBe('b');
    expect(stepPhoto(photos, 'c', -1)?.id).toBe('b');
  });

  it('stops at both ends', () => {
    expect(stepPhoto(photos, 'a', -1)).toBeNull();
    expect(stepPhoto(photos, 'c', 1)).toBeNull();
  });

  it('knows nothing of a photo that is gone', () => {
    expect(stepPhoto(photos, 'x', 1)).toBeNull();
  });
});
