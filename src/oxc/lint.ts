import { fileURLToPath } from 'node:url'
import { defineConfig } from 'oxlint'
import type { OxlintConfig, OxlintOverride } from 'oxlint'

import { adonisjsRestrictions, restrict } from './restrict.ts'
import { hasPackage, IGNORE_PATTERNS } from './shared.ts'

export { adonisjsRestrictions, restrict } from './restrict.ts'
export type {
  RestrictedGlobal,
  RestrictedPath,
  RestrictedPattern,
  RestrictedProperty,
  Restriction,
  RestrictionRules,
} from './restrict.ts'

export interface VerfulOxlintConfig {
  /**
   * Enable AdonisJS lint rules. Pass `{ root }` when the AdonisJS app is not
   * at the root of the repository, such as `{ root: 'apps/web' }` in a
   * monorepo: the folder rules are then scoped to that folder, and the
   * preset is on even when `@adonisjs/core` is not a root dependency
   *
   * Enabled by default if `@adonisjs/core` is detected in dependencies
   */
  adonisjs?: boolean | { root?: string }

  /**
   * Enable the anti-slop rules. `'type-escapes'` enables the eleven rules
   * that refuse type escapes (assertions, widening, `unknown`), `true`
   * enables all of them
   *
   * @see https://github.com/dmmulroy/anti-slop
   * @default 'type-escapes'
   */
  antiSlop?: boolean | 'type-escapes'

  /**
   * Report prose comments with `landmines/no-comments`. Single-line
   * `// WARNING:` and `// SAFETY:` comments and tool directives are allowed
   *
   * @see https://www.npmjs.com/package/@interfere/landmines
   * @default true
   */
  noComments?: boolean

  /**
   * Enable React, React hooks and JSX accessibility rules
   *
   * Enabled by default if `react` is detected in dependencies
   */
  react?: boolean

  /**
   * Enable type aware rules. Requires `oxlint-tsgolint` to be installed.
   * `'strict'` also enables the `typescript/no-unsafe-*` rules, which report
   * every use of a value typed `any`
   *
   * Enabled by default if `oxlint-tsgolint` is detected in dependencies
   *
   * @see https://oxc.rs/docs/guide/usage/linter/type-aware.html
   */
  typeAware?: boolean | 'strict'
}

/**
 * JS plugins are resolved relative to the user's config file, so resolve
 * them from here to load the versions bundled as our dependencies
 */
function resolvePlugin(name: string) {
  return fileURLToPath(import.meta.resolve(name))
}

/**
 * Resolve a plugin shipped by this package. Points at the `.ts` sources when
 * running from `src` and at the built `.mjs` files when running from `dist`
 */
function resolveLocalPlugin(path: string) {
  const extension = import.meta.url.endsWith('.ts') ? '.ts' : '.mjs'
  return fileURLToPath(new URL(`${path}${extension}`, import.meta.url))
}

