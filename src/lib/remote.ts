import type { SourceMedia } from '../types'
import { MAX_INPUT_BYTES, extensionOf } from './media'

export class RemoteMediaError extends Error {
  hint?: string

  constructor(message: string, hint?: string) {
    super(message)
    this.name = 'RemoteMediaError'
    this.hint = hint
  }
}

export interface RemoteMediaResult {
  file: File
  usedRelay: boolean
  relayName?: string
}

const MEDIA_MIME = /^(image|video)\//i
const VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'])

const EXT_BY_MIME: Record<string, string> = {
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

function normalizeUrl(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) throw new RemoteMediaError('Paste a link first.')
  if (/^data:/i.test(trimmed)) {
    throw new RemoteMediaError('Data links aren’t supported. Use a normal http(s) link.')
  }
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  let url: URL
  try {
    url = new URL(withProtocol)
  } catch {
    throw new RemoteMediaError('That doesn’t look like a valid link.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new RemoteMediaError('Only http and https links work.')
  }
  return url.toString()
}

async function fetchWithTimeout(url: string, timeoutMs = 45_000): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { accept: 'image/*,video/*,*/*' },
    })
  } finally {
    window.clearTimeout(timer)
  }
}

function nameFromUrl(url: string, mime: string): string {
  let last = 'sticker'
  try {
    const parsed = new URL(url)
    last = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() ?? 'sticker')
  } catch {
    // ignore
  }
  last = last.replace(/[^\w.\- ]+/g, '-').slice(0, 60) || 'sticker'
  const hasExt = /\.(gif|webp|png|apng|jpe?g|mp4|webm|mov|ogv)$/i.test(last)
  if (!hasExt) {
    last = `${last}.${EXT_BY_MIME[mime] ?? 'gif'}`
  }
  return last
}

function htmlImageUrl(html: string, base: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(html)
    if (match?.[1]) {
      try {
        return new URL(match[1].replace(/&amp;/g, '&'), base).toString()
      } catch {
        // keep looking
      }
    }
  }
  return null
}

interface ProbeResult {
  blob: Blob
  mime: string
  finalUrl: string
}

async function mediaFromResponse(response: Response, finalUrl: string): Promise<ProbeResult> {
  if (!response.ok) {
    throw new RemoteMediaError(`That link returned ${response.status}.`, 'Check the link, or save the file and drop it here.')
  }

  const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()

  if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
    const html = await response.text()
    const imageUrl = htmlImageUrl(html, finalUrl)
    if (imageUrl) {
      throw new RemoteMediaError('HTML_PAGE', imageUrl)
    }
    throw new RemoteMediaError(
      'That link opens a web page, not a media file.',
      'Copy the direct GIF or video address (right-click → “Copy image address”), or save the file and drop it here.',
    )
  }

  if (!MEDIA_MIME.test(contentType) && contentType !== 'application/octet-stream') {
    throw new RemoteMediaError(
      `That link is ${contentType || 'an unknown file'}, not an image or video.`,
      'Use a direct GIF, WebP, MP4, MOV or WebM link.',
    )
  }

  const contentLength = Number(response.headers.get('content-length') ?? 0)
  if (contentLength > MAX_INPUT_BYTES) {
    throw new RemoteMediaError('That file is over 150 MB.', 'Try a smaller GIF or a shorter clip.')
  }

  const blob = await response.blob()
  if (blob.size > MAX_INPUT_BYTES) {
    throw new RemoteMediaError('That file is over 150 MB.', 'Try a smaller GIF or a shorter clip.')
  }

  const mime = MEDIA_MIME.test(contentType)
    ? contentType
    : (blob.type.startsWith('image/') || blob.type.startsWith('video/')
        ? blob.type
        : `image/${extFromUrl(finalUrl)}`)

  return { blob, mime, finalUrl }
}

function extFromUrl(url: string): string {
  const ext = extensionOf(url.split('?')[0])
  return ext === 'jpeg' ? 'jpg' : ext || 'gif'
}

