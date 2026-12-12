export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const kb = bytes / 1024
  if (kb < 1000) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`
  const mb = kb / 1024
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`
}

export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s'
  if (seconds < 10) return `${seconds.toFixed(1)}s`
  const mins = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  if (mins === 0) return `${Math.round(seconds)}s`
  return `${mins}:${String(rest).padStart(2, '0')}`
}

export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds * 10) / 10)
  const mins = Math.floor(whole / 60)
  const rest = whole % 60
  if (mins === 0) return `${rest.toFixed(1)}s`
  return `${mins}:${rest.toFixed(1).padStart(4, '0')}`
}

export function slugifyName(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return cleaned || 'sticker'
}

export function fileSizeMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1)
}
