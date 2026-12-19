import { verful } from './src/oxc/lint.ts'

export default verful(
  // This package documents each rule and option with a comment, and issue #4 requires a reason beside every rule turned off
  { noComments: false },
  { ignorePatterns: ['src/oxc/anti-slop/**'] }
)
