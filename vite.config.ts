import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { Readable } from 'node:stream'

/**
 * Dev-only relay for remote GIF/video links.
 *
 * Browsers block most cross-origin media downloads. In development we stream
 * the remote file through Vite so "paste a link" can be tested locally. This
 * never writes anything to disk. In production you can deploy the tiny
 * Cloudflare Worker in `worker/cors-relay.js` and set VITE_MEDIA_PROXY.
 */
function devMediaRelay(): Plugin {
  return {
    name: 'peel-dev-media-relay',
    configureServer(server) {
      server.middlewares.use('/api/media', async (req, res) => {
        const target = new URL(req.url ?? '', 'http://localhost').searchParams.get('url')
        let parsed: URL
        try {
          parsed = new URL(target ?? '')
        } catch {
          res.statusCode = 400
          res.end('Invalid url')
          return
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          res.statusCode = 400
          res.end('Only http(s) urls are allowed')
          return
        }

        try {
          const upstream = await fetch(parsed, {
            redirect: 'follow',
            headers: {
              'user-agent': 'Mozilla/5.0 (compatible; PeelStickerStudio/1.0)',
              accept: 'image/*,video/*,*/*',
            },
            signal: AbortSignal.timeout(60_000),
          })

          res.statusCode = upstream.status
          res.setHeader('content-type', upstream.headers.get('content-type') ?? 'application/octet-stream')
          res.setHeader('cache-control', 'no-store')
          res.setHeader('x-content-type-options', 'nosniff')
          if (!upstream.body) {
            res.end()
            return
          }
          Readable.fromWeb(upstream.body as never).pipe(res)
        } catch {
          res.statusCode = 502
          res.end('Could not fetch that link')
        }
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), devMediaRelay()],
  // ffmpeg.wasm ships its worker as a sibling URL. If Vite pre-bundles the
  // package that URL rewrites to a 404 (worker.js), so keep it untouched.
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
  },
  worker: {
    format: 'es',
  },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
})
