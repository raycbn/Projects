import { existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { spawnSync } from 'node:child_process'

const env = { ...process.env }
const programRoots = [
  env.ProgramFiles,
  env.ProgramW6432,
  env['ProgramFiles(x86)'],
  'C:\\Program Files',
].filter((value) => typeof value === 'string' && value.length > 0)

const jdkHomes = [
  env.JAVA_HOME,
  env.ANDROID_STUDIO_JBR,
  ...programRoots.map((root) => join(root, 'Android', 'Android Studio', 'jbr')),
  env.LOCALAPPDATA
    ? join(env.LOCALAPPDATA, 'Programs', 'Android Studio', 'jbr')
    : null,
].filter((value) => typeof value === 'string' && value.length > 0)

const findJava = () =>
  spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['java'], {
    encoding: 'utf8',
    env,
    stdio: 'ignore',
  }).status === 0

if (!findJava()) {
  const javaHome = jdkHomes.find((home) =>
    existsSync(join(home, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')),
  )
  if (javaHome) {
    env.JAVA_HOME = javaHome
    env.PATH = join(javaHome, 'bin') + delimiter + (env.PATH ?? '')
  }
}

if (!findJava()) {
  console.error(
    'Firestore Rules Emulator tests require Java. Install a JDK or Android Studio, or set JAVA_HOME.',
  )
  process.exit(1)
}

const firebaseCommand = process.platform === 'win32' ? 'firebase.cmd' : 'firebase'
const command = `${firebaseCommand} emulators:exec --only firestore --project demo-pedalmap-rules "vitest run --config vitest.firestore-rules.config.ts"`
const result = spawnSync(command, {
  env,
  stdio: 'inherit',
  shell: true,
})

if (result.error) {
  console.error('Unable to launch Firebase CLI:', result.error.message)
}
process.exit(result.status ?? 1)
