import { defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { latestNotedVersion, parseChangelog } from './src/changelog.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

function git(args: string) {
  try {
    return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return ''
  }
}

function commit() {
  if (process.env.COMMIT) return process.env.COMMIT.slice(0, 7)
  const sha = git('rev-parse --short=7 HEAD')
  if (!sha) return 'dev'
  return git('status --porcelain') ? `${sha}-dirty` : sha
}

function isRelease() {
  if (process.env.COMMIT) return false
  if (git('status --porcelain')) return false
  return git('tag --points-at HEAD').split('\n').includes(`v${pkg.version}`)
}

const release = isRelease()
const changelogFile = fileURLToPath(new URL('./CHANGELOG.md', import.meta.url))

function changelog(): Plugin {
  const id = 'virtual:changelog'
  const resolved = '\0' + id
  return {
    name: 'changelog',
    resolveId: (source) => (source === id ? resolved : undefined),
    load(source) {
      if (source !== resolved) return
      this.addWatchFile(changelogFile)
      const releases = parseChangelog(readFileSync(changelogFile, 'utf8')).filter((r) => !release || r.version !== 'Unreleased')
      return `export default ${JSON.stringify(releases)}`
    },
  }
}

export default defineConfig({
  plugins: [svelte(), changelog()],
  server: { port: 5173 },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __COMMIT__: JSON.stringify(commit()),
    __RELEASE__: JSON.stringify(release),
    __LATEST_NOTES__: JSON.stringify(latestNotedVersion(parseChangelog(readFileSync(changelogFile, 'utf8')))),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
})
