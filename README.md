<div align="center">
  <img src="https://github.com/verful/tooling-configs/raw/main/.github/banner.png" width="1200px">
</div>

## Features

- Shared presets for [OXC](https://oxc.rs/) tools ([oxlint](https://oxc.rs/docs/guide/usage/linter) + [oxfmt](https://oxc.rs/docs/guide/usage/formatter))
- Designed to work with React, Typescript, JSX, Node, AdonisJS out of the box
- Sorts imports, `package.json` keys and Tailwind CSS classes when formatting
- Shared [commitlint](https://commitlint.js.org/) config: Conventional Commits, one line in the app
- Optional [anti-slop](https://github.com/dmmulroy/anti-slop) rules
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

```ts
// oxlint.config.ts
import { verful } from '@verful/tooling-configs/oxc/lint'

export default verful({
  // Your options here
})
```

> `verful()` returns a root config, so don't put it in another config's `extends`: oxlint doesn't inherit `ignorePatterns` and `plugins` through `extends`.

Options:

| Option          | Type      | Default                             | Description                                                                                                   |
| --------------- | --------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `adonisjs`      | `boolean` | `true` if `@adonisjs/core` is a dep | Enable AdonisJS-specific rules                                                                                |
| `antiSlop`      | `boolean` | `false`                             | Enable the [anti-slop](#anti-slop) rules                                                                      |
| `react`         | `boolean` | `true` if `react` is a dep          | Enable React and React hooks rules                                                                            |
| `perfectionist` | `boolean` | `true`                              | Enable import and enum sorting via perfectionist                                                              |
| `typeAware`     | `boolean` | `false`                             | Enable [type aware rules](https://oxc.rs/docs/guide/usage/linter/type-aware.html). Requires `oxlint-tsgolint` |

Pass your own oxlint config as the second argument. Its `rules`, `overrides` and `extends` take precedence over the preset, and `ignorePatterns` and `plugins` are added to the preset's:

```ts
export default verful(
  { typeAware: true },
  {
    ignorePatterns: ['generated/**'],
    rules: {
      'no-unused-vars': 'off',
    },
  }
)
```

### anti-slop

`verful({ antiSlop: true })` enables the opinionated rules from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop), which reject low-evidence TypeScript patterns such as `unknown` parameters, `typeof` narrowing, unjustified type assertions and adjacent `filter().map()` passes. See the [upstream rule list](https://github.com/dmmulroy/anti-slop#rules) for details. The rules are vendored in this package, and every rule can be turned off in your config's `rules` object.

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

### AdonisJS

`verful({ adonisjs: true })` is on by default when `@adonisjs/core` is a dependency. Besides the official `@adonisjs/eslint-plugin` lazy-import rules, it enforces these boundaries by folder, so it works with both the default `app/` layout and a `src/` layout:

| Files               | Rule                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `**/controllers/**` | No `@adonisjs/lucid/services/db` (no raw SQL or ad-hoc queries in controllers), no `await` inside loops (N+1 queries)                 |
| `**/models/**`      | No `@adonisjs/mail`, `@adonisjs/queue`, `@adonisjs/transmit`, `@adonisjs/inertia` or `@adonisjs/core/http`: hooks only normalize data |
| `inertia/**`        | No `#` subpath imports (backend code) and only type imports from `@adonisjs/core` and `@adonisjs/lucid`                               |
| `inertia/**`        | `verful-adonisjs/prefer-link-route`: `<Link>` and `<Form>` take `route`, not a hard-coded `href` or `action`                          |

The generated `.adonisjs/` folder is ignored. To allow a known exception, turn the rule off for that file in your config's `overrides`.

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
