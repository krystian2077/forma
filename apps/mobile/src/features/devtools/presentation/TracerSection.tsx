import { createApi, type ApiClient } from '@forma/api';
import { radius, size, spacing } from '@forma/design';
import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from 'expo-apple-authentication';
import { openDatabaseSync } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { v5 } from 'uuid';

import { createApiAccountGateway, createSignIn, expoAppleSignIn } from '@/features/account';
import { API_URL } from '@/platform/config/config';
import { Text, useThemeControls } from '@/ui';

import { GallerySection } from './GallerySection';

function storeLocally(userId: string, accent: string): string {
  const db = openDatabaseSync(`tracer-${userId}.db`);
  db.execSync('PRAGMA journal_mode = WAL');
  db.execSync('CREATE TABLE IF NOT EXISTS tracer (accent TEXT NOT NULL)');
  db.runSync('INSERT INTO tracer (accent) VALUES (?)', accent);
  const count = db.getFirstSync<{ n: number }>('SELECT count(*) AS n FROM tracer')?.n ?? 0;
  db.closeSync();
  return `SQLite: zapisane (${count})`;
}

async function pushAccent(api: ApiClient, userId: string, accent: string): Promise<string> {
  const now = Date.now();
  const change = {
    table: 'settings',
    id: v5('settings:appearance.accent', userId),
    op: 'upsert' as const,
    updated_at: now,
    payload: { created_at: now, key: 'appearance.accent', value: accent },
  };
  const { data, response } = await api.POST('/api/v1/sync/push', { body: { changes: [change] } });
  if (!data) return `Push: błąd ${response.status}`;
  const rejected = data.rejected[0]?.code;
  return rejected ? `Push odrzucony: ${rejected}` : 'Push: przyjęty';
}

async function readBack(api: ApiClient): Promise<string> {
  const { data, response } = await api.GET('/api/v1/sync/pull');
  return data ? `Pull: ${data.changes.length} rekordów` : `Pull: błąd ${response.status}`;
}

/** Session 3, stage 1: the thinnest path through every layer. Replaced by the real screens. */
async function trace(accent: string, report: (line: string) => void): Promise<void> {
  if (!API_URL) return report('Brak adresu API: ustaw EXPO_PUBLIC_API_URL');
  report(`API: ${API_URL}`);
  let token: string | undefined;
  const api = createApi({ baseUrl: API_URL, accessToken: () => token });
  const signIn = createSignIn({ apple: expoAppleSignIn, gateway: createApiAccountGateway(api) });
  const result = await signIn();
  if (!result.ok) return report(`Logowanie: ${result.error}`);
  const { account, tokens } = result.value;
  token = tokens.access;
  report(`Konto: ${account.isNew ? 'nowe' : 'istniejące'}, ${account.userId.slice(0, 8)}`);
  report(storeLocally(account.userId, accent));
  report(await pushAccent(api, account.userId, accent));
  report(await readBack(api));
}

export function TracerSection() {
  const { choice } = useThemeControls();
  const [lines, setLines] = useState<readonly string[]>([]);
  const report = (line: string) => setLines((current) => [...current, line]);
  const isRunning = useRef(false);
  const start = () => {
    if (isRunning.current) return;
    isRunning.current = true;
    setLines([]);
    trace(choice.accent, report)
      .catch((error: unknown) => report(`Błąd: ${String(error)}`))
      .finally(() => (isRunning.current = false));
  };
  return (
    <GallerySection title="Próba logowania">
      <AppleAuthenticationButton
        buttonType={AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={radius.button}
        onPress={start}
        style={{ height: size.primaryButton, marginBottom: spacing.x8 }}
      />
      {lines.map((line, index) => (
        <Text key={index} variant="body">
          {line}
        </Text>
      ))}
    </GallerySection>
  );
}
