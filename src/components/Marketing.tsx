import {
  Check,
  Film,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import { Eyebrow } from './ui'

const STEPS = [
  {
    icon: Upload,
    title: 'Add a clip',
    copy: 'Drop a GIF or short video, paste one from your clipboard, or pull in a link.',
  },
  {
    icon: Sparkles,
    title: 'Shape it',
    copy: 'Choose framing, a background and where the clip should start. Limits are handled for you.',
  },
  {
    icon: Send,
    title: 'Send it',
    copy: 'Download or share the exact files WhatsApp, Telegram and iMessage expect.',
  },
]

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto w-full max-w-6xl px-5 pt-14 sm:px-8 sm:pt-20">
      <div className="max-w-2xl">
        <Eyebrow>How it works</Eyebrow>
        <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">
          Three taps to a sticker.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          No desktop software, no file-size maths, no watermark. The boring parts are handled.
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          return (
            <div
              key={step.title}
              className="relative rounded-3xl border border-sand-2/60 bg-paper/70 p-5 transition-colors hover:border-sand-2"
            >
              <span className="absolute right-4 top-4 font-display text-[13px] font-semibold text-sand-2">
                0{index + 1}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sand/80 text-clay">
                <Icon size={18} />
              </span>
              <h3 className="mt-3.5 font-display text-lg font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{step.copy}</p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-ink-2/80">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sand-2/60 bg-cream/50 px-2.5 py-1">
          <Film size={11} /> GIFs, MP4, MOV, WebM, PNG, JPG, WebP
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sand-2/60 bg-cream/50 px-2.5 py-1">
          <Lock size={11} /> 100% in-browser
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sand-2/60 bg-cream/50 px-2.5 py-1">
          <Check size={11} /> Free, forever
        </span>
      </div>
    </section>
  )
}

const FACTS = [
  { label: 'Your file', value: 'Stays in this tab' },
  { label: 'The engine', value: 'Downloaded once, cached locally' },
  { label: 'The result', value: 'A temporary blob, gone on close' },
  { label: 'Link relay', value: 'Optional, streams only' },
]

export function Privacy() {
  return (
    <section id="privacy" className="mx-auto w-full max-w-6xl px-5 pt-14 sm:px-8 sm:pt-20">
      <div className="overflow-hidden rounded-4xl border border-clay/15 bg-gradient-to-br from-sand/75 via-cream to-cream p-6 shadow-soft sm:p-9">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-clay/20 bg-paper/80 text-clay">
              <ShieldCheck size={20} />
            </span>
            <h2 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">
              Private by design, not by promise.
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-2">
              There is no server here to store your files. The conversion engine is downloaded to
              your browser and does all the work locally.
            </p>
            <ul className="mt-4 space-y-2.5">
              {[
                'No uploads, accounts, cookies or analytics.',
                'FFmpeg runs in a WebAssembly sandbox inside this tab.',
                'Output files exist only as temporary blobs — close the tab and they’re gone.',
                'Only if a site blocks direct downloads, an optional relay streams the link through without storing it.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-olive/15 text-olive">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-sand-2/70 bg-paper/75 p-4 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-2/70">
              What runs where
            </p>
            <dl className="mt-3 divide-y divide-sand-2/50">
              {FACTS.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-[12px] text-ink-2">{fact.label}</dt>
                  <dd className="text-right text-[12px] font-medium text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 rounded-xl bg-cream/80 px-3 py-2 text-[10.5px] leading-relaxed text-ink-2/80">
              Tip: the engine is cached with the browser’s Cache API, so repeat visits skip the
              download. Clear site data to remove it.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

const FAQS = [
  {
    q: 'Is it really free?',
    a: 'Yes. No account, no credit card, no watermark and no export limit. The site is a static page and the conversion runs on your device, so there is nothing to pay for.',
  },
  {
    q: 'Where do my GIFs and videos go?',
    a: 'Nowhere. They are read as bytes in this tab and handed to FFmpeg.wasm. Nothing is sent to a server, and nothing is written to local storage. Reloading or closing the page wipes everything.',
  },
  {
    q: 'Why are Telegram stickers so small?',
    a: 'Telegram video stickers must be 512 × 512, max 3 seconds and under 256 KB. Peel trims and compresses to hit those limits. WhatsApp allows 8 seconds and 500 KB; iMessage gets a higher-quality GIF.',
  },
  {
    q: 'Can I add the sticker to WhatsApp from here?',
    a: 'Not directly — WhatsApp doesn’t let websites write into your sticker packs. Download the WebP, use “Open WhatsApp” to jump into the app, then import it once through a free sticker app. It will then appear in WhatsApp’s sticker drawer.',
  },
  {
    q: 'Which phones and browsers work?',
    a: 'Chrome, Edge, Safari 16.4+ and Firefox on recent phones and computers. Very large or long videos can run out of memory on older iPhones, so keep clips short.',
  },
  {
    q: 'What if a link won’t load?',
    a: 'Many hosts block cross-origin downloads. Turn on the relay in the link box, or open the GIF, copy its image address, and paste that. You can always save the file and drop it in.',
  },
]

export function Faq() {
  return (
    <section id="faq" className="mx-auto w-full max-w-3xl px-5 pt-14 sm:px-8 sm:pt-20">
      <div className="text-center">
        <Eyebrow className="justify-center">Good to know</Eyebrow>
        <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">
          Small questions.
        </h2>
      </div>

      <div className="mt-6 divide-y divide-sand-2/60 overflow-hidden rounded-3xl border border-sand-2/60 bg-paper/70">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group px-5 py-1">
            <summary className="flex items-center justify-between gap-4 py-4 text-[13.5px] font-semibold text-ink">
              {faq.q}
              <span className="faq-chevron flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sand/80 text-clay transition-transform duration-200">
                +
              </span>
            </summary>
            <p className="pb-4 pr-8 text-[12.5px] leading-relaxed text-ink-2">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
