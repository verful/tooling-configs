import assert from 'node:assert/strict'
import { test } from 'node:test'

import { adonisjsRestrictions, restrict, verful } from './lint.ts'
import { lintFixture, rulesIn, severities } from './lint_fixture.ts'
import type { LintResult } from './lint_fixture.ts'

const ADONISJS_PACKAGE =
  '{ "name": "app", "type": "module", "dependencies": { "@adonisjs/core": "^7.0.0" } }'

/** The source of each fixture file, by role. Each one breaks the rules of its folder */
const SOURCES = {
  controller: [
    "import db from '@adonisjs/lucid/services/db'",
    "import { fakeMailer } from '#tests/helpers/mailer'",
    '',
    'export async function index(ids: number[]) {',
    '  for (const id of ids) {',
    "    await db.from('users').where('id', id)",
    '  }',
    '  return fakeMailer',
    '}',
    '',
  ].join('\n'),
  model: [
    "import mail from '@adonisjs/mail/services/main'",
    "import { HttpContext } from '@adonisjs/core/http'",
    "import { test } from '@japa/runner'",
    '',
    'export const hooks = [mail, HttpContext, test]',
    '',
  ].join('\n'),
  service: [
    "import testUtils from '@adonisjs/core/services/test_utils'",
    '',
    'export async function drain(jobs: (() => Promise<void>)[]) {',
    '  for (const job of jobs) {',
    '    await job()',
    '  }',
    '  return testUtils',
    '}',
    '',
  ].join('\n'),
  page: [
    "import { Link } from '@inertiajs/react'",
    "import { useState } from 'react'",
    "import User from '#models/user'",
    "import { router } from '@adonisjs/core/services/router'",
    "import type { HttpContext } from '@adonisjs/core/http'",
    '',
    'export default function Home(props: { ctx: HttpContext; at: Date }) {',
    '  const [open] = useState(false)',
    "  void fetch('/api/users')",
    '  return (',
    '    <Link href="/users" title={props.at.toLocaleDateString()}>',
    '      {String(open)} {String(User)} {String(router)}',
    '    </Link>',
    '  )',
    '}',
    '',
  ].join('\n'),
  component: [
    'export function Price(props: { cents: number }) {',
    "  return <span>{new Intl.NumberFormat('en').format(props.cents)}</span>",
    '}',
    '',
  ].join('\n'),
  format: "export const formatPrice = new Intl.NumberFormat('en').format\n",
  spec: [
    "import { setTimeout as sleep } from 'node:timers/promises'",
    "import testUtils from '@adonisjs/core/services/test_utils'",
    "import { createUser } from '#tests/helpers/users'",
    '',
    'export async function setup() {',
    '  await testUtils.db().truncate()',
    '  setTimeout(() => {}, 10)',
    '  await sleep(10)',
    '  return createUser',
    '}',
    '',
  ].join('\n'),
  browserSpec:
    "export async function open(visit: (url: string) => Promise<void>) {\n  await visit('/users')\n}\n",
  frontendSpec: [
    "import { setTimeout as sleep } from 'node:timers/promises'",
    "import { test } from '@japa/runner'",
    "import User from '#models/user'",
    '',
    'export async function wait() {',
    '  setTimeout(() => {}, 10)',
    '  await sleep(10)',
    '  return [test, User]',
    '}',
    '',
  ].join('\n'),
  schema: "export const schema = 'a' + 'b'\n",
}

const IMPORTS = 'eslint/no-restricted-imports'
const GLOBALS = 'eslint/no-restricted-globals'

/** The messages of one rule in one file, so a test can tell which restriction set fired */
function messages(result: LintResult, rule: string, file: string) {
  return result.findings
    .filter((finding) => finding.rule === rule && finding.file === file)
    .map((finding) => finding.message)
}

/** The restricted modules (or, for `importNames`, bindings) reported in one file, as named in the messages */
function restrictedImports(result: LintResult, file: string) {
  return messages(result, IMPORTS, file)
    .map((message) => /^'([^']+)'/.exec(message)?.[1] ?? message)
    .toSorted()
}

/**
 * Assert every folder rule of the AdonisJS preset on an app whose folders
 * start at `root` (`''` for an app at the repository root)
 */
