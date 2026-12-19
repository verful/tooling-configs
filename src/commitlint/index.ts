import type { UserConfig } from '@commitlint/types'
import { fileURLToPath } from 'node:url'

/**
 * `@commitlint/config-conventional` as it ships. commitlint resolves `extends`
 * from the app, where pnpm does not hoist this package's dependencies, so the
 * preset is passed as an absolute path. commitlint then resolves the preset's
 * parser preset from the preset's own folder.
 */
const config = {
  extends: [fileURLToPath(import.meta.resolve('@commitlint/config-conventional'))],
} satisfies UserConfig

export default config
