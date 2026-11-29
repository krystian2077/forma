import Constants from 'expo-constants';

import { apiUrl } from './apiUrl';

/** Absent until there is a Sentry project: then nothing is loaded or sent. */
export const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const API_URL = apiUrl({
  configured: process.env.EXPO_PUBLIC_API_URL,
  devServer: __DEV__ ? Constants.expoConfig?.hostUri : undefined,
});
