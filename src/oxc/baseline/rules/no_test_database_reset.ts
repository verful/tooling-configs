import { defineRule } from '@oxlint/plugins'

const RESET_METHODS = new Set([
  'truncate',
  'wrapInGlobalTransaction',
  'withGlobalTransaction',
  'beginGlobalTransaction',
])

/**
 * Database isolation is declared once, in tests/bootstrap.ts. A spec file
 * that adds its own reset is not harmless: a truncate in a test's cleanup
 * waits on a lock the bootstrap's open global transaction holds, and the
 * suite hangs on the next test that truncates
 */
export const noTestDatabaseResetRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Disallow database resets in spec files' },
    messages: {
      reset:
        'Do not reset the database in a spec file: tests/bootstrap.ts isolates every test. Tag the test `@committed` when it needs committed rows.',
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const callee = node.callee
        if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') {
          return
        }

        const name = callee.property.name
        const isTestUtilsDb =
          name === 'db' && callee.object.type === 'Identifier' && callee.object.name === 'testUtils'

        if (isTestUtilsDb || RESET_METHODS.has(name)) {
          context.report({ node, messageId: 'reset' })
        }
      },
    }
  },
})
