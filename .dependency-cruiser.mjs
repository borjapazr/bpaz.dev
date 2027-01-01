import { readdirSync } from 'node:fs';

/** The architecture, written as rules that fail. See docs/architecture/README.md. */
const notSlices = new Set(['routes', 'shared']);
const slices = readdirSync(new URL('apps/web/src', import.meta.url), { withFileTypes: true })
  .filter((one) => one.isDirectory() && !notSlices.has(one.name))
  .map(({ name }) => name);

const anyPackageButZod = ['node_modules/(?!\\.pnpm/|zod/)', 'node_modules/\\.pnpm/(?!zod@)'];

export default {
  forbidden: [
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'slices-do-not-know-each-other',
      comment:
        'What two slices share goes to `shared/` or to a package. Home composes writing on purpose.',
      severity: 'error',
      from: { path: `^apps/web/src/(${slices.join('|')})/` },
      to: {
        path: `^apps/web/src/(${slices.join('|')})/`,
        pathNot: ['^apps/web/src/$1/', '^apps/web/src/writing/ui/ArticleList\\.tsx$'],
      },
    },
    {
      name: 'shared-knows-no-slice',
      severity: 'error',
      from: { path: '^apps/web/src/shared/' },
      to: { path: `^apps/web/src/(${slices.join('|')})/` },
    },
    {
      name: 'three-only-in-the-world',
      comment: 'Reading an article must never download the 3D.',
      severity: 'error',
      from: { path: '^apps/web/src/', pathNot: '^apps/web/src/world/scene/' },
      to: { path: 'node_modules/three/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'the-world-is-loaded-on-demand',
      severity: 'error',
      from: { path: '^apps/web/src/', pathNot: '^apps/web/src/world/scene/' },
      to: { path: '^apps/web/src/world/scene/', dynamic: false, dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'domain-is-pure',
      comment: 'The domain does not know frameworks, Node or the network.',
      severity: 'error',
      from: { path: '/domain/', pathNot: '\\.test\\.ts$' },
      to: { path: ['/(application|adapters|ui|scene)/', '^node:', ...anyPackageButZod] },
    },
    {
      name: 'application-knows-only-ports',
      severity: 'error',
      from: { path: '/application/', pathNot: '\\.test\\.ts$' },
      to: { path: ['/adapters/', '^node:', ...anyPackageButZod] },
    },
    {
      name: 'mastra-stays-at-the-edge',
      comment: 'Changing the agent framework must not touch a single rule.',
      severity: 'error',
      from: {
        path: '^apps/assistant/src/',
        pathNot: ['^apps/assistant/src/mastra/', '/adapters/', '\\.test\\.ts$'],
      },
      to: { path: 'node_modules/(\\.pnpm/)?@mastra' },
    },
    {
      name: 'packages-know-no-app',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      path: [
        'routeTree\\.gen\\.ts$',
        '\\.output/',
        '\\.mastra/',
        '^apps/[^/]+/dist/',
        '^packages/[^/]+/generated/',
      ],
    },
    tsPreCompilationDeps: 'specify',
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'types'] },
  },
};
