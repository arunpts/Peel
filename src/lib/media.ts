import type { SourceMedia } from '../types'
import { slugifyName } from './format'
import { parseGif } from './gif'

export const MAX_INPUT_BYTES = 150 * 1024 * 1024

const VIDEO_EXTENSIONS = new Set(['mp4', 'm4v', 'webm', 'mov', 'ogv', 'ogg', 'mkv', 'avi'])
const IMAGE_EXTENSIONS = new Set(['gif', 'png', 'apng', 'jpg', 'jpeg', 'webp'])

export function extensionOf(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name)
  return match ? match[1].toLowerCase() : ''
}

function looksLikeVideo(file: File): boolean {
  if (file.type.startsWith('video/')) return true
  return VIDEO_EXTENSIONS.has(extensionOf(file.name))
}

function hasAscii(bytes: Uint8Array, text: string): boolean {
  const needle = text.split('').map((c) => c.charCodeAt(0))
  outer: for (let i = 0; i <= bytes.length - needle.length; i += 1) {
    for (let j = 0; j < needle.length; j += 1) {
      if (bytes[i + j] !== needle[j]) continue outer
    }
    return true
  }
  return false
}

async function readHead(file: File, bytes = 64 * 1024): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, bytes).arrayBuffer())
}

function readVideoMeta(url: string): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true

    let settled = false
    const finish = (result: { width: number; height: number; duration: number }) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      video.removeAttribute('src')
      video.load()
      resolve(result)
    }

    const timer = window.setTimeout(() => finish({ width: 0, height: 0, duration: 0 }), 6000)

    video.onloadedmetadata = () => {
      finish({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
      })
    }
    video.onerror = () => finish({ width: 0, height: 0, duration: 0 })
    video.src = url
  })
}

function readImageMeta(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('This image could not be read.'))
    img.src = url
  })
}

export async function readSourceFile(file: File): Promise<SourceMedia> {
  if (file.size === 0) throw new Error('That file looks empty. Try another one.')
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That file is over 150 MB. Try a shorter clip or a smaller GIF.')
  }

  const ext = extensionOf(file.name)
  const isVideo = looksLikeVideo(file)
  const isImage = file.type.startsWith('image/') || IMAGE_EXTENSIONS.has(ext)
  if (!isVideo && !isImage) {
    throw new Error('Unsupported file. Use a GIF, PNG, JPG, WebP, MP4, MOV or WebM.')
  }

  const objectUrl = URL.createObjectURL(file)
  const baseName = slugifyName(file.name || 'sticker')

  let width = 0
  let height = 0
  let duration: number | null = null
  let animated = isVideo
  let mime = file.type || (isVideo ? 'video/mp4' : 'image/gif')

  try {
    if (isVideo) {
      const meta = await readVideoMeta(objectUrl)
      width = meta.width
      height = meta.height
      duration = meta.duration || null
      animated = true
    } else {
      const meta = await readImageMeta(objectUrl)
      width = meta.width
      height = meta.height

      const head = await readHead(file)
      if (ext === 'gif' || mime === 'image/gif') {
        const gif = parseGif(new Uint8Array(await file.arrayBuffer()))
        if (gif) {
          width = gif.width || width
          height = gif.height || height
          duration = gif.duration || null
          animated = gif.animated
        }
        mime = 'image/gif'
      } else if (ext === 'webp' || mime === 'image/webp') {
        animated = hasAscii(head, 'ANIM') || hasAscii(head, 'ANMF')
        mime = 'image/webp'
      } else if (ext === 'png' || ext === 'apng' || mime === 'image/png') {
        animated = hasAscii(head, 'acTL')
        mime = 'image/png'
      } else {
        animated = false
        mime = mime || `image/${ext || 'jpeg'}`
      }
    }
  } catch {
    // Metadata is nice-to-have. FFmpeg can still work with the file.
  }

  return {
    file,
    objectUrl,
    name: file.name || `sticker.${ext || 'gif'}`,
    baseName,
    mime,
    size: file.size,
    kind: isVideo ? 'video' : 'image',
    width,
    height,
    duration,
    animated,
  }
}
