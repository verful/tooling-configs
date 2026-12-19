import { defineRule } from '@oxlint/plugins'

import { calleeName } from './callee_name.ts'

const FUNCTIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression'])
const HOOK = /^use[A-Z0-9]/

/**
 * A page composes; it holds no logic. The file types its props, picks a
 * layout and arranges components from `inertia/features/<feature>/`. State,
 * effects, handlers and helper components live in the feature, where a
 * second screen can find them. Length is not the measure: a page that lays
 * out ten feature components is fine
 */
export const pagesComposeRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: { description: 'Require Inertia pages to only compose feature components' },
    messages: {
      hook: '`{{name}}()` in a page. Pages hold no state or effects: move it, with the markup that needs it, into a component or hook under `inertia/features/<feature>/`.',
      declaration:
        '`{{name}}` is declared in a page. A page declares only its default export: move helpers and components into `inertia/features/<feature>/`.',
    },
  },
  createOnce(context) {
    return {
      Program(node) {
        let page: string | undefined
        for (const statement of node.body) {
          if (
            statement.type === 'ExportDefaultDeclaration' &&
            statement.declaration.type === 'Identifier'
          ) {
            page = statement.declaration.name
          }
        }

        for (const statement of node.body) {
          const declared =
            statement.type === 'ExportNamedDeclaration' && statement.declaration
              ? statement.declaration
              : statement

          if (declared.type === 'FunctionDeclaration' || declared.type === 'ClassDeclaration') {
            const name = declared.id?.name ?? 'anonymous'
            if (name !== page) {
              context.report({ node: declared, messageId: 'declaration', data: { name } })
            }
          }

          if (declared.type === 'VariableDeclaration') {
            for (const variable of declared.declarations) {
              const name = variable.id.type === 'Identifier' ? variable.id.name : 'a value'
              // `const Page = memo(function () { … })` counts as a function too
              const init =
                variable.init?.type === 'CallExpression'
                  ? variable.init.arguments[0]
                  : variable.init
              if (init && FUNCTIONS.has(init.type) && name !== page) {
                context.report({ node: variable, messageId: 'declaration', data: { name } })
              }
            }
          }
        }
      },
      CallExpression(node) {
        const name = calleeName(node.callee)
        if (name !== undefined && HOOK.test(name)) {
          context.report({ node, messageId: 'hook', data: { name } })
        }
      },
    }
  },
})
