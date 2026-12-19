import type { AllowWarnDeny } from 'oxlint'

/** A module, or names exported by a module, that `no-restricted-imports` refuses */
export interface RestrictedPath {
  name: string
  importNames?: string[]
  allowImportNames?: string[]
  allowTypeImports?: boolean
  message?: string
}

/** A family of modules that `no-restricted-imports` refuses. Set `regex` or `group` */
export interface RestrictedPattern {
  regex?: string
  group?: string[]
  caseSensitive?: boolean
  importNames?: string[]
  importNamePattern?: string
  allowImportNames?: string[]
  allowImportNamePattern?: string
  allowTypeImports?: boolean
  message?: string
}

/** A global that `no-restricted-globals` refuses */
export interface RestrictedGlobal {
  name: string
  message?: string
}

/** An `object.property` access that `no-restricted-properties` refuses */
export interface RestrictedProperty {
  object?: string
  property?: string
  allowObjects?: string[]
  allowProperties?: string[]
  message?: string
}

/** A named set of restrictions, merged into rule entries by `restrict()` */
export interface Restriction {
  paths?: RestrictedPath[]
  patterns?: RestrictedPattern[]
  globals?: RestrictedGlobal[]
  properties?: RestrictedProperty[]
}

export type RestrictionRules = {
  'no-restricted-imports'?: [
    AllowWarnDeny,
    { paths: RestrictedPath[]; patterns: RestrictedPattern[] },
  ]
  'no-restricted-globals'?: [AllowWarnDeny, ...RestrictedGlobal[]]
  'no-restricted-properties'?: [AllowWarnDeny, ...RestrictedProperty[]]
}

/**
 * Merge restriction sets into the three `no-restricted-*` rule entries.
 *
 * For one file, a later override replaces an earlier override's options for
 * the same rule instead of merging them. An override that restricts a folder
 * therefore states every set that applies to it. A rule with no entries in
 * any set is left out, so `restrict()` never switches off a rule set
 * elsewhere; to drop a wider override's restriction in a narrower folder,
 * set that rule to `'off'` there yourself
 */
export function restrict(...sets: Restriction[]): RestrictionRules {
  const paths = sets.flatMap((set) => set.paths ?? [])
  const patterns = sets.flatMap((set) => set.patterns ?? [])
  const globals = sets.flatMap((set) => set.globals ?? [])
  const properties = sets.flatMap((set) => set.properties ?? [])
  const rules: RestrictionRules = {}

  if (paths.length + patterns.length > 0) {
    rules['no-restricted-imports'] = ['error', { paths, patterns }]
  }
  if (globals.length > 0) {
    rules['no-restricted-globals'] = ['error', ...globals]
  }
  if (properties.length > 0) {
    rules['no-restricted-properties'] = ['error', ...properties]
  }

  return rules
}

const NO_FIXED_SLEEP = 'Wait for the state the test expects, not for a fixed time.'

/**
 * The restriction sets the AdonisJS preset applies, by folder. Pass them to
 * `restrict()` with your own sets when you restrict a folder they cover
 */
export const adonisjsRestrictions = {
  /** Application code (`src`, `app`, `start`, `config`, `providers`, `commands`) */
  testCode: {
    patterns: [
      {
        regex: '^(#tests/|@japa/|@adonisjs/core/services/test_utils$)',
        message:
          'Application code must not import test code. Test helpers, fakes and fixtures live in `tests/`.',
      },
    ],
  },

  /** Controllers parse input, call domain code and shape the response */
  controller: {
    paths: [
      {
        name: '@adonisjs/lucid/services/db',
        message:
          'Controllers must not build queries with the db service or raw SQL. Move the query into a model scope, relationship, or domain service.',
      },
    ],
  },

  /** Model hooks may normalize data, but must not trigger workflows */
  model: {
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

  /**
   * The frontend gets data through transformers and `@generated/*` types, and
   * reaches the backend only through named routes
   */
  frontend: {
    paths: [
      {
        name: '@inertiajs/react',
        importNames: ['Link', 'Form'],
        message:
          'Import `Link` and `Form` from `@adonisjs/inertia/react`: they take a route name and check its params.',
      },
    ],
    patterns: [
      {
        regex: '^#',
        message:
          'Frontend code must not import backend modules. Send data through a transformer and type props with `@generated/data`.',
      },
      {
        regex: '^@adonisjs/(lucid|core)(/|$)',
        allowTypeImports: true,
        message: 'Frontend code may import only types from `@adonisjs/core` and `@adonisjs/lucid`.',
      },
    ],
    globals: [
      {
        name: 'fetch',
        message:
          'Do not call fetch from the frontend. Data that updates the page comes from an Inertia visit or `router.reload({ only })`; a JSON endpoint is called with `useHttp({ route })` from `@adonisjs/inertia/react`.',
      },
    ],
  },

  /** A fixed sleep passes alone and flakes when parallel runs load the machine */
  fixedSleep: {
    paths: [{ name: 'node:timers/promises', message: NO_FIXED_SLEEP }],
    globals: [{ name: 'setTimeout', message: NO_FIXED_SLEEP }],
  },

  /** Pure frontend specs run under Vitest, not Japa, and test modules under `inertia/` */
  frontendSpec: {
    patterns: [
      {
        regex: '^@japa/',
        message:
          'Specs in tests/frontend run under Vitest: import `describe`, `test` and `expect` from `vitest`.',
      },
      {
        regex: '^#',
        message: 'A frontend spec tests a module under inertia/; it must not import backend code.',
      },
    ],
  },
} satisfies Record<string, Restriction>
