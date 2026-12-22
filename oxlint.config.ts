import { verful } from './src/oxc/lint.ts'

export default verful(
  // This package documents each rule and option with a comment, and issue #4 requires a reason beside every rule turned off
  // `oxlint-tsgolint` is installed for the type-aware fixtures; here it would report every top-level `test()` call
  { noComments: false, typeAware: false },
  { ignorePatterns: ['src/oxc/anti-slop/**'] }
)
