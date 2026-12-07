import { err, ok, type Result } from '@/core/domain/Result';

import type {
  OpenedPlan,
  OpenError,
  ShareError,
  SharedLink,
  SharingGateway,
} from '../application/ports';
import type { PlanSnapshot } from '../domain/snapshot';

const DAY = 24 * 60 * 60 * 1000;

/** A server in memory: what was shared can be opened, until it is revoked. */
export class FakeSharingGateway implements SharingGateway {
  readonly shared = new Map<string, PlanSnapshot>();
  failure: ShareError | null = null;
  openFailure: OpenError | null = null;
  private count = 0;

  constructor(private readonly now: () => number = () => Date.UTC(2026, 11, 7)) {}

  share(snapshot: PlanSnapshot): Promise<Result<SharedLink, ShareError>> {
    if (this.failure) return Promise.resolve(err(this.failure));
    this.count += 1;
    const token = `token${String(this.count).padStart(17, '0')}`;
    this.shared.set(token, snapshot);
    const url = `https://forma.example/p/${token}`;
    return Promise.resolve(ok({ token, url, expiresAt: this.now() + 90 * DAY }));
  }

  open(token: string): Promise<Result<OpenedPlan, OpenError>> {
    if (this.openFailure) return Promise.resolve(err(this.openFailure));
    const snapshot = this.shared.get(token);
    if (!snapshot) return Promise.resolve(err('Gone'));
    return Promise.resolve(ok({ snapshot, expiresAt: this.now() + 90 * DAY }));
  }

  revoke(token: string): void {
    this.shared.delete(token);
  }
}
