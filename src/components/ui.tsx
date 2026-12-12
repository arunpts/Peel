import type { CSSProperties, ReactNode } from 'react'
import { TriangleAlert, X } from 'lucide-react'

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-full bg-clay px-6 py-3.5 text-[15px] font-semibold text-paper shadow-soft transition-colors duration-200 hover:bg-clay-2 active:translate-y-px disabled:pointer-events-none disabled:opacity-45'

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-full border border-sand-2 bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors duration-200 hover:border-clay/40 hover:bg-cream active:translate-y-px disabled:pointer-events-none disabled:opacity-45'

export const btnQuiet =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-sand/60 hover:text-ink'

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-clay ${className}`}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-clay/70" aria-hidden />
      {children}
    </p>
  )
}

export function Card({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <section
      id={id}
      className={`relative rounded-4xl border border-sand-2/70 bg-paper/90 p-5 shadow-soft backdrop-blur-[2px] sm:p-7 ${className}`}
    >
      {children}
    </section>
  )
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_2px_6px_rgba(120,60,30,0.18)]"
    >
      <path d="M11 11h42v29.5L40.5 53H11z" fill="#bc5c36" />
      <path d="M53 40.5C40 40.5 40.5 41 40.5 53z" fill="#e8b04b" />
      <path d="M40.5 40.5c0 6.5-4 12.5-12.5 12.5 9.5 0 12.5-4.5 12.5-12.5z" fill="#f9dcae" opacity=".5" />
      <circle cx="24.5" cy="27" r="3.1" fill="#fdf6ec" />
      <circle cx="38" cy="27" r="3.1" fill="#fdf6ec" />
      <path
        d="M24 36.5c2.2 2.5 4.9 3.8 7.8 3.8 3 0 5.7-1.3 7.9-3.8"
        fill="none"
        stroke="#fdf6ec"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ErrorNote({
  message,
  hint,
  onDismiss,
}: {
  message: string
  hint?: string
  onDismiss?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-clay/25 bg-clay/[0.06] px-4 py-3 text-sm text-ink"
    >
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-clay" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{message}</p>
        {hint ? <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{hint}</p> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded-full p-1 text-ink-2 transition-colors hover:bg-sand/70 hover:text-ink"
        >
          <X size={16} />
        </button>
      ) : null}
    </div>
  )
}

export function rangeStyle(percent: number): CSSProperties {
  return { '--range-progress': `${Math.max(0, Math.min(100, percent))}%` } as CSSProperties
}

export function BetaPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-clay/20 bg-clay/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-clay">
      {children}
    </span>
  )
}
