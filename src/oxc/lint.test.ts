import assert from 'node:assert/strict'
import { test } from 'node:test'

import { verful } from './lint.ts'
import { lintFixture, rulesIn, severities } from './lint_fixture.ts'

const FILE = 'src/checks.ts'

/** One rule of each category the preset raises to `error`, none of them set by name */
const CATEGORY_PROBES = [
  'for (let i = 0; i < 10; i--) {}',
  "export const joined = 'a' + 'b'",
  'export const flat = [1].map((x) => [x]).flat()',
].join('\n')

const UNUSED_DIRECTIVE = '// oxlint-disable-next-line no-debugger\nexport const fine = 1\n'

function unusedDirectives(result: ReturnType<typeof lintFixture>) {
  return result.findings.filter((finding) => finding.message.startsWith('Unused oxlint-disable'))
}

test('correctness, suspicious and perf rules are errors', () => {
  const result = lintFixture({ [FILE]: CATEGORY_PROBES })

  assert.equal(result.status, 1, result.output)
  assert.deepEqual(severities(result, 'eslint/for-direction', FILE), ['error'])
  assert.deepEqual(severities(result, 'eslint/no-useless-concat', FILE), ['error'])
  assert.deepEqual(severities(result, 'unicorn/prefer-array-flat-map', FILE), ['error'])
})

test('an unused disable directive is an error and fails the run', () => {
  const result = lintFixture({ [FILE]: UNUSED_DIRECTIVE })

  assert.equal(result.status, 1, result.output)
  assert.deepEqual(
    unusedDirectives(result).map((finding) => [finding.file, finding.severity]),
    [[FILE, 'error']]
  )
})

test('a used disable directive with a reason passes', () => {
  const result = lintFixture({
    [FILE]: '// oxlint-disable-next-line no-debugger -- paused on purpose\ndebugger\n',
  })

  assert.equal(result.status, 0, result.output)
})

test('the second argument lowers a category, turns a rule off and keeps disables', () => {
  const result = lintFixture(
    { [FILE]: `${CATEGORY_PROBES}\n${UNUSED_DIRECTIVE}` },
    `{}, {
      categories: { perf: 'warn' },
      rules: { 'for-direction': 'off' },
      options: { reportUnusedDisableDirectives: 'off' },
    }`
  )

  assert.deepEqual(severities(result, 'unicorn/prefer-array-flat-map', FILE), ['warning'])
  assert.deepEqual(severities(result, 'eslint/for-direction', FILE), [])
  assert.deepEqual(severities(result, 'eslint/no-useless-concat', FILE), ['error'])
  assert.deepEqual(unusedDirectives(result), [])
})

function antiSlopRules(config: ReturnType<typeof verful>) {
  return (config.extends ?? [])
    .flatMap((preset) => Object.keys(preset.rules ?? {}))
    .filter((rule) => rule.startsWith('anti-slop/'))
    .toSorted()
}

test('the eleven type-escape rules are on by default', () => {
  const options = { adonisjs: false, react: false, typeAware: false }
  assert.deepEqual(antiSlopRules(verful(options)), [
    'anti-slop/no-chained-type-assertions',
    'anti-slop/no-known-value-widening',
    'anti-slop/no-object-parameters',
    'anti-slop/no-reflect-apply',
    'anti-slop/no-reflect-get',
    'anti-slop/no-unknown-parameters',
    'anti-slop/no-unknown-returns',
    'anti-slop/no-unknown-type-aliases',
    'anti-slop/no-unsafe-dictionary-type',
    'anti-slop/no-widen-then-assert',
    'anti-slop/require-safety-comment-for-type-assertion',
  ])
  assert.equal(antiSlopRules(verful({ ...options, antiSlop: true })).length, 18)
  assert.deepEqual(antiSlopRules(verful({ ...options, antiSlop: false })), [])

  const escapes = [
    'export function read(input: unknown) { return Reflect.get(Object(input), "id") }',
    'export const id = 1 as unknown as string',
  ].join('\n')
  const result = lintFixture({ [FILE]: escapes })
  for (const rule of [
    'anti-slop/no-unknown-parameters',
    'anti-slop/no-reflect-get',
    'anti-slop/no-chained-type-assertions',
  ]) {
    assert.ok(rulesIn(result, FILE).includes(rule), `${rule} in ${result.output}`)
  }

  const off = lintFixture({ [FILE]: escapes }, '{ antiSlop: false }')
  assert.deepEqual(
    rulesIn(off, FILE).filter((rule) => rule.startsWith('anti-slop/')),
    []
  )
})

test('landmines/no-comments reports prose and keeps WARNING and SAFETY lines', () => {
  const files = {
    'src/prose.ts': '// Explains the next line in prose\nexport const explained = 1\n',
    'src/kept.ts': [
      '// WARNING: the vendor API rounds to whole cents',
      'export const cents = 1',
      'export function parse(input: string) {',
      '  // SAFETY: the caller checked that input is a number',
      '  return Number(input) as 1',
      '}',
      '',
    ].join('\n'),
  }

  const result = lintFixture(files)
  assert.deepEqual(severities(result, 'landmines/no-comments', 'src/prose.ts'), ['error'])
  assert.deepEqual(rulesIn(result, 'src/kept.ts'), [])

  const off = lintFixture(files, '{ noComments: false }')
  assert.deepEqual(rulesIn(off, 'src/prose.ts'), [])
})

test('adonisjs: false turns the AdonisJS rules off', () => {
  const files = {
    'package.json':
      '{ "name": "fixture", "type": "module", "dependencies": { "@adonisjs/core": "^7.0.0" } }',
    'app/controllers/users_controller.ts':
      "import db from '@adonisjs/lucid/services/db'\n\nexport const query = db\n",
  }
  const controller = 'app/controllers/users_controller.ts'

  assert.deepEqual(rulesIn(lintFixture(files), controller), ['eslint/no-restricted-imports'])
  assert.deepEqual(rulesIn(lintFixture(files, '{ adonisjs: false }'), controller), [])
})

test('copying a record inside map is allowed', () => {
  const result = lintFixture({
    [FILE]:
      'export const reset = (rows: { count: number }[]) => rows.map((row) => ({ ...row, count: 0 }))\n',
  })

  assert.deepEqual(severities(result, 'oxc/no-map-spread', FILE), [])
})

test('type-aware linting leaves missing returns to noImplicitReturns', () => {
  const config = verful({ adonisjs: false, react: false, typeAware: true })
  const entries = (config.extends ?? []).flatMap(
    (preset) => preset.rules?.['typescript/consistent-return'] ?? []
  )

  assert.deepEqual(entries, ['off'])
})
