import { useEffect, useRef } from 'react'
import {
  ArrowRight,
  Check,
  LoaderCircle,
  Lock,
  Play,
  Scissors,
} from 'lucide-react'
import type { ConversionOptions, FitMode, Background, PlatformId, SourceMedia } from '../types'
import type { MakeProgress } from '../lib/ffmpeg'
import { PLATFORMS, formatFor, limitLabel } from '../lib/platforms'
import { formatBytes, formatSeconds } from '../lib/format'
import { Card, Eyebrow, btnPrimary, btnQuiet, rangeStyle } from './ui'

interface EditorProps {
  source: SourceMedia
  options: ConversionOptions
  onPatch: (patch: Partial<ConversionOptions>) => void
  onToggleTarget: (id: PlatformId) => void
  onMake: () => void
  onCancel: () => void
  isWorking: boolean
  progress: MakeProgress | null
}

const BACKGROUNDS: { value: Background; label: string; style?: string }[] = [
  { value: 'transparent', label: 'Transparent' },
  { value: '#f7eadf', label: 'Cream', style: '#f7eadf' },
  { value: '#ffffff', label: 'White', style: '#ffffff' },
  { value: '#231a15', label: 'Ink', style: '#231a15' },
]

const FIT_OPTIONS: { value: FitMode; label: string; hint: string }[] = [
  { value: 'fill', label: 'Fill square', hint: 'Crops the edges so the frame is full-bleed.' },
  { value: 'fit', label: 'Fit whole frame', hint: 'Keeps everything, pads the rest.' },
]

