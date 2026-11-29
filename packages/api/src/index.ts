import createClient, { type Client } from 'openapi-fetch';

import type { components, paths } from './schema';

export type Schemas = components['schemas'];
export type ApiError = Schemas['ErrorOut'];
export type PulledRecord = Schemas['PullOut']['changes'][number];
export type TableName = PulledRecord['table'];

/** What a device sends for a table; the server checks exactly these fields. */
export type Payload<Table extends TableName> = NonNullable<
  Extract<PulledRecord, { table: Table }>['payload']
>;

export type ApiClient = Client<paths>;

export interface ApiOptions {
  readonly baseUrl: string;
  /** Asked before every request, so a refreshed token is used at once. */
  readonly accessToken: () => string | undefined;
  readonly fetch?: (request: Request) => Promise<Response>;
}

export function createApi({ baseUrl, accessToken, fetch }: ApiOptions): ApiClient {
  const client: ApiClient = createClient({ baseUrl, ...(fetch ? { fetch } : {}) });
  client.use({
    onRequest({ request }) {
      const token = accessToken();
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      return request;
    },
  });
  return client;
}
