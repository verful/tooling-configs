import type { ESTree } from '@oxlint/plugins'

/**
 * The name a call is made by: `visit` for `visit(...)` and for
 * `browser.visit(...)`. `undefined` for computed or anonymous callees
 */
export function calleeName(callee: ESTree.Node | undefined) {
  if (callee?.type === 'Identifier') {
    return callee.name
  }
  if (callee?.type === 'MemberExpression' && callee.property.type === 'Identifier') {
    return callee.property.name
  }
  return undefined
}