function javascriptPreset() {
  return defineConfig({
    rules: {
      'prefer-const': 'error',
      // An options object replaces oxlint's default `^_` ignore patterns, so they are restated
      'no-unused-vars': [
        'error',
        {
          ignoreRestSiblings: true,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-constant-condition': 'warn',
      'no-debugger': 'error',
      'no-cond-assign': ['error', 'always'],
      'no-array-constructor': 'error',
      'no-unreachable': 'error',
      'one-var': ['error', 'never'],
      'eqeqeq': ['error', 'always'],
      'no-caller': 'error',
      'no-control-regex': 'error',
      'no-duplicate-case': 'error',
      'no-eval': 'error',
      'no-ex-assign': 'error',
      'no-extra-boolean-cast': 'error',
      'no-fallthrough': 'error',
      'no-inner-declarations': 'error',
      'no-invalid-regexp': ['error', { allowConstructorFlags: ['u', 'y'] }],
      'no-proto': 'error',
      'no-regex-spaces': 'error',
      'no-self-compare': 'error',
      'no-sparse-arrays': 'error',
      'object-shorthand': ['error', 'always', { avoidQuotes: true, ignoreConstructors: false }],
      'no-unsafe-negation': 'error',
      'no-new-wrappers': 'error',
      'no-self-assign': 'error',
      'no-this-before-super': 'error',
      'no-else-return': 'error',
      'no-with': 'error',
      'no-unsafe-finally': 'error',
      'use-isnan': 'error',
      'valid-typeof': ['error', { requireStringLiterals: true }],
      'curly': ['error', 'all'],
      'yoda': 'error',
      'no-nested-ternary': 'error',
      'capitalized-comments': [
        'error',
        'always',
        {
          line: {
            ignorePattern: '.*',
            ignoreInlineComments: true,
            ignoreConsecutiveComments: true,
          },
        },
      ],
      // Drain, polling and retry loops await in sequence on purpose; AdonisJS controllers turn it back on
      'no-await-in-loop': 'off',
      // Shadowing a callback parameter, such as Lucid's nested `(query) => query.where(...)`, is idiomatic
      'no-shadow': 'off',
      // Copying a record inside `map` keeps the original unchanged; the rule's advice, `Object.assign`, changes it in place
      'oxc/no-map-spread': 'off',
    },
  })
}

function importsPreset() {
  return defineConfig({
    rules: {
      'import/first': 'error',
      'import/no-mutable-exports': 'error',
      'import/no-duplicates': 'error',
      'import/no-named-default': 'error',
      'import/no-self-import': 'error',
      'import/newline-after-import': 'error',
      // Side-effect imports are how AdonisJS preloads files and how Vite loads stylesheets
      'import/no-unassigned-import': 'off',
    },
  })
}

function jsdocPreset() {
  return defineConfig({
    rules: {
      'jsdoc/check-access': 'warn',
      'jsdoc/check-property-names': 'warn',
      'jsdoc/empty-tags': 'warn',
      'jsdoc/implements-on-classes': 'warn',
      'jsdoc/no-defaults': 'warn',
      'jsdoc/require-param-name': 'warn',
      'jsdoc/require-property': 'warn',
      'jsdoc/require-property-description': 'warn',
      'jsdoc/require-property-name': 'warn',
      'jsdoc/require-returns-description': 'warn',
    },
  })
}

function nodePreset() {
  return defineConfig({
    rules: {
      'node/handle-callback-err': ['error', '^(err|error)$'],
      'node/no-exports-assign': 'error',
      'node/no-new-require': 'error',
      'node/no-path-concat': 'error',
    },
  })
}

function unicornPreset() {
  return defineConfig({
    rules: {
      'unicorn/filename-case': ['error', { case: 'snakeCase' }],
    },
  })
}

const TYPE_IMPORTS: NonNullable<OxlintConfig['rules']> = {
  'typescript/consistent-type-imports': [
    'error',
    { prefer: 'type-imports', disallowTypeAnnotations: false },
  ],
}

function typescriptPreset() {
  return defineConfig({
    rules: {
      ...TYPE_IMPORTS,
      'no-use-before-define': ['error', { functions: false, classes: false, variables: true }],
      'typescript/ban-ts-comment': ['error', { 'ts-ignore': 'allow-with-description' }],
      'typescript/prefer-ts-expect-error': 'error',
      'no-redeclare': 'error',
      'no-dupe-class-members': 'error',
      'no-loss-of-precision': 'error',
      // AdonisJS links its generated type declarations with `/// <reference path>` lines
      'typescript/triple-slash-reference': 'off',
    },
    overrides: [
      {
        files: ['**/*.{ts,mts,cts,tsx}'],
        rules: {
          'typescript/explicit-member-accessibility': ['error', { accessibility: 'no-public' }],
          // Under `verbatimModuleSyntax`, `import { type X } from 'm'` keeps a bare `import 'm'` in the output
          'typescript/no-import-type-side-effects': 'error',
        },
      },
      {
        files: ['**/*.{test,spec}.{ts,tsx}'],
        rules: {
          // Specs may silence the compiler to feed invalid input to the code under test
          'typescript/ban-ts-comment': 'off',
          // Specs may silence the compiler to feed invalid input to the code under test
          'typescript/prefer-ts-expect-error': 'off',
        },
      },
    ],
  })
}

/**
 * The rules that report every use of a value typed `any`. They are pedantic
 * in oxlint and none of the apps this preset serves runs them, so they are
 * opt-in through `typeAware: 'strict'`
 */
const NO_UNSAFE_RULES = [
  'typescript/no-unsafe-argument',
  'typescript/no-unsafe-assignment',
  'typescript/no-unsafe-call',
  'typescript/no-unsafe-member-access',
  'typescript/no-unsafe-return',
]

function typeAwarePreset(scope: true | 'strict') {
  return defineConfig({
    rules: {
      ...(scope === 'strict' ? Object.fromEntries(NO_UNSAFE_RULES.map((r) => [r, 'error'])) : {}),
      'typescript/await-thenable': 'error',
      'typescript/no-floating-promises': 'error',
      'typescript/no-for-in-array': 'error',
      'typescript/no-implied-eval': 'error',
      'typescript/no-misused-promises': 'error',
      'typescript/only-throw-error': 'error',
      'typescript/no-unnecessary-type-assertion': 'error',
      'typescript/restrict-plus-operands': 'error',
      'typescript/restrict-template-expressions': 'error',
      'typescript/unbound-method': 'error',
      // Reports every narrowing assertion; the anti-slop type-escape rules accept one with a `// SAFETY:` line
      'typescript/no-unsafe-type-assertion': 'off',
      // Reports exhaustive switches, effects that return a cleanup, and early `return response.redirect()` lines; TypeScript's `noImplicitReturns` covers forgotten returns
      'typescript/consistent-return': 'off',
    },
  })
}

function reactPreset() {
  return defineConfig({
    rules: {
      'react/rules-of-hooks': 'error',
      'react/exhaustive-deps': 'error',
      'react/hook-use-state': 'error',
      // The automatic JSX runtime does not need `React` in scope
      'react/react-in-jsx-scope': 'off',
      // `role="alert"`, `role="status"` and `role="switch"` on a div or a button are deliberate
      'jsx-a11y/prefer-tag-over-role': 'off',
      // Focusing the first field of a sign-in form or a dialog is intended
      'jsx-a11y/no-autofocus': 'off',
    },
  })
}

/** The anti-slop rules that refuse type escapes: assertions, widening and `unknown` */
const TYPE_ESCAPE_RULES = [
  'no-chained-type-assertions',
  'no-widen-then-assert',
  'require-safety-comment-for-type-assertion',
  'no-known-value-widening',
  'no-unknown-parameters',
  'no-unknown-returns',
  'no-unknown-type-aliases',
  'no-unsafe-dictionary-type',
  'no-object-parameters',
  'no-reflect-get',
  'no-reflect-apply',
]

/** The other anti-slop rules, enabled by `antiSlop: true` */
const OTHER_ANTI_SLOP_RULES = [
  'no-array-filter-map',
  'no-reduce-accumulator-copy',
  'no-conditional-empty-object-spread',
  'no-module-mocking',
  'no-runtime-typeof',
  'no-shape-in-symbol-names',
  'require-readable-spacing',
]

function antiSlopPreset(scope: true | 'type-escapes') {
  const rules =
    scope === true ? [...TYPE_ESCAPE_RULES, ...OTHER_ANTI_SLOP_RULES] : TYPE_ESCAPE_RULES

  return defineConfig({
    jsPlugins: [{ name: 'anti-slop', specifier: resolveLocalPlugin('./anti-slop/index') }],
    rules: {
      ...Object.fromEntries(rules.map((rule) => [`anti-slop/${rule}`, 'error'])),
      ...(scope === true ? { 'oxc/no-accumulating-spread': 'error' } : {}),
    },
  })
}

function noCommentsPreset() {
  return defineConfig({
    jsPlugins: [{ name: 'landmines', specifier: resolvePlugin('@interfere/landmines') }],
    rules: {
      'landmines/no-comments': ['error', { publicApi: [], allow: ['WARNING', 'SAFETY'] }],
    },
  })
}

/** The Lucid query builders are thenables: building a query without awaiting it is not a bug */
const LUCID_QUERY_BUILDERS = {
  from: 'package' as const,
  package: '@adonisjs/lucid',
  name: [
    'DatabaseQueryBuilderContract',
    'InsertQueryBuilderContract',
    'ModelQueryBuilderContract',
    'RawQueryBuilderContract',
    // The builders `preload` passes to its callback
    'RelationQueryBuilderContract',
    'HasManyQueryBuilderContract',
    'HasManyThroughQueryBuilderContract',
    'ManyToManyQueryBuilderContract',
    // The builders `whereHas` passes to its callback
    'RelationSubQueryBuilderContract',
    'ManyToManySubQueryBuilderContract',
  ],
}

/** The folders of an AdonisJS app that hold application code, as opposed to tests and the frontend */
const APPLICATION_FOLDERS = ['src', 'app', 'start', 'config', 'providers', 'commands']

/**
 * Overrides run from the widest glob to the narrowest. For one file, a later
 * override replaces an earlier one's options for the same rule instead of
 * merging them, so a narrower override restates the restriction sets of the
 * wider ones through `restrict()`
 */
function adonisjsPreset(root: string, typeAware: boolean) {
  const at = (glob: string) => (root === '' ? glob : `${root}/${glob}`)
  const sets = adonisjsRestrictions

  const overrides: OxlintOverride[] = [
    {
      files: APPLICATION_FOLDERS.map((folder) => at(`${folder}/**/*.ts`)),
      rules: restrict(sets.testCode),
    },
    {
      files: [at('**/controllers/**/*.ts')],
      rules: {
        'no-await-in-loop': 'error',
        ...restrict(sets.testCode, sets.controller),
      },
    },
    {
      files: [at('**/models/**/*.ts')],
      rules: restrict(sets.testCode, sets.model),
    },
    {
      files: [at('inertia/**/*.{ts,tsx}')],
      rules: {
        'verful-adonisjs/prefer-link-route': 'error',
        'baseline/format-in-lib': 'error',
        // Off for the rest of the repository; nothing is injected in the frontend
        ...TYPE_IMPORTS,
        ...restrict(sets.frontend),
      },
    },
    {
      files: [at('inertia/lib/format.ts')],
      rules: {
        // The one module that formats dates and numbers
        'baseline/format-in-lib': 'off',
      },
    },
    {
      files: [at('inertia/pages/**/*.tsx')],
      rules: { 'baseline/pages-compose': 'error' },
    },
    {
      files: [at('tests/**/*.{ts,tsx}')],
      rules: restrict(sets.fixedSleep),
    },
    {
      files: [at('tests/**/*.spec.ts')],
      rules: { 'baseline/no-test-database-reset': 'error' },
    },
    {
      files: [at('tests/browser/**/*.ts')],
      rules: { 'baseline/visit-by-route': 'error' },
    },
    {
      files: [at('tests/frontend/**/*.{ts,tsx}')],
      rules: restrict(sets.fixedSleep, sets.frontendSpec),
    },
  ]

  return defineConfig({
    jsPlugins: [
      resolvePlugin('@adonisjs/eslint-plugin'),
      { name: 'verful-adonisjs', specifier: resolveLocalPlugin('./adonisjs/index') },
      { name: 'baseline', specifier: resolveLocalPlugin('./baseline/index') },
    ],
    rules: {
      '@adonisjs/prefer-lazy-controller-import': 'error',
      '@adonisjs/prefer-lazy-listener-import': 'error',
      'baseline/snake-case-path': 'error',
      // `baseline/snake-case-path` checks folders too, so a file is not reported twice
      'unicorn/filename-case': 'off',
      // Its fix makes the imports `@inject()` reads at runtime type-only, which breaks injection; on in `inertia/**`, and back on everywhere once oxlint skips decorator metadata (oxc-project/oxc#28813)
      'typescript/consistent-type-imports': 'off',
      ...(typeAware
        ? {
            'typescript/no-floating-promises': [
              'error',
              { allowForKnownSafePromises: [LUCID_QUERY_BUILDERS] },
            ],
          }
        : {}),
    },
    overrides,
  })
}

/** `apps/web/`, `./apps/web` and `apps/web` all name the same folder */
function normalizeRoot(root: string | undefined) {
  return (root ?? '').replace(/^\.\//, '').replace(/\/+$/, '')
}

/**
 * Returns a root oxlint config. `ignorePatterns`, `plugins`, `categories`
 * and `options` are set at the root and merged with the user config, which
 * takes precedence
 */
export function verful(
  config: VerfulOxlintConfig = {},
  userConfig: OxlintConfig = {}
): OxlintConfig {
  const {
    adonisjs = hasPackage('@adonisjs/core'),
    antiSlop = 'type-escapes',
    noComments = true,
    react = hasPackage('react'),
    typeAware = hasPackage('oxlint-tsgolint'),
  } = config

  const plugins: NonNullable<OxlintConfig['plugins']> = [
    'eslint',
    'typescript',
    'unicorn',
    'oxc',
    'import',
    'jsdoc',
    'node',
  ]
  if (react) {
    // `react-perf` is not loaded: it reports every inline handler and object prop, which only costs a render under a memoised child
    plugins.push('react', 'jsx-a11y')
  }

  const extended: (OxlintConfig | false)[] = [
    javascriptPreset(),
    importsPreset(),
    jsdocPreset(),
    nodePreset(),
    unicornPreset(),
    typescriptPreset(),
    typeAware !== false && typeAwarePreset(typeAware),
    react && reactPreset(),
    adonisjs !== false &&
      adonisjsPreset(normalizeRoot(adonisjs === true ? '' : adonisjs.root), typeAware !== false),
    antiSlop !== false && antiSlopPreset(antiSlop),
    noComments && noCommentsPreset(),
  ]

  return defineConfig({
    ...userConfig,
    ignorePatterns: [
      ...IGNORE_PATTERNS,
      // Regenerated by Lucid on every migration run
      ...(adonisjs === false ? [] : ['**/database/schema.ts']),
      ...(userConfig.ignorePatterns ?? []),
    ],
    plugins: [...new Set([...plugins, ...(userConfig.plugins ?? [])])],
    categories: {
      correctness: 'error',
      suspicious: 'error',
      perf: 'error',
      ...userConfig.categories,
    },
    options: {
      reportUnusedDisableDirectives: 'error',
      ...(typeAware === false ? {} : { typeAware: true }),
      ...userConfig.options,
    },
    extends: [
      ...extended.filter((preset): preset is OxlintConfig => preset !== false),
      ...(userConfig.extends ?? []),
    ],
  })
}
