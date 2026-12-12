import { FFmpeg } from '@ffmpeg/ffmpeg'
import { toBlobURL } from '@ffmpeg/util'
import type {
  Background,
  ConversionOptions,
  EngineProgress,
  PlatformSpec,
  SourceMedia,
  StickerResult,
} from '../types'
import { formatBytes } from './format'
import { extensionOf } from './media'

const CORE_VERSION = '0.12.10'
const CORE_BASE =
  import.meta.env.VITE_FFMPEG_CORE_BASE ??
  `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${CORE_VERSION}/dist/esm`
const CACHE_NAME = `peel-ffmpeg-core-${CORE_VERSION}`

export class ConversionCancelled extends Error {
  constructor() {
    super('Cancelled')
    this.name = 'ConversionCancelled'
  }
}

let engine: FFmpeg | null = null
let loading: Promise<FFmpeg> | null = null

export interface MakeProgress {
  fraction: number
  label: string
}

interface AnimatedAttempt {
  fps: number
  size: number
  q?: number
  crf?: number
}

type ProgressReporter = (progress: MakeProgress) => void

/* -------------------------------------------------------------------------- */
/* Engine lifecycle                                                            */
/* -------------------------------------------------------------------------- */

interface AssetProgress {
  loaded: number
  total: number
}

async function cachedAssetURL(
  file: string,
  mime: string,
  expectedSize: number,
  onBytes: (progress: AssetProgress) => void,
): Promise<string> {
  const remoteURL = `${CORE_BASE}/${file}`

  if ('caches' in window) {
    try {
      const cache = await caches.open(CACHE_NAME)
      const hit = await cache.match(remoteURL)
      if (hit) {
        const blob = await hit.blob()
        onBytes({ loaded: blob.size, total: blob.size })
        return URL.createObjectURL(blob)
      }
    } catch {
      // Cache storage can be unavailable in private windows — fall through.
    }
  }

  try {
    const response = await fetch(remoteURL, { cache: 'force-cache' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const total = Number(response.headers.get('content-length') ?? 0) || expectedSize

    let blob: Blob
    if (response.body) {
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let loaded = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          chunks.push(value)
          loaded += value.byteLength
          onBytes({ loaded, total })
        }
      }
      blob = new Blob(chunks as BlobPart[], { type: mime })
    } else {
      blob = await response.blob()
      onBytes({ loaded: blob.size, total: blob.size })
    }

    if ('caches' in window) {
      try {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(remoteURL, new Response(blob, { headers: { 'content-type': mime } }))
      } catch {
        // Quota errors are non-fatal.
      }
    }

    return URL.createObjectURL(blob)
  } catch {
    onBytes({ loaded: 0, total: 0 })
    return toBlobURL(remoteURL, mime)
  }
}

export async function loadEngine(onProgress?: (progress: EngineProgress) => void): Promise<FFmpeg> {
  if (engine) return engine
  if (loading) return loading

  loading = (async () => {
    const totals = { loaded: 0, total: 0 }
    let fraction = 0

    const report = (stage: EngineProgress['stage'], from: number, to: number) => (asset: AssetProgress) => {
      totals.loaded += asset.loaded
      totals.total += asset.total
      const ratio = asset.total > 0 ? Math.min(1, asset.loaded / asset.total) : 0.08
      fraction = from + (to - from) * ratio
      onProgress?.({ stage, loaded: totals.loaded, total: totals.total, fraction })
    }

    onProgress?.({ stage: 'download', loaded: 0, total: 0, fraction: 0 })

    const coreURL = await cachedAssetURL('ffmpeg-core.js', 'text/javascript', 1_200_000, report('download', 0.02, 0.14))
    const wasmURL = await cachedAssetURL('ffmpeg-core.wasm', 'application/wasm', 32_000_000, report('download', 0.14, 1))

    onProgress?.({ stage: 'init', loaded: totals.loaded, total: totals.total, fraction: 1 })

    const instance = new FFmpeg()
    await instance.load({ coreURL, wasmURL })
    engine = instance
    return instance
  })()

  try {
    return await loading
  } catch (error) {
    loading = null
    engine = null
    throw error
  }
}

