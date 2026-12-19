import { RuleTester } from 'oxlint/plugins-dev'

import { noTestDatabaseResetRule } from './no_test_database_reset.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'reset' }

tester.run('baseline/no-test-database-reset', noTestDatabaseResetRule, {
  valid: [
    'await UserFactory.create()',
    "await db.from('users').count('* as total')",
    'truncate(text, 10)',
    'testUtils.httpServer()',
  ],
  invalid: [
    { code: 'group.each.setup(() => testUtils.db().truncate())', errors: [error, error] },
    { code: 'await testUtils.db().wrapInGlobalTransaction()', errors: [error, error] },
    { code: "await db.connection().truncate('users')", errors: [error] },
    { code: 'await db.beginGlobalTransaction()', errors: [error] },
    { code: 'group.each.setup(() => db.withGlobalTransaction())', errors: [error] },
  ],
})
