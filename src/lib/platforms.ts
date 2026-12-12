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
  {
    id: 'telegram',
    name: 'Telegram',
    accent: '#467b9b',
    tint: 'rgba(70, 123, 155, 0.1)',
    animatedFormat: 'WebM video',
    stillFormat: 'WebP',
    maxBytesAnimated: 256 * 1024,
    maxBytesStill: 512 * 1024,
    maxDuration: 3,
    size: 512,
    fps: 24,
    fileExtensionAnimated: 'webm',
    fileExtensionStill: 'webp',
    mimeAnimated: 'video/webm',
    mimeStill: 'image/webp',
    stepsAnimated: [
      'Download the .webm file.',
      'In Telegram, search for the official @Stickers bot and open it.',
      'Send /newvideo, then send the file.',
      'Send one emoji, then a name for the pack. Telegram replies with a share link.',
    ],
    stepsStill: [
      'Download the .webp file.',
      'Open the official @Stickers bot in Telegram.',
      'Send /newsticker, then send the file.',
      'Send one emoji, then a name for the pack. Telegram replies with a share link.',
    ],
    tip: 'Telegram video stickers must be exactly 512 × 512, 3 seconds or less, and under 256 KB. Peel hits those limits automatically.',
  },
  {
    id: 'imessage',
    name: 'iMessage',
    accent: '#8a6a52',
    tint: 'rgba(138, 106, 82, 0.1)',
    animatedFormat: 'GIF',
    stillFormat: 'PNG',
    maxBytesAnimated: 8 * 1024 * 1024,
    maxBytesStill: 8 * 1024 * 1024,
    maxDuration: 8,
    size: 640,
    fps: 15,
    fileExtensionAnimated: 'gif',
    fileExtensionStill: 'png',
    mimeAnimated: 'image/gif',
    mimeStill: 'image/png',
    stepsAnimated: [
      'Download the .gif file.',
      'On iPhone, open Files → Share → Save to Photos. On Mac, drag it into a chat.',
      'In Messages, tap + → Photos, choose the GIF and send.',
      'It plays inline, just like a sticker.',
    ],
    stepsStill: [
      'Download the .png file.',
      'On iPhone, save it to Photos; on Mac, drag it into a chat.',
      'In Messages, tap + → Photos, choose the image and send.',
      'To keep it as a reusable sticker, long-press the subject in Photos → Copy → paste into Messages.',
    ],
    tip: 'iMessage has no web sticker packs, but animated GIFs send and loop inline. iOS can also lift the subject and save it as a sticker.',
  },
]

export const PLATFORM_BY_ID: Record<PlatformId, PlatformSpec> = {
  whatsapp: PLATFORMS[0],
  telegram: PLATFORMS[1],
  imessage: PLATFORMS[2],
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
