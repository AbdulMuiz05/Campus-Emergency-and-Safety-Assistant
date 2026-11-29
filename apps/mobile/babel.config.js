// The shared package exports DEMO_ACCOUNTS for server seeding. Metro bundles every
// export of that module, so the demo passwords would otherwise ship in the APK.
// Mobile never uses them, so blank the array during the mobile transform.
function stripSharedDemoCredentials({ types: t }) {
  return {
    name: 'strip-shared-demo-credentials',
    visitor: {
      VariableDeclarator(nodePath, state) {
        const filename = state.file.opts.filename || '';
        if (!/[\\/]shared[\\/]src[\\/]constants\.ts$/.test(filename)) return;
        if (t.isIdentifier(nodePath.node.id, { name: 'DEMO_ACCOUNTS' })) {
          nodePath.node.init = t.arrayExpression([]);
        }
      },
    },
  };
}

module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    plugins: [stripSharedDemoCredentials],
  };
};
