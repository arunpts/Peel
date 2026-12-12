import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ClipboardPaste,
  Film,
  Image as ImageIcon,
  Info,
  Link2,
  LoaderCircle,
  Lock,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react'
import type { SourceMedia } from '../types'
import { formatBytes, formatSeconds } from '../lib/format'
import { sourceHint } from '../lib/remote'
import { Card, ErrorNote, Eyebrow, btnSecondary } from './ui'

interface AddMediaProps {
  source: SourceMedia | null
  onFile: (file: File) => Promise<unknown> | void
  onUrl: (url: string) => Promise<void> | void
  isFetching: boolean
  fetchStatus: string | null
  error: string | null
  errorHint: string | null
  notice: string | null
  onDismissError: () => void
  onClear: () => void
  allowRelay: boolean
  onAllowRelay: (value: boolean) => void
  locked: boolean
}

const ACCEPT =
  'image/gif,image/png,image/jpeg,image/webp,image/apng,video/mp4,video/webm,video/quicktime,video/x-m4v,.gif,.png,.jpg,.jpeg,.webp,.apng,.mp4,.webm,.mov,.m4v'

export function AddMedia({
  source,
  onFile,
  onUrl,
  isFetching,
  fetchStatus,
  error,
  errorHint,
  notice,
  onDismissError,
  onClear,
  allowRelay,
  onAllowRelay,
  locked,
}: AddMediaProps) {
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      setBusy(true)
      try {
        await onFile(file)
      } finally {
        setBusy(false)
      }
    },
    [onFile],
  )

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (locked) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }

      const file = event.clipboardData?.files?.[0]
      if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
        event.preventDefault()
        void handleFile(file)
        return
      }

      const text = event.clipboardData?.getData('text/plain')?.trim() ?? ''
      if (/^https?:\/\/\S+$/i.test(text)) {
        setLinkOpen(true)
        setLinkValue(text)
        window.setTimeout(() => linkInputRef.current?.focus(), 50)
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [handleFile, locked])

  useEffect(() => {
    if (source) {
      setLinkOpen(false)
      setLinkValue('')
    }
  }, [source])

  function handleDrop(event: React.DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (locked) return
    const file = event.dataTransfer.files?.[0]
    void handleFile(file)
  }

  async function handleSubmitLink(event: React.FormEvent) {
    event.preventDefault()
    if (!linkValue.trim()) return
    await onUrl(linkValue.trim())
  }

  const working = busy || isFetching || locked

  if (source) {
    return (
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Eyebrow>01 — Add your media</Eyebrow>
            <h2 className="mt-2 font-display text-[26px] font-semibold leading-tight">
              Nice, that one’s loaded.
            </h2>
          </div>
          <span className="hidden rounded-full border border-sand-2 bg-cream/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2 sm:inline-flex">
            Step 1 of 3
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-sand-2/70 bg-cream/50 p-3 sm:flex-row sm:items-center">
          <div className="checker checker-sm relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-sand-2/60">
            {source.kind === 'video' ? (
              <video
                src={source.objectUrl}
                muted
                loop
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <img
                src={source.objectUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{source.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-2">
              <span>{sourceHint(source)}</span>
              {source.width > 0 && source.height > 0 ? (
                <span>
                  {source.width}×{source.height}
                </span>
              ) : null}
              {source.animated && source.duration ? <span>{formatSeconds(source.duration)}</span> : null}
              <span>{formatBytes(source.size)}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={working}
              className={btnSecondary}
            >
              <RefreshCw size={15} />
              Replace
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={working}
              aria-label="Remove file"
              className="rounded-full p-2.5 text-ink-2 transition-colors hover:bg-sand/70 hover:text-ink disabled:opacity-40"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-ink-2/80">
          <Lock size={12} />
          This file never left your device.
        </p>

        {notice ? (
          <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-olive/[0.08] px-3 py-2 text-[11px] leading-snug text-olive">
            <Info size={12} className="mt-0.5 shrink-0" />
            {notice}
          </p>
        ) : null}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => {
            void handleFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Eyebrow>01 — Add your media</Eyebrow>
          <h2 className="mt-2 font-display text-[26px] font-semibold leading-tight">
            What are we sticking?
          </h2>
        </div>
        <span className="hidden rounded-full border border-sand-2 bg-cream/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2 sm:inline-flex">
          Step 1 of 3
        </span>
      </div>

      <div
        className={`mt-5 rounded-3xl border-2 border-dashed transition-colors duration-200 ${
          dragging ? 'border-clay bg-sand/50' : 'border-sand-2 bg-cream/40 hover:border-clay/50 hover:bg-cream/70'
        }`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false)
        }}
        onDrop={handleDrop}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={working}
          className="flex w-full flex-col items-center justify-center gap-3 px-6 py-9 text-center sm:py-12"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-sand-2 bg-paper text-clay shadow-soft">
            {working ? <LoaderCircle size={24} className="animate-spin" /> : <Upload size={24} />}
          </span>
          <span className="font-display text-xl font-semibold text-ink sm:text-[22px]">
            {working ? 'Reading your file…' : 'Drop a GIF or video here'}
          </span>
          <span className="max-w-sm text-[13px] leading-relaxed text-ink-2">
            or click to browse. GIF, MP4, MOV, WebM, PNG, JPG or WebP — up to 150 MB.
          </span>
          <span className="mt-1 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-ink-2/70">
            <span className="inline-flex items-center gap-1 rounded-full bg-sand/70 px-2 py-1">
              <ImageIcon size={11} /> GIF / image
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sand/70 px-2 py-1">
              <Film size={11} /> Video clip
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sand/70 px-2 py-1">
              <ClipboardPaste size={11} /> Paste anything
            </span>
          </span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
        <button
          type="button"
          onClick={() => {
            if (locked) return
            setLinkOpen((open) => !open)
            window.setTimeout(() => linkInputRef.current?.focus(), 60)
          }}
          disabled={locked}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-medium transition-colors hover:bg-sand/60 hover:text-ink disabled:opacity-40"
        >
          <Link2 size={13} />
          Paste a GIF link instead
        </button>
        <span className="text-ink-2/60">or press Ctrl / ⌘ + V</span>
      </div>

      {linkOpen ? (
        <div className="mt-3 animate-rise rounded-2xl border border-sand-2/70 bg-cream/50 p-3.5">
          <form onSubmit={handleSubmitLink} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Link2
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2/50"
              />
              <input
                ref={linkInputRef}
                type="url"
                inputMode="url"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={linkValue}
                onChange={(event) => setLinkValue(event.target.value)}
                placeholder="https://media.giphy.com/…/giphy.gif"
                aria-label="GIF or video link"
                className="w-full rounded-xl border border-sand-2 bg-paper py-3 pl-10 pr-3 text-sm text-ink placeholder:text-ink-2/40 focus:border-clay/50 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isFetching || locked || !linkValue.trim()}
              className={`${btnSecondary} h-[46px] shrink-0`}
            >
              {isFetching ? <LoaderCircle size={16} className="animate-spin" /> : null}
              {isFetching ? 'Fetching…' : 'Fetch'}
            </button>
          </form>

          <p className="mt-2 text-[11.5px] leading-relaxed text-ink-2/80">
            Direct image or video links work best. Page links are supported too when they expose a
            GIF preview.
          </p>

          <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-[11.5px] leading-snug text-ink-2">
            <input
              type="checkbox"
              checked={allowRelay}
              onChange={(event) => onAllowRelay(event.target.checked)}
              disabled={locked}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#bc5c36]"
            />
            <span>
              Use a relay when a site blocks direct downloads. The relay streams the file through
              without storing it — turn this off to keep every request on your device.
            </span>
          </label>
        </div>
      ) : null}

      {fetchStatus ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-ink-2">
          <LoaderCircle size={13} className="animate-spin" />
          {fetchStatus}
        </p>
      ) : null}

      {error ? (
        <div className="mt-3">
          <ErrorNote message={error} hint={errorHint ?? undefined} onDismiss={onDismissError} />
        </div>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </Card>
  )
}
