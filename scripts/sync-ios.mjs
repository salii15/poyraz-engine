import { fileURLToPath as decodePath } from 'node:url'
import { spawnSync } from 'node:child_process'

// SwiftPM sync creates a relative symlink and belongs on the macOS build host.
const action = process.platform === 'darwin' ? 'sync' : 'copy'
const cli = new URL('../apps/client/node_modules/@capacitor/cli/bin/capacitor', import.meta.url)
const result = spawnSync(process.execPath, [decodePath(cli), action, 'ios'], {
  cwd: new URL('../apps/client/', import.meta.url),
  stdio: 'inherit',
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
