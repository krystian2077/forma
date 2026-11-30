import { BADGE_KINDS, BADGE_LEVELS, type BadgeKind } from './badges';

interface Earned {
  readonly kind: BadgeKind;
  readonly level: number | null;
}

export interface ShelfBadge extends Earned {
  readonly isEarned: boolean;
  /** How many times; a full week may be earned every week. */
  readonly count: number;
}

/**
 * Everything to look at: what was earned, and of badges with steps only the highest one and the
 * next one to reach. What was earned comes first.
 */
export function badgeShelf(earned: readonly Earned[]): readonly ShelfBadge[] {
  const countOf = (kind: BadgeKind, level: number | null) =>
    earned.filter((one) => one.kind === kind && one.level === level).length;
  const shelf = BADGE_KINDS.flatMap((kind): ShelfBadge[] => {
    const levels = BADGE_LEVELS[kind];
    if (!levels) {
      const count = countOf(kind, null);
      return [{ kind, level: null, isEarned: count > 0, count }];
    }
    const reached = levels.filter((level) => countOf(kind, level) > 0).at(-1);
    const next = levels.find((level) => reached === undefined || level > reached);
    return [
      ...(reached === undefined ? [] : [{ kind, level: reached, isEarned: true, count: 1 }]),
      ...(next === undefined ? [] : [{ kind, level: next, isEarned: false, count: 0 }]),
    ];
  });
  return [...shelf.filter((one) => one.isEarned), ...shelf.filter((one) => !one.isEarned)];
}