export function terminateEngine(): void {
  if (engine) {
    try {
      engine.terminate()
    } catch {
      // Already gone.
    }
  }
  engine = null
  loading = null
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                     */
/* -------------------------------------------------------------------------- */

const MIME_EXTENSION: Record<string, string> = {
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/apng': 'apng',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
}

function inputFileName(source: SourceMedia): string {
  const ext = MIME_EXTENSION[source.mime] || extensionOf(source.name) || 'bin'
  return `source.${ext}`
}

function hexToFfmpeg(hex: string): string {
  return `0x${hex.replace('#', '').toUpperCase()}`
}

function geometry(size: number, fit: 'fill' | 'fit', background: Background): string {
  if (fit === 'fill') {
    return `scale=${size}:${size}:force_original_aspect_ratio=increase,crop=${size}:${size}`
  }
  const pad = background === 'transparent' ? 'black@0.0' : hexToFfmpeg(background)
  return `scale=${size}:${size}:force_original_aspect_ratio=decrease,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=${pad}`
}

function videoFilterArgs(
  size: number,
  fps: number,
  fit: 'fill' | 'fit',
  background: Background,
): string[] {
  const chain = `${fps > 0 ? `fps=${fps},` : ''}${geometry(size, fit, background)}`
  if (background === 'transparent') {
    return ['-vf', chain]
  }
  // Composite the clip over the chosen colour so transparent source pixels
  // pick it up too. A still needs only a couple of source frames.
  const rate = fps > 0 ? fps : 25
  const duration = fps > 0 ? 60 : 2
  const graph = [
    `color=c=${hexToFfmpeg(background)}:s=${size}x${size}:r=${rate}:d=${duration}[bg]`,
    `[0:v]${chain}[fg]`,
    `[bg][fg]overlay=shortest=1:format=auto,format=rgba[out]`,
  ].join(';')
  return ['-filter_complex', graph, '-map', '[out]']
}

function gifFilter(size: number, fps: number, fit: 'fill' | 'fit', background: Background): string {
  const chain = `fps=${fps},${geometry(size, fit, background)}`
  if (background === 'transparent') {
    return (
      `[0:v]${chain},split[a][b];` +
      `[a]palettegen=max_colors=256:stats_mode=diff:reserve_transparent=1[p];` +
      `[b][p]paletteuse=dither=bayer:bayer_scale=3:alpha_threshold=128[out]`
    )
  }
  return (
    `color=c=${hexToFfmpeg(background)}:s=${size}x${size}:r=${fps}:d=60[bg];` +
    `[0:v]${chain}[fg];` +
    `[bg][fg]overlay=shortest=1:format=auto,format=rgba,split[a][b];` +
    `[a]palettegen=max_colors=256:stats_mode=diff[p];` +
    `[b][p]paletteuse=dither=bayer:bayer_scale=3[out]`
  )
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function guardCancelled(isCancelled: () => boolean): void {
  if (isCancelled()) throw new ConversionCancelled()
}

async function removeFile(ffmpeg: FFmpeg, path: string): Promise<void> {
  try {
    await ffmpeg.deleteFile(path)
  } catch {
    // The file may not exist.
  }
}

async function probeInput(ffmpeg: FFmpeg, path: string): Promise<{ duration: number }> {
  const lines: string[] = []
  const handler = ({ message }: { message: string }) => lines.push(message)

  ffmpeg.on('log', handler)
  try {
    await ffmpeg.exec(['-hide_banner', '-i', path], 12_000)
  } catch {
    // Expected: we asked for no output. We only care about the log.
  } finally {
    try {
      ffmpeg.off('log', handler)
    } catch {
      // ignore
    }
  }

  const match = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(lines.join('\n'))
  if (!match) return { duration: 0 }
  const duration = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
  return { duration: Number.isFinite(duration) ? duration : 0 }
}

async function runEncode(
  ffmpeg: FFmpeg,
  args: string[],
  outName: string,
  mime: string,
  onFraction: (fraction: number) => void,
  isCancelled: () => boolean,
): Promise<Blob> {
  guardCancelled(isCancelled)

  const progressHandler = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) {
      onFraction(Math.max(0, Math.min(1, progress)))
    }
  }

  const logLines: string[] = []
  const logHandler = ({ message }: { message: string }) => {
    if (import.meta.env.DEV) {
      logLines.push(message)
      if (logLines.length > 40) logLines.shift()
    }
  }

  try {
    ffmpeg.on('progress', progressHandler)
    ffmpeg.on('log', logHandler)
  } catch {
    // ignore
  }

  try {
    await ffmpeg.exec(['-y', '-hide_banner', '-loglevel', 'error', ...args, outName])
    guardCancelled(isCancelled)

    const data = await ffmpeg.readFile(outName)
    const blob = new Blob([new Uint8Array(data as Uint8Array)], { type: mime })
    if (blob.size === 0) throw new Error('The encoder produced an empty file.')
    return blob
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('[peel] ffmpeg args', args, '\nlog:\n' + logLines.join('\n'))
    }
    throw error
  } finally {
    try {
      ffmpeg.off('progress', progressHandler)
      ffmpeg.off('log', logHandler)
    } catch {
      // ignore
    }
    await removeFile(ffmpeg, outName)
  }
}

