import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { computeHistogram } from '../../engine/histogram'
import { computeImageStats } from '../../engine/mathUtils'
import type {
  ChannelStats,
  HistogramChannel,
  HistogramData,
} from '../../engine/types'
import { useWorkbenchStore } from '../../store/useWorkbenchStore'

type HistogramViewMode = 'gray' | 'rgb' | 'normalized'

const VIEW_MODES: ReadonlyArray<{
  value: HistogramViewMode
  label: string
  ariaLabel: string
  title: string
}> = [
  {
    value: 'gray',
    label: 'Grayscale',
    ariaLabel: 'Mode grafik Grayscale',
    title: 'Histogram luminansi Grayscale',
  },
  {
    value: 'rgb',
    label: 'RGB',
    ariaLabel: 'Mode grafik RGB',
    title: 'Histogram kanal R, G, B',
  },
  {
    value: 'normalized',
    label: 'Normalisasi p(rk)',
    ariaLabel: 'Mode grafik Normalisasi p(rk)',
    title: 'Histogram ternormalisasi p(rk) = nk / (M × N)',
  },
]

const METRIC_ROWS: ReadonlyArray<{
  label: string
  key: keyof ChannelStats
  decimals: number
}> = [
  { label: 'Mean (μ)', key: 'mean', decimals: 2 },
  { label: 'Std Dev (σ)', key: 'stdDev', decimals: 2 },
  { label: 'Min', key: 'min', decimals: 0 },
  { label: 'Max', key: 'max', decimals: 0 },
]

const CANVAS_WIDTH = 560
const CANVAS_HEIGHT = 236
const PLOT_LEFT = 52
const PLOT_RIGHT = CANVAS_WIDTH - 18
const PLOT_TOP = 14
const PLOT_BOTTOM = CANVAS_HEIGHT - 26
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP

const COLORS = {
  background: '#0F0F11',
  axis: '#2A2A2E',
  grid: '#1C1C1F',
  label: '#8E8E93',
  muted: '#5A5A60',
  ink: '#ECECEF',
  red: '#E5534B',
  green: '#57AB5A',
  blue: '#539BF5',
} as const

interface SeriesStyle {
  fill?: string
  stroke: string
  lineWidth: number
  dash?: number[]
}

const RESULT_STYLE: SeriesStyle = {
  fill: 'rgba(236, 236, 239, 0.16)',
  stroke: 'rgba(236, 236, 239, 0.95)',
  lineWidth: 2.5,
}

const SOURCE_STYLE: SeriesStyle = {
  fill: 'rgba(142, 142, 147, 0.14)',
  stroke: 'rgba(142, 142, 147, 0.8)',
  lineWidth: 2,
  dash: [7, 6],
}

const RGB_SERIES: ReadonlyArray<{
  channel: HistogramChannel
  label: string
  color: string
  result: SeriesStyle
  source: SeriesStyle
}> = [
  {
    channel: 'red',
    label: 'R',
    color: COLORS.red,
    result: {
      fill: 'rgba(229, 83, 75, 0.12)',
      stroke: 'rgba(229, 83, 75, 0.92)',
      lineWidth: 2.5,
    },
    source: {
      stroke: 'rgba(229, 83, 75, 0.38)',
      lineWidth: 1.8,
      dash: [7, 6],
    },
  },
  {
    channel: 'green',
    label: 'G',
    color: COLORS.green,
    result: {
      fill: 'rgba(87, 171, 90, 0.12)',
      stroke: 'rgba(87, 171, 90, 0.92)',
      lineWidth: 2.5,
    },
    source: {
      stroke: 'rgba(87, 171, 90, 0.38)',
      lineWidth: 1.8,
      dash: [7, 6],
    },
  },
  {
    channel: 'blue',
    label: 'B',
    color: COLORS.blue,
    result: {
      fill: 'rgba(83, 155, 245, 0.12)',
      stroke: 'rgba(83, 155, 245, 0.92)',
      lineWidth: 2.5,
    },
    source: {
      stroke: 'rgba(83, 155, 245, 0.38)',
      lineWidth: 1.8,
      dash: [7, 6],
    },
  },
]

function niceHistogramMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const power = 10 ** exponent
  const fraction = value / power
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * power
}

function formatHistogramCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`
  return String(Math.round(value))
}

function formatInteger(value: number): string {
  return String(Math.max(0, Math.round(value))).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '.',
  )
}

function formatMetricValue(
  stats: ChannelStats | null,
  key: keyof ChannelStats,
  decimals: number,
): string {
  if (!stats) return '—'
  const value = stats[key]
  if (!Number.isFinite(value)) return '—'
  return decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals)
}

function axisMaximum(
  mode: HistogramViewMode,
  source: HistogramData | null,
  result: HistogramData | null,
  compare: boolean,
): number {
  if (mode === 'normalized') return 1
  const channels: HistogramChannel[] =
    mode === 'rgb' ? ['red', 'green', 'blue'] : ['gray']
  const histograms = compare && source ? [source, result] : [result]
  let max = 0
  for (const histogram of histograms) {
    if (!histogram) continue
    for (const channel of channels) {
      const counts = histogram[channel]
      for (let i = 0; i < counts.length; i++) {
        if (counts[i] > max) max = counts[i]
      }
    }
  }
  return niceHistogramMax(max)
}

function drawSeries(
  ctx: CanvasRenderingContext2D,
  values: ArrayLike<number>,
  axisMax: number,
  style: SeriesStyle,
): void {
  if (style.fill) {
    ctx.beginPath()
    ctx.moveTo(PLOT_LEFT, PLOT_BOTTOM)
    for (let i = 0; i < 256; i++) {
      const value = Number(values[i] ?? 0)
      const ratio = axisMax > 0 ? Math.min(1, Math.max(0, value / axisMax)) : 0
      const x = PLOT_LEFT + (i / 255) * PLOT_WIDTH
      const y = PLOT_BOTTOM - ratio * PLOT_HEIGHT
      ctx.lineTo(x, y)
    }
    ctx.lineTo(PLOT_RIGHT, PLOT_BOTTOM)
    ctx.closePath()
    ctx.fillStyle = style.fill
    ctx.fill()
  }

  ctx.beginPath()
  for (let i = 0; i < 256; i++) {
    const value = Number(values[i] ?? 0)
    const ratio = axisMax > 0 ? Math.min(1, Math.max(0, value / axisMax)) : 0
    const x = PLOT_LEFT + (i / 255) * PLOT_WIDTH
    const y = PLOT_BOTTOM - ratio * PLOT_HEIGHT
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = style.stroke
  ctx.lineWidth = style.lineWidth
  ctx.setLineDash(style.dash ?? [])
  ctx.stroke()
  ctx.setLineDash([])
}

function drawAxes(
  ctx: CanvasRenderingContext2D,
  mode: HistogramViewMode,
  axisMax: number,
): void {
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  ctx.font = '500 17px "JetBrains Mono", ui-monospace, monospace'
  ctx.textBaseline = 'middle'

  for (let step = 0; step <= 4; step++) {
    const fraction = step / 4
    const y = PLOT_BOTTOM - fraction * PLOT_HEIGHT
    ctx.strokeStyle = step === 0 ? COLORS.axis : COLORS.grid
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(PLOT_LEFT, y)
    ctx.lineTo(PLOT_RIGHT, y)
    ctx.stroke()

    const value = axisMax * fraction
    const label =
      mode === 'normalized'
        ? fraction === 0
          ? '0'
          : value.toFixed(2)
        : formatHistogramCount(value)
    ctx.fillStyle = COLORS.label
    ctx.textAlign = 'right'
    ctx.fillText(label, PLOT_LEFT - 8, y)
  }

  ctx.strokeStyle = COLORS.axis
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(PLOT_LEFT, PLOT_TOP)
  ctx.lineTo(PLOT_LEFT, PLOT_BOTTOM)
  ctx.lineTo(PLOT_RIGHT, PLOT_BOTTOM)
  ctx.stroke()

  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  ctx.fillStyle = COLORS.label
  for (const tick of [0, 64, 128, 192, 255]) {
    const x = PLOT_LEFT + (tick / 255) * PLOT_WIDTH
    ctx.fillText(String(tick), x, PLOT_BOTTOM + 7)
  }
}

function drawHistogram(
  ctx: CanvasRenderingContext2D,
  mode: HistogramViewMode,
  compare: boolean,
  source: HistogramData | null,
  result: HistogramData | null,
): void {
  const axisMax = axisMaximum(mode, source, result, compare)
  drawAxes(ctx, mode, axisMax)

  const sourceHistogram = compare ? source : null

  if (mode === 'rgb') {
    if (sourceHistogram) {
      for (const series of RGB_SERIES) {
        drawSeries(ctx, sourceHistogram[series.channel], axisMax, series.source)
      }
    }
    if (result) {
      for (const series of RGB_SERIES) {
        drawSeries(ctx, result[series.channel], axisMax, series.result)
      }
    }
    return
  }

  const valueArray = (histogram: HistogramData): ArrayLike<number> =>
    mode === 'normalized' ? histogram.normalized : histogram.gray

  if (sourceHistogram) {
    drawSeries(ctx, valueArray(sourceHistogram), axisMax, SOURCE_STYLE)
  }
  if (result) {
    drawSeries(ctx, valueArray(result), axisMax, RESULT_STYLE)
  }
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        aria-hidden="true"
        className="inline-block h-1.5 w-3 rounded-sm"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  )
}

function DashedSwatch({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        aria-hidden="true"
        className="inline-block h-0 w-3 border-t border-dashed border-ink-secondary"
      />
      {label}
    </span>
  )
}

export function HistogramPanel() {
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const resultImage = useWorkbenchStore((state) => state.resultImage)
  const [mode, setMode] = useState<HistogramViewMode>('gray')
  const [compare, setCompare] = useState(true)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const sourceHistogram = useMemo(
    () => (sourceImage ? computeHistogram(sourceImage) : null),
    [sourceImage],
  )
  const resultHistogram = useMemo(
    () => (resultImage ? computeHistogram(resultImage) : null),
    [resultImage],
  )
  const sourceStats = useMemo(
    () => (sourceImage ? computeImageStats(sourceImage).luminance : null),
    [sourceImage],
  )
  const resultStats = useMemo(
    () => (resultImage ? computeImageStats(resultImage).luminance : null),
    [resultImage],
  )

  const totalPixels = resultImage
    ? resultImage.width * resultImage.height
    : sourceImage
      ? sourceImage.width * sourceImage.height
      : 0

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawHistogram(ctx, mode, compare, sourceHistogram, resultHistogram)
  }, [mode, compare, sourceHistogram, resultHistogram])

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BarChart3
            size={12}
            strokeWidth={1.5}
            aria-hidden="true"
            className="text-ink-muted"
          />
          <h4 className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
            Histogram
          </h4>
        </div>
        <span className="font-mono text-[9px] tabular-nums text-ink-muted">
          {`N = ${formatInteger(totalPixels)} px`}
        </span>
      </div>

      <div
        role="group"
        aria-label="Mode grafik histogram"
        className="grid gap-1"
        style={{ gridTemplateColumns: '1fr 0.55fr 1.5fr' }}
      >
        {VIEW_MODES.map((option) => {
          const active = option.value === mode
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              aria-label={option.ariaLabel}
              title={option.title}
              onClick={() => setMode(option.value)}
              className={`flex h-7 min-w-0 items-center justify-center rounded-sm border px-1 font-mono text-[9px] leading-none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                active
                  ? 'border-accent bg-elevated text-ink'
                  : 'border-hairline bg-canvas text-ink-secondary hover:border-ink-muted hover:text-ink'
              }`}
            >
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={compare}
        aria-label="Bandingkan Asli vs Hasil"
        onClick={() => setCompare((next) => !next)}
        className={`flex h-7 w-full items-center justify-between gap-2 rounded-sm border px-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
          compare
            ? 'border-accent bg-elevated'
            : 'border-hairline bg-canvas hover:border-ink-muted'
        }`}
      >
        <span className="truncate font-mono text-[9.5px] tabular-nums text-ink-secondary">
          Bandingkan Asli vs Hasil
        </span>
        <span
          aria-hidden="true"
          className={`flex h-4 w-7 shrink-0 items-center rounded-sm border p-0.5 transition-colors ${
            compare ? 'border-accent bg-accent' : 'border-hairline bg-canvas'
          }`}
        >
          <span
            className={`h-full w-2.5 rounded-sm transition-colors ${
              compare ? 'ml-auto bg-canvas' : 'bg-ink-muted'
            }`}
          />
        </span>
      </button>

      <div className="border border-hairline bg-canvas">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          role="img"
          aria-label="Histogram citra asli dan hasil"
          className="block h-auto w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] tabular-nums text-ink-muted">
        {mode === 'rgb' ? (
          RGB_SERIES.map((series) => (
            <LegendSwatch
              key={series.channel}
              color={series.color}
              label={series.label}
            />
          ))
        ) : (
          <LegendSwatch color={COLORS.ink} label="Hasil" />
        )}
        {compare &&
          (mode === 'rgb' ? (
            <DashedSwatch label="Asli (putus-putus)" />
          ) : (
            <LegendSwatch color={COLORS.label} label="Asli" />
          ))}
        {mode === 'normalized' && <span>Y ∈ [0, 1]</span>}
      </div>

      <table className="w-full border-collapse font-mono text-[10px] tabular-nums">
        <caption className="sr-only">
          Metrik statistik luminansi citra asli dan hasil
        </caption>
        <thead>
          <tr className="border-b border-hairline text-[8.5px] uppercase tracking-[0.1em] text-ink-muted">
            <th scope="col" className="py-1 text-left font-normal">
              Luminansi
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Asli
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Hasil
            </th>
          </tr>
        </thead>
        <tbody>
          {METRIC_ROWS.map((row) => (
            <tr key={row.key} className="border-b border-hairline last:border-b-0">
              <th
                scope="row"
                className="py-1 text-left font-normal text-ink-secondary"
              >
                {row.label}
              </th>
              <td className="py-1 text-right text-ink-secondary">
                {formatMetricValue(sourceStats, row.key, row.decimals)}
              </td>
              <td className="py-1 text-right text-ink">
                {formatMetricValue(resultStats, row.key, row.decimals)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