function assertFolderRules(result: LintResult, files: Record<Role, string>) {
  assert.deepEqual(restrictedImports(result, files.controller), [
    '#tests/helpers/mailer',
    '@adonisjs/lucid/services/db',
  ])
  assert.ok(rulesIn(result, files.controller).includes('eslint/no-await-in-loop'))

  assert.deepEqual(restrictedImports(result, files.model), [
    '@adonisjs/core/http',
    '@adonisjs/mail/services/main',
    '@japa/runner',
  ])

  assert.deepEqual(restrictedImports(result, files.service), ['@adonisjs/core/services/test_utils'])
  assert.ok(!rulesIn(result, files.service).includes('eslint/no-await-in-loop'))

  assert.deepEqual(restrictedImports(result, files.page), [
    '#models/user',
    '@adonisjs/core/services/router',
    'Link',
  ])
  assert.equal(messages(result, GLOBALS, files.page).length, 1)
  for (const rule of [
    'verful-adonisjs/prefer-link-route',
    'baseline/format-in-lib',
    'baseline/pages-compose',
  ]) {
    assert.ok(rulesIn(result, files.page).includes(rule), `${rule} in ${files.page}`)
  }

  assert.ok(rulesIn(result, files.component).includes('baseline/format-in-lib'))
  assert.ok(!rulesIn(result, files.component).includes('baseline/pages-compose'))
  assert.deepEqual(rulesIn(result, files.format), [])

  assert.deepEqual(restrictedImports(result, files.spec), ['node:timers/promises'])
  assert.equal(messages(result, GLOBALS, files.spec).length, 1)
  assert.ok(rulesIn(result, files.spec).includes('baseline/no-test-database-reset'))

  assert.ok(rulesIn(result, files.browserSpec).includes('baseline/visit-by-route'))

  assert.deepEqual(restrictedImports(result, files.frontendSpec), [
    '#models/user',
    '@japa/runner',
    'node:timers/promises',
  ])
  assert.equal(messages(result, GLOBALS, files.frontendSpec).length, 1)

  assert.deepEqual(rulesIn(result, files.schema), [])
}

type Role = keyof typeof SOURCES

const ROLES: Role[] = [
  'controller',
  'model',
  'service',
  'page',
  'component',
  'format',
  'spec',
  'browserSpec',
  'frontendSpec',
  'schema',
]

/** The fixture project: each source at its path */
function project(paths: Record<Role, string>) {
  return Object.fromEntries(ROLES.map((role) => [paths[role], SOURCES[role]]))
}

test('an AdonisJS app at the repository root', () => {
  const paths = {
    controller: 'app/controllers/users_controller.ts',
    model: 'app/models/user.ts',
    service: 'app/services/drain_service.ts',
    page: 'inertia/pages/home.tsx',
    component: 'inertia/components/price.tsx',
    format: 'inertia/lib/format.ts',
    spec: 'tests/functional/users.spec.ts',
    browserSpec: 'tests/browser/users.spec.ts',
    frontendSpec: 'tests/frontend/format.spec.ts',
    schema: 'database/schema.ts',
  }
  const result = lintFixture({
    'package.json': ADONISJS_PACKAGE,
    ...project(paths),
    'app/Services/BadName.ts': 'export const bad = 1\n',
  })

  assertFolderRules(result, paths)
  assert.deepEqual(rulesIn(result, 'app/Services/BadName.ts'), ['baseline/snake-case-path'])
})

