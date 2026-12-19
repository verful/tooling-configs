import { verful } from './src/oxc/fmt.ts'

export default verful({
  // The lint preset's perfectionist/sort-imports still orders this repo's
  // imports by line length; drop this line once the preset no longer loads it
  sortImports: false,
  ignorePatterns: ['src/oxc/anti-slop/**'],
})
