import type { PlatformId, PlatformSpec } from '../types'
import { formatBytes } from './format'

export const PLATFORMS: PlatformSpec[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    accent: '#3f7a52',
    tint: 'rgba(63, 122, 82, 0.1)',
    animatedFormat: 'GIF',
    stillFormat: 'WebP',
    maxBytesAnimated: 500 * 1024,
    maxBytesStill: 100 * 1024,
    maxDuration: 8,
    size: 512,
    fps: 12,
    fileExtensionAnimated: 'gif',
    fileExtensionStill: 'webp',
    mimeAnimated: 'image/gif',
    mimeStill: 'image/webp',
    stepsAnimated: ['The converted GIF is ready in the output preview.'],
    stepsStill: ['The converted WebP is ready in the output preview.'],
    tip: 'The converted sticker appears directly in the output section.',
  },
]

export const PLATFORM_BY_ID: Record<PlatformId, PlatformSpec> = {
  whatsapp: PLATFORMS[0],
}

export function formatFor(platform: PlatformSpec, animated: boolean): string {
  return animated ? platform.animatedFormat : platform.stillFormat
}

export function maxBytesFor(platform: PlatformSpec, animated: boolean): number {
  return animated ? platform.maxBytesAnimated : platform.maxBytesStill
}

export function limitLabel(platform: PlatformSpec, animated: boolean): string {
  const size = formatBytes(maxBytesFor(platform, animated))
  if (!animated) return `≤ ${size}`
  return `≤ ${size} · ${platform.maxDuration}s`
}

export function stepsFor(platform: PlatformSpec, animated: boolean): string[] {
  return animated ? platform.stepsAnimated : platform.stepsStill
}
