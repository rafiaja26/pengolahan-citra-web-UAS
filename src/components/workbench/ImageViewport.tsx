import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { GripVertical, ImageOff, ZoomIn, ZoomOut } from 'lucide-react'
import type { PixelBuffer } from '../../engine/types'
import {
  clearHover,
  setHoverAt,
  setSplitPosition,
  setZoom,
  useWorkbenchStore,
  zoomTo100,
  zoomToFit,
  type ViewMode,
} from '../../store/useWorkbenchStore'
import { BufferCanvas } from './BufferCanvas'

const VIEW_MODE_LABEL: Record<ViewMode, string> = {
  split: 'Split',
  'side-by-side': 'Berdampingan',
  result: 'Hasil',
}

const PADDING = 32
const GAP = 16
const MIN_FIT_SCALE = 0.05
const MAX_FIT_SCALE = 4

const ZOOM_BUTTON_CLASS =
  'flex h-6 items-center justify-center rounded-sm px-2 font-mono text-[10px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent'
const ZOOM_BUTTON_ACTIVE_CLASS = 'bg-elevated text-ink'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return (
    target.closest('input, textarea, select, button, a, [contenteditable="true"]') !==
    null
  )
}

function StageLabel({
  children,
  align = 'left',
}: {
  children: string
  align?: 'left' | 'right'
}) {
  return (
    <span
      className={`pointer-events-none absolute top-2 z-10 select-none rounded-sm border border-hairline bg-panel px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-secondary ${
        align === 'right' ? 'right-2' : 'left-2'
      }`}
    >
      {children}
    </span>
  )
}

