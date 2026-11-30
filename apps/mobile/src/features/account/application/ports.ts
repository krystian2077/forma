import type { Result } from '@/core/domain/Result';

export interface AppleCredential {
  readonly identityToken: string;
  readonly authorizationCode: string;
  /** The raw value; Apple saw only its SHA-256 (docs/design/002). */
  readonly nonce: string;
  readonly fullName: string;
}

export interface Account {
  readonly userId: string;
  readonly displayName: string;
  readonly isNew: boolean;
}

export interface Tokens {
  readonly access: string;
  readonly refresh: string;
}

export interface SignedIn {
  readonly account: Account;
  readonly tokens: Tokens;
}

/** Without tokens the person is still inside the app and only synchronization waits. */
export interface StoredSession {
  readonly userId: string;
  readonly displayName: string;
  readonly tokens: Tokens | null;
}

export type AppleError = 'Cancelled' | 'AppleFailed';
export type GatewayError = 'Offline' | 'Refused' | 'ServerFailed';
export type SignInError = AppleError | GatewayError;

export interface AppleSignIn {
  request(): Promise<Result<AppleCredential, AppleError>>;
}

export interface AccountGateway {
  signIn(credential: AppleCredential): Promise<Result<SignedIn, GatewayError>>;
  refresh(refreshToken: string): Promise<Result<Tokens, GatewayError>>;
  signOut(accessToken: string): Promise<void>;
}

export interface AccountRemover {
  /** For ever, on the server, with everything on it. */
  remove(): Promise<Result<null, GatewayError>>;
}

/** Read before the first frame, so it answers at once. */
export interface SessionStore {
  load(): StoredSession | null;
  save(session: StoredSession): void;
  clear(): void;
}