test('an AdonisJS app in a monorepo folder', () => {
  const paths = {
    controller: 'apps/web/src/apps/web/controllers/users_controller.ts',
    model: 'apps/web/src/domain/billing/models/invoice.ts',
    service: 'apps/web/src/domain/billing/drain_service.ts',
    page: 'apps/web/inertia/pages/home.tsx',
    component: 'apps/web/inertia/components/price.tsx',
    format: 'apps/web/inertia/lib/format.ts',
    spec: 'apps/web/tests/functional/users.spec.ts',
    browserSpec: 'apps/web/tests/browser/users.spec.ts',
    frontendSpec: 'apps/web/tests/frontend/format.spec.ts',
    schema: 'apps/web/database/schema.ts',
  }
  const outside = {
    controller: 'packages/api/src/controllers/users_controller.ts',
    page: 'inertia/pages/home.tsx',
    frontendSpec: 'tests/frontend/format.spec.ts',
  }
  const result = lintFixture(
    {
      ...project(paths),
      [outside.controller]: SOURCES.controller,
      [outside.page]: SOURCES.page,
      [outside.frontendSpec]: SOURCES.frontendSpec,
    },
    "{ adonisjs: { root: './apps/web/' } }"
  )

  assertFolderRules(result, paths)

  const adonisjsRules = new Set([
    IMPORTS,
    GLOBALS,
    'eslint/no-await-in-loop',
    'verful-adonisjs/prefer-link-route',
    'baseline/format-in-lib',
    'baseline/pages-compose',
  ])
  for (const file of Object.values(outside)) {
    const reported = rulesIn(result, file).filter((rule) => adonisjsRules.has(rule))
    assert.deepEqual(reported, [], `${file} is outside apps/web`)
  }
})

test('a user override replaces the preset restrictions for its files unless it restates them', () => {
  const files = {
    'package.json': ADONISJS_PACKAGE,
    'app/controllers/users_controller.ts': [
      "import db from '@adonisjs/lucid/services/db'",
      "import axios from 'axios'",
      '',
      'export const clients = [db, axios]',
      '',
    ].join('\n'),
  }
  const controller = 'app/controllers/users_controller.ts'
  const axios = "{ paths: [{ name: 'axios', message: 'Use the HTTP client service.' }] }"

  const replaced = lintFixture(
    files,
    `{}, { overrides: [{ files: ['app/**/*.ts'], rules: preset.restrict(${axios}) }] }`
  )
  assert.deepEqual(restrictedImports(replaced, controller), ['axios'])

  const composed = lintFixture(
    files,
    `{}, {
      overrides: [{
        files: ['app/**/*.ts'],
        rules: preset.restrict(
          preset.adonisjsRestrictions.testCode,
          preset.adonisjsRestrictions.controller,
          ${axios}
        ),
      }],
    }`
  )
  assert.deepEqual(restrictedImports(composed, controller), [
    '@adonisjs/lucid/services/db',
    'axios',
  ])
})

/** The `no-floating-promises` entry that wins: the last preset that sets it */
function floatingPromises(config: ReturnType<typeof verful>) {
  return (config.extends ?? []).findLast(
    (preset) => preset.rules?.['typescript/no-floating-promises'] !== undefined
  )?.rules?.['typescript/no-floating-promises']
}

test('type-aware linting allows unawaited Lucid query builders', () => {
  const typeAware = floatingPromises(verful({ adonisjs: true, typeAware: true, react: false }))
  assert.deepEqual(typeAware, [
    'error',
    {
      allowForKnownSafePromises: [
        {
          from: 'package',
          package: '@adonisjs/lucid',
          name: [
            'DatabaseQueryBuilderContract',
            'InsertQueryBuilderContract',
            'ModelQueryBuilderContract',
            'RawQueryBuilderContract',
            'RelationQueryBuilderContract',
            'HasManyQueryBuilderContract',
            'HasManyThroughQueryBuilderContract',
            'ManyToManyQueryBuilderContract',
            'RelationSubQueryBuilderContract',
            'ManyToManySubQueryBuilderContract',
          ],
        },
      ],
    },
  ])

  const plain = floatingPromises(verful({ adonisjs: true, typeAware: false, react: false }))
  assert.equal(plain, undefined)
})

/** The shape of Lucid's builders: each is a thenable, and the relation builders extend the model one */
const LUCID_TYPES = [
  'export interface ModelQueryBuilderContract<Result> extends Promise<Result[]> {',
  '  where(column: string, value: number): this',
  '  first(): Promise<Result | null>',
  '}',
  'export interface RelationQueryBuilderContract<R> extends ModelQueryBuilderContract<R> {}',
  'export interface HasManyQueryBuilderContract<R> extends RelationQueryBuilderContract<R> {}',
  'export interface HasManyThroughQueryBuilderContract<R> extends RelationQueryBuilderContract<R> {}',
  'export interface ManyToManyQueryBuilderContract<R> extends RelationQueryBuilderContract<R> {}',
  'export interface RelationSubQueryBuilderContract<R> extends ModelQueryBuilderContract<R> {}',
  'export interface ManyToManySubQueryBuilderContract<R> extends RelationSubQueryBuilderContract<R> {}',
  'export interface UnlistedBuilderContract<R> extends ModelQueryBuilderContract<R> {}',
  '',
].join('\n')

