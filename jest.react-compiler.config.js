// PoC #39: run the Jest suite with React Compiler applied (target 18).
// Usage: npx jest --config jest.react-compiler.config.js --watchAll=false
const base = require('./package.json').jest;

module.exports = {
  ...base,
  rootDir: __dirname,
  transform: {
    '^.+\\.tsx?$': [
      'babel-jest',
      {
        configFile: false,
        babelrc: false,
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
          '@babel/preset-typescript',
        ],
        plugins: [['babel-plugin-react-compiler', { target: '18' }]],
      },
    ],
  },
};