function proxyAttempts(url: string): { name: string; url: string }[] {
  const attempts: { name: string; url: string }[] = []
  const custom = import.meta.env.VITE_MEDIA_PROXY
  if (custom) {
    const encoded = encodeURIComponent(url)
    attempts.push({
      name: 'your relay',
      url: custom.includes('{url}')
        ? custom.replace('{url}', encoded)
        : `${custom}${custom.includes('?') ? '&' : '?'}url=${encoded}`,
    })
  }
  if (import.meta.env.DEV) {
    attempts.push({ name: 'local relay', url: `/api/media?url=${encodeURIComponent(url)}` })
  }
  attempts.push({
    name: 'public relay',
    url: `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  })
  return attempts
}

function twitterStatusId(input: string): string | null {
  try {
    const url = new URL(input)
    const host = url.hostname.toLowerCase()
    if (!/^((www|mobile)\.)?(twitter|x)\.com$/i.test(host)) return null
    const match = /\/status(?:es)?\/(\d+)/i.exec(url.pathname)
    return match?.[1] ?? null
  } catch {
    return null
  }
}

function mediaUrlsFromJson(value: unknown): string[] {
  const urls = new Set<string>()

  const visit = (node: unknown) => {
    if (typeof node === 'string') {
      const candidates = node.match(/https?:\/\/[^\s"'\\]+/gi) ?? []
      for (const candidate of candidates) {
        const clean = candidate
          .replace(/\\u0026/gi, '&')
          .replace(/\\\//g, '/')
          .replace(/&amp;/g, '&')
          .replace(/[),\]}`]+$/g, '')
        if (/\.(mp4|gif)(?:[?#]|$)/i.test(clean) || clean.includes('video.twimg.com') || clean.includes('pbs.twimg.com')) {
          urls.add(clean)
        }
      }
      return
    }
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    if (node && typeof node === 'object') {
      Object.values(node).forEach(visit)
    }
  }

  visit(value)
  return [...urls].sort((a, b) => {
    const rank = (url: string) => /\.(mp4|m4v)(?:[?#]|$)/i.test(url) ? 0 : /\.(gif)(?:[?#]|$)/i.test(url) ? 1 : 2
    return rank(a) - rank(b)
  })
}

async function resolveTwitterMedia(
  statusId: string,
  allowRelay: boolean,
  onStatus?: (message: string) => void,
): Promise<string | null> {
  const endpoints = [
    `https://api.fxtwitter.com/status/${statusId}`,
    `https://api.vxtwitter.com/status/${statusId}`,
  ]

  onStatus?.('Reading the Twitter post…')

  for (const endpoint of endpoints) {
    try {
      const response = await fetchWithTimeout(endpoint)
      if (!response.ok) continue
      const urls = mediaUrlsFromJson(await response.json())
      if (urls[0]) return urls[0]
    } catch {
      // Try the next metadata provider.
    }

    if (allowRelay) {
      for (const proxy of proxyAttempts(endpoint)) {
        try {
          onStatus?.(`Twitter blocked direct access. Trying a relay (${proxy.name})…`)
          const response = await fetchWithTimeout(proxy.url, 60_000)
          if (!response.ok) continue
          const urls = mediaUrlsFromJson(await response.json())
          if (urls[0]) return urls[0]
        } catch {
          // Try the next relay.
        }
      }
    }
  }

  return null
}

export async function loadRemoteMedia(
  input: string,
  options: { allowRelay: boolean; onStatus?: (message: string) => void },
): Promise<RemoteMediaResult> {
  const url = normalizeUrl(input)
  const { allowRelay = true, onStatus } = options

  onStatus?.('Trying the link directly…')

  let directError: unknown = null
  const statusId = twitterStatusId(url)
  if (statusId) {
    onStatus?.('Detected a Twitter status link, resolving its actual media…')
    try {
      const resolved = await resolveTwitterMedia(statusId, allowRelay, onStatus)
      if (resolved) {
        try {
          const response = await fetchWithTimeout(resolved)
          const media = await mediaFromResponse(response, resolved)
          return {
            file: new File([media.blob], nameFromUrl(media.finalUrl, media.mime), { type: media.mime }),
            usedRelay: false,
          }
        } catch {
          if (allowRelay) {
            for (const proxy of proxyAttempts(resolved)) {
              try {
                onStatus?.(`Loading the Twitter media through a relay (${proxy.name})…`)
                const response = await fetchWithTimeout(proxy.url, 60_000)
                const media = await mediaFromResponse(response, resolved)
                return {
                  file: new File([media.blob], nameFromUrl(media.finalUrl, media.mime), { type: media.mime }),
                  usedRelay: true,
                  relayName: proxy.name,
                }
              } catch {
                // try the next relay
              }
            }
          }
        }
      }
    } catch (error) {
      directError = error
    }
  }

  onStatus?.('Trying the link directly…')

  try {
    const response = await fetchWithTimeout(url)
    const media = await mediaFromResponse(response, url)
    return {
      file: new File([media.blob], nameFromUrl(media.finalUrl, media.mime), { type: media.mime }),
      usedRelay: false,
    }
  } catch (error) {
    if (error instanceof RemoteMediaError && error.message === 'HTML_PAGE') {
      // The page exposed an og:image — try that direct link next.
      const candidate = error.hint as string
      onStatus?.('Found a GIF on that page, loading it…')
      try {
        const response = await fetchWithTimeout(candidate)
        const media = await mediaFromResponse(response, candidate)
        return {
          file: new File([media.blob], nameFromUrl(media.finalUrl, media.mime), { type: media.mime }),
          usedRelay: false,
        }
      } catch {
        directError = new RemoteMediaError(
          'That page uses a GIF we couldn’t open directly.',
          'Open the GIF, right-click it and choose “Copy image address”, then paste that.',
        )
      }
    } else {
      directError = error
    }
  }

  if (!allowRelay) {
    throw new RemoteMediaError(
      'This host blocks direct browser access.',
      'Turn on “Use a relay if blocked”, or save the GIF/video and drop it here.',
    )
  }

  for (const proxy of proxyAttempts(url)) {
    onStatus?.(`Direct access was blocked. Trying a relay (${proxy.name})…`)
    try {
      const response = await fetchWithTimeout(proxy.url, 60_000)
      let media: ProbeResult
      try {
        media = await mediaFromResponse(response, url)
      } catch (error) {
        // A relay may hand us the HTML page; resolve its og:image through the relay too.
        if (error instanceof RemoteMediaError && error.message === 'HTML_PAGE') {
          const candidate = error.hint as string
          const encoded = encodeURIComponent(candidate)
          const proxiedImage = proxy.url.includes('{url}')
            ? proxy.url.replace('{url}', encoded)
            : proxy.url.replace(/url=[^&]+/, `url=${encoded}`)
          const imageResponse = await fetchWithTimeout(proxiedImage, 60_000)
          media = await mediaFromResponse(imageResponse, candidate)
        } else {
          throw error
        }
      }

      return {
        file: new File([media.blob], nameFromUrl(media.finalUrl, media.mime), { type: media.mime }),
        usedRelay: true,
        relayName: proxy.name,
      }
    } catch {
      // try the next relay
    }
  }

  if (directError instanceof RemoteMediaError) {
    throw new RemoteMediaError(
      directError.message === 'HTML_PAGE' ? 'That link is a web page, not a GIF.' : directError.message,
      directError.hint ?? 'Open the GIF itself, copy its image address, or download it and drop it here.',
    )
  }

  throw new RemoteMediaError(
    'We couldn’t download that link.',
    'The host may block automatic downloads. Save the GIF/video and drop it here instead.',
  )
}

export function remoteMimeToKind(mime: string): 'video' | 'image' {
  return VIDEO_MIMES.has(mime) || mime.startsWith('video/') ? 'video' : 'image'
}

export function sourceHint(source: SourceMedia): string {
  if (source.kind === 'video') return 'Video'
  if (source.mime === 'image/gif') return 'GIF'
  if (source.mime === 'image/webp') return source.animated ? 'Animated WebP' : 'WebP'
  if (source.mime === 'image/png') return source.animated ? 'APNG' : 'PNG'
  return 'Image'
}
