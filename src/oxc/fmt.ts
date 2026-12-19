import { defineConfig } from 'oxfmt'
import type {
  OxfmtConfig,
  SortImportsConfig,
  SortImportsUserConfig,
  SortTailwindcssConfig,
  SortTailwindcssUserConfig,
} from 'oxfmt'

import { hasPackage, IGNORE_PATTERNS } from './shared.ts'

/**
 * Builtins and packages, then the app's own modules. `internalPattern` entries
 * are prefixes, not regular expressions.
 */
export const DEFAULT_SORT_IMPORTS = {
  order: 'asc',
  internalPattern: ['@/', '~/', '#'],
  groups: [
    ['side_effect', 'side_effect_style'],
    ['builtin', 'external'],
    ['internal', 'subpath', 'parent', 'sibling', 'index', 'style', 'unknown'],
  ],
} satisfies SortImportsConfig

export const DEFAULT_SORT_TAILWINDCSS = {
  functions: ['cn', 'cva'],
} satisfies SortTailwindcssConfig

/**
 * Files other tools write and that must stay byte-for-byte. Matched at any
 * depth, so `apps/web/.flow` is ignored in a monorepo too.
 */
export const FMT_IGNORE_PATTERNS = [
  // Written by `npx @adonisplus/flow install` and `npx skills`
  '**/.flow/**',
  '**/.agents/skills/**',
  '**/.claude/skills/**',
  // Written by `node ace schema:generate`
  '**/database/schema.ts',
]

/**
 * `true` or `undefined` gives the default, an object is merged over it key by
 * key, `false` turns sorting off.
 */
function resolveSortImports(sortImports: SortImportsUserConfig | undefined): SortImportsUserConfig {
  if (sortImports === false) {
    return false
  }

  const options = { ...DEFAULT_SORT_IMPORTS, ...(sortImports === true ? {} : sortImports) }
  const regex = options.internalPattern.find((pattern) => pattern.startsWith('^'))

  if (regex !== undefined) {
    throw new Error(
      `sortImports.internalPattern takes import prefixes such as '@/', not regular expressions: '${regex}'`
    )
  }

  return options
}

/**
 * An object is merged over the default key by key, `true` gives the default,
 * `false` turns sorting off. Left out, sorting is on when `tailwindcss` is a
 * dependency of the project.
 */
function resolveSortTailwindcss(
  sortTailwindcss: SortTailwindcssUserConfig | undefined
): SortTailwindcssUserConfig {
  if (sortTailwindcss === false) {
    return false
  }

  if (sortTailwindcss === undefined && !hasPackage('tailwindcss')) {
    return false
  }

  return {
    ...DEFAULT_SORT_TAILWINDCSS,
    ...(typeof sortTailwindcss === 'object' ? sortTailwindcss : {}),
  }
}

export function verful(config: OxfmtConfig = {}): OxfmtConfig {
  const { sortImports, sortTailwindcss, ignorePatterns = [], ...rest } = config

  return defineConfig({
    trailingComma: 'es5',
    semi: false,
    singleQuote: true,
    useTabs: false,
    quoteProps: 'consistent',
    bracketSpacing: true,
    arrowParens: 'always',
    printWidth: 100,
    sortPackageJson: true,
    ...rest,
    sortImports: resolveSortImports(sortImports),
    sortTailwindcss: resolveSortTailwindcss(sortTailwindcss),
    ignorePatterns: [...IGNORE_PATTERNS, ...FMT_IGNORE_PATTERNS, ...ignorePatterns],
  })
}
