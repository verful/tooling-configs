import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

/** A rule entry that turns a rule off: `'rule': 'off'` or `rule: 'off'` */
const RULE_OFF = /^\s*('[^']+'|[\w-]+):\s*'off',?\s*$/

test('every rule the preset turns off has a reason on the line above', () => {
  const lines = readFileSync(new URL('lint.ts', import.meta.url), 'utf8').split('\n')
  const offRules = lines.flatMap((line, index) => (RULE_OFF.test(line) ? [index] : []))

  assert.ok(offRules.length > 0, 'found no rule set to off; has the file moved?')
  for (const index of offRules) {
    const above = lines[index - 1]?.trim() ?? ''
    assert.ok(
      above.startsWith('//') && above.length > 3,
      `line ${index + 1} turns a rule off with no reason above it: ${lines[index]?.trim()}`
    )
  }
})

test('rules are turned off one per line, so each has its own reason', () => {
  const source = readFileSync(new URL('lint.ts', import.meta.url), 'utf8')
  const inline = source.split('\n').filter((line) => /'off'/.test(line) && !RULE_OFF.test(line))

  assert.deepEqual(inline, [])
})
