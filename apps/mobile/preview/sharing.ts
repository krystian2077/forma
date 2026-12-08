const DAY = 24 * 60 * 60 * 1000;
const SHARE = /\/api\/v1\/plans\/share(?:\/([A-Za-z0-9_-]{22}))?$/;

/**
 * The only part of the server the preview has: links live as long as the tab, so a plan
 * shared in it opens at /plan/share/<its token>. Everything else goes to `otherwise`.
 */
export function createPreviewSharing(otherwise: (request: Request) => Promise<Response>) {
  const shared = new Map<string, unknown>();
  const expires_at = () => new Date(Date.now() + 90 * DAY).toISOString();
  return async (request: Request): Promise<Response> => {
    const [, token] = SHARE.exec(new URL(request.url).pathname) ?? [];
    if (request.method === 'POST' && token === undefined && SHARE.test(request.url)) {
      const { plan_snapshot } = (await request.json()) as { plan_snapshot: unknown };
      const made = `preview${String(shared.size + 1).padStart(15, '0')}`;
      shared.set(made, plan_snapshot);
      const url = `https://forma.example/p/${made}`;
      return Response.json({ token: made, url, expires_at: expires_at() }, { status: 201 });
    }
    if (request.method === 'GET' && token !== undefined) {
      const plan_snapshot = shared.get(token);
      if (!plan_snapshot) return Response.json({ error: { code: 'not_found' } }, { status: 404 });
      return Response.json({ plan_snapshot, expires_at: expires_at() });
    }
    return otherwise(request);
  };
}