export function ImageViewport() {
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const resultImage = useWorkbenchStore((state) => state.resultImage)
  const viewMode = useWorkbenchStore((state) => state.viewMode)
  const zoom = useWorkbenchStore((state) => state.zoom)
  const zoomFit = useWorkbenchStore((state) => state.zoomFit)
  const splitPosition = useWorkbenchStore((state) => state.splitPosition)

  const [peeking, setPeeking] = useState(false)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })
  const containerRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const dragRectRef = useRef<DOMRect | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const measure = () => {
      const width = element.clientWidth
      const height = element.clientHeight
      setContainerSize((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      )
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || event.defaultPrevented) return
      if (isInteractiveTarget(event.target)) return
      event.preventDefault()
      setPeeking(true)
    }
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      setPeeking(false)
    }
    const handleBlur = () => setPeeking(false)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  const fitScale = useMemo(() => {
    if (!sourceImage && !resultImage) return 1
    if (containerSize.width <= 0 || containerSize.height <= 0) return 1
    const availableWidth = Math.max(1, containerSize.width - PADDING * 2)
    const availableHeight = Math.max(1, containerSize.height - PADDING * 2)
    if (peeking || viewMode !== 'side-by-side') {
      const buffer = peeking ? sourceImage : (resultImage ?? sourceImage)
      if (!buffer) return 1
      return clamp(
        Math.min(availableWidth / buffer.width, availableHeight / buffer.height),
        MIN_FIT_SCALE,
        MAX_FIT_SCALE,
      )
    }
    const left = sourceImage ?? resultImage
    const right = resultImage ?? sourceImage
    if (!left || !right) return 1
    const widthScale = (availableWidth - GAP) / (left.width + right.width)
    const heightScale = availableHeight / Math.max(left.height, right.height)
    return clamp(
      Math.min(widthScale, heightScale),
      MIN_FIT_SCALE,
      MAX_FIT_SCALE,
    )
  }, [containerSize, peeking, resultImage, sourceImage, viewMode])

  const effectiveScale = zoomFit ? fitScale : zoom
  const hasImage = sourceImage !== null || resultImage !== null

  function updateSplitFromClientX(clientX: number) {
    const rect = dragRectRef.current ?? stageRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    setSplitPosition((clientX - rect.left) / rect.width)
  }

  function handleSplitPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const stage = stageRef.current
    if (!stage) return
    event.preventDefault()
    dragRectRef.current = stage.getBoundingClientRect()
    event.currentTarget.setPointerCapture(event.pointerId)
    updateSplitFromClientX(event.clientX)
  }

  function handleSplitPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRectRef.current) return
    updateSplitFromClientX(event.clientX)
  }

  function handleSplitPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRectRef.current) return
    dragRectRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleSplitKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.1 : 0.02
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setSplitPosition(splitPosition - step)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setSplitPosition(splitPosition + step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setSplitPosition(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setSplitPosition(1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setSplitPosition(0.5)
    }
  }

  function renderSingleStage(buffer: PixelBuffer, label: string) {
    return (
      <div
        className="flex items-center justify-center p-8"
        style={{
          width: 'max-content',
          minWidth: '100%',
          height: 'max-content',
          minHeight: '100%',
        }}
      >
        <div
          className="relative shrink-0 select-none"
          style={{
            width: `${buffer.width * effectiveScale}px`,
            height: `${buffer.height * effectiveScale}px`,
          }}
        >
          <BufferCanvas
            buffer={buffer}
            scale={effectiveScale}
            onHoverPixel={setHoverAt}
            onHoverLeave={clearHover}
            ariaLabel={label === 'Hasil' ? 'Hasil pengolahan' : 'Citra asli'}
            className="cursor-crosshair"
          />
          <StageLabel align="left">{label}</StageLabel>
        </div>
      </div>
    )
  }

  function renderSplitStage() {
    if (!sourceImage) return null
    const result = resultImage ?? sourceImage
    const stageWidth = result.width * effectiveScale
    const stageHeight = result.height * effectiveScale
    const sourceScale = Math.min(
      stageWidth / sourceImage.width,
      stageHeight / sourceImage.height,
    )
    const splitPercent = `${splitPosition * 100}%`

    return (
      <div
        className="flex items-center justify-center p-8"
        style={{
          width: 'max-content',
          minWidth: '100%',
          height: 'max-content',
          minHeight: '100%',
        }}
      >
        <div
          ref={stageRef}
          className="relative shrink-0 select-none"
          style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <BufferCanvas
              buffer={sourceImage}
              scale={sourceScale}
              onHoverPixel={setHoverAt}
              onHoverLeave={clearHover}
              ariaLabel="Citra asli"
              className="cursor-crosshair"
            />
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ clipPath: `inset(0 0 0 ${splitPercent})` }}
          >
            <BufferCanvas
              buffer={result}
              scale={effectiveScale}
              onHoverPixel={setHoverAt}
              onHoverLeave={clearHover}
              ariaLabel="Hasil pengolahan"
              className="cursor-crosshair"
            />
          </div>

          {splitPosition < 1 && <StageLabel align="left">Asli</StageLabel>}
          {splitPosition > 0 && <StageLabel align="right">Hasil</StageLabel>}

          <div
            role="slider"
            aria-label="Posisi garis pembatas Asli dan Hasil"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(splitPosition * 100)}
            tabIndex={0}
            title="Geser garis pembatas (klik dua kali untuk mengatur ulang)"
            className="absolute inset-y-0 z-20 flex w-4 -translate-x-1/2 cursor-col-resize touch-none select-none items-center justify-center focus-visible:outline-none"
            style={{ left: splitPercent }}
            onPointerDown={handleSplitPointerDown}
            onPointerMove={handleSplitPointerMove}
            onPointerUp={handleSplitPointerEnd}
            onPointerCancel={handleSplitPointerEnd}
            onDoubleClick={() => setSplitPosition(0.5)}
            onKeyDown={handleSplitKeyDown}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ink"
            />
            <span className="relative flex h-8 w-4 items-center justify-center rounded-sm border border-hairline bg-panel text-ink-secondary">
              <GripVertical size={11} strokeWidth={1.5} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    )
  }

  function renderSideBySide() {
    const left = sourceImage
    const right = resultImage ?? sourceImage
    return (
      <div
        className="flex items-center justify-center gap-4 p-8"
        style={{
          width: 'max-content',
          minWidth: '100%',
          height: 'max-content',
          minHeight: '100%',
        }}
      >
        {left && (
          <div
            className="relative shrink-0 select-none"
            style={{
              width: `${left.width * effectiveScale}px`,
              height: `${left.height * effectiveScale}px`,
            }}
          >
            <BufferCanvas
              buffer={left}
              scale={effectiveScale}
              onHoverPixel={setHoverAt}
              onHoverLeave={clearHover}
              ariaLabel="Citra asli"
              className="cursor-crosshair"
            />
            <StageLabel align="left">Asli</StageLabel>
          </div>
        )}
        {right && (
          <div
            className="relative shrink-0 select-none"
            style={{
              width: `${right.width * effectiveScale}px`,
              height: `${right.height * effectiveScale}px`,
            }}
          >
            <BufferCanvas
              buffer={right}
              scale={effectiveScale}
              onHoverPixel={setHoverAt}
              onHoverLeave={clearHover}
              ariaLabel="Hasil pengolahan"
              className="cursor-crosshair"
            />
            <StageLabel align="left">Hasil</StageLabel>
          </div>
        )}
      </div>
    )
  }

  const resultOrSource = resultImage ?? sourceImage

  return (
    <section
      aria-label="Area kanvas citra"
      className="workbench-grid relative min-h-0 min-w-0 flex-1 overflow-hidden"
    >
      <div
        ref={containerRef}
        className="scrollbar-technical relative z-[5] h-full w-full overflow-auto"
      >
        {!hasImage ? (
          <div className="flex h-full w-full items-center justify-center p-7">
            <div className="relative flex w-full max-w-[460px] flex-col items-center border border-hairline bg-panel px-6 py-7 text-center">
              <div className="flex h-10 w-10 items-center justify-center border border-hairline bg-canvas text-ink-muted">
                <ImageOff size={18} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-secondary">
                Belum Ada Citra Dimuat
              </p>
              <p className="mt-1.5 max-w-[300px] text-[11.5px] leading-relaxed text-ink-muted">
                Unggah Citra A atau pilih preset citra uji untuk memulai analisis pada
                workbench.
              </p>
            </div>
          </div>
        ) : peeking && sourceImage ? (
          renderSingleStage(sourceImage, 'Asli')
        ) : viewMode === 'side-by-side' ? (
          renderSideBySide()
        ) : viewMode === 'result' && resultOrSource ? (
          renderSingleStage(resultOrSource, 'Hasil')
        ) : (
          renderSplitStage()
        )}
      </div>

      <div className="pointer-events-none absolute left-3 top-3 z-30 inline-flex h-6 items-center gap-2 rounded-sm border border-hairline bg-panel px-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
        <span>Viewport</span>
        <span aria-hidden="true" className="h-2.5 w-px bg-hairline" />
        <span className={peeking ? 'text-accent' : 'text-ink-secondary'}>
          {peeking ? 'Asli' : VIEW_MODE_LABEL[viewMode]}
        </span>
        <span aria-hidden="true" className="h-2.5 w-px bg-hairline" />
        <span className="inline-flex items-center gap-1">
          <kbd className="rounded-sm border border-hairline bg-elevated px-1 py-px text-[8.5px] text-ink-secondary">
            Spasi
          </kbd>
          <span>Intip Asli</span>
        </span>
      </div>

      <div
        role="group"
        aria-label="Kontrol zoom"
        className="absolute right-3 top-3 z-30 flex items-center gap-0.5 rounded-sm border border-hairline bg-panel p-0.5"
      >
        <button
          type="button"
          title="Sesuaikan ke layar"
          aria-pressed={zoomFit}
          onClick={zoomToFit}
          className={`${ZOOM_BUTTON_CLASS} ${zoomFit ? ZOOM_BUTTON_ACTIVE_CLASS : ''}`}
        >
          Fit
        </button>
        <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-hairline" />
        <button
          type="button"
          title="Skala 100%"
          aria-pressed={!zoomFit && Math.abs(zoom - 1) < 1e-6}
          onClick={zoomTo100}
          className={`${ZOOM_BUTTON_CLASS} ${
            !zoomFit && Math.abs(zoom - 1) < 1e-6 ? ZOOM_BUTTON_ACTIVE_CLASS : ''
          }`}
        >
          100%
        </button>
        <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-hairline" />
        <button
          type="button"
          aria-label="Perkecil tampilan"
          title="Perkecil"
          onClick={() => setZoom(effectiveScale * 0.8)}
          className={`${ZOOM_BUTTON_CLASS} w-6 px-0`}
        >
          <ZoomOut size={13} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className="w-11 text-center font-mono text-[10px] tabular-nums text-ink-secondary">
          {Math.round(effectiveScale * 100)}%
        </span>
        <button
          type="button"
          aria-label="Perbesar tampilan"
          title="Perbesar"
          onClick={() => setZoom(effectiveScale * 1.25)}
          className={`${ZOOM_BUTTON_CLASS} w-6 px-0`}
        >
          <ZoomIn size={13} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
