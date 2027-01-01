import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

const backend = 'http://127.0.0.1:' + (process.env.PORT || '8787')
const proxy = { '/ws': { target: backend, ws: true }, '/health': backend, '/local-speech': { target:backend, changeOrigin:false } }
const headers = {
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; connect-src 'self' ws://127.0.0.1:* ws://localhost:*; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
}
const common = { host: '127.0.0.1', port: Number(process.env.WEB_PORT || 5173), strictPort: true, proxy, headers }

export default defineConfig({
  plugins: [{
    name: 'mirai-public-modules',
    generateBundle() {
      this.emitFile({type:'asset',fileName:'fusion-pixel-license.txt',source:readFileSync(resolve('web/src/fonts/LICENSE'))})
    },
    moduleParsed(info) {
      const id = info.id.replaceAll('\\','/')
      const base = resolve('.').replaceAll('\\','/') + '/'
      if (id.startsWith(base) && /^(ai|content|server|local-nexus|tests|docs|scripts|research|cloudflare|worker)\//i.test(id.slice(base.length))) {
        this.error('Private module cannot be bundled for players: ' + info.id)
      }
    }
  }],
  root: resolve('web'),
  esbuild: { jsx: 'automatic' },
  optimizeDeps: { include: ['react', 'react-dom/client', 'react/jsx-dev-runtime'] },
  server: {
    ...common,
    fs: { allow: ['web','shared','node_modules'].map(dir => resolve(dir)) },
  },
  preview: common,
  build: { outDir: resolve('dist'), emptyOutDir: true }
})
