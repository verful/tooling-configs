import { eslintCompatPlugin } from '@oxlint/plugins'

import { formatInLibRule } from './rules/format_in_lib.ts'
import { noTestDatabaseResetRule } from './rules/no_test_database_reset.ts'
import { pagesComposeRule } from './rules/pages_compose.ts'
import { snakeCasePathRule } from './rules/snake_case_path.ts'
import { visitByRouteRule } from './rules/visit_by_route.ts'

/**
 * Conventions of the AdonisJS baseline that one file can prove on its own.
 * The `verful()` preset scopes each rule to its folder with `overrides`
 */
const baselinePlugin = eslintCompatPlugin({
  meta: { name: 'baseline' },
  rules: {
    'snake-case-path': snakeCasePathRule,
    'visit-by-route': visitByRouteRule,
    'pages-compose': pagesComposeRule,
    'format-in-lib': formatInLibRule,
    'no-test-database-reset': noTestDatabaseResetRule,
  },
})

export default baselinePlugin
