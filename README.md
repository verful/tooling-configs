<div align="center">
  <img src="https://github.com/verful/tooling-configs/raw/main/.github/banner.png" width="1200px">
</div>

## Features

- Shared presets for [OXC](https://oxc.rs/) tools ([oxlint](https://oxc.rs/docs/guide/usage/linter) + [oxfmt](https://oxc.rs/docs/guide/usage/formatter))
- Designed to work with React, Typescript, JSX, Node, AdonisJS out of the box
- Sorts imports, `package.json` keys and Tailwind CSS classes when formatting
- Shared [commitlint](https://commitlint.js.org/) config: Conventional Commits, one line in the app
- Strict by default: correctness, suspicious and perf rules are errors, and unused disable directives fail the run
- [anti-slop](https://github.com/dmmulroy/anti-slop) type-escape rules and a no-comments rule
- AdonisJS boundary rules for both a single app and a monorepo
- Super easy to use ( one line of code )
- TypeScript configuration presets

## Usage

> [!IMPORTANT]
>
> - ESLint and Prettier are no longer supported. Use version `1.6.0` if you still need them.
> - New/updated rules will not be considered as breaking changes. Only API changes will be considered as breaking changes.

### Install

```bash
pnpm add -D oxlint oxfmt @verful/tooling-configs
```

### oxlint

Requires oxlint 1.78.0 or later; the test suite runs against 1.78.0 and 1.98.0.

```ts
// oxlint.config.ts
import { verful } from '@verful/tooling-configs/oxc/lint'

export default verful({
  // Your options here
})
```

> `verful()` returns a root config, so don't put it in another config's `extends`: oxlint doesn't inherit `ignorePatterns`, `plugins` and `options` through `extends`.

By default the preset:

- reports every rule of the `correctness`, `suspicious` and `perf` categories as an error
- reports an unused `oxlint-disable` directive as an error (`options.reportUnusedDisableDirectives`), so a disable that is no longer needed fails the run
- enables the [type-escape rules](#anti-slop) and [`landmines/no-comments`](#no-comments)
- enables [type aware rules](https://oxc.rs/docs/guide/usage/linter/type-aware.html) when `oxlint-tsgolint` is installed, and the [AdonisJS](#adonisjs) and React rules when their packages are dependencies

Every rule the preset turns off has its reason beside it in [`src/oxc/lint.ts`](src/oxc/lint.ts). [Adopting 2.x in an AdonisJS app](docs/adopting.md) lists what the preset carries, what stays in the app, and what adopting it costs. Imports are sorted by the formatter (oxfmt's `sortImports`), not by the linter.

Options:

| Option       | Type                           | Default                              | Description                                                                                                                                                                                                           |
| ------------ | ------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adonisjs`   | `boolean \| { root?: string }` | `true` if `@adonisjs/core` is a dep  | Enable the [AdonisJS](#adonisjs) rules. `root` is the app's folder in a monorepo                                                                                                                                      |
| `antiSlop`   | `boolean \| 'type-escapes'`    | `'type-escapes'`                     | Enable the [anti-slop](#anti-slop) rules: the eleven type-escape rules, all of them (`true`) or none (`false`)                                                                                                        |
| `noComments` | `boolean`                      | `true`                               | Report prose comments with [`landmines/no-comments`](#no-comments)                                                                                                                                                    |
| `react`      | `boolean`                      | `true` if `react` is a dep           | Enable React, React hooks and `jsx-a11y` rules                                                                                                                                                                        |
| `typeAware`  | `boolean \| 'strict'`          | `true` if `oxlint-tsgolint` is a dep | Enable [type aware rules](https://oxc.rs/docs/guide/usage/linter/type-aware.html). Requires `oxlint-tsgolint`. `'strict'` adds the five `typescript/no-unsafe-*` rules, which report every use of a value typed `any` |

#### Opting out

Turn a part off with its option, and change anything else in your own oxlint config, passed as the second argument. Its `categories`, `options`, `rules`, `overrides` and `extends` take precedence over the preset, and `ignorePatterns` and `plugins` are added to the preset's:

```ts
export default verful(
  { noComments: false },
  {
    categories: { perf: 'warn' },
    options: { reportUnusedDisableDirectives: 'warn' },
    ignorePatterns: ['generated/**'],
    rules: {
      'no-nested-ternary': 'off',
    },
  }
)
```

For a single line, disable the rule in place and say why:

```ts
// oxlint-disable-next-line no-new -- the constructor registers the worker
new Worker(new URL('./worker.ts', import.meta.url))
```

There are no exception lists: a disable sits on the line it excuses, and once it excuses nothing, `reportUnusedDisableDirectives` fails the run until it is removed.

### anti-slop

The rules from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop) are vendored in this package. By default (`antiSlop: 'type-escapes'`) the eleven rules that refuse type escapes are on:

`no-chained-type-assertions`, `no-widen-then-assert`, `require-safety-comment-for-type-assertion`, `no-known-value-widening`, `no-unknown-parameters`, `no-unknown-returns`, `no-unknown-type-aliases`, `no-unsafe-dictionary-type`, `no-object-parameters`, `no-reflect-get` and `no-reflect-apply`.

No chained assertion (`x as unknown as T`), no widening a known value and asserting it back, no `unknown` in parameters, returns or type aliases, no `Record<string, unknown>`-style dictionaries, no `object` parameters, no `Reflect.get` or `Reflect.apply`. An assertion that is really needed carries a one-line `// SAFETY: <the invariant>` comment right above it; `as const` needs nothing.

`antiSlop: true` also enables the other seven rules (`no-array-filter-map`, `no-reduce-accumulator-copy`, `no-conditional-empty-object-spread`, `no-module-mocking`, `no-runtime-typeof`, `no-shape-in-symbol-names`, `require-readable-spacing`) and `oxc/no-accumulating-spread`. See the [upstream rule list](https://github.com/dmmulroy/anti-slop#rules) for details. Rule names are `anti-slop/<rule>`.

To use the plugins without the preset:

```ts
import { defineConfig } from 'oxlint'

export default defineConfig({
  jsPlugins: [{ name: 'anti-slop', specifier: '@verful/tooling-configs/oxc/anti-slop' }],
  rules: {
    'anti-slop/no-array-filter-map': 'error',
  },
})
```

### no-comments

`landmines/no-comments` from [`@interfere/landmines`](https://www.npmjs.com/package/@interfere/landmines) reports prose comments, doc comments on exports included (`publicApi: []`). It keeps tool directives (lint and TypeScript directives, shebangs, `/* @__PURE__ */`), and single-line `// WARNING:` notes for a trap in something the repository does not own and `// SAFETY:` notes for a type assertion. What a comment explained belongs in names, the docs or the pull request. Turn it off with `noComments: false`.

### AdonisJS

`verful({ adonisjs: true })` is on by default when `@adonisjs/core` is a dependency. It loads the official `@adonisjs/eslint-plugin` lazy-import rules and enforces these conventions by folder:

| Files                                                                      | Rule                                                                                                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| everywhere                                                                 | `baseline/snake-case-path`: every file and folder is snake_case (replaces `unicorn/filename-case`)                                                     |
| `src/**`, `app/**`, `start/**`, `config/**`, `providers/**`, `commands/**` | No imports of test code: `#tests/*`, `@japa/*`, `@adonisjs/core/services/test_utils`                                                                   |
| `**/controllers/**`                                                        | No `@adonisjs/lucid/services/db` (no raw SQL or ad-hoc queries in controllers), no `await` inside loops (N+1 queries), no test code                    |
| `**/models/**`                                                             | No `@adonisjs/mail`, `@adonisjs/queue`, `@adonisjs/transmit`, `@adonisjs/inertia` or `@adonisjs/core/http`: hooks only normalize data; no test code    |
| `inertia/**`                                                               | No `#` subpath imports (backend code), only type imports from `@adonisjs/core` and `@adonisjs/lucid`, no `fetch`                                       |
| `inertia/**`                                                               | `Link` and `Form` come from `@adonisjs/inertia/react`, and `verful-adonisjs/prefer-link-route`: they take `route`, not a hard-coded `href` or `action` |
| `inertia/**`                                                               | `baseline/format-in-lib`: dates and numbers are formatted in `inertia/lib/format.ts`, not with `Intl` or `toLocaleString` in place                     |
| `inertia/pages/**/*.tsx`                                                   | `baseline/pages-compose`: a page holds no hooks and declares nothing but its default export                                                            |
| `tests/**`                                                                 | No fixed sleeps (`node:timers/promises`, `setTimeout`)                                                                                                 |
| `tests/**/*.spec.ts`                                                       | `baseline/no-test-database-reset`: `tests/bootstrap.ts` isolates the database, specs do not truncate or open global transactions                       |
| `tests/browser/**`                                                         | `baseline/visit-by-route`: browser tests navigate with `visit(route(...))`, never `page.goto()`                                                        |
| `tests/frontend/**`                                                        | No fixed sleeps, no `@japa/*` (Vitest specs) and no `#` imports                                                                                        |

`typescript/consistent-type-imports` is off in AdonisJS apps, except in `inertia/**`: its fix makes the imports `@inject()` reads at runtime type-only. Set `verbatimModuleSyntax: true` in the app's `tsconfig.json` instead ([details](docs/adopting.md#type-imports)), and `noImplicitReturns: true`, since `typescript/consistent-return` is off too ([details](docs/adopting.md#missing-returns)).

With type aware rules on, `typescript/no-floating-promises` accepts unawaited Lucid query builders, which are thenables. The generated `.adonisjs/` folder and Lucid's `database/schema.ts` are ignored.

The folders work with both the default `app/` layout and a `src/` layout at the repository root. In a monorepo, keep `oxlint.config.ts` at the root and pass the app's folder; the preset is then on even when `@adonisjs/core` is not a root dependency, and files outside that folder get no folder rules (`baseline/snake-case-path` still applies everywhere):

```ts
export default verful({ adonisjs: { root: 'apps/web' } })
```

#### Adding your own restrictions

For one file, a later override **replaces** an earlier override's options for the same rule; it does not merge them. Your overrides come after the preset's, so an override of yours that sets `no-restricted-imports` or `no-restricted-globals` replaces the preset's restrictions for every file it matches, narrower preset folders included. Restate the sets that apply with `restrict()`, which merges restriction sets into the three `no-restricted-*` rule entries (a rule with no entries is left out, so it never switches off a rule you set elsewhere; to drop a wider override's restriction in a narrower folder, set that rule to `'off'` there):

```ts
import { adonisjsRestrictions as sets, restrict, verful } from '@verful/tooling-configs/oxc/lint'

export default verful(
  {},
  {
    overrides: [
      {
        files: ['app/controllers/**/*.ts'],
        rules: restrict(sets.testCode, sets.controller, {
          paths: [{ name: 'axios', message: 'Call external APIs through a service.' }],
        }),
      },
    ],
  }
)
```

The sets are `testCode`, `controller`, `model`, `frontend`, `fixedSleep` and `frontendSpec`; the table above shows which folders get which. The `baseline` and `verful-adonisjs` plugins are exported as `@verful/tooling-configs/oxc/baseline` and `@verful/tooling-configs/oxc/adonisjs` to use without the preset.

### oxfmt

```ts
// oxfmt.config.ts
import { verful } from '@verful/tooling-configs/oxc/fmt'

export default verful()
```

`verful()` takes everything `defineConfig` from `oxfmt` takes and requires `oxfmt` 0.43.0 or later (the first release that accepts `sortImports: false` and `sortTailwindcss: false`). Besides the style (no semicolons, single quotes, width 100, `es5` trailing commas), it sets:

| Option            | Default                                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortImports`     | Side-effect imports, then builtins and packages, then the app's own modules (`@/`, `~/`, `#`) and relative ones                                                      |
| `sortTailwindcss` | `{ functions: ['cn', 'cva'] }`, on when `tailwindcss` is a dependency of the project                                                                                 |
| `sortPackageJson` | `true`                                                                                                                                                               |
| `ignorePatterns`  | Build output, lock files, `.adonisjs`, and files other tools write: `.flow`, `.agents/skills`, `.claude/skills` and the generated `database/schema.ts`, at any depth |

Any other option overrides the preset's:

```ts
export default verful({ printWidth: 120, semi: true })
```

`ignorePatterns` are added to the preset's. `sortImports` and `sortTailwindcss` are merged with the default key by key, and `false` turns either off:

```ts
export default verful({
  // Replaces the default internalPattern and keeps the default groups
  sortImports: { internalPattern: ['@/', '~/', '@generated/', '#'] },
  sortPackageJson: false,
})
```

`internalPattern` takes import prefixes, not regular expressions; `verful()` throws on a pattern that starts with `^`. Within a group, imports are sorted alphabetically by source: oxfmt has no line-length order.

`sortTailwindcss` sorts `class`, `className` and the arguments of `cn()` and `cva()`. Without `stylesheet`, oxfmt sorts by the `theme.css` of the installed Tailwind CSS, which does not know your `@theme` tokens or custom utilities, so name your stylesheet (relative to the oxfmt config file). Passing an object turns sorting on even when `tailwindcss` is not a dependency of the folder you run oxfmt from, which is the case at a monorepo root:

```ts
// oxfmt.config.ts at the root of a pnpm monorepo
import { verful } from '@verful/tooling-configs/oxc/fmt'

export default verful({
  sortImports: { internalPattern: ['@/', '~/', '@generated/', '#'] },
  sortTailwindcss: { stylesheet: './packages/ui/src/styles.css' },
  ignorePatterns: ['apps/extension/.output/**', 'docs/specs/**'],
})
```

The preset's ignore patterns match at any depth, so `apps/web/.flow` and `apps/web/database/schema.ts` are already ignored.

### commitlint

```ts
// commitlint.config.ts
export { default } from '@verful/tooling-configs/commitlint'
```

The config is [`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) as it ships, with no rule of its own. The app needs only `@commitlint/cli` 21.3.0 or later and this package:

```bash
pnpm add -D @commitlint/cli @verful/tooling-configs
```

This package depends on `@commitlint/config-conventional` at an exact version and hands it to commitlint by absolute path, so the preset and its parser resolve from this package although pnpm does not hoist them into the app. A new version of this package is how the rules change.

To add or change a rule, extend the config instead:

```ts
export default {
  extends: ['@verful/tooling-configs/commitlint'],
  rules: { 'scope-empty': [2, 'never'] },
}
```

Check messages when committing, with [lefthook](https://lefthook.dev/):

```yaml
# lefthook.yml
commit-msg:
  jobs:
    - name: commitlint
      run: pnpm exec commitlint --edit {1}
```

A hook can be skipped, so check the pull request's commits in CI too. commitlint ignores merge commits such as `Merge pull request ...` by default:

```yaml
# .github/workflows/checks.yml
steps:
  - uses: actions/checkout@v5
    with:
      fetch-depth: 0 # the pull request's commits
  # ... install
  - name: Lint commit messages
    if: github.event_name == 'pull_request'
    run: >-
      pnpm exec commitlint
      --from ${{ github.event.pull_request.base.sha }}
      --to ${{ github.event.pull_request.head.sha }}
```

### Add script for package.json

For example:

```json
{
  "scripts": {
    "lint": "oxlint",
    "lint:fix": "oxlint --fix",
    "format": "oxfmt --write ."
  }
}
```

### Tsconfig

Node ( ESM ) :

```json
{
  "extends": "@verful/tooling-configs/tsconfigs/tsconfig.node",
  "compilerOptions": {
    "rootDir": "./",
    "outDir": "./build"
  }
}
```

React :

```json
{
  "extends": "@verful/tooling-configs/tsconfigs/tsconfig.react",
  "compilerOptions": {
    "rootDir": "./",
    "outDir": "./build"
  }
}
```