/** A service that runs `statement` inside a callback that receives `builder` */
function relationCallback(builder: string, statement: string) {
  return [
    `import type { ${builder} } from '@adonisjs/lucid/types'`,
    '',
    'declare function notify(): Promise<void>',
    `declare function relation(callback: (query: ${builder}<number>) => void): void`,
    '',
    'relation((query) => {',
    `  ${statement}`,
    '})',
    '',
    'export const send = notify',
    '',
  ].join('\n')
}

test('a relation callback may leave its Lucid query unawaited, and nothing else', () => {
  const query = "query.where('id', 1)"
  const preload = 'RelationQueryBuilderContract'
  const cases = [
    { builder: preload, statement: query, reported: [] },
    { builder: 'HasManyQueryBuilderContract', statement: query, reported: [] },
    { builder: 'HasManyThroughQueryBuilderContract', statement: query, reported: [] },
    { builder: 'ManyToManyQueryBuilderContract', statement: query, reported: [] },
    { builder: 'RelationSubQueryBuilderContract', statement: query, reported: [] },
    { builder: 'ManyToManySubQueryBuilderContract', statement: query, reported: [] },
    { builder: 'UnlistedBuilderContract', statement: query, reported: ['error'] },
    { builder: preload, statement: 'Promise.resolve(1)', reported: ['error'] },
    { builder: preload, statement: 'notify()', reported: ['error'] },
    { builder: preload, statement: 'query.first()', reported: ['error'] },
  ].map((entry, index) => ({ ...entry, file: `app/services/case_${index}.ts` }))

  const result = lintFixture(
    {
      'package.json': ADONISJS_PACKAGE,
      'tsconfig.json':
        '{ "compilerOptions": { "strict": true, "module": "NodeNext", "target": "ESNext", "types": [] } }',
      'node_modules/@adonisjs/lucid/package.json':
        '{ "name": "@adonisjs/lucid", "type": "module", "exports": { "./types": { "types": "./types.d.ts" } } }',
      'node_modules/@adonisjs/lucid/types.d.ts': LUCID_TYPES,
      ...Object.fromEntries(
        cases.map(({ file, builder, statement }) => [file, relationCallback(builder, statement)])
      ),
    },
    '{ adonisjs: true, react: false, typeAware: true }'
  )

  for (const { file, builder, statement, reported } of cases) {
    assert.deepEqual(
      severities(result, 'typescript/no-floating-promises', file),
      reported,
      `${builder}: ${statement}\n${result.output}`
    )
  }
})

test('restrict() leaves out a rule it has no entries for', () => {
  assert.deepEqual(Object.keys(restrict(adonisjsRestrictions.testCode)), ['no-restricted-imports'])
  assert.deepEqual(Object.keys(restrict(adonisjsRestrictions.fixedSleep)), [
    'no-restricted-imports',
    'no-restricted-globals',
  ])
  assert.deepEqual(restrict(), {})
})

test("the preset's folder rules keep a restriction the app sets for every file", () => {
  const service = 'app/services/clock.ts'
  const result = lintFixture(
    {
      'package.json': ADONISJS_PACKAGE,
      [service]: 'export const startedAt = performance.now()\n',
    },
    `{}, { rules: { 'no-restricted-globals': ['error', { name: 'performance', message: 'Use the clock service.' }] } }`
  )

  assert.deepEqual(severities(result, GLOBALS, service), ['error'])
})

function noUnsafeErrors(config: ReturnType<typeof verful>) {
  return (config.extends ?? []).flatMap((preset) =>
    Object.entries(preset.rules ?? {})
      .filter(([rule, entry]) => rule.startsWith('typescript/no-unsafe-') && entry === 'error')
      .map(([rule]) => rule)
  )
}

