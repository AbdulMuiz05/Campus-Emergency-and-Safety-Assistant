const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const config = withNativeWind(getDefaultConfig(projectRoot), { input: './global.css' });

// NativeWind compiles Tailwind into a cache module that it requires from the
// react-native-css-interop copy installed next to itself, while Metro resolves
// bare imports from the project first and picked a second copy. The compiled
// styles were registered in one copy's registry and read from the other, so
// class names resolved to nothing in the standalone bundle. Alias every import
// to nativewind's copy so the cache and the runtime share a single registry.
const nativewindDir = path.dirname(
  require.resolve('nativewind/package.json', { paths: [projectRoot] }),
);
const previousResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react-native-css-interop' || moduleName.startsWith('react-native-css-interop/')) {
    return {
      type: 'sourceFile',
      filePath: require.resolve(moduleName, { paths: [nativewindDir] }),
    };
  }
  return (previousResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
