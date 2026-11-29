import type { AuthSession } from '@/features/account';

import type { AccountScope } from './AccountScope';

type OpenScope = (userId: string) => AccountScope;

/** Keeps exactly one account open: the one that is signed in. */
export class ActiveAccount {
  private scope: AccountScope | null = null;
  private hadTokens = false;
  private isStarted = false;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly session: AuthSession,
    private readonly open: OpenScope,
  ) {
    this.follow();
    session.subscribe(() => this.follow());
  }

  readonly current = (): AccountScope | null => this.scope;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** After the first frame; accounts opened later start at once. */
  start(): void {
    this.isStarted = true;
    this.scope?.start();
  }

  signOut(): Promise<void> {
    return this.session.end();
  }

  /** Development only: the phone as if this account had never been here. */
  async eraseAndSignOut(): Promise<void> {
    const scope = this.scope;
    this.scope = null;
    scope?.erase();
    const ended = this.session.end();
    // Before the server answers: screens must not read a closed database.
    this.announce();
    await ended;
  }

  private follow(): void {
    const session = this.session.current();
    const hasTokens = Boolean(session?.tokens);
    const regainedTokens = hasTokens && !this.hadTokens;
    this.hadTokens = hasTokens;
    if (this.scope?.userId !== session?.userId) this.change(session?.userId);
    else if (regainedTokens) this.scope?.sync.request();
  }

  private change(userId: string | undefined): void {
    this.scope?.close();
    this.scope = userId ? this.open(userId) : null;
    if (this.isStarted) this.scope?.start();
    this.announce();
  }

  private announce(): void {
    this.listeners.forEach((listener) => listener());
  }
}
