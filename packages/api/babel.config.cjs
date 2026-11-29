// Used by Jest only. Consumers (Metro, Next.js) transpile the TypeScript sources themselves.
module.exports = {
  presets: [['@babel/preset-env', { targets: { node: 'current' } }], '@babel/preset-typescript'],
};
