import type { AccountGateway, SessionStore, SignedIn, StoredSession, Tokens } from './ports';

type Listener = () => void;

/** Who is signed in. The one place that changes tokens. */
export class AuthSession {
  private session: StoredSession | null;
  private refreshing: Promise<string | null> | null = null;
  private readonly listeners = new Set<Listener>();

  constructor(
    private readonly store: SessionStore,
    private readonly gateway: AccountGateway,
  ) {
    this.session = store.load();
  }

  readonly current = (): StoredSession | null => this.session;

  /** Asked for by name: a request of one person must never carry the token of the next. */
  accessToken(userId: string): string | undefined {
    return this.tokensOf(userId)?.access;
  }

  readonly subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  start({ account: { userId, displayName }, tokens }: SignedIn): void {
    this.change({ userId, displayName, tokens });
  }

  /**
   * A token that works instead of the refused one. One refresh runs at a time: two would look
   * to the server like a stolen token (docs/design/002).
   */
  renew(userId: string, refused: string | undefined): Promise<string | null> {
    const tokens = this.tokensOf(userId);
    if (!tokens) return Promise.resolve(null);
    if (tokens.access !== refused) return Promise.resolve(tokens.access);
    this.refreshing ??= this.refresh(tokens).finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  /** Works without a connection. The data stays on the phone for the next sign-in. */
  async end(): Promise<void> {
    const access = this.session?.tokens?.access;
    this.change(null);
    if (access) await this.gateway.signOut(access);
  }

  private tokensOf(userId: string): Tokens | null {
    return this.session?.userId === userId ? this.session.tokens : null;
  }

  private async refresh(tokens: Tokens): Promise<string | null> {
    const result = await this.gateway.refresh(tokens.refresh);
    const session = this.session;
    // Signed out or in again meanwhile: the answer belongs to nobody.
    if (session?.tokens !== tokens) return null;
    if (result.ok) {
      this.change({ ...session, tokens: result.value });
      return result.value.access;
    }
    // Only the server may end a session; a broken connection must not.
    if (result.error === 'Refused') this.change({ ...session, tokens: null });
    return null;
  }

  private change(session: StoredSession | null): void {
    this.session = session;
    if (session) this.store.save(session);
    else this.store.clear();
    this.listeners.forEach((listener) => listener());
  }
}
