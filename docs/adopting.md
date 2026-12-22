# Adopting 2.x in an AdonisJS app

> [!WARNING]
> **If you ran `oxlint --fix` with 2.0.0, check your `@inject()` classes.** The fix for `typescript/consistent-type-imports` rewrote injected services to `import type`, so the container receives `Object` and fails with errors such as `Cannot inject "Object" in "SupplierService"`. The type check still passes. See [Repairing a 2.0.0 fix](#repairing-a-200-fix).

The four AdonisJS apps (gymapp, hermes-de2, mailboy-v2, catalog-analyst) each carried a hand-written `oxlint.config.ts`, `oxfmt.config.ts` and `commitlint.config.ts`, with vendored lint plugins under `tooling/oxlint/`. From 2.0.0 the package carries everything those files had in common. This page says what the preset carries, what stays in the app, and what adopting it costs.

## What the preset carries

### Lint (`@verful/tooling-configs/oxc/lint`)

| Shared setting                                                                                                                                | In the preset as                                                                           | Opt out                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `correctness`, `suspicious` and `perf` at `error`                                                                                             | root `categories`                                                                          | `categories` in the second argument            |
| Unused disable directives are errors                                                                                                          | root `options.reportUnusedDisableDirectives`                                               | `options` in the second argument               |
| Eleven type-escape rules (`anti-slop/*`)                                                                                                      | `antiSlop: 'type-escapes'` (default), plugin vendored in the package                       | `antiSlop: false`                              |
| `landmines/no-comments` with `{ publicApi: [], allow: ['WARNING', 'SAFETY'] }`                                                                | `noComments: true` (default), `@interfere/landmines` is a dependency of the package        | `noComments: false`                            |
| `react`, `jsx-a11y`, both hook rules at `error`, `prefer-tag-over-role` and `no-autofocus` off                                                | `react` (default: `react` is a dependency)                                                 | `react: false`                                 |
| Type-aware linting                                                                                                                            | `typeAware` (default: `oxlint-tsgolint` is a dependency)                                   | `typeAware: false`                             |
| `no-unused-vars` with the `^_` patterns, `typescript/no-import-type-side-effects`                                                             | rules                                                                                      | `rules` in the second argument                 |
| Folder rules: test code out of application code, controllers, models, `inertia/**`, `tests/**`, `tests/frontend/**`                           | `adonisjs` (default: `@adonisjs/core` is a dependency), `adonisjs: { root }` in a monorepo | `adonisjs: false`, or an override for a folder |
| `baseline/snake-case-path`, `visit-by-route`, `pages-compose`, `format-in-lib`, `no-test-database-reset`; `verful-adonisjs/prefer-link-route` | plugins shipped in the package, same plugin and rule names                                 | `rules` or `overrides` in the second argument  |
| `no-floating-promises` accepting Lucid query builders                                                                                         | on with `adonisjs` and type-aware linting                                                  | `rules` in the second argument                 |
| `.adonisjs/`, `build/`, `database/schema.ts` ignored                                                                                          | root `ignorePatterns`                                                                      | not removable; add your own                    |

Rules the preset turns off, with the reason beside each in [`src/oxc/lint.ts`](../src/oxc/lint.ts): `no-await-in-loop` (back on in controllers), `no-shadow`, `import/no-unassigned-import`, `react/react-in-jsx-scope`, `typescript/triple-slash-reference`, `typescript/no-unsafe-type-assertion`, `typescript/consistent-return` ([why](#missing-returns)), `oxc/no-map-spread`, the two `jsx-a11y` rules above, `typescript/consistent-type-imports` in AdonisJS apps outside `inertia/**` ([why](#type-imports)), and `unicorn/filename-case` where `snake-case-path` replaces it. The `react-perf` plugin is not loaded.

Rule and plugin names did not change, so an app's existing `// oxlint-disable-next-line baseline/... -- reason`, `anti-slop/...` and `landmines/...` lines keep working.

#### Type imports

`typescript/consistent-type-imports` is off when `adonisjs` is on, except in the app's `inertia/**`, where nothing is injected. AdonisJS `@inject()` reads constructor and method parameter types at runtime through decorator metadata, and the rule does not see that use: it reports the import, and its fix makes it type-only. The rule can come back everywhere once oxlint skips imports used by decorator metadata ([oxc-project/oxc#28813](https://github.com/oxc-project/oxc/pull/28813)). Without `adonisjs` it is still on.

Set `verbatimModuleSyntax: true` in the app's own `tsconfig.json`; `@adonisjs/tsconfig` does not set it. TypeScript then rejects an interface or type alias imported without `type`. All four apps set it for their AdonisJS code (catalog-analyst's browser extension turns it off). Outside `inertia/**`, what no tool reports any more is a class that is imported as a value and only used as a type.

#### Missing returns

`typescript/consistent-return` is off. It reports correct code: switches that cover every case, React effects that return a cleanup on one path, and `return response.redirect()` as an early exit.

Set `noImplicitReturns: true` in every `tsconfig.json` instead, including those of `packages/*` and a browser extension; `@adonisjs/tsconfig` does not set it. All four apps set it for their backend and `inertia/`. It does not report a function where one path returns `void`, such as a controller that returns a redirect on one path and forgets `return` before `inertia.render()` on another. `render()` returns a promise, so `typescript/no-floating-promises` reports that one.

#### Lucid query callbacks

With type-aware linting, `typescript/no-misused-promises` reports a callback that returns the query, because Lucid types it as returning nothing and a query builder is a thenable. The rule has no option to exempt a type, only one that ignores every callback argument, `forEach(async ...)` included. Mark the query with `void`:

```ts
query.preload('promo', (promo) => void promo.preload('store'))
```

A callback with a block body needs no `void`: `typescript/no-floating-promises` accepts an unawaited query from the builders that `preload` and `whereHas` pass. Any other unawaited promise in the callback, `first()` included, is still reported.

### Format (`@verful/tooling-configs/oxc/fmt`)

The style options every app already had, plus `sortImports` (side effects, then builtins and packages, then `@/`, `~/`, `#` and relative imports), `sortTailwindcss` with `functions: ['cn', 'cva']`, `sortPackageJson`, and ignores for `.flow`, `.agents/skills`, `.claude/skills` and `database/schema.ts` at any depth.

### Commit messages (`@verful/tooling-configs/commitlint`)

`@commitlint/config-conventional` as it ships. The app's whole config is `export { default } from '@verful/tooling-configs/commitlint'`.

## What stays in the app

Only what one app needs, each with a one-line reason:

- **Lint rules only that app has.** catalog-analyst's `no-flashed-error-text`, `no-committed-screenshot` and `use-model-factories` stay in a local plugin. The package's plugin is named `baseline`, so the local one needs another name.
- **Restrictions only that app has**, such as mailboy-v2's outside-service and browser-extension restrictions. Where they cover a folder the preset also restricts, restate the preset's sets with `restrict()` (see the README).
- **Paths.** The app's Tailwind stylesheet (`sortTailwindcss.stylesheet`), extra internal import prefixes (`sortImports.internalPattern`), and ignore patterns for folders only that app has.
- **`lefthook.yml` and the CI steps.** They name the app's own scripts.

## Steps

1. Install: `pnpm add -D @verful/tooling-configs@^2.0.1` (not 2.0.0, whose `--fix` breaks `@inject()`). Required versions: `oxlint` 1.78.0 or later, `oxfmt` 0.43.0 or later, `@commitlint/cli` 21.3.0 or later.
2. Replace `oxlint.config.ts`, `oxfmt.config.ts` and `commitlint.config.ts` with calls to the package (examples below).
3. Delete `tooling/oxlint/anti_slop/`, `tooling/oxlint/adonisjs_plugin.ts` and the five shared rules of `tooling/oxlint/baseline_plugin.ts`. Remove the dev dependencies the package now brings: `@interfere/landmines`, `@adonisjs/eslint-plugin`, `@commitlint/config-conventional`. Keep `@oxlint/plugins` only if the app still has a local plugin.
4. Run `oxfmt` and commit the import reorder alone; run `oxlint --fix` (twice, some fixes unlock others) and commit that alone. Run the app's tests on that commit, not only the type check. List both commits in `.git-blame-ignore-revs`.
5. Fix what is left by hand, or disable a single line with `// oxlint-disable-next-line <rule> -- <reason>`.

### Repairing a 2.0.0 fix

2.0.1 stops the rewrite but does not undo it: `import type` is valid code, so nothing reports it.

- **The `--fix` commit stands alone:** revert it, upgrade to 2.0.1 and run `oxlint --fix` again.
- **It does not:** upgrade, then list the type-only imports in files that inject, and remove `type` from every class that a decorated constructor or method takes as a parameter:

  ```sh
  git grep -l '@inject()' -- '*.ts' | xargs grep -nE '^import type |^import .*[{,] *type '
  ```

Then run the app's tests. Also delete any `oxlint-disable` line for `typescript/consistent-type-imports`: where the rule is off, it is reported as unused.

### Example: catalog-analyst (monorepo, app in `apps/web`)

```ts
// oxlint.config.ts
import { verful } from '@verful/tooling-configs/oxc/lint'

const web = 'apps/web'

export default verful(
  // `react` and `@adonisjs/core` are dependencies of apps/web, not of the root package.json
  { adonisjs: { root: web }, react: true },
  {
    // Three rules only this app has; `baseline` is the package's plugin name
    jsPlugins: [{ name: 'catalog', specifier: './tooling/oxlint/catalog_plugin.ts' }],
    // WXT's generated folder; the preset already ignores `.output`, `build` and `.adonisjs`
    ignorePatterns: ['apps/extension/.wxt/**'],
    overrides: [
      {
        files: [`${web}/src/apps/*/controllers/**/*.ts`],
        rules: { 'catalog/no-flashed-error-text': 'error' },
      },
      { files: [`${web}/tests/**/*.ts`], rules: { 'catalog/use-model-factories': 'error' } },
      {
        files: [`${web}/tests/architecture/**/*.ts`],
        rules: { 'catalog/use-model-factories': 'off' },
      },
      {
        files: [`${web}/tests/browser/**/*.ts`],
        rules: { 'catalog/no-committed-screenshot': 'error' },
      },
    ],
  }
)
```

```ts
// oxfmt.config.ts
import { verful } from '@verful/tooling-configs/oxc/fmt'

export default verful({
  // `@generated/*` is this app's alias for the AdonisJS generated types
  sortImports: { internalPattern: ['~/', '@/', '@generated/', '#'] },
  sortTailwindcss: { stylesheet: './packages/ui/src/styles.css' },
  ignorePatterns: [
    'apps/extension/.wxt/**',
    'apps/web/.codex/agents/flow-*',
    'apps/web/AGENTS.md',
    'apps/web/flow.lock',
    'apps/web/tests/fixtures/**/*.html',
    'docs/specs/**',
  ],
})
```

```ts
// commitlint.config.ts
export { default } from '@verful/tooling-configs/commitlint'
```

An app at the repository root (gymapp, hermes-de2) needs no options: `verful()` detects `@adonisjs/core`, `react` and `oxlint-tsgolint` from `package.json`.

## What adopting costs

Measured on a copy of each app's default branch on 2026-12-19, with 2.0.0, oxlint 1.98 and without type-aware rules. 2.0.0 still reported `typescript/consistent-type-imports` (176 of the 2,185 in catalog-analyst), so the first column is lower from 2.0.1.

| App             | Lint findings on adoption | Left after `oxlint --fix` | Files whose import order changes |
| --------------- | ------------------------- | ------------------------- | -------------------------------- |
| catalog-analyst | 2,185                     | 293                       | 191                              |
| gymapp          | about 440                 | about 100                 | 177                              |
| hermes-de2      | about 560                 | about 120                 | 130                              |
| mailboy-v2      | about 230                 | about 12                  | 36                               |

Only the catalog-analyst row was re-run with the released preset; the other three are from a run with the same rule set before the preset was finished.

- Most findings are `curly`, which `oxlint --fix` rewrites.
- What is left in catalog-analyst is mostly `unicorn/consistent-function-scoping` (84), `no-nested-ternary` (67), `unicorn/no-array-sort` (41) and `no-use-before-define` (38).
- The import reorder happens because oxfmt's `internalPattern` takes prefixes. The apps' `'^@/.*'`-style patterns matched nothing, so their `@/` and `~/` imports were sorted among npm packages. Pass `sortImports: { internalPattern: [] }` to keep the old order.
- Type-aware rules were measured once, in a catalog-analyst checkout with dependencies installed: about 65 findings beyond what the app reports today (`no-misused-promises`, `no-unnecessary-type-assertion`, and `typescript/consistent-return`, which is off since 2.1.0). The five `typescript/no-unsafe-*` rules reported more than 1,100 there and about 1,700 in gymapp, so they are opt-in: `typeAware: 'strict'`.
