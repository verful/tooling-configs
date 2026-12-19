import { RuleTester } from 'oxlint/plugins-dev'

import { snakeCasePathRule } from './snake_case_path.ts'

const cwd = '/project'
const tester = new RuleTester({ cwd })
const code = 'export {}'

tester.run('baseline/snake-case-path', snakeCasePathRule, {
  valid: [
    { code, filename: `${cwd}/app/controllers/users_controller.ts` },
    { code, filename: `${cwd}/vite.config.ts` },
    { code, filename: `${cwd}/tests/unit/format.spec.ts` },
    { code, filename: `${cwd}/.github/scripts/check.ts` },
    { code, filename: `${cwd}/inertia/pages/home/index.tsx` },
    { code, filename: '/elsewhere/SomeFile.ts' },
  ],
  invalid: [
    {
      code,
      filename: `${cwd}/app/controllers/UsersController.ts`,
      errors: [
        {
          messageId: 'notSnakeCase',
          data: {
            part: 'UsersController',
            path: 'app/controllers/UsersController.ts',
            suggestion: 'users_controller',
          },
        },
      ],
    },
    {
      code,
      filename: `${cwd}/inertia/components/ui/data-table/row.tsx`,
      errors: [{ messageId: 'notSnakeCase' }],
    },
    {
      code,
      filename: `${cwd}/src/Domain/user.ts`,
      errors: [{ messageId: 'notSnakeCase' }],
    },
  ],
})
