import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  verful,
  DEFAULT_SORT_IMPORTS,
  FMT_IGNORE_PATTERNS,
  DEFAULT_SORT_TAILWINDCSS,
} from './fmt.ts'

function inProject(dependencies: Record<string, string>, run: () => void) {
  const root = mkdtempSync(join(tmpdir(), 'verful-fmt-'))
  const cwd = process.cwd()

  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies }))
    process.chdir(root)
    run()
  } finally {
    process.chdir(cwd)
    rmSync(root, { recursive: true, force: true })
  }
}

test('sortImports defaults to the shared groups', () => {
  assert.deepEqual(verful().sortImports, DEFAULT_SORT_IMPORTS)
  assert.deepEqual(verful({ sortImports: true }).sortImports, DEFAULT_SORT_IMPORTS)
})

test('sortImports merges user keys over the default', () => {
  const config = verful({ sortImports: { internalPattern: ['@/', '~/', '@generated/', '#'] } })

  assert.deepEqual(config.sortImports, {
    ...DEFAULT_SORT_IMPORTS,
    internalPattern: ['@/', '~/', '@generated/', '#'],
  })
})

test('sortImports: false turns import sorting off', () => {
  assert.equal(verful({ sortImports: false }).sortImports, false)
})

test('sortImports rejects regular expressions in internalPattern', () => {
  assert.throws(
    () => verful({ sortImports: { internalPattern: ['^@/.*'] } }),
    /takes import prefixes such as '@\/', not regular expressions: '\^@\/\.\*'/
  )
})

test('sortTailwindcss is off without tailwindcss and no option', () => {
  inProject({}, () => {
    assert.equal(verful().sortTailwindcss, false)
  })
})

test('sortTailwindcss is on with the default functions when tailwindcss is a dependency', () => {
  inProject({ tailwindcss: '^4.0.0' }, () => {
    assert.deepEqual(verful().sortTailwindcss, DEFAULT_SORT_TAILWINDCSS)
    assert.deepEqual(verful({ sortTailwindcss: true }).sortTailwindcss, DEFAULT_SORT_TAILWINDCSS)
  })
})

test('sortTailwindcss: an object turns sorting on and merges over the default', () => {
  inProject({}, () => {
    assert.deepEqual(
      verful({ sortTailwindcss: { stylesheet: './packages/ui/src/styles.css' } }).sortTailwindcss,
      {
        functions: ['cn', 'cva'],
        stylesheet: './packages/ui/src/styles.css',
      }
    )
    assert.deepEqual(verful({ sortTailwindcss: { functions: ['clsx'] } }).sortTailwindcss, {
      functions: ['clsx'],
    })
  })
})

test('sortTailwindcss: false wins over a tailwindcss dependency', () => {
  inProject({ tailwindcss: '^4.0.0' }, () => {
    assert.equal(verful({ sortTailwindcss: false }).sortTailwindcss, false)
  })
})

test('sortPackageJson defaults to true and can be turned off', () => {
  assert.equal(verful().sortPackageJson, true)
  assert.equal(verful({ sortPackageJson: false }).sortPackageJson, false)
})

test('ignorePatterns adds user patterns to the preset ones', () => {
  const ignorePatterns = verful({ ignorePatterns: ['docs/specs/**'] }).ignorePatterns ?? []

  assert.deepEqual(ignorePatterns.slice(-FMT_IGNORE_PATTERNS.length - 1), [
    ...FMT_IGNORE_PATTERNS,
    'docs/specs/**',
  ])
  assert.ok(ignorePatterns.includes('**/node_modules/**'))
})

test('other options override the style defaults', () => {
  const config = verful({ printWidth: 120, semi: true })

  assert.equal(config.printWidth, 120)
  assert.equal(config.semi, true)
  assert.equal(config.singleQuote, true)
})

test('the oxfmt CLI sorts imports and Tailwind classes and skips generated files', () => {
  const require = createRequire(import.meta.url)
  const oxfmt = join(require.resolve('oxfmt/package.json'), '..', 'bin', 'oxfmt')
  const preset = fileURLToPath(new URL('fmt.ts', import.meta.url))
  const root = mkdtempSync(join(tmpdir(), 'verful-fmt-cli-'))

  const write = (path: string, content: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  const read = (path: string) => readFileSync(join(root, path), 'utf8')

  const unformatted = 'export const  x = {a:1}\n'
  const generated = [
    '.flow/state.ts',
    'apps/web/.flow/state.ts',
    '.agents/skills/flow/run.ts',
    '.claude/skills/flow/run.ts',
    'database/schema.ts',
    'apps/web/database/schema.ts',
  ]

  try {
    write('package.json', JSON.stringify({ devDependencies: { tailwindcss: '^4.0.0' } }))
    write(
      'oxfmt.config.ts',
      `import { verful } from ${JSON.stringify(preset)}\n\nexport default verful()\n`
    )
    write(
      'app.ts',
      [
        "import { r } from './r'",
        "import { m } from '#models/m'",
        "import { b } from '~/lib/b'",
        "import { z } from 'zod'",
        "import { a } from '@/components/a'",
        "import fs from 'node:fs'",
        "import './setup'",
        '',
        'export default [r, m, b, z, a, fs]',
        '',
      ].join('\n')
    )
    write('button.tsx', "export const button = cn('p-4 flex text-red-500 m-2')\n")

    for (const path of generated) {
      write(path, unformatted)
    }

    const result = spawnSync(process.execPath, [oxfmt, '--write', '.'], {
      cwd: root,
      encoding: 'utf8',
    })
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)

    assert.equal(
      read('app.ts'),
      [
        "import './setup'",
        '',
        "import fs from 'node:fs'",
        "import { z } from 'zod'",
        '',
        "import { m } from '#models/m'",
        "import { r } from './r'",
        "import { a } from '@/components/a'",
        "import { b } from '~/lib/b'",
        '',
        'export default [r, m, b, z, a, fs]',
        '',
      ].join('\n')
    )
    assert.equal(read('button.tsx'), "export const button = cn('m-2 flex p-4 text-red-500')\n")

    for (const path of generated) {
      assert.equal(read(path), unformatted, path)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
