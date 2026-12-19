import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import config from './index.ts'

const require = createRequire(import.meta.url)
const source = fileURLToPath(new URL('index.ts', import.meta.url))
const cli = join(require.resolve('@commitlint/cli/package.json'), '..', 'cli.js')

test('extends config-conventional by absolute path', () => {
  const [preset = ''] = config.extends

  assert.equal(config.extends.length, 1)
  assert.ok(isAbsolute(preset), preset)
  assert.match(preset, /[/\\]@commitlint[/\\]config-conventional[/\\]/)
})

/**
 * Runs the commitlint CLI from a project with no `node_modules`, as an app
 * sees this package: config-conventional does not resolve from the project
 */
for (const file of ['commitlint.config.mjs', 'commitlint.config.ts']) {
  test(`commitlint lints with ${file} that re-exports the shared config`, () => {
    const root = mkdtempSync(join(tmpdir(), 'verful-commitlint-'))
    const lint = (message: string) =>
      spawnSync(process.execPath, [cli], { cwd: root, input: `${message}\n`, encoding: 'utf8' })

    try {
      writeFileSync(join(root, 'package.json'), JSON.stringify({ type: 'module' }))
      writeFileSync(join(root, file), `export { default } from ${JSON.stringify(source)}\n`)

      const passing = lint('feat: add thing')
      assert.equal(passing.status, 0, `${passing.stdout}\n${passing.stderr}`)

      const failing = lint('added thing')
      assert.equal(failing.status, 1, `${failing.stdout}\n${failing.stderr}`)
      assert.match(failing.stdout, /\[type-empty\]/)

      // The default angular parser rejects `!`; the conventionalcommits one accepts it
      const breaking = lint('feat!: drop thing')
      assert.equal(breaking.status, 0, `${breaking.stdout}\n${breaking.stderr}`)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
