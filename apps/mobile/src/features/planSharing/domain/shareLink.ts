/** 128 random bits in base64url (backend/apps/sharing/services.py). */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export const isShareToken = (text: string): boolean => TOKEN.test(text);

/** The address that opens the shared plan in Forma (docs/05). */
export const appLinkOf = (token: string): string => `forma://plan/share/${token}`;
