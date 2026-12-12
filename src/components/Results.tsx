import { CircleCheck, Lock, RotateCcw, TriangleAlert } from 'lucide-react'
import type { StickerResult } from '../types'
import { PLATFORM_BY_ID, formatFor, maxBytesFor } from '../lib/platforms'
import { formatBytes, formatSeconds } from '../lib/format'
import { Eyebrow, btnSecondary } from './ui'

interface ResultsProps {
  results: StickerResult[]
  onEdit: () => void
  onStartOver: () => void
}

export function Results({ results, onEdit, onStartOver }: ResultsProps) {
  return (
    <section id="results" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pt-8 sm:px-8 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>03 — Output</Eyebrow>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[34px]">
            Ready to stick.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-2">
            Your converted sticker is shown below as a separate moving output.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onEdit} className={btnSecondary}>
            <RotateCcw size={14} />
            Tune it again
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="rounded-full px-3 py-2.5 text-sm font-medium text-ink-2 transition-colors hover:bg-sand/60 hover:text-ink"
          >
            Start over
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {results.map((result) => (
          <ResultCard key={result.platform} result={result} />
        ))}
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-2/70">
        <Lock size={11} />
        Nothing is saved anywhere. This output only exists in this tab.
      </p>
    </section>
  )
}

function ResultCard({ result }: { result: StickerResult }) {
  const platform = PLATFORM_BY_ID[result.platform]
  const format = formatFor(platform, result.animated)

  return (
    <article className="animate-rise flex flex-col overflow-hidden rounded-3xl border border-sand-2/70 bg-paper shadow-soft">
      <div className="flex items-center gap-2 px-4 pt-4">
        <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: platform.accent }} />
        <h3 className="text-sm font-semibold text-ink">Converted output</h3>
        <span className="rounded-full bg-sand/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {result.animated ? 'Animated' : 'Still'}
        </span>
        <span
          className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
            result.withinLimit ? 'bg-olive/10 text-olive' : 'bg-honey/15 text-clay-2'
          }`}
        >
          {result.withinLimit ? <CircleCheck size={11} /> : <TriangleAlert size={11} />}
          {result.withinLimit ? 'Fits' : 'Over limit'}
        </span>
      </div>

      <div className="checker relative m-4 mb-3 aspect-square overflow-hidden rounded-2xl border border-sand-2/60">
        {result.mime === 'video/webm' ? (
          <video
            key={result.url}
            src={result.url}
            autoPlay
            loop
            muted
            playsInline
            aria-label="Converted sticker preview"
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <img
            key={result.url}
            src={result.url}
            alt="Converted sticker preview"
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur-sm">
          {formatBytes(result.bytes)}
        </span>
        <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur-sm">
          {format}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4">
        <p className="text-[11.5px] font-medium text-ink-2">Converted GIF output</p>
        <p className="mt-0.5 text-[11px] text-ink-2/70">
          {result.width}×{result.height}
          {result.animated ? ` · ${formatSeconds(result.duration)}` : ''}
          {' · '}
          {result.withinLimit ? 'within' : 'over'} {formatBytes(maxBytesFor(platform, result.animated))}
        </p>
        {result.note ? (
          <p className="mt-2 rounded-lg bg-honey/[0.12] px-2.5 py-1.5 text-[10.5px] leading-snug text-ink-2">
            {result.note}
          </p>
        ) : null}
      </div>
    </article>
  )
}
