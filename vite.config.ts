import { createServer, defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { latestNotedVersion, parseChangelog } from './src/changelog.ts'
import { helpFiles, llmsFullTxt, llmsTxt, robotsTxt, sitemapXml, type ImageSize } from './src/help/page.ts'
import type { HelpTopic } from './src/help/topics.ts'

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

async function loadHelpTopics(): Promise<HelpTopic[]> {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const topics = await server.ssrLoadModule('/src/help/topics.ts')
    return topics.HELP_TOPICS
  } finally {
    await server.close()
  }
}

const publicDir = fileURLToPath(new URL('./public', import.meta.url))

const pngSize: ImageSize = (src) => {
  if (!src.endsWith('.png')) return undefined
  try {
    const header = readFileSync(publicDir + src).subarray(16, 24)
    return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) }
  } catch {
    return undefined
  }
}

const TYPES: Record<string, string> = { html: 'text/html', txt: 'text/plain', xml: 'application/xml' }

function crawlerFiles(topics: HelpTopic[]): Record<string, string> {
  return {
    ...helpFiles(topics, pngSize),
    'llms.txt': llmsTxt(topics),
    'llms-full.txt': llmsFullTxt(topics),
    'robots.txt': robotsTxt(),
    'sitemap.xml': sitemapXml(topics),
  }
}

function staticHelp(): Plugin {
  return {
    name: 'static-help',
    async generateBundle() {
      for (const [fileName, source] of Object.entries(crawlerFiles(await loadHelpTopics()))) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url?.split(/[?#]/)[0] ?? '').slice(1)
        const isHelpPage = path === 'help' || (path.startsWith('help/') && !path.startsWith('help/img/'))
        if (!isHelpPage && !['llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml'].includes(path)) return next()
        const name = isHelpPage ? `${path.replace(/\/?$/, '/')}index.html` : path
        const topics = await server.ssrLoadModule('/src/help/topics.ts')
        const body = crawlerFiles(topics.HELP_TOPICS)[name]
        if (body === undefined) return next()
        res.setHeader('Content-Type', `${TYPES[name.split('.').pop()!]}; charset=utf-8`)
        res.end(body)
      })
    },
  }
}

export default defineConfig({
  plugins: [svelte(), changelog(), staticHelp()],
  server: { port: 5173 },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __COMMIT__: JSON.stringify(commit()),
    __RELEASE__: JSON.stringify(release),
    __LATEST_NOTES__: JSON.stringify(latestNotedVersion(parseChangelog(readFileSync(changelogFile, 'utf8')))),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
})
