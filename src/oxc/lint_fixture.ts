import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The preset under test: `src/oxc/lint.ts` by default, or the built
 * `dist/lint.mjs` with `VERFUL_LINT_MODULE=dist/lint.mjs pnpm test`
 */
const LINT_MODULE = process.env['VERFUL_LINT_MODULE']
  ? join(fileURLToPath(new URL('../..', import.meta.url)), process.env['VERFUL_LINT_MODULE'])
  : fileURLToPath(new URL('lint.ts', import.meta.url))

const OXLINT = fileURLToPath(new URL('../../node_modules/oxlint/bin/oxlint', import.meta.url))

/** Fixtures live outside the repository, so oxlint cannot find the type-aware linter by itself */
const TSGOLINT = fileURLToPath(new URL('../../node_modules/.bin/tsgolint', import.meta.url))

export interface Finding {
  rule: string
  severity: string
  file: string
  message: string
}

export interface LintResult {
  status: number | null
  findings: Finding[]
  output: string
  /** The content of each fixture file after the run, which `--fix` may have changed */
  files: Record<string, string>
}

interface OxlintDiagnostic {
  code?: string
  message: string
  severity: string
  filename: string
}

/** `eslint(no-debugger)` and `anti-slop(no-unknown-parameters)` become `eslint/no-debugger` and `anti-slop/no-unknown-parameters` */
function ruleOf(diagnostic: OxlintDiagnostic) {
  const match = /^(.+)\((.+)\)$/.exec(diagnostic.code ?? '')
  return match ? `${match[1]}/${match[2]}` : (diagnostic.code ?? '')
}

/**
 * Write a fixture project to a temporary folder and lint it with the real
 * oxlint CLI. `args` is the source of the arguments passed to `verful()`,
 * which may use the module's other exports as `preset.restrict(...)`
 */
export function lintFixture(
  files: Record<string, string>,
  args = '',
  cliArgs: string[] = []
): LintResult {
  const root = mkdtempSync(join(tmpdir(), 'verful-lint-'))
  try {
    const project = {
      'package.json': '{ "name": "fixture", "private": true, "type": "module" }',
      ...files,
      'oxlint.config.ts': `import * as preset from ${JSON.stringify(relative(root, LINT_MODULE))}\n\nexport default preset.verful(${args})\n`,
    }
    for (const [path, content] of Object.entries(project)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), content)
    }

    const run = spawnSync(process.execPath, [OXLINT, '--format', 'json', ...cliArgs], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, OXLINT_TSGOLINT_PATH: TSGOLINT },
    })
    const output = `${run.stdout}\n${run.stderr}`
    const start = run.stdout.indexOf('{')
    if (start === -1) {
      throw new Error(`oxlint printed no report:\n${output}`)
    }

    // SAFETY: `--format json` prints one report object whose `diagnostics` have this shape
    const report = JSON.parse(run.stdout.slice(start)) as { diagnostics: OxlintDiagnostic[] }
    const findings = report.diagnostics.map((diagnostic) => ({
      rule: ruleOf(diagnostic),
      severity: diagnostic.severity,
      file: diagnostic.filename,
      message: diagnostic.message,
    }))
    const after = Object.fromEntries(
      Object.keys(files).map((path) => [path, readFileSync(join(root, path), 'utf8')])
    )
    return { status: run.status, findings, output, files: after }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

/** The findings of one rule in one file, as `severity` strings */
export function severities(result: LintResult, rule: string, file: string) {
  return result.findings
    .filter((finding) => finding.rule === rule && finding.file === file)
    .map((finding) => finding.severity)
}

/** The rules reported in one file */
export function rulesIn(result: LintResult, file: string) {
  return [...new Set(result.findings.filter((f) => f.file === file).map((f) => f.rule))].toSorted()
}
