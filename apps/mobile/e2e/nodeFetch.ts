import http from 'node:http';

/** Under Jest the global fetch is the one of Expo, which needs its native half. */
export async function nodeFetch(request: Request): Promise<Response> {
  const body = await request.text();
  const headers: Record<string, string> = {};
  request.headers.forEach((value, name) => {
    headers[name] = value;
  });
  if (body) headers['content-length'] = String(Buffer.byteLength(body));
  return new Promise((resolve, reject) => {
    const outgoing = http.request(request.url, { method: request.method, headers }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
      incoming.on('end', () => {
        const status = incoming.statusCode ?? 0;
        const type = incoming.headers['content-type'] ?? 'text/plain';
        const content = status === 204 ? null : Buffer.concat(chunks).toString();
        resolve(new Response(content, { status, headers: { 'Content-Type': type } }));
      });
    });
    outgoing.on('error', reject);
    outgoing.end(body);
  });
}
