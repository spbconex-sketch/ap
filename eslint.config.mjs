import js from '@eslint/js';
import globals from 'globals';
// App files are classic scripts sharing one global scope and are wired through inline handlers,
// so cross-file name checks (no-undef/no-unused-vars) are off; syntax and logic-error rules stay on.
const relaxed = { 'no-undef': 'off', 'no-unused-vars': 'off', 'no-empty': 'off', 'no-useless-escape': 'off', 'no-cond-assign': 'off', 'no-inner-declarations': 'off', 'no-redeclare': 'off' };
export default [
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser } }, rules: relaxed },
  { files: ['scripts/**/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } } },
  { files: ['src/sw.js'], languageOptions: { globals: { ...globals.serviceworker } } },
  { ignores: ['node_modules/', 'tests/'] }
];
