import { defineRule } from '@oxlint/plugins'

import { calleeName } from './callee_name.ts'

/** The helpers that build a URL from a route name: Japa's `route()` and AdonisJS's `urlFor()` */
const ROUTE_BUILDERS = new Set(['route', 'urlFor'])

/**
 * Browser tests navigate by route name (`visit(route('posts.index'))`, or
 * `visit(urlFor('posts.index'))`), so they follow route changes. Any
 * `visit()` whose argument is not such a call (a string, a template, or a
 * variable holding either) and any `page.goto()` is reported. Use
 * `page.reload()` to reload
 */
export const visitByRouteRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Require browser tests to navigate by route name' },
    messages: {
      rawVisit:
        "Navigate by route name: `visit(route('<name>', params))` or `visit(urlFor('<name>', params))`. A hand-written URL breaks silently when the route changes.",
      goto: "Do not call `goto()`. Navigate with `visit(route('<name>', params))`, or `page.reload()` to reload.",
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const name = calleeName(node.callee)

        if (name === 'goto' && node.callee.type === 'MemberExpression') {
          context.report({ node, messageId: 'goto' })
          return
        }
        if (name !== 'visit') {
          return
        }

        const [target] = node.arguments
        const builder = target?.type === 'CallExpression' ? calleeName(target.callee) : undefined
        if (builder === undefined || !ROUTE_BUILDERS.has(builder)) {
          context.report({ node, messageId: 'rawVisit' })
        }
      },
    }
  },
})
