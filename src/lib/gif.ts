/**
 * Tiny, dependency-free GIF header parser.
 * We only need dimensions, frame count and total duration so the trim slider
 * and platform limits can be shown before FFmpeg has loaded.
 */
export interface GifMeta {
  width: number
  height: number
  frames: number
  duration: number
  animated: boolean
}

function readU16(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8)
}

export function parseGif(bytes: Uint8Array): GifMeta | null {
  if (bytes.length < 14) return null
  const signature = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5])
  if (signature !== 'GIF89a' && signature !== 'GIF87a') return null

  const width = readU16(bytes, 6)
  const height = readU16(bytes, 8)
  const packed = bytes[10]

  let offset = 13
  if (packed & 0x80) {
    offset += 3 * 2 ** ((packed & 0x07) + 1)
  }

  let frames = 0
  let delayHundredths = 0
  let lastDelay = 10

  const skipSubBlocks = () => {
    while (offset < bytes.length) {
      const size = bytes[offset++]
      if (size === 0) return
      offset += size
    }
  }

  while (offset < bytes.length) {
    const block = bytes[offset++]

    if (block === 0x3b) break

    if (block === 0x21) {
      if (offset >= bytes.length) break
      const label = bytes[offset++]
      if (label === 0xf9 && offset + 4 < bytes.length) {
        const size = bytes[offset++]
        if (size >= 4) {
          lastDelay = readU16(bytes, offset + 1)
          delayHundredths += lastDelay
        }
        offset += size
      }
      skipSubBlocks()
      continue
    }

    if (block === 0x2c) {
      offset += 8 // left, top, width, height
      if (offset >= bytes.length) break
      const imagePacked = bytes[offset++]
      if (imagePacked & 0x80) {
        offset += 3 * 2 ** ((imagePacked & 0x07) + 1)
      }
      offset += 1 // LZW minimum code size
      skipSubBlocks()
      frames += 1
      if (lastDelay === 0) delayHundredths += 10
      continue
    }

    // Unknown block: stop rather than risk reading garbage.
    break
  }

  // Browsers treat 0-delay frames as ~10 fps, so fall back to a sane estimate.
  const duration = delayHundredths > 0 ? delayHundredths / 100 : frames / 10
  return { width, height, frames, duration, animated: frames > 1 }
}
