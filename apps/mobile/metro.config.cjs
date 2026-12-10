/* global __dirname */
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * `pnpm preview` runs the screens in a browser: the composition root and what exists only on iOS
 * are replaced here, so no screen knows about it (ADR 0044). Without the variable nothing changes.
 */
if (process.env.FORMA_PREVIEW === '1') {
  const preview = (file) => path.join(__dirname, 'preview', file);
  const replacements = {
    'expo-router/entry': preview('entry.ts'),
    '@/composition/createApp': preview('createApp.ts'),
    './createApp': preview('createApp.ts'),
    '@expo/ui/swift-ui': preview('ios/swiftUi.tsx'),
    '@expo/ui/swift-ui/modifiers': preview('ios/modifiers.ts'),
    '@react-native-community/netinfo': preview('ios/netinfo.ts'),
    '@sentry/react-native': preview('ios/empty.ts'),
    '@shopify/react-native-skia': preview('ios/skia.tsx'),
    'expo-apple-authentication': preview('ios/apple.tsx'),
    'expo-blur': preview('ios/blur.tsx'),
    'expo-secure-store': preview('ios/empty.ts'),
    'expo-sqlite': preview('ios/empty.ts'),
    'expo-sqlite/kv-store': preview('ios/empty.ts'),
    'react-native-safe-area-context': preview('ios/safeArea.ts'),
    'expo-symbols': preview('ios/symbols.tsx'),
  };
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) => {
    const isOurs = !/[\\/]node_modules[\\/]/.test(context.originModulePath);
    const isEntry = /expo-router[\\/]entry(\.js)?$/.test(name);
    const replaced = isEntry ? replacements['expo-router/entry'] : isOurs && replacements[name];
    if (replaced) return { type: 'sourceFile', filePath: replaced };
    // The database engine looks for these only when it runs in Node.
    if (/sql\.js/.test(context.originModulePath) && ['fs', 'path', 'crypto'].includes(name)) {
      return { type: 'empty' };
    }
    return (resolve ?? context.resolveRequest)(context, name, platform);
  };
}

/** The build for Maestro (ADR 0059): only the composition root differs, so it enters without Apple. */
if (process.env.FORMA_E2E === '1') {
  const root = path.join(__dirname, 'e2e', 'app', 'createApp.ts');
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) => {
    const isOurs = !/[\\/]node_modules[\\/]/.test(context.originModulePath);
    const isRoot = name === '@/composition/createApp' || name === './createApp';
    if (isOurs && isRoot && !context.originModulePath.startsWith(path.dirname(root))) {
      return { type: 'sourceFile', filePath: root };
    }
    return (resolve ?? context.resolveRequest)(context, name, platform);
  };
}

module.exports = config;