export function Editor({
  source,
  options,
  onPatch,
  onToggleTarget,
  onMake,
  onCancel,
  isWorking,
  progress,
}: EditorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const selected = PLATFORMS.filter((platform) => options.targets[platform.id])
  const count = selected.length
  const maxStart = source.duration ? Math.max(0, Math.min(source.duration - 0.2, 60)) : 0
  const showTrim = source.animated && maxStart > 0.3
  const start = Math.min(options.start, maxStart || options.start)
  const backgroundLabel =
    BACKGROUNDS.find((background) => background.value === options.background)?.label ?? 'Transparent'
  const fitHint = FIT_OPTIONS.find((option) => option.value === options.fit)?.hint ?? ''

  useEffect(() => {
    const video = videoRef.current
    if (source.kind === 'video' && video) {
      video.currentTime = start
    }
  }, [source.kind, start])

  useEffect(() => {
    if (!videoRef.current) return

    const handleSeeked = () => {
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        video.play().catch(() => {})
      }
    }

    const video = videoRef.current
    video.addEventListener('seeked', handleSeeked)

    return () => {
      video.removeEventListener('seeked', handleSeeked)
    }
  }, [videoRef])

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Eyebrow>02 — Shape it</Eyebrow>
          <h2 className="mt-2 font-display text-[26px] font-semibold leading-tight">
            Make it fit the chat.
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sand-2 bg-cream/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
          <Play size={11} />
          Live preview
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-7">
        <div>
          <div
            className={`relative aspect-square overflow-hidden rounded-3xl border border-sand-2/70 shadow-soft ${options.background === 'transparent' ? 'checker' : ''}`}
            style={options.background !== 'transparent' ? { backgroundColor: options.background } : undefined}
          >
            {source.kind === 'video' ? (
              <video
                ref={videoRef}
                key={source.objectUrl}
                src={source.objectUrl}
                autoPlay
                loop
                muted
                playsInline
                controls
                aria-label="Preview of your video"
                className={`absolute inset-0 h-full w-full ${options.fit === 'fill' ? 'object-cover' : 'object-contain'}`}
                onLoadedMetadata={(event) => {
                  if (start > 0) event.currentTarget.currentTime = Math.min(start, event.currentTarget.duration - 0.05)
                  event.currentTarget.play().catch(() => {})
                }}
              />
            ) : (
              <img
                key={`${source.objectUrl}-${start}-${options.fit}-${options.background}`}
                src={source.objectUrl}
                alt="Preview of your sticker source"
                className={`absolute inset-0 h-full w-full ${options.fit === 'fill' ? 'object-cover' : 'object-contain'}`}
              />
            )}

            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-white/40 bg-ink/65 px-2.5 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-sm">
                {source.width > 0 ? `${source.width}×${source.height}` : 'Source'}
                {source.animated && source.duration ? ` · ${formatSeconds(source.duration)}` : ''}
              </span>
              <span className="rounded-full border border-white/40 bg-ink/65 px-2.5 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-sm">
                {formatBytes(source.size)}
              </span>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-ink-2/75">
            The export is square — this preview shows the whole source so you can see what will be
            cropped.
          </p>
        </div>

        <div className="min-w-0">
          <div>
            <p className="text-[13px] font-semibold text-ink">Framing</p>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-full border border-sand-2/70 bg-sand/50 p-1">
              {FIT_OPTIONS.map((option) => {
                const active = options.fit === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onPatch({ fit: option.value })}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-2 text-[12.5px] font-semibold transition-all duration-200 ${
                      active
                        ? 'bg-paper text-ink shadow-soft'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug text-ink-2/80">{fitHint}</p>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-ink">Background</p>
              <span className="text-[11.5px] text-ink-2">{backgroundLabel}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              {BACKGROUNDS.map((background) => {
                const active = options.background === background.value
                return (
                  <button
                    key={background.value}
                    type="button"
                    onClick={() => onPatch({ background: background.value })}
                    title={background.label}
                    aria-label={`${background.label} background`}
                    aria-pressed={active}
                    className={`relative h-9 w-9 rounded-full border transition-all duration-200 ${
                      active
                        ? 'border-clay ring-2 ring-clay/35 ring-offset-2 ring-offset-paper'
                        : 'border-sand-2 hover:scale-105'
                    } ${background.value === 'transparent' ? 'checker checker-sm' : ''}`}
                    style={background.style ? { backgroundColor: background.style } : undefined}
                  >
                    {background.value === 'transparent' ? (
                      <span
                        aria-hidden
                        className="absolute inset-0 grid place-items-center text-clay/80"
                      >
                        <span className="h-[1.5px] w-6 -rotate-45 rounded-full bg-clay/70" />
                      </span>
                    ) : null}
                  </button>
                )
              })}
              <span className="ml-1 text-[11px] leading-tight text-ink-2/70">
                shows behind
                <br />
                transparent areas
              </span>
            </div>
          </div>

          {showTrim ? (
            <div className="mt-5 rounded-2xl border border-sand-2/60 bg-cream/45 px-3.5 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                  <Scissors size={13} className="text-clay" />
                  Start at
                </p>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-ink">
                    {start.toFixed(1)}s
                  </span>
                  {start > 0 ? (
                    <button
                      type="button"
                      onClick={() => onPatch({ start: 0 })}
                      className="text-[11px] font-medium text-clay underline-offset-2 hover:underline"
                    >
                      reset
                    </button>
                  ) : null}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={maxStart}
                step={0.1}
                value={start}
                aria-label="Start time"
                onChange={(event) => {
                  const nextStart = Number(event.target.value)
                  onPatch({ start: nextStart })
                  if (videoRef.current) {
                    videoRef.current.currentTime = nextStart
                    videoRef.current.play().catch(() => {})
                  }
                }}
                style={rangeStyle((start / maxStart) * 100)}
                className="mt-2.5"
              />
              <p className="mt-1 text-[10.5px] leading-relaxed text-ink-2/75">
                Animated clips are trimmed automatically to WhatsApp’s 8-second limit.
              </p>
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-sand-2/50 bg-cream/40 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-2/80">
              {source.animated
                ? 'Long clips are trimmed automatically to each chat’s limit.'
                : 'Still image — the first frame becomes the sticker.'}
            </p>
          )}

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-ink">Send it to</p>
              <span className="text-[11.5px] text-ink-2">
                {count === 0 ? 'pick at least one' : `${count} selected`}
              </span>
            </div>

            <div className="mt-2 space-y-2">
              {PLATFORMS.map((platform) => {
                const checked = options.targets[platform.id]
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => onToggleTarget(platform.id)}
                    aria-pressed={checked}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 ${
                      checked
                        ? 'border-clay/35 bg-clay/[0.055]'
                        : 'border-sand-2/60 bg-paper hover:border-sand-2 hover:bg-cream/40'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked
                          ? 'border-clay bg-clay text-paper'
                          : 'border-sand-2 bg-paper text-transparent'
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: platform.accent }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-[13.5px] font-semibold text-ink">{platform.name}</span>
                        <span className="rounded-full bg-sand/80 px-1.5 py-0.5 text-[10px] font-medium text-ink-2">
                          {formatFor(platform, source.animated)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-2/80">
                        {limitLabel(platform, source.animated)}
                        {source.animated ? ' · loops' : ' · still'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-5">
            {isWorking && progress ? (
              <div className="rounded-2xl border border-clay/20 bg-cream/70 p-4" aria-live="polite">
                <div className="flex items-start justify-between gap-3 text-[12.5px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{progress.label}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-clay">
                    {Math.round(progress.fraction * 100)}%
                  </span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand-2/80">
                  <div
                    className="h-full rounded-full bg-clay transition-[width] duration-300 ease-out"
                    style={{ width: `${Math.max(3, Math.round(progress.fraction * 100))}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-ink-2">
                  <span>Runs on your device — keep this tab open.</span>
                  <button type="button" onClick={onCancel} className={btnQuiet}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onMake}
                disabled={count === 0 || isWorking}
                className={`${btnPrimary} w-full`}
              >
                {isWorking ? <LoaderCircle size={17} className="animate-spin" /> : null}
                {isWorking
                  ? 'Getting ready…'
                  : `Make ${count || ''} sticker${count === 1 ? '' : 's'}`}
                {!isWorking ? <ArrowRight size={17} /> : null}
              </button>
            )}

            <p className="mt-2.5 flex items-start justify-center gap-1.5 text-center text-[10.5px] leading-relaxed text-ink-2/70">
              <Lock size={11} className="mt-0.5 shrink-0" />
              First run downloads a ~31 MB engine that stays cached on your device. No uploads.
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}
