export type PlatformId = 'whatsapp' | 'telegram' | 'imessage'

export type FitMode = 'fill' | 'fit'

export type Background = 'transparent' | '#f7eadf' | '#ffffff' | '#231a15'

export interface ConversionOptions {
  fit: FitMode
  background: Background
  start: number
  targets: Record<PlatformId, boolean>
}

export interface SourceMedia {
  file: File
  objectUrl: string
  name: string
  baseName: string
  mime: string
  size: number
  kind: 'video' | 'image'
  width: number
  height: number
  /** Seconds. `null` when the browser can't tell us (some animated WebP files). */
  duration: number | null
  animated: boolean
}

export interface StickerResult {
  platform: PlatformId
  blob: Blob
  url: string
  fileName: string
  mime: string
  bytes: number
  animated: boolean
  width: number
  height: number
  duration: number
  withinLimit: boolean
  note?: string
}

export interface EngineProgress {
  stage: 'download' | 'init'
  loaded: number
  total: number
  /** 0…1 progress that stays monotonic even when assets come from cache. */
  fraction: number
}

export interface PlatformSpec {
  id: PlatformId
  name: string
  accent: string
  tint: string
  animatedFormat: string
  stillFormat: string
  maxBytesAnimated: number
  maxBytesStill: number
  maxDuration: number
  size: number
  fps: number
  fileExtensionAnimated: string
  fileExtensionStill: string
  mimeAnimated: string
  mimeStill: string
  stepsAnimated: string[]
  stepsStill: string[]
  tip: string
}
