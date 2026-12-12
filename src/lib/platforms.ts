import type { PlatformId, PlatformSpec } from '../types'
import { formatBytes } from './format'

export const PLATFORMS: PlatformSpec[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    accent: '#3f7a52',
    tint: 'rgba(63, 122, 82, 0.1)',
    animatedFormat: 'Animated WebP',
    stillFormat: 'WebP',
    maxBytesAnimated: 500 * 1024,
    maxBytesStill: 100 * 1024,
    maxDuration: 8,
    size: 512,
    fps: 12,
    fileExtensionAnimated: 'webp',
    fileExtensionStill: 'webp',
    mimeAnimated: 'image/webp',
    mimeStill: 'image/webp',
    stepsAnimated: [
      'Download the .webp file.',
      'Open a free sticker app like Sticker Maker (Android / iOS) and choose “Import”.',
      'Pick the file, name the pack, then tap “Add to WhatsApp”.',
      'In WhatsApp, open the emoji panel → stickers → your new pack.',
    ],
    stepsStill: [
      'Download the .webp file.',
      'Open a free sticker app like Sticker Maker (Android / iOS) and choose “Import”.',
      'Pick the file, name the pack, then tap “Add to WhatsApp”.',
      'In WhatsApp, open the emoji panel → stickers → your new pack.',
    ],
    tip: 'WhatsApp doesn’t let a website write to your sticker packs, so this one-time import through a free sticker app is needed.',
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
