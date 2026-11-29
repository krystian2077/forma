const reanimatedResolver = require('react-native-reanimated/jest/resolver.js');

// The library looks for package names anywhere in the path. pnpm writes peer names into its store
// folders (shortened to a hash on Windows), so on Linux every dependent looked like Worklets.
const withoutStoreFolder = (directory) => directory.replace(/^.*[\\/](?=node_modules[\\/])/, '');

module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    basedir: withoutStoreFolder(options.basedir),
    defaultResolver: (target, changed) =>
      options.defaultResolver(target, { ...changed, basedir: options.basedir }),
  });
