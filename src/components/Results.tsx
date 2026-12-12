import { useMemo, useState } from 'react'
import {
  ChevronDown,
  CircleCheck,
  Download,
  Lock,
  MessageCircle,
  RotateCcw,
  Share2,
  TriangleAlert,
} from 'lucide-react'
import type { StickerResult } from '../types'
import { PLATFORM_BY_ID, formatFor, maxBytesFor, stepsFor } from '../lib/platforms'
import { formatBytes, formatSeconds } from '../lib/format'
import { canShareFile, downloadBlob, makeShareFile, shareFile } from '../lib/share'
import { Eyebrow, btnPrimary, btnSecondary } from './ui'

interface ResultsProps {
  results: StickerResult[]
  onEdit: () => void
  onStartOver: () => void
}

export function Results({ results, onEdit, onStartOver }: ResultsProps) {
  const shareable = useMemo(
    () =>
      results.map((result) => {
        const file = makeShareFile(result.blob, result.fileName, result.mime)
        return canShareFile(file)
      }),
    [results],
  )

  return (
    <section id="results" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pt-8 sm:px-8 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>03 — Send</Eyebrow>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[34px]">
            Ready to stick.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-2">
            These files live only in this tab. Download the ones you need before you close it.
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
        {results.map((result, index) => (
          <ResultCard key={result.platform} result={result} canShare={shareable[index]} />
        ))}
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-2/70">
        <Lock size={11} />
        Nothing is saved anywhere. These downloads are yours alone.
      </p>
    </section>
  )
}

function ResultCard({ result, canShare }: { result: StickerResult; canShare: boolean }) {
  const platform = PLATFORM_BY_ID[result.platform]
  const [shareNote, setShareNote] = useState<string | null>(null)
  const steps = stepsFor(platform, result.animated)
  const format = formatFor(platform, result.animated)

  async function handleShare() {
    const file = makeShareFile(result.blob, result.fileName, result.mime)
    const outcome = await shareFile(file, `${platform.name} sticker`)
    if (outcome === 'unsupported') {
      setShareNote('Sharing isn’t available in this browser — download instead.')
    }
  }

  function handleDownload() {
    downloadBlob(result.blob, result.fileName)
  }

  return (
    <article className="animate-rise flex flex-col overflow-hidden rounded-3xl border border-sand-2/70 bg-paper shadow-soft">
      <div className="flex items-center gap-2 px-4 pt-4">
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: platform.accent }}
        />
        <h3 className="text-sm font-semibold text-ink">{platform.name}</h3>
        <span className="rounded-full bg-sand/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {result.animated ? 'Animated' : 'Still'}
        </span>
        <span
          className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
            result.withinLimit
              ? 'bg-olive/10 text-olive'
              : 'bg-honey/15 text-clay-2'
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
            aria-label={`${platform.name} sticker preview`}
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <img
            key={result.url}
            src={result.url}
            alt={`${platform.name} sticker preview`}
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
        <p className="truncate text-[11.5px] font-medium text-ink-2" title={result.fileName}>
          {result.fileName}
        </p>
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

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={handleDownload} className={`${btnPrimary} px-3 py-2.5 text-[12.5px]`}>
            <Download size={14} />
            Download
          </button>
          {canShare ? (
            <button type="button" onClick={handleShare} className={`${btnSecondary} px-3 py-2.5 text-[12.5px]`}>
              <Share2 size={14} />
              Share
            </button>
          ) : (
            <span className="inline-flex items-center justify-center rounded-full border border-sand-2 bg-cream/40 px-3 py-2.5 text-[11px] font-medium text-ink-2/60">
              Save, then send
            </span>
          )}
        </div>

        {shareNote ? <p className="mt-1.5 text-[10.5px] text-clay">{shareNote}</p> : null}

        {platform.id === 'whatsapp' ? (
          <div className="mt-3 border-t border-sand-2/50 pt-3">
            <a
              href="https://wa.me/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${btnSecondary} w-full px-3 py-2.5 text-[12.5px]`}
            >
              <MessageCircle size={14} />
              Open WhatsApp
            </a>
            <p className="mt-2 text-[10.5px] leading-relaxed text-ink-2/70">
              Download the WebP, then open WhatsApp to send it. Sticker packs still need a one-time
              import through a free sticker app.
            </p>
          </div>
        ) : (
          <details className="group mt-3 border-t border-sand-2/50 pt-2">
            <summary className="flex items-center justify-between gap-2 rounded-lg py-1 text-[11.5px] font-semibold text-clay">
              How to add to {platform.name}
              <ChevronDown size={14} className="transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-ink-2">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-2 text-[10.5px] leading-relaxed text-ink-2/70">{platform.tip}</p>
          </details>
        )}
      </div>
    </article>
  )
}
