import { useCallback, useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { Header, Hero, Footer } from './components/Chrome'
import { AddMedia } from './components/AddMedia'
import { Editor } from './components/Editor'
import { Results } from './components/Results'
import { Faq, HowItWorks, Privacy } from './components/Marketing'
import { ErrorNote } from './components/ui'
import type {
  ConversionOptions,
  PlatformId,
  SourceMedia,
  StickerResult,
} from './types'
import { PLATFORMS } from './lib/platforms'
import { readSourceFile } from './lib/media'
import { loadRemoteMedia, RemoteMediaError } from './lib/remote'
import { ConversionCancelled, makeStickers, terminateEngine, type MakeProgress } from './lib/ffmpeg'

const DEFAULT_OPTIONS: ConversionOptions = {
  fit: 'fill',
  background: 'transparent',
  start: 0,
  targets: { whatsapp: true },
}

type Phase = 'idle' | 'working' | 'done'
type UiError = { message: string; hint?: string } | null

function fileError(error: unknown): { message: string; hint?: string } {
  if (error instanceof RemoteMediaError) {
    return { message: error.message, hint: error.hint }
  }
  if (error instanceof Error) {
    return { message: error.message }
  }
  return { message: 'That file couldn’t be opened.', hint: 'Try another GIF or clip.' }
}

function friendlyError(error: unknown): { message: string; hint?: string } {
  const raw = error instanceof Error ? error.message : String(error)
  if (/memory|out of bounds|allocation|buffer/i.test(raw)) {
    return {
      message: 'That file was too heavy for this device.',
      hint: 'Try a shorter clip, a smaller GIF, or a newer browser.',
    }
  }
  if (/failed to fetch|networkerror|load failed|importing/i.test(raw)) {
    return {
      message: 'Couldn’t load the sticker engine.',
      hint: 'Check your connection and try again — the engine downloads once and is cached.',
    }
  }
  return {
    message: 'The conversion couldn’t finish.',
    hint: raw.slice(0, 180) || 'Try a different file or a shorter clip.',
  }
}

export default function App() {
  const [source, setSource] = useState<SourceMedia | null>(null)
  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_OPTIONS)
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState<MakeProgress | null>(null)
  const [results, setResults] = useState<StickerResult[]>([])
  const [loadError, setLoadError] = useState<UiError>(null)
  const [makeError, setMakeError] = useState<UiError>(null)
  const [fetchStatus, setFetchStatus] = useState<string | null>(null)
  const [fetchNotice, setFetchNotice] = useState<string | null>(null)
  const [isFetching, setIsFetching] = useState(false)
  const [allowRelay, setAllowRelay] = useState(true)

  const cancelledRef = useRef(false)
  const runIdRef = useRef(0)
  const studioRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!source) return
    return () => URL.revokeObjectURL(source.objectUrl)
  }, [source])

  useEffect(() => {
    return () => {
      for (const result of results) URL.revokeObjectURL(result.url)
    }
  }, [results])

  const applyMedia = useCallback((media: SourceMedia) => {
    setSource(media)
    setOptions((previous) => ({ ...previous, start: 0 }))
    setResults([])
    setPhase('idle')
  }, [])

  const acceptFile = useCallback(
    async (file: File): Promise<SourceMedia | null> => {
      setLoadError(null)
      setMakeError(null)
      setFetchNotice(null)
      try {
        const media = await readSourceFile(file)
        applyMedia(media)
        return media
      } catch (error) {
        setLoadError(fileError(error))
        return null
      }
    },
    [applyMedia],
  )

  const handleUrl = useCallback(
    async (url: string) => {
      setIsFetching(true)
      setLoadError(null)
      setFetchNotice(null)
      setFetchStatus('Trying the link…')

      const runId = runIdRef.current + 1
      runIdRef.current = runId
      cancelledRef.current = false

      try {
        const remote = await loadRemoteMedia(url, {
          allowRelay,
          onStatus: (message) => setFetchStatus(message),
        })
        const media = await acceptFile(remote.file)
        if (!media) return

        if (remote.usedRelay) {
          setFetchNotice('Fetched through a relay. The file was streamed and not stored.')
        }

        setFetchStatus(null)
        setMakeError(null)
        setResults([])
        setPhase('working')
        setProgress({ fraction: 0.01, label: 'Converting your sticker…' })

        const selected = PLATFORMS.filter((platform) => options.targets[platform.id])
        const output = await makeStickers(
          media,
          { ...options, platforms: selected },
          (update) => {
            if (runIdRef.current === runId) setProgress(update)
          },
          () => cancelledRef.current,
        )

        if (runIdRef.current !== runId) return
        setResults(output)
        setPhase('done')
        window.setTimeout(() => {
          document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 120)
      } catch (error) {
        if (runIdRef.current !== runId) return
        setFetchStatus(null)
        if (error instanceof RemoteMediaError) {
          setFetchNotice(null)
          setLoadError(fileError(error))
          setPhase('idle')
        } else {
          if (import.meta.env.DEV) console.error('[peel] conversion failed', error)
          if (!cancelledRef.current && !(error instanceof ConversionCancelled)) {
            setMakeError(friendlyError(error))
          }
          setPhase('idle')
        }
      } finally {
        setFetchStatus(null)
        setIsFetching(false)
        if (runIdRef.current === runId) setProgress(null)
      }
    },
    [acceptFile, allowRelay, options],
  )

  const handlePatch = useCallback((patch: Partial<ConversionOptions>) => {
    setOptions((previous) => ({ ...previous, ...patch }))
  }, [])

  const handleToggleTarget = useCallback((id: PlatformId) => {
    setOptions((previous) => ({
      ...previous,
      targets: { ...previous.targets, [id]: !previous.targets[id] },
    }))
  }, [])

  const clearSource = useCallback(() => {
    setSource(null)
    setOptions((previous) => ({ ...previous, start: 0 }))
    setResults([])
    setPhase('idle')
    setProgress(null)
    setLoadError(null)
    setMakeError(null)
    setFetchNotice(null)
  }, [])

  const scrollToStudio = useCallback(() => {
    window.setTimeout(() => {
      studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }, [])

  const handleMake = useCallback(async () => {
    if (!source) return
    const selected = PLATFORMS.filter((platform) => options.targets[platform.id])
    if (selected.length === 0) return

    const runId = runIdRef.current + 1
    runIdRef.current = runId
    cancelledRef.current = false
    setMakeError(null)
    setResults([])
    setPhase('working')
    setProgress({ fraction: 0.01, label: 'Warming up…' })

    try {
      const output = await makeStickers(
        source,
        { ...options, platforms: selected },
        (update) => {
          if (runIdRef.current === runId) setProgress(update)
        },
        () => cancelledRef.current,
      )
      if (runIdRef.current !== runId) return
      setResults(output)
      setPhase('done')
      window.setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
    } catch (error) {
      if (runIdRef.current !== runId) return
      if (import.meta.env.DEV) console.error('[peel] conversion failed', error)
      if (!cancelledRef.current && !(error instanceof ConversionCancelled)) {
        setMakeError(friendlyError(error))
      }
      setPhase('idle')
    } finally {
      if (runIdRef.current === runId) setProgress(null)
    }
  }, [options, source])

  const handleCancel = useCallback(() => {
    cancelledRef.current = true
    runIdRef.current += 1
    setProgress(null)
    setPhase('idle')
    terminateEngine()
  }, [])

  const handleEdit = useCallback(() => {
    setResults([])
    setPhase('idle')
    setMakeError(null)
    scrollToStudio()
  }, [scrollToStudio])

  const handleStartOver = useCallback(() => {
    clearSource()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [clearSource])

  const isWorking = phase === 'working'

  return (
    <div className="relative min-h-dvh">
      <Header />

      <main className="relative z-10">
        <Hero />

        <div
          id="studio"
          ref={studioRef}
          className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 sm:px-8"
        >
          <div className="space-y-4">
            <AddMedia
              source={source}
              onFile={acceptFile}
              onUrl={handleUrl}
              isFetching={isFetching}
              fetchStatus={fetchStatus}
              error={loadError?.message ?? null}
              errorHint={loadError?.hint ?? null}
              notice={fetchNotice}
              onDismissError={() => setLoadError(null)}
              onClear={clearSource}
              allowRelay={allowRelay}
              onAllowRelay={setAllowRelay}
              locked={isWorking}
            />

            {source && phase === 'idle' ? (
              <Editor
                source={source}
                options={options}
                onPatch={handlePatch}
                onToggleTarget={handleToggleTarget}
                onMake={handleMake}
                onCancel={handleCancel}
                isWorking={isWorking}
                progress={progress}
              />
            ) : null}

            {makeError ? (
              <ErrorNote
                message={makeError.message}
                hint={makeError.hint}
                onDismiss={() => setMakeError(null)}
              />
            ) : null}

            {isWorking && progress ? (
              <div className="rounded-3xl border border-clay/20 bg-cream/70 p-4 shadow-soft" aria-live="polite">
                <div className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="font-medium text-ink">{progress.label}</span>
                  <span className="font-semibold tabular-nums text-clay">
                    {Math.round(progress.fraction * 100)}%
                  </span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand-2/80">
                  <div
                    className="h-full rounded-full bg-clay transition-[width] duration-300"
                    style={{ width: `${Math.max(3, Math.round(progress.fraction * 100))}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-3 rounded-full border border-sand-2 px-3 py-1.5 text-[11px] font-semibold text-ink-2 hover:bg-sand/60"
                >
                  Cancel
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-ink-2/60">
            <span className="inline-flex items-center gap-1">
              <Lock size={10} /> No uploads
            </span>
            <span>No account</span>
            <span>No watermark</span>
            <span>Free forever</span>
          </div>
        </div>

        {phase === 'done' && results.length > 0 ? (
          <Results results={results} onEdit={handleEdit} onStartOver={handleStartOver} />
        ) : null}

        <HowItWorks />
        <Privacy />
        <Faq />
      </main>

      <Footer />
    </div>
  )
}
