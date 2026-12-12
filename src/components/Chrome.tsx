import { Lock, Sparkles } from 'lucide-react'
import { PLATFORMS } from '../lib/platforms'
import { Logo } from './ui'

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-sand-2/50 bg-cream/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <a href="#top" className="group flex items-center gap-2.5">
          <Logo size={32} />
          <span className="font-display text-[23px] font-semibold leading-none tracking-[-0.02em] text-ink">
            peel
          </span>
          <span className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-2/70 sm:inline">
            sticker studio
          </span>
        </a>

        <nav className="flex items-center gap-1 text-sm text-ink-2" aria-label="Main">
          <a
            href="#how"
            className="hidden rounded-full px-3 py-2 transition-colors hover:bg-sand/60 hover:text-ink sm:inline-flex"
          >
            How it works
          </a>
          <a
            href="#privacy"
            className="hidden rounded-full px-3 py-2 transition-colors hover:bg-sand/60 hover:text-ink sm:inline-flex"
          >
            Privacy
          </a>
          <a
            href="#faq"
            className="hidden rounded-full px-3 py-2 transition-colors hover:bg-sand/60 hover:text-ink md:inline-flex"
          >
            Questions
          </a>
          <span className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-olive/25 bg-olive/[0.08] px-3 py-1.5 text-[11px] font-semibold text-olive">
            <Lock size={12} />
            On-device
          </span>
        </nav>
      </div>
    </header>
  )
}

export function Hero() {
  return (
    <section id="top" className="mx-auto w-full max-w-6xl px-5 pb-7 pt-10 sm:px-8 sm:pb-10 sm:pt-14">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-clay/20 bg-clay/[0.06] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-clay">
          <Sparkles size={13} />
          Free · private · no sign-up
        </span>

        <h1 className="mt-5 font-display text-[clamp(2.7rem,7.5vw,4.7rem)] font-semibold leading-[0.96] tracking-[-0.035em] text-ink">
          Turn any clip
          <br />
          into a <span className="italic text-clay">sticker</span>.
        </h1>

        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-2">
          Drop a GIF, a video, or paste a link. Peel shapes it for WhatsApp, Telegram and iMessage
          in a few seconds — right in your browser, with nothing uploaded or stored.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {PLATFORMS.map((platform) => (
            <span
              key={platform.id}
              className="inline-flex items-center gap-2 rounded-full border border-sand-2/80 bg-paper/70 px-3 py-1.5 text-[12.5px] font-medium text-ink-2"
            >
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: platform.accent }}
              />
              {platform.name}
            </span>
          ))}
          <span className="text-[12.5px] text-ink-2/80">iPhone, Android, Mac & PC</span>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-sand-2/60 bg-cream/60">
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-ink">
              <Logo size={26} />
              <span className="font-display text-xl font-semibold tracking-tight">peel</span>
            </div>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-2">
              A small, warm tool for turning clips into stickers. No accounts, no uploads, no
              analytics. Close the tab and it’s gone.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
            <a href="#how" className="transition-colors hover:text-clay">
              How it works
            </a>
            <a href="#privacy" className="transition-colors hover:text-clay">
              Privacy
            </a>
            <a href="#faq" className="transition-colors hover:text-clay">
              Questions
            </a>
            <a href="#top" className="transition-colors hover:text-clay">
              Back to top
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-sand-2/50 pt-5 text-[11.5px] leading-relaxed text-ink-2/80 sm:flex-row sm:items-center sm:justify-between">
          <p>Built by Arun P with React, Tailwind and FFmpeg.wasm. Not affiliated with WhatsApp, Telegram or Apple.</p>
          <p className="inline-flex items-center gap-1.5">
            <Lock size={12} />
            Files stay in your browser
          </p>
        </div>
      </div>
    </footer>
  )
}