async function fitToLimit(
  attemptCount: number,
  maxBytes: number,
  encode: (attempt: number, report: (within: number) => void) => Promise<Blob>,
  onAttempt: (attempt: number, within: number) => void,
  isCancelled: () => boolean,
): Promise<Blob> {
  let last: Blob | null = null

  for (let attempt = 0; attempt < attemptCount; attempt += 1) {
    guardCancelled(isCancelled)
    onAttempt(attempt, 0)
    last = await encode(attempt, (within) => onAttempt(attempt, within))
    if (last.size <= maxBytes) return last
  }

  if (!last) throw new Error('No output was produced.')
  return last
}

/* -------------------------------------------------------------------------- */
/* Main entry                                                                  */
/* -------------------------------------------------------------------------- */

export interface MakeOptions extends ConversionOptions {
  platforms: PlatformSpec[]
}

export async function makeStickers(
  source: SourceMedia,
  options: MakeOptions,
  onProgress: ProgressReporter,
  isCancelled: () => boolean,
): Promise<StickerResult[]> {
  const results: StickerResult[] = []
  let ffmpeg: FFmpeg | null = null

  try {
    ffmpeg = await loadEngine((p) => {
      if (p.stage === 'init') {
        onProgress({ fraction: 0.2, label: 'Starting the sticker engine…' })
        return
      }
      const sizeText =
        p.total > 0 ? `${formatBytes(p.loaded)} of ${formatBytes(p.total)}` : formatBytes(p.loaded)
      onProgress({
        fraction: 0.02 + p.fraction * 0.18,
        label: `Downloading the sticker engine · ${sizeText}`,
      })
    })

    onProgress({ fraction: 0.22, label: 'Reading your file…' })

    const inputName = inputFileName(source)
    await ffmpeg.writeFile(inputName, new Uint8Array(await source.file.arrayBuffer()))

    let sourceDuration = source.duration ?? 0
    if (source.animated && (!sourceDuration || sourceDuration < 0.05)) {
      const probe = await probeInput(ffmpeg, inputName)
      sourceDuration = probe.duration
    }

    const start =
      source.animated && sourceDuration > 0.3
        ? Math.max(0, Math.min(options.start, sourceDuration - 0.2))
        : 0
    const available = sourceDuration > 0 ? Math.max(0.1, sourceDuration - start) : 0

    const platformStart = 0.25
    const platformShare = (1 - platformStart) / options.platforms.length

    for (let index = 0; index < options.platforms.length; index += 1) {
      guardCancelled(isCancelled)
      const platform = options.platforms[index]
      const base = platformStart + index * platformShare
      const span = platformShare
      const animated = source.animated

      let blob: Blob
      let note: string | undefined
      let clipUsed = 0
      let outputSize = platform.size

      const reportAttempt = (
        attempt: number,
        attemptCount: number,
        within: number,
        label: (attempt: number) => string,
      ) => {
        const attemptSpan = span / attemptCount
        const attemptBase = base + attempt * attemptSpan
        onProgress({
          fraction: Math.min(1, attemptBase + attemptSpan * Math.max(0, Math.min(1, within))),
          label: label(attempt),
        })
      }

      if (!animated) {
        const isImessage = platform.id === 'imessage'
        const size = isImessage ? 1024 : platform.size
        const qs = platform.id === 'whatsapp' ? [88, 72, 56, 42, 30] : [88, 72]
        const attemptCount = isImessage ? 1 : qs.length
        outputSize = size

        const maxBytes = platform.maxBytesStill

        const encodeStill = async (attempt: number, report: (within: number) => void) => {
          const args: string[] = [
            '-i',
            inputName,
            ...videoFilterArgs(size, 0, options.fit, options.background),
            '-frames:v',
            '1',
            '-an',
            '-map_metadata',
            '-1',
          ]

          if (isImessage) {
            args.push('-c:v', 'png')
          } else {
            args.push(
              '-c:v',
              'libwebp',
              '-lossless',
              '0',
              '-q:v',
              String(qs[Math.min(attempt, qs.length - 1)]),
              '-compression_level',
              '5',
              '-pix_fmt',
              options.background === 'transparent' ? 'yuva420p' : 'yuv420p',
            )
          }

          const outName = isImessage ? 'out-imessage.png' : `out-${platform.id}.webp`
          return runEncode(
            ffmpeg as FFmpeg,
            args,
            outName,
            isImessage ? 'image/png' : 'image/webp',
            report,
            isCancelled,
          )
        }

        blob = await fitToLimit(
          attemptCount,
          maxBytes,
          encodeStill,
          (attempt, within) =>
            reportAttempt(attempt, attemptCount, within, () =>
              `${platform.name} · still ${isImessage ? 'PNG' : 'WebP'} · pass ${attempt + 1}/${attemptCount}`,
            ),
          isCancelled,
        )
      } else {
        clipUsed = available > 0 ? Math.min(platform.maxDuration, available) : platform.maxDuration
        const trimmed = available > 0 && available > platform.maxDuration + 0.05

        const defs: AnimatedAttempt[] =
          platform.id === 'whatsapp'
            ? [
                { fps: 12, q: 82, size: 512 },
                { fps: 12, q: 64, size: 512 },
                { fps: 10, q: 50, size: 512 },
                { fps: 8, q: 36, size: 512 },
                { fps: 8, q: 26, size: 512 },
              ]
            : platform.id === 'telegram'
              ? [
                  // ffmpeg.wasm's VP9 encoder traps on inter-frame prediction,
                  // so every frame is a keyframe (`-g 1`). Trade fps/CRF for size.
                  { fps: 12, crf: 34, size: 512 },
                  { fps: 10, crf: 42, size: 512 },
                  { fps: 8, crf: 48, size: 512 },
                  { fps: 8, crf: 56, size: 512 },
                  { fps: 6, crf: 60, size: 512 },
                ]
              : [
                  { fps: 15, size: 640 },
                  { fps: 12, size: 560 },
                  { fps: 10, size: 480 },
                ]

        const attemptCount = defs.length
        let forcedOpaque = false
        const maxBytes = platform.maxBytesAnimated

        const encodeAnimated = async (attempt: number, report: (within: number) => void) => {
          const def = defs[Math.min(attempt, defs.length - 1)]
          const fps = def.fps
          const size = platform.id === 'imessage' ? def.size : platform.size
          outputSize = size
          const background: Background = forcedOpaque ? '#f7eadf' : options.background

          let args: string[]
          let outName: string
          let mime: string

          if (platform.id === 'whatsapp') {
            args = [
              ...(start > 0.01 ? ['-ss', start.toFixed(3)] : []),
              '-i',
              inputName,
              '-t',
              clipUsed.toFixed(3),
              ...videoFilterArgs(size, fps, options.fit, background),
              '-c:v',
              'libwebp',
              '-lossless',
              '0',
              '-q:v',
              String(def.q ?? 82),
              '-compression_level',
              '5',
              '-loop',
              '0',
              '-pix_fmt',
              background === 'transparent' ? 'yuva420p' : 'yuv420p',
              '-an',
              '-map_metadata',
              '-1',
            ]
            outName = 'out-whatsapp.webp'
            mime = 'image/webp'
          } else if (platform.id === 'telegram') {
            args = [
              ...(start > 0.01 ? ['-ss', start.toFixed(3)] : []),
              '-i',
              inputName,
              '-t',
              clipUsed.toFixed(3),
              ...videoFilterArgs(size, fps, options.fit, background),
              '-c:v',
              'libvpx-vp9',
              '-b:v',
              '0',
              '-crf',
              String(def.crf ?? 34),
              '-deadline',
              'good',
              '-cpu-used',
              '5',
              '-g',
              '1',
              '-auto-alt-ref',
              '0',
              '-lag-in-frames',
              '0',
              '-row-mt',
              '0',
              '-pix_fmt',
              background === 'transparent' ? 'yuva420p' : 'yuv420p',
              '-an',
              '-map_metadata',
              '-1',
            ]
            if (background === 'transparent') {
              args.push('-metadata:s:v:0', 'alpha_mode=1')
            }
            outName = 'out-telegram.webm'
            mime = 'video/webm'
          } else {
            args = [
              ...(start > 0.01 ? ['-ss', start.toFixed(3)] : []),
              '-i',
              inputName,
              '-t',
              clipUsed.toFixed(3),
              '-filter_complex',
              gifFilter(size, fps, options.fit, background),
              '-map',
              '[out]',
              '-loop',
              '0',
              '-an',
              '-map_metadata',
              '-1',
            ]
            outName = 'out-imessage.gif'
            mime = 'image/gif'
          }

          try {
            return await runEncode(
              ffmpeg as FFmpeg,
              args,
              outName,
              mime,
              report,
              isCancelled,
            )
          } catch (error) {
            if (isCancelled()) throw new ConversionCancelled()
            if (!forcedOpaque && platform.id === 'telegram' && background === 'transparent') {
              // Some builds ship libvpx without alpha support. Retry flattened.
              forcedOpaque = true
              return encodeAnimated(attempt, report)
            }
            throw error
          }
        }

        blob = await fitToLimit(
          attemptCount,
          maxBytes,
          encodeAnimated,
          (attempt, within) =>
            reportAttempt(attempt, attemptCount, within, (attemptIndex) => {
              const kind =
                platform.id === 'telegram'
                  ? 'WebM'
                  : platform.id === 'imessage'
                    ? 'GIF'
                    : 'WebP'
              return `${platform.name} · ${kind} · pass ${attemptIndex + 1}/${attemptCount}`
            }),
          isCancelled,
        )

        if (forcedOpaque) {
          note = 'Transparency wasn’t available on this device, so a soft background was used.'
        }
        if (trimmed) {
          note = [note, `Trimmed to ${platform.maxDuration}s.`].filter(Boolean).join(' ')
        }
      }

      const ext = animated ? platform.fileExtensionAnimated : platform.fileExtensionStill
      const mime = animated ? platform.mimeAnimated : platform.mimeStill
      const maxBytes = animated ? platform.maxBytesAnimated : platform.maxBytesStill
      const withinLimit = blob.size <= maxBytes

      results.push({
        platform: platform.id,
        blob,
        url: URL.createObjectURL(blob),
        fileName: `${source.baseName}-${platform.id}.${ext}`,
        mime,
        bytes: blob.size,
        animated,
        width: outputSize,
        height: outputSize,
        duration: animated ? clipUsed || platform.maxDuration : 0,
        withinLimit,
        note:
          [
            note,
            withinLimit
              ? null
              : `Still ${formatBytes(blob.size)} — over the ${formatBytes(maxBytes)} limit. Try a shorter or simpler clip.`,
          ]
            .filter(Boolean)
            .join(' ') || undefined,
      })

      onProgress({ fraction: base + span, label: `${platform.name} · ready` })
    }

    await removeFile(ffmpeg, inputName)
    return results
  } catch (error) {
    for (const result of results) URL.revokeObjectURL(result.url)
    if (ffmpeg) await removeFile(ffmpeg, inputFileName(source))
    throw error
  }
}
