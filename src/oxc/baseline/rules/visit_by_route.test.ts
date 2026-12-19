import { RuleTester } from 'oxlint/plugins-dev'

import { visitByRouteRule } from './visit_by_route.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

tester.run('baseline/visit-by-route', visitByRouteRule, {
  valid: [
    "await visit(route('posts.index'))",
    "await browser.visit(urlFor('posts.show', { id: 1 }))",
    "await visit(router.route('posts.index'))",
    'await page.reload()',
    'goto()',
  ],
  invalid: [
    { code: "await visit('/posts')", errors: [{ messageId: 'rawVisit' }] },
    { code: 'await visit(`/posts/${id}`)', errors: [{ messageId: 'rawVisit' }] },
    { code: 'await browser.visit(url)', errors: [{ messageId: 'rawVisit' }] },
    { code: "await visit(build('posts.index'))", errors: [{ messageId: 'rawVisit' }] },
    { code: 'await visit()', errors: [{ messageId: 'rawVisit' }] },
    { code: "await page.goto('/posts')", errors: [{ messageId: 'goto' }] },
  ],
})