test("the no-unsafe rules are on only with typeAware: 'strict'", () => {
  const options = { adonisjs: false, react: false }

  assert.deepEqual(noUnsafeErrors(verful({ ...options, typeAware: true })), [])
  assert.deepEqual(noUnsafeErrors(verful({ ...options, typeAware: 'strict' })).toSorted(), [
    'typescript/no-unsafe-argument',
    'typescript/no-unsafe-assignment',
    'typescript/no-unsafe-call',
    'typescript/no-unsafe-member-access',
    'typescript/no-unsafe-return',
  ])
  assert.equal(verful({ ...options, typeAware: 'strict' }).options?.typeAware, true)
  assert.equal(verful({ ...options, typeAware: false }).options?.typeAware, undefined)
})

const TYPE_IMPORTS = 'typescript/consistent-type-imports'

/** Classes whose `@inject()` constructor and method parameters are the only uses of their imports */
const INJECTED = {
  service: [
    "import { inject } from '@adonisjs/core'",
    '',
    "import Mailer, { MailQueue } from '#services/mailer'",
    '',
    '@inject()',
    'export default class SupplierService {',
    '  constructor(',
    '    private mailer: Mailer,',
    '    private queue: MailQueue',
    '  ) {}',
    '',
    '  notify(email?: string) {',
    '    if (!email) return this.queue.flush()',
    '    return this.mailer.send(email)',
    '  }',
    '}',
    '',
  ].join('\n'),
  controller: [
    "import { inject } from '@adonisjs/core'",
    '',
    "import SupplierService from '#services/supplier_service'",
    '',
    'export default class SuppliersController {',
    '  @inject()',
    '  store(_ctx: object, suppliers: SupplierService) {',
    '    return suppliers.notify()',
    '  }',
    '}',
    '',
  ].join('\n'),
}

function fixInjected(root: string, args: string) {
  const service = `${root}app/services/supplier_service.ts`
  const controller = `${root}app/controllers/suppliers_controller.ts`
  const { files } = lintFixture(
    {
      'package.json': ADONISJS_PACKAGE,
      [service]: INJECTED.service,
      [controller]: INJECTED.controller,
    },
    args,
    ['--fix']
  )
  return { service: files[service] ?? '', controller: files[controller] ?? '' }
}

test('--fix keeps the imports that @inject() reads at runtime as value imports', () => {
  for (const [root, args] of [
    ['', ''],
    ['apps/web/', "{ adonisjs: { root: 'apps/web' } }"],
  ] as const) {
    const fixed = fixInjected(root, args)

    assert.match(fixed.service, /if \(!email\) \{/, '--fix did not run')
    assert.match(fixed.service, /^import Mailer, \{ MailQueue \} from '#services\/mailer'$/m)
    assert.equal(fixed.controller, INJECTED.controller)
  }
})

test('--fix makes type-only imports type-only in inertia/** alone', () => {
  const source = [
    "import { useState } from 'react'",
    '',
    "import { User } from '~/types'",
    '',
    'export function useName(user: User) {',
    '  return useState(user.name)',
    '}',
    '',
  ].join('\n')
  const fixed = source.replace('import { User }', 'import type { User }')

  for (const [root, args] of [
    ['', '{ adonisjs: true }'],
    ['apps/web/', "{ adonisjs: { root: 'apps/web' } }"],
  ] as const) {
    const frontend = `${root}inertia/hooks/use_name.ts`
    const backend = `${root}app/hooks/use_name.ts`
    const elsewhere = 'packages/ui/inertia/use_name.ts'
    const { files } = lintFixture(
      { [frontend]: source, [backend]: source, [elsewhere]: source },
      args,
      ['--fix']
    )

    assert.equal(files[frontend], fixed)
    assert.equal(files[backend], source)
    assert.equal(files[elsewhere], source)
  }
})

test('type-only imports are still enforced without adonisjs', () => {
  const file = 'src/label.ts'
  const source =
    "import { User } from './user.ts'\n\nexport const label = (user: User) => user.name\n"
  const lint = (args: string) => lintFixture({ [file]: source }, args)

  assert.deepEqual(severities(lint('{ adonisjs: false }'), TYPE_IMPORTS, file), ['error'])
  assert.deepEqual(severities(lint('{ adonisjs: true }'), TYPE_IMPORTS, file), [])
})
