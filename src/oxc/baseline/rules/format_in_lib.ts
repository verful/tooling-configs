import { defineRule } from '@oxlint/plugins'

const LOCALE_METHODS = new Set(['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'])

/**
 * Dates and numbers are formatted in `inertia/lib/format.ts`. Elsewhere
 * `Intl` and `toLocaleString` pick up the browser's locale and time zone, so
 * the same value reads differently per screen, per user, and between the
 * server render and the client render
 */
export const formatInLibRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Require dates and numbers to be formatted by the format module' },
    messages: {
      adHoc:
        'Format dates and numbers with `~/lib/format`, not `{{name}}` in place: the module fixes the locale and time zone so the server render and the browser agree.',
    },
  },
  createOnce(context) {
    return {
      MemberExpression(node) {
        if (node.object.type === 'Identifier' && node.object.name === 'Intl') {
          context.report({ node, messageId: 'adHoc', data: { name: 'Intl' } })
          return
        }
        if (node.property.type === 'Identifier' && LOCALE_METHODS.has(node.property.name)) {
          context.report({ node, messageId: 'adHoc', data: { name: node.property.name } })
        }
      },
    }
  },
})
