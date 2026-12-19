import { RuleTester } from 'oxlint/plugins-dev'

import { formatInLibRule } from './format_in_lib.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })

tester.run('baseline/format-in-lib', formatInLibRule, {
  valid: [
    "import { formatDate } from '~/lib/format'\nformatDate(post.createdAt)",
    'String(count)',
    'value.toString()',
  ],
  invalid: [
    {
      code: "new Intl.NumberFormat('en').format(price)",
      errors: [{ messageId: 'adHoc', data: { name: 'Intl' } }],
    },
    {
      code: 'date.toLocaleDateString()',
      errors: [{ messageId: 'adHoc', data: { name: 'toLocaleDateString' } }],
    },
    {
      code: 'price.toLocaleString()',
      errors: [{ messageId: 'adHoc', data: { name: 'toLocaleString' } }],
    },
    {
      code: 'date.toLocaleTimeString()',
      errors: [{ messageId: 'adHoc', data: { name: 'toLocaleTimeString' } }],
    },
  ],
})
