import Constants from 'expo-constants';

import { apiUrl } from './apiUrl';

export const API_URL = apiUrl({
  configured: process.env.EXPO_PUBLIC_API_URL,
  devServer: __DEV__ ? Constants.expoConfig?.hostUri : undefined,
});
