import type { AuthSession } from '../application/AuthSession';

type Send = (request: Request) => Promise<Response>;

const UNAUTHORIZED = 401;
const SCHEME = 'Bearer ';

/** Repeats a request once with a renewed token. A second refusal is the caller's answer. */
export const createAuthorizedFetch =
  (session: AuthSession, userId: string, send: Send): Send =>
  async (request) => {
    // A sent request cannot be sent again: its body is gone.
    const spare = request.clone();
    const response = await send(request);
    if (response.status !== UNAUTHORIZED) return response;
    const refused = spare.headers.get('Authorization')?.slice(SCHEME.length);
    const token = await session.renew(userId, refused);
    if (!token) return response;
    spare.headers.set('Authorization', SCHEME + token);
    return send(spare);
  };
