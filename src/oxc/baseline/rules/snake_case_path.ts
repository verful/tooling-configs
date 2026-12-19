import { defineRule } from '@oxlint/plugins'
import { relative, sep } from 'node:path'

const SNAKE_CASE = /^[a-z0-9]+(?:_[a-z0-9]+)*$/

/**
 * Every file and folder is snake_case, as the `node ace make:*` commands
 * write them. Each dot-separated part counts (`vite.config.ts`,
 * `format.spec.ts`), so tool config files pass as they are. The path is
 * read relative to the folder oxlint runs in
 */
export const snakeCasePathRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: { description: 'Require snake_case file and folder names' },
    messages: {
      notSnakeCase: '`{{part}}` in `{{path}}` is not snake_case. Rename it (`{{suggestion}}`).',
    },
  },
  createOnce(context) {
    return {
      Program(node) {
        const path = relative(context.cwd, context.filename)
        if (path.startsWith('..')) {
          return
        }

        // The leading dot of a dotfile (`.github`) leaves an empty part
        const part = path
          .split(sep)
          .flatMap((segment) => segment.split('.'))
          .find((candidate) => candidate !== '' && !SNAKE_CASE.test(candidate))
        if (part === undefined) {
          return
        }

        const suggestion = part
          .replaceAll(/([a-z0-9])([A-Z])/g, '$1_$2')
          .replaceAll(/[^A-Za-z0-9]+/g, '_')
          .toLowerCase()
        context.report({ node, messageId: 'notSnakeCase', data: { part, path, suggestion } })
      },
    }
  },
})
