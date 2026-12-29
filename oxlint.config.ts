import { defineConfig } from 'oxlint';
import reactDoctor, { RECOMMENDED_RULES } from 'oxlint-plugin-react-doctor';

/** What React Doctor may look for here. It also knows Next.js, React Native and others that this site does not use. */
const ours = new Set([
  'react',
  'react:18',
  'react:19',
  'react:19.2',
  'ssr',
  'i18n',
  'tanstack-start',
  'three',
  'three:181',
  'zod:4',
]);

const doctor = Object.fromEntries(
  Object.keys(RECOMMENDED_RULES)
    .filter((name) => {
      const rule = reactDoctor.rules[name.replace('react-doctor/', '')];
      return rule?.requires?.every((need) => ours.has(need)) ?? true;
    })
    .map((name) => [name, 'error'] as const),
);

/** What it asks for and is not done here, and why. */
const exceptions = {
  // They are for components that are drawn many times a second. These wait for somebody to press something
  'react-doctor/jsx-no-new-array-as-prop': 'off',
  'react-doctor/jsx-no-new-function-as-prop': 'off',
  'react-doctor/jsx-no-new-object-as-prop': 'off',
  'react-doctor/jsx-no-jsx-as-prop': 'off',
  // The longest list has thirty-nine places. Making a set to look in it costs more than looking
  'react-doctor/js-set-map-lookups': 'off',
  // Each graphics card already knows how to multiply. What matters is that nothing negative is raised to anything, and
  // `shaders.test.ts` takes care of that
  'react-doctor/three-shader-prefer-small-integer-pow': 'off',
  // What is painted before the first picture goes up with it, and `setViewOffset` already updates the camera. What moves
  // and is not told does not move, and that is seen
  'react-doctor/three-require-instanced-buffer-update': 'off',
  'react-doctor/three-require-projection-matrix-update': 'off',
  // A label and its field may be in two files. axe looks at them together, in the browser, on every page
  'react-doctor/control-has-associated-label': 'off',
  'react-doctor/label-has-associated-control': 'off',
  // A link that works without JavaScript, and does something better with it, is how this site is made
  'react-doctor/no-prevent-default': 'off',
} as const;

export default defineConfig({
  plugins: ['typescript', 'react', 'jsx-a11y', 'import', 'unicorn', 'promise', 'oxc', 'vitest'],
  categories: { correctness: 'error', suspicious: 'error', perf: 'error' },
  env: { es2024: true, browser: true, node: true },
  rules: {
    'typescript/consistent-return': 'off',
    'typescript/no-explicit-any': 'error',
    'typescript/no-floating-promises': 'error',
    'typescript/no-misused-promises': 'error',
    'typescript/switch-exhaustiveness-check': 'error',
    'typescript/consistent-type-imports': 'error',
    'import/no-cycle': 'error',
    'import/no-unassigned-import': 'off',
    'react/react-in-jsx-scope': 'off',
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'error',
    'unicorn/filename-case': ['error', { cases: { kebabCase: true, pascalCase: true } }],
    'eslint/no-console': ['error', { allow: ['warn', 'error'] }],
  },
  overrides: [
    {
      files: ['tools/**', '**/evals/main.ts', '**/*.config.ts'],
      rules: { 'eslint/no-console': 'off', 'eslint/no-await-in-loop': 'off' },
    },
    { files: ['apps/web/src/routes/**'], rules: { 'unicorn/filename-case': 'off' } },
    {
      files: ['apps/web/src/**'],
      jsPlugins: [{ name: 'react-doctor', specifier: 'oxlint-plugin-react-doctor' }],
      rules: { ...doctor, ...exceptions },
    },
    // A route is an object with its page inside: the router knows how to change it without losing anything
    { files: ['apps/web/src/routes/**'], rules: { 'react-doctor/only-export-components': 'off' } },
  ],
  ignorePatterns: [
    '**/routeTree.gen.ts',
    '**/generated/**',
    'docs/**',
    '**/dist/**',
    '**/.output/**',
    '.agents/**',
    '.claude/skills/**',
  ],
});
