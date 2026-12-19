import { fileURLToPath } from 'node:url'
import { defineConfig } from 'oxlint'
import type { OxlintConfig } from 'oxlint'

import { hasPackage, IGNORE_PATTERNS } from './shared.ts'

export interface VerfulOxlintConfig {
  /**
   * Enable AdonisJS lint rules
   *
   * Enabled by default if `@adonisjs/core` is detected in dependencies
   */
  adonisjs?: boolean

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
   *
   * Enabled by default if `oxlint-tsgolint` is detected in dependencies
   *
   * @see https://oxc.rs/docs/guide/usage/linter/type-aware.html
   */
  typeAware?: boolean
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

function typescriptPreset() {
  return defineConfig({
    rules: {
      'typescript/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', disallowTypeAnnotations: false },
      ],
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

function typeAwarePreset() {
  return defineConfig({
    rules: {
      'typescript/await-thenable': 'error',
      'typescript/no-floating-promises': 'error',
      'typescript/no-for-in-array': 'error',
      'typescript/no-implied-eval': 'error',
      'typescript/no-misused-promises': 'error',
      'typescript/only-throw-error': 'error',
      'typescript/no-unnecessary-type-assertion': 'error',
      'typescript/no-unsafe-argument': 'error',
      'typescript/no-unsafe-assignment': 'error',
      'typescript/no-unsafe-call': 'error',
      'typescript/no-unsafe-member-access': 'error',
      'typescript/no-unsafe-return': 'error',
      'typescript/restrict-plus-operands': 'error',
      'typescript/restrict-template-expressions': 'error',
      'typescript/unbound-method': 'error',
      // Reports every narrowing assertion; the anti-slop type-escape rules accept one with a `// SAFETY:` line
      'typescript/no-unsafe-type-assertion': 'off',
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

function adonisjsPreset() {
  return defineConfig({
    jsPlugins: [
      resolvePlugin('@adonisjs/eslint-plugin'),
      { name: 'verful-adonisjs', specifier: resolveLocalPlugin('./adonisjs/index') },
    ],
    rules: {
      '@adonisjs/prefer-lazy-controller-import': 'error',
      '@adonisjs/prefer-lazy-listener-import': 'error',
    },
    overrides: [
      {
        // Controllers parse input, call domain code and shape the response
        files: ['**/controllers/**/*.ts'],
        rules: {
          'no-await-in-loop': 'error',
          'no-restricted-imports': [
            'error',
            {
              paths: [
                {
                  name: '@adonisjs/lucid/services/db',
                  message:
                    'Controllers must not build queries with the db service or raw SQL. Move the query into a model scope, relationship, or domain service.',
                },
              ],
            },
          ],
        },
      },
      {
        // Model hooks may normalize data, but must not trigger workflows
        files: ['**/models/**/*.ts'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: '^@adonisjs/(mail|queue|transmit|inertia)(/|$)',
                  message:
                    'Models must not send mail, dispatch jobs, broadcast or render. Do side effects in an action or service after the write.',
                },
                {
                  regex: '^@adonisjs/core/http$',
                  message: 'Models must not depend on the HTTP layer.',
                },
              ],
            },
          ],
        },
      },
      {
        // The frontend gets data through transformers and `@generated/*` types
        files: ['inertia/**/*.{ts,tsx}'],
        rules: {
          'verful-adonisjs/prefer-link-route': 'error',
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: '^#',
                  message:
                    'Frontend code must not import backend modules. Send data through a transformer and type props with `@generated/data`.',
                },
                {
                  regex: '^@adonisjs/(lucid|core)(/|$)',
                  allowTypeImports: true,
                  message:
                    'Frontend code may import only types from `@adonisjs/core` and `@adonisjs/lucid`.',
                },
              ],
            },
          ],
        },
      },
    ],
  })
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
    typeAware && typeAwarePreset(),
    react && reactPreset(),
    adonisjs && adonisjsPreset(),
    antiSlop !== false && antiSlopPreset(antiSlop),
    noComments && noCommentsPreset(),
  ]

  return defineConfig({
    ...userConfig,
    ignorePatterns: [...IGNORE_PATTERNS, ...(userConfig.ignorePatterns ?? [])],
    plugins: [...new Set([...plugins, ...(userConfig.plugins ?? [])])],
    categories: {
      correctness: 'error',
      suspicious: 'error',
      perf: 'error',
      ...userConfig.categories,
    },
    options: {
      reportUnusedDisableDirectives: 'error',
      ...(typeAware ? { typeAware: true } : {}),
      ...userConfig.options,
    },
    extends: [
      ...extended.filter((preset): preset is OxlintConfig => preset !== false),
      ...(userConfig.extends ?? []),
    ],
  })
}
