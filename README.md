# Peel — sticker studio

Built by **Arun P**.

Turn a GIF, a short video, a still image, or a pasted GIF link into stickers that
are ready to send on **WhatsApp**, **Telegram**, and **iMessage**.

Everything runs in your browser. There is no backend, no account, and no
upload — the conversion engine is downloaded once and cached on your device.

## What it does

- Reads GIF, PNG, JPG, WebP, APNG, MP4, MOV, WebM, and OGV files (up to 150 MB).
- Accepts pasted GIF links, including pages that expose an `og:image` preview.
- Converts to the exact format and limits each chat expects:

  | Chat      | Animated output            | Still output        | Limits                       |
  | --------- | -------------------------- | ------------------- | ---------------------------- |
  | WhatsApp  | Animated WebP              | WebP                | 512×512, ≤ 500 KB, ≤ 8 s     |
  | Telegram  | WebM (VP9, alpha)          | WebP                | 512×512, ≤ 256 KB, ≤ 3 s     |
  | iMessage  | GIF                        | PNG                 | 640 px (1024 px still), ≤ 8 MB, ≤ 8 s |

- Lets you choose **fill** (crop to square) or **fit** (letterbox), a transparent
  or cream background, and a start offset for longer clips.
- Trims long clips per platform and automatically retries at lower quality when a
  file is over the size limit.
- Shows a live preview, sizes, per-platform notes, downloads, and native share
  buttons on mobile.

## Free, private, local

- Fully client-side: `ffmpeg.wasm` runs inside the tab. Source files are never
  uploaded and no output is stored on a server.
- No analytics, tracking pixels, accounts, or watermarks.
- The optional link relay is only used when a site blocks direct browser access.
  It streams bytes through and does not persist them. You can turn it off in the
  UI.

## Stack

- [Vite 7](https://vite.dev/) + [React 19](https://react.dev/) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com/)
- [ffmpeg.wasm](https://ffmpegwasm.netlify.app/) (`@ffmpeg/ffmpeg` 0.12.x)
- Self-hosted variable fonts via Fontsource (Fraunces + Instrument Sans)

The FFmpeg core (WASM, ~31 MB) is loaded from jsDelivr and cached in the browser's
Cache API, so the repo stays small and repeat visits are fast.

## Run locally

Requirements: Node.js 20.19+ (or 22.12+).

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>).

```bash
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build locally
npm run typecheck # type-check only
```

> On Windows PowerShell, if `npm` is blocked by the execution policy, use
> `npm.cmd install` and `npm.cmd run dev`.

## Configuration

Copy `.env.example` to `.env` and fill in only what you need:

| Variable                | Purpose                                                                 |
| ----------------------- | ----------------------------------------------------------------------- |
| `VITE_MEDIA_PROXY`      | URL of your own CORS relay, e.g. `https://relay.example.workers.dev/?url={url}` |
| `VITE_FFMPEG_CORE_BASE` | Base URL of a self-hosted `@ffmpeg/core` `dist/esm` folder              |

Both are optional. In development, Vite includes a local `/api/media` relay so
pasted links work without deploying anything.

## Project layout

```
src/
  App.tsx                 state machine, intake, errors, run/cancel
  components/             AddMedia, Editor, Results, marketing, UI chrome
  lib/
    ffmpeg.ts             engine loading, filters, encoding, size ladder
    platforms.ts          per-platform specs, limits, steps
    media.ts              file reading, probing, metadata
    remote.ts             remote link fetching + relay fallback
    share.ts              native sharing / download helpers
public/
  _headers                Cloudflare Pages headers
  .nojekyll               GitHub Pages marker
worker/
  cors-relay.js           optional Cloudflare Worker relay
  wrangler.toml           Worker config
```

## License

MIT — do what you like. No warranty; check that you have the rights to the media
you convert.
