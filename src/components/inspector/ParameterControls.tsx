import { useMemo, useState, type ReactNode } from 'react'
import { ScanLine } from 'lucide-react'
import { computeOtsuThreshold } from '../../engine/pixelOps'
import { TEST_IMAGE_PRESETS } from '../../engine/testImages'
import {
  loadSecondaryPreset,
  replaceParams,
  setParam,
  useWorkbenchStore,
  type OperationParams,
} from '../../store/useWorkbenchStore'

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function decimalsForStep(step: number): number {
  if (Number.isInteger(step)) return 0
  const text = step.toString()
  const dot = text.indexOf('.')
  return dot === -1 ? 0 : Math.min(4, text.length - dot - 1)
}

function normalizeNumber(
  value: number,
  min: number,
  max: number,
  decimals = 0,
): number {
  return Number(clampNumber(value, min, max).toFixed(decimals))
}

function formatNumber(value: number, decimals: number): string {
  if (decimals === 0) return String(Math.round(value))
  return Number(value.toFixed(decimals)).toString()
}

function normalizeOddBlock(value: number): number {
  const rounded = Math.round(Number.isFinite(value) ? value : 11)
  const clamped = clampNumber(rounded, 3, 31)
  if (clamped % 2 === 1) return clamped
  return clamped >= 31 ? clamped - 1 : clamped + 1
}

function asNumberParam(params: OperationParams, key: string, fallback: number): number {
  const value = params[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function asStringParam<T extends string>(
  params: OperationParams,
  key: string,
  options: readonly T[],
  fallback: T,
): T {
  const value = params[key]
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function asBooleanParam(
  params: OperationParams,
  key: string,
  fallback: boolean,
): boolean {
  const value = params[key]
  return typeof value === 'boolean' ? value : fallback
}

interface SegmentOption<T extends string> {
  value: T
  label: string
  ariaLabel?: string
  title?: string
}

function FieldLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] tabular-nums text-ink-muted">
        {children}
      </span>
      {aside !== undefined && (
        <span className="font-mono text-[9px] tabular-nums text-ink-muted">{aside}</span>
      )}
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-[9.5px] leading-relaxed tabular-nums text-ink-muted">
      {children}
    </p>
  )
}

interface SegmentedControlProps<T extends string> {
  label: string
  value: T
  options: readonly SegmentOption<T>[]
  onChange: (value: T) => void
}

function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div
        role="group"
        aria-label={label}
        className="mt-1.5 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              aria-label={option.ariaLabel ?? option.label}
              title={option.title ?? option.label}
              onClick={() => onChange(option.value)}
              className={`flex h-7 min-w-0 items-center justify-center rounded-sm border px-1.5 font-mono text-[10px] leading-none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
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
    </div>
  )
}

interface NumberFieldProps {
  value: number
  step: number
  onChange: (value: number) => void
  ariaLabel: string
}

function NumberField({ value, step, onChange, ariaLabel }: NumberFieldProps) {
  const decimals = decimalsForStep(step)
  const [draft, setDraft] = useState<string | null>(null)

  function commit(raw: string) {
    const parsed = Number(raw)
    if (raw.trim() !== '' && Number.isFinite(parsed)) {
      onChange(parsed)
    }
    setDraft(null)
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      aria-label={ariaLabel}
      value={draft ?? formatNumber(value, decimals)}
      onChange={(event) => {
        const raw = event.target.value
        setDraft(raw)
        const parsed = Number(raw)
        if (raw.trim() !== '' && Number.isFinite(parsed)) {
          onChange(parsed)
        }
      }}
      onBlur={(event) => commit(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className="number-field h-7 w-[64px] shrink-0 rounded-sm border border-hairline bg-elevated px-1.5 text-right font-mono text-[11px] tabular-nums text-ink transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
    />
  )
}

interface SliderControlProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  ariaLabel: string
  unit?: string
  aside?: ReactNode
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  onChange,
  ariaLabel,
  unit,
  aside,
}: SliderControlProps) {
  const decimals = decimalsForStep(step)
  const safeValue = clampNumber(value, min, max)
  return (
    <div>
      <FieldLabel aside={aside}>{label}</FieldLabel>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeValue}
          aria-label={ariaLabel}
          onChange={(event) => onChange(Number(event.target.value))}
          style={{ accentColor: 'var(--accent-primary)' }}
          className="h-1.5 min-w-0 flex-1 cursor-pointer"
        />
        <div className="flex shrink-0 items-center gap-1">
          <NumberField
            value={safeValue}
            step={step}
            ariaLabel={`${ariaLabel} (input angka)`}
            onChange={(next) => onChange(normalizeNumber(next, min, max, decimals))}
          />
          {unit && (
            <span className="font-mono text-[10px] tabular-nums text-ink-muted">{unit}</span>
          )}
        </div>
      </div>
    </div>
  )
}

interface ToggleControlProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  ariaLabel?: string
  description?: string
}

function ToggleControl({
  label,
  checked,
  onChange,
  ariaLabel,
  description,
}: ToggleControlProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between gap-2 rounded-sm border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
        checked ? 'border-accent bg-elevated' : 'border-hairline bg-canvas hover:border-ink-muted'
      }`}
    >
      <span className="min-w-0">
        <span className="block font-mono text-[10px] tabular-nums text-ink">{label}</span>
        {description && (
          <span className="mt-0.5 block font-mono text-[9px] leading-snug tabular-nums text-ink-muted">
            {description}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-4 w-7 shrink-0 items-center rounded-sm border p-0.5 transition-colors ${
          checked ? 'border-accent bg-accent' : 'border-hairline bg-canvas'
        }`}
      >
        <span
          className={`h-full w-2.5 rounded-sm transition-colors ${
            checked ? 'ml-auto bg-canvas' : 'bg-ink-muted'
          }`}
        />
      </span>
    </button>
  )
}

const GRAYSCALE_METHODS = ['luminance', 'average', 'lightness'] as const
type GrayscaleMethod = (typeof GRAYSCALE_METHODS)[number]

const GRAYSCALE_OPTIONS: readonly SegmentOption<GrayscaleMethod>[] = [
  { value: 'luminance', label: 'Luminance' },
  { value: 'average', label: 'Average' },
  { value: 'lightness', label: 'Lightness' },
]

function GrayscaleControls({ params }: { params: OperationParams }) {
  const method = asStringParam(params, 'method', GRAYSCALE_METHODS, 'luminance')
  const formula =
    method === 'average'
      ? 'Y = (R + G + B) / 3'
      : method === 'lightness'
        ? 'Y = (max(R, G, B) + min(R, G, B)) / 2'
        : 'Y = 0.299R + 0.587G + 0.114B'
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Metode Grayscale"
        value={method}
        options={GRAYSCALE_OPTIONS}
        onChange={(value) => setParam('method', value)}
      />
      <Note>{formula}</Note>
    </div>
  )
}

function BinaryControls({ params }: { params: OperationParams }) {
  const threshold = clampNumber(asNumberParam(params, 'threshold', 128), 0, 255)
  return (
    <div className="space-y-3">
      <SliderControl
        label="Ambang Threshold (T)"
        value={threshold}
        min={0}
        max={255}
        step={1}
        ariaLabel="Threshold biner"
        onChange={(value) => setParam('threshold', normalizeNumber(value, 0, 255, 0))}
      />
      <Note>Y &gt; T → 255 · selainnya 0</Note>
    </div>
  )
}

const HSV_CHANNELS = ['composite', 'h', 's', 'v'] as const
type HsvChannelValue = (typeof HSV_CHANNELS)[number]

const HSV_OPTIONS: readonly SegmentOption<HsvChannelValue>[] = [
  { value: 'composite', label: 'Gabungan', ariaLabel: 'Gabungan HSV' },
  { value: 'h', label: 'H', ariaLabel: 'Kanal Hue', title: 'Hue' },
  { value: 's', label: 'S', ariaLabel: 'Kanal Saturation', title: 'Saturation' },
  { value: 'v', label: 'V', ariaLabel: 'Kanal Value', title: 'Value' },
]

function HsvControls({ params }: { params: OperationParams }) {
  const channel = asStringParam(params, 'channel', HSV_CHANNELS, 'composite')
  const note =
    channel === 'composite'
      ? 'Gabungan: R = H/360·255 · G = S·255 · B = V·255'
      : `Kanal ${channel.toUpperCase()} ditampilkan sebagai grayscale 8-bit.`
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Tampilan Kanal HSV"
        value={channel}
        options={HSV_OPTIONS}
        onChange={(value) => setParam('channel', value)}
      />
      <Note>{note}</Note>
    </div>
  )
}

const YCBCR_CHANNELS = ['composite', 'y', 'cb', 'cr'] as const
type YcbcrChannelValue = (typeof YCBCR_CHANNELS)[number]

const YCBCR_OPTIONS: readonly SegmentOption<YcbcrChannelValue>[] = [
  { value: 'composite', label: 'Gabungan', ariaLabel: 'Gabungan YCbCr' },
  { value: 'y', label: 'Y', ariaLabel: 'Kanal Y' },
  { value: 'cb', label: 'Cb', ariaLabel: 'Kanal Cb' },
  { value: 'cr', label: 'Cr', ariaLabel: 'Kanal Cr' },
]

function YcbcrControls({ params }: { params: OperationParams }) {
  const channel = asStringParam(params, 'channel', YCBCR_CHANNELS, 'composite')
  const note =
    channel === 'composite'
      ? 'Gabungan: R = Y · G = Cb · B = Cr (ITU-R BT.601)'
      : `Kanal ${channel === 'y' ? 'Y' : channel === 'cb' ? 'Cb' : 'Cr'} ditampilkan sebagai grayscale 8-bit.`
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Tampilan Kanal YCbCr"
        value={channel}
        options={YCBCR_OPTIONS}
        onChange={(value) => setParam('channel', value)}
      />
      <Note>{note}</Note>
    </div>
  )
}

const ARITHMETIC_OPS = ['add', 'subtract', 'multiply', 'divide'] as const
type ArithmeticOpValue = (typeof ARITHMETIC_OPS)[number]

const ARITHMETIC_OP_OPTIONS: readonly SegmentOption<ArithmeticOpValue>[] = [
  { value: 'add', label: '+', ariaLabel: 'Penjumlahan', title: 'A + B' },
  { value: 'subtract', label: '−', ariaLabel: 'Pengurangan', title: 'A - B' },
  { value: 'multiply', label: '×', ariaLabel: 'Perkalian', title: 'A × B' },
  { value: 'divide', label: '÷', ariaLabel: 'Pembagian', title: 'A ÷ B' },
]

const ARITHMETIC_SCALAR_CONFIG: Record<
  ArithmeticOpValue,
  { min: number; max: number; step: number; defaultValue: number }
> = {
  add: { min: -255, max: 255, step: 1, defaultValue: 50 },
  subtract: { min: -255, max: 255, step: 1, defaultValue: 50 },
  multiply: { min: 0, max: 4, step: 0.05, defaultValue: 1.5 },
  divide: { min: 0.05, max: 10, step: 0.05, defaultValue: 2 },
}

function ArithmeticControls({ params }: { params: OperationParams }) {
  const op = asStringParam(params, 'op', ARITHMETIC_OPS, 'add')
  const operandType = asStringParam(
    params,
    'operandType',
    ['image', 'scalar'] as const,
    'image',
  )
  const value = asNumberParam(params, 'value', 50)
  const absDiff = asBooleanParam(params, 'absDiff', false)
  const scalarConfig = ARITHMETIC_SCALAR_CONFIG[op]
  const scalarDecimals = decimalsForStep(scalarConfig.step)
  const bSymbol = operandType === 'scalar' ? 'k' : 'B'
  const formula =
    op === 'add'
      ? `C = clamp(A + ${bSymbol})`
      : op === 'subtract'
        ? absDiff
          ? `C = |A - ${bSymbol}|`
          : `C = clamp(A - ${bSymbol})`
        : op === 'multiply'
          ? operandType === 'scalar'
            ? 'C = clamp(A × k)'
            : 'C = clamp((A × B) / 255)'
          : operandType === 'scalar'
            ? 'C = clamp(A / k)'
            : 'C = clamp((A × 255) / max(B, 1))'

  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Operasi Aritmetika"
        value={op}
        options={ARITHMETIC_OP_OPTIONS}
        onChange={(next) =>
          replaceParams({
            ...params,
            op: next,
            value: ARITHMETIC_SCALAR_CONFIG[next].defaultValue,
          })
        }
      />
      <SegmentedControl
        label="Operan B"
        value={operandType}
        options={[
          { value: 'image', label: 'Citra B', ariaLabel: 'Operan Citra B' },
          { value: 'scalar', label: 'Skalar', ariaLabel: 'Operan skalar' },
        ]}
        onChange={(next) => setParam('operandType', next)}
      />
      {operandType === 'scalar' && (
        <SliderControl
          label="Nilai Skalar (k)"
          value={value}
          min={scalarConfig.min}
          max={scalarConfig.max}
          step={scalarConfig.step}
          ariaLabel="Nilai skalar operasi aritmetika"
          onChange={(next) =>
            setParam(
              'value',
              normalizeNumber(
                next,
                scalarConfig.min,
                scalarConfig.max,
                scalarDecimals,
              ),
            )
          }
        />
      )}
      {op === 'subtract' && (
        <ToggleControl
          label="Selisih Absolut |A - B|"
          ariaLabel="Selisih absolut A minus B"
          checked={absDiff}
          onChange={(next) => setParam('absDiff', next)}
          description={
            operandType === 'scalar' ? 'Kanal hasil = |A - k|' : 'Kanal hasil = |A - B|'
          }
        />
      )}
      <Note>{formula}</Note>
      {operandType === 'image' && (
        <Note>Citra B di-resample otomatis ke dimensi Citra A bila berbeda.</Note>
      )}
    </div>
  )
}

const LOGIC_OPS = ['and', 'or', 'not', 'xor'] as const
type LogicOpValue = (typeof LOGIC_OPS)[number]

const LOGIC_OP_OPTIONS: readonly SegmentOption<LogicOpValue>[] = [
  { value: 'and', label: 'AND' },
  { value: 'or', label: 'OR' },
  { value: 'not', label: 'NOT' },
  { value: 'xor', label: 'XOR' },
]

const LOGIC_MODES = ['bitwise', 'binary'] as const
type LogicModeValue = (typeof LOGIC_MODES)[number]

const LOGIC_MODE_OPTIONS: readonly SegmentOption<LogicModeValue>[] = [
  { value: 'bitwise', label: 'Bitwise 8-bit' },
  { value: 'binary', label: 'Biner' },
]

function LogicControls({ params }: { params: OperationParams }) {
  const op = asStringParam(params, 'op', LOGIC_OPS, 'and')
  const mode = asStringParam(params, 'mode', LOGIC_MODES, 'bitwise')
  const threshold = clampNumber(asNumberParam(params, 'threshold', 128), 0, 255)
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Operasi Logika"
        value={op}
        options={LOGIC_OP_OPTIONS}
        onChange={(value) => setParam('op', value)}
      />
      <SegmentedControl
        label="Mode Operasi"
        value={mode}
        options={LOGIC_MODE_OPTIONS}
        onChange={(value) => setParam('mode', value)}
      />
      {mode === 'binary' && (
        <SliderControl
          label="Ambang Biner (T)"
          value={threshold}
          min={0}
          max={255}
          step={1}
          ariaLabel="Threshold mode biner"
          onChange={(value) => setParam('threshold', normalizeNumber(value, 0, 255, 0))}
        />
      )}
      <Note>
        {mode === 'binary'
          ? 'Luminansi > T → 255, selainnya 0 (keluaran biner 0/255).'
          : 'Operasi bit per kanal 8-bit: AND, OR, XOR, NOT (~a & 0xFF).'}
      </Note>
      {op === 'not' && <Note>NOT hanya memakai Citra A; Citra B diabaikan.</Note>}
    </div>
  )
}

const INTENSITY_OPS = ['brightness', 'contrast', 'negative'] as const
type IntensityOpValue = (typeof INTENSITY_OPS)[number]

const INTENSITY_OP_OPTIONS: readonly SegmentOption<IntensityOpValue>[] = [
  { value: 'brightness', label: 'Brightness' },
  { value: 'contrast', label: 'Contrast' },
  { value: 'negative', label: 'Negative' },
]

const INTENSITY_CONFIG: Record<
  Exclude<IntensityOpValue, 'negative'>,
  { min: number; max: number; defaultValue: number }
> = {
  brightness: { min: -150, max: 150, defaultValue: 30 },
  contrast: { min: -100, max: 100, defaultValue: 20 },
}

function IntensityControls({ params }: { params: OperationParams }) {
  const op = asStringParam(params, 'op', INTENSITY_OPS, 'brightness')
  const value = asNumberParam(params, 'value', 30)
  const config = op === 'negative' ? null : INTENSITY_CONFIG[op]
  const note =
    op === 'brightness'
      ? "I' = clamp(I + Δ) · Δ ∈ [−150, +150]"
      : op === 'contrast'
        ? "F = 259(c + 255) / (255(259 − c)) · I' = clamp(F(I − 128) + 128)"
        : "I' = 255 − I · tanpa parameter"
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Jenis Operasi Intensitas"
        value={op}
        options={INTENSITY_OP_OPTIONS}
        onChange={(next) =>
          replaceParams({
            ...params,
            op: next,
            value: next === 'negative' ? 0 : INTENSITY_CONFIG[next].defaultValue,
          })
        }
      />
      {config && (
        <SliderControl
          label={op === 'brightness' ? 'Brightness' : 'Contrast'}
          value={value}
          min={config.min}
          max={config.max}
          step={1}
          ariaLabel={op === 'brightness' ? 'Nilai brightness' : 'Nilai contrast'}
          onChange={(next) =>
            setParam('value', normalizeNumber(next, config.min, config.max, 0))
          }
        />
      )}
      <Note>{note}</Note>
    </div>
  )
}

const THRESHOLD_METHODS = ['global', 'adaptive'] as const

const ADAPTIVE_METHODS = ['mean', 'gaussian'] as const
type AdaptiveMethodValue = (typeof ADAPTIVE_METHODS)[number]

const ADAPTIVE_METHOD_OPTIONS: readonly SegmentOption<AdaptiveMethodValue>[] = [
  { value: 'mean', label: 'Local Mean' },
  { value: 'gaussian', label: 'Gaussian' },
]

function ThresholdingControls({ params }: { params: OperationParams }) {
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const method = asStringParam(params, 'method', THRESHOLD_METHODS, 'global')
  const threshold = clampNumber(asNumberParam(params, 'threshold', 128), 0, 255)
  const blockSize = normalizeOddBlock(asNumberParam(params, 'blockSize', 11))
  const constant = clampNumber(asNumberParam(params, 'constant', 2), -50, 50)
  const adaptiveMethod = asStringParam(
    params,
    'adaptiveMethod',
    ADAPTIVE_METHODS,
    'mean',
  )
  const otsuValue = useMemo(
    () => (sourceImage ? computeOtsuThreshold(sourceImage) : 128),
    [sourceImage],
  )
  const otsuActive = method === 'global' && threshold === otsuValue

  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Metode Thresholding"
        value={method}
        options={[
          { value: 'global', label: 'Global' },
          { value: 'adaptive', label: 'Adaptive' },
        ]}
        onChange={(next) => setParam('method', next)}
      />
      {method === 'global' ? (
        <>
          <SliderControl
            label="Ambang Global (T)"
            value={threshold}
            min={0}
            max={255}
            step={1}
            ariaLabel="Ambang global thresholding"
            onChange={(value) => setParam('threshold', normalizeNumber(value, 0, 255, 0))}
          />
          <button
            type="button"
            onClick={() =>
              replaceParams({ ...params, method: 'global', threshold: otsuValue })
            }
            title={`Terapkan ambang Otsu T = ${otsuValue} dari histogram luminansi Citra A`}
            className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-sm border px-2 font-mono text-[10px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
              otsuActive
                ? 'border-accent bg-elevated text-ink'
                : 'border-hairline bg-elevated text-ink-secondary hover:border-ink-muted hover:text-ink'
            }`}
          >
            <ScanLine size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Auto Otsu · T = {otsuValue}</span>
          </button>
          <Note>
            Y &gt; T → 255, selainnya 0 · T Otsu dihitung dari histogram luminansi
            Citra A.
          </Note>
        </>
      ) : (
        <>
          <SegmentedControl
            label="Metode Lokal"
            value={adaptiveMethod}
            options={ADAPTIVE_METHOD_OPTIONS}
            onChange={(value) => setParam('adaptiveMethod', value)}
          />
          <SliderControl
            label="Ukuran Blok (k ganjil)"
            value={blockSize}
            min={3}
            max={31}
            step={2}
            ariaLabel="Ukuran blok adaptive thresholding"
            aside="3–31"
            onChange={(value) => setParam('blockSize', normalizeOddBlock(value))}
          />
          <SliderControl
            label="Konstanta (C)"
            value={constant}
            min={-50}
            max={50}
            step={1}
            ariaLabel="Konstanta C adaptive thresholding"
            onChange={(value) => setParam('constant', normalizeNumber(value, -50, 50, 0))}
          />
          <Note>Y &gt; localMean − C → 255 · blok ganjil 3–31.</Note>
        </>
      )}
    </div>
  )
}

function TranslateControls({ params }: { params: OperationParams }) {
  const dx = clampNumber(asNumberParam(params, 'dx', 40), -640, 640)
  const dy = clampNumber(asNumberParam(params, 'dy', 24), -640, 640)
  return (
    <div className="space-y-3">
      <SliderControl
        label="Pergeseran X (dx)"
        value={dx}
        min={-640}
        max={640}
        step={1}
        unit="px"
        ariaLabel="Pergeseran horizontal dx"
        onChange={(value) => setParam('dx', normalizeNumber(value, -640, 640, 0))}
      />
      <SliderControl
        label="Pergeseran Y (dy)"
        value={dy}
        min={-640}
        max={640}
        step={1}
        unit="px"
        ariaLabel="Pergeseran vertikal dy"
        onChange={(value) => setParam('dy', normalizeNumber(value, -640, 640, 0))}
      />
      <Note>Area di luar batas citra diisi hitam opaque (0, 0, 0, 255).</Note>
    </div>
  )
}

const INTERPOLATION_VALUES = ['nearest', 'bilinear'] as const
type InterpolationValue = (typeof INTERPOLATION_VALUES)[number]

const INTERPOLATION_OPTIONS: readonly SegmentOption<InterpolationValue>[] = [
  { value: 'nearest', label: 'Nearest Neighbor', ariaLabel: 'Interpolasi Nearest Neighbor' },
  { value: 'bilinear', label: 'Bilinear', ariaLabel: 'Interpolasi Bilinear' },
]

function RotateControls({ params }: { params: OperationParams }) {
  const angle = clampNumber(asNumberParam(params, 'angle', 15), -180, 180)
  const interpolation = asStringParam(
    params,
    'interpolation',
    INTERPOLATION_VALUES,
    'bilinear',
  )
  const expand = asBooleanParam(params, 'expand', false)
  return (
    <div className="space-y-3">
      <SliderControl
        label="Sudut Rotasi"
        value={angle}
        min={-180}
        max={180}
        step={1}
        unit="°"
        ariaLabel="Sudut rotasi"
        onChange={(value) => setParam('angle', normalizeNumber(value, -180, 180, 0))}
      />
      <SegmentedControl
        label="Interpolasi"
        value={interpolation}
        options={INTERPOLATION_OPTIONS}
        onChange={(value) => setParam('interpolation', value)}
      />
      <ToggleControl
        label="Perluas Kanvas (Expand)"
        checked={expand}
        onChange={(next) => setParam('expand', next)}
        description={
          expand
            ? 'Dimensi keluaran mengikuti bounding box hasil rotasi.'
            : 'Dimensi keluaran sama dengan Citra A.'
        }
      />
      <Note>Inverse mapping · sudut positif searah jarum jam pada layar.</Note>
    </div>
  )
}

const SCALE_MIN = 0.25
const SCALE_MAX = 2
const SCALE_STEP = 0.05

function ScaleControls({ params }: { params: OperationParams }) {
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const scaleX = clampNumber(asNumberParam(params, 'scaleX', 1.25), SCALE_MIN, SCALE_MAX)
  const scaleY = clampNumber(asNumberParam(params, 'scaleY', 1.25), SCALE_MIN, SCALE_MAX)
  const interpolation = asStringParam(
    params,
    'interpolation',
    INTERPOLATION_VALUES,
    'bilinear',
  )
  const lockAspect = asBooleanParam(params, 'lockAspect', true)
  const preview = sourceImage
    ? `${Math.max(1, Math.round(sourceImage.width * scaleX))}×${Math.max(1, Math.round(sourceImage.height * scaleY))} px`
    : null

  function updateScale(axis: 'x' | 'y', next: number) {
    const normalized = normalizeNumber(next, SCALE_MIN, SCALE_MAX, 2)
    if (lockAspect) {
      replaceParams({ ...params, scaleX: normalized, scaleY: normalized })
    } else {
      setParam(axis === 'x' ? 'scaleX' : 'scaleY', normalized)
    }
  }

  function updateLock(next: boolean) {
    if (next) {
      replaceParams({ ...params, lockAspect: true, scaleY: scaleX })
    } else {
      setParam('lockAspect', false)
    }
  }

  return (
    <div className="space-y-3">
      <SliderControl
        label="Skala X (scaleX)"
        value={scaleX}
        min={SCALE_MIN}
        max={SCALE_MAX}
        step={SCALE_STEP}
        ariaLabel="Faktor skala horizontal"
        onChange={(value) => updateScale('x', value)}
      />
      <SliderControl
        label="Skala Y (scaleY)"
        value={scaleY}
        min={SCALE_MIN}
        max={SCALE_MAX}
        step={SCALE_STEP}
        ariaLabel="Faktor skala vertikal"
        onChange={(value) => updateScale('y', value)}
      />
      <ToggleControl
        label="Kunci Rasio Aspek"
        checked={lockAspect}
        onChange={updateLock}
        description={
          lockAspect
            ? 'scaleX dan scaleY bergerak bersama.'
            : 'scaleX dan scaleY diatur terpisah.'
        }
      />
      <SegmentedControl
        label="Interpolasi"
        value={interpolation}
        options={INTERPOLATION_OPTIONS}
        onChange={(value) => setParam('interpolation', value)}
      />
      <Note>
        Inverse mapping pixel-center
        {preview ? ` · keluaran ${preview}` : ''}
      </Note>
    </div>
  )
}

const FLIP_DIRECTIONS = ['horizontal', 'vertical', 'both'] as const
type FlipDirectionValue = (typeof FLIP_DIRECTIONS)[number]

const FLIP_OPTIONS: readonly SegmentOption<FlipDirectionValue>[] = [
  { value: 'horizontal', label: 'Horizontal' },
  { value: 'vertical', label: 'Vertikal' },
  { value: 'both', label: 'Keduanya' },
]

function FlipControls({ params }: { params: OperationParams }) {
  const direction = asStringParam(params, 'direction', FLIP_DIRECTIONS, 'horizontal')
  const formula =
    direction === 'horizontal'
      ? '(x, y) → (W - 1 - x, y)'
      : direction === 'vertical'
        ? '(x, y) → (x, H - 1 - y)'
        : '(x, y) → (W - 1 - x, H - 1 - y)'
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Arah Flipping"
        value={direction}
        options={FLIP_OPTIONS}
        onChange={(value) => setParam('direction', value)}
      />
      <Note>Pencerminan piksel langsung tanpa interpolasi: {formula}</Note>
    </div>
  )
}

function HistogramControls() {
  return (
    <div className="space-y-3">
      <Note>p(rk) = nk / (M × N) · k = 0…255 · Σ p(rk) = 1</Note>
      <Note>
        Operasi Histogram menampilkan distribusi intensitas citra asli tanpa mengubah
        piksel; gunakan tab Normalisasi p(rk) pada panel Histogram.
      </Note>
    </div>
  )
}

const CLIP_PERCENT_MIN = 0
const CLIP_PERCENT_MAX = 5

function HistogramStretchingControls({ params }: { params: OperationParams }) {
  const clipPercent = clampNumber(
    asNumberParam(params, 'clipPercent', 0),
    CLIP_PERCENT_MIN,
    CLIP_PERCENT_MAX,
  )
  return (
    <div className="space-y-3">
      <SliderControl
        label="Persentil Clipping"
        value={clipPercent}
        min={CLIP_PERCENT_MIN}
        max={CLIP_PERCENT_MAX}
        step={0.5}
        unit="%"
        aside="0–5%"
        ariaLabel="Persentil clipping histogram stretching"
        onChange={(value) =>
          setParam(
            'clipPercent',
            normalizeNumber(value, CLIP_PERCENT_MIN, CLIP_PERCENT_MAX, 1),
          )
        }
      />
      <Note>
        Batas low/high diambil dari persentil clipping per kanal R/G/B, lalu LUT: r′ =
        clamp((r − low) · 255 / (high − low)).
      </Note>
      <Note>clipPercent = 0 → batas min–max aktual histogram (tanpa clipping).</Note>
    </div>
  )
}

function HistogramMatchingControls() {
  const secondaryPresetId = useWorkbenchStore((state) => state.secondaryPresetId)
  return (
    <div className="space-y-3">
      <div>
        <FieldLabel aside="CDF referensi">Preset Referensi Cepat</FieldLabel>
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          {TEST_IMAGE_PRESETS.map((preset) => {
            const active = secondaryPresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                aria-label={`Preset referensi ${preset.label}`}
                title={preset.description}
                onClick={() => loadSecondaryPreset(preset.id)}
                className={`flex h-7 min-w-0 items-center justify-center rounded-sm border px-1.5 font-mono text-[9.5px] leading-none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                  active
                    ? 'border-accent bg-elevated text-ink'
                    : 'border-hairline bg-canvas text-ink-secondary hover:border-ink-muted hover:text-ink'
                }`}
              >
                <span className="truncate">{preset.label}</span>
              </button>
            )
          })}
        </div>
      </div>
      <Note>
        s = T(r) dari CDF Citra A dipetakan ke CDF Citra Referensi per kanal R/G/B (LUT
        256 tingkat).
      </Note>
      <Note>
        Citra Referensi dapat diganti lewat slot Citra B / Referensi di atas atau preset
        cepat.
      </Note>
    </div>
  )
}

const KERNEL_SIZES = ['3', '5', '7'] as const
type KernelSizeValue = (typeof KERNEL_SIZES)[number]

const KERNEL_SIZE_OPTIONS: readonly SegmentOption<KernelSizeValue>[] = [
  { value: '3', label: '3×3', ariaLabel: 'Ukuran kernel 3×3' },
  { value: '5', label: '5×5', ariaLabel: 'Ukuran kernel 5×5' },
  { value: '7', label: '7×7', ariaLabel: 'Ukuran kernel 7×7' },
]

function kernelSizeParam(params: OperationParams): KernelSizeValue {
  const value = asNumberParam(params, 'size', 3)
  return value === 5 ? '5' : value === 7 ? '7' : '3'
}

const BORDER_MODES = ['clamp', 'zero'] as const
type BorderModeValue = (typeof BORDER_MODES)[number]

const BORDER_OPTIONS: readonly SegmentOption<BorderModeValue>[] = [
  {
    value: 'clamp',
    label: 'Clamp',
    ariaLabel: 'Mode batas tepi clamp',
    title: 'Edge-clamp / replicate padding',
  },
  {
    value: 'zero',
    label: 'Zero',
    ariaLabel: 'Mode batas tepi zero',
    title: 'Zero-padding',
  },
]

function BorderModeFields({ params }: { params: OperationParams }) {
  const borderMode = asStringParam(params, 'borderMode', BORDER_MODES, 'clamp')
  return (
    <>
      <SegmentedControl
        label="Mode Batas Tepi"
        value={borderMode}
        options={BORDER_OPTIONS}
        onChange={(value) => setParam('borderMode', value)}
      />
      <Note>
        {borderMode === 'clamp'
          ? 'Edge-clamp: piksel tepi direplikasi ke luar batas citra.'
          : 'Zero-padding: area luar batas citra bernilai 0.'}
      </Note>
    </>
  )
}

function KernelSizeField({ params }: { params: OperationParams }) {
  const size = kernelSizeParam(params)
  return (
    <SegmentedControl
      label="Ukuran Kernel (k × k)"
      value={size}
      options={KERNEL_SIZE_OPTIONS}
      onChange={(value) => setParam('size', Number(value))}
    />
  )
}

const GAUSSIAN_SIGMA_MIN = 0.1
const GAUSSIAN_SIGMA_MAX = 5

function GaussianControls({ params }: { params: OperationParams }) {
  const size = kernelSizeParam(params)
  const sigma = clampNumber(
    asNumberParam(params, 'sigma', 1),
    GAUSSIAN_SIGMA_MIN,
    GAUSSIAN_SIGMA_MAX,
  )
  return (
    <div className="space-y-3">
      <KernelSizeField params={params} />
      <SliderControl
        label="Sigma (σ)"
        value={sigma}
        min={GAUSSIAN_SIGMA_MIN}
        max={GAUSSIAN_SIGMA_MAX}
        step={0.05}
        ariaLabel="Sigma Gaussian"
        onChange={(value) =>
          setParam(
            'sigma',
            normalizeNumber(value, GAUSSIAN_SIGMA_MIN, GAUSSIAN_SIGMA_MAX, 2),
          )
        }
      />
      <BorderModeFields params={params} />
      <Note>
        {`G(x, y) = 1 / (2πσ²) · exp(−(x² + y²) / (2σ²)) · kernel ${size}×${size} dinormalisasi Σw = 1.`}
      </Note>
    </div>
  )
}

function UniformLowPassControls({
  params,
  kind,
}: {
  params: OperationParams
  kind: 'mean' | 'box'
}) {
  const size = kernelSizeParam(params)
  return (
    <div className="space-y-3">
      <KernelSizeField params={params} />
      <BorderModeFields params={params} />
      <Note>
        {`w = 1 / k² (k = ${size}) · Σw = 1 · ${
          kind === 'mean'
            ? 'Mean Filter = Low-Pass Filter perata-rata seragam.'
            : 'Box Filter identik dengan Mean Filter (kernel seragam).'
        }`}
      </Note>
    </div>
  )
}

const HIGH_PASS_VARIANTS = ['laplacian-4', 'laplacian-8', 'unsharp-boost'] as const
type HighPassVariantValue = (typeof HIGH_PASS_VARIANTS)[number]

const HIGH_PASS_OPTIONS: readonly SegmentOption<HighPassVariantValue>[] = [
  { value: 'laplacian-4', label: 'Laplacian-4', ariaLabel: 'Kernel Laplacian-4' },
  { value: 'laplacian-8', label: 'Laplacian-8', ariaLabel: 'Kernel Laplacian-8' },
  { value: 'unsharp-boost', label: 'Unsharp Boost', ariaLabel: 'Kernel Unsharp Boost' },
]

const SHARPEN_STRENGTH_MIN = 0
const SHARPEN_STRENGTH_MAX = 5

function HighPassControls({ params }: { params: OperationParams }) {
  const variant = asStringParam(params, 'variant', HIGH_PASS_VARIANTS, 'laplacian-4')
  const strength = clampNumber(
    asNumberParam(params, 'strength', 1),
    SHARPEN_STRENGTH_MIN,
    SHARPEN_STRENGTH_MAX,
  )
  const formula =
    variant === 'laplacian-4'
      ? 'Laplacian-4: [[0, −1, 0], [−1, 5, −1], [0, −1, 0]] · Σw = 1'
      : variant === 'laplacian-8'
        ? 'Laplacian-8: [[−1, −1, −1], [−1, 9, −1], [−1, −1, −1]] · Σw = 1'
        : 'Unsharp Boost: K = −s·G + (1 + s)·δ · Σw = 1'
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Kernel High-Pass"
        value={variant}
        options={HIGH_PASS_OPTIONS}
        onChange={(value) => setParam('variant', value)}
      />
      {variant === 'unsharp-boost' ? (
        <SliderControl
          label="Kekuatan Sharpening (s)"
          value={strength}
          min={SHARPEN_STRENGTH_MIN}
          max={SHARPEN_STRENGTH_MAX}
          step={0.05}
          ariaLabel="Kekuatan high-pass sharpening"
          onChange={(value) =>
            setParam(
              'strength',
              normalizeNumber(value, SHARPEN_STRENGTH_MIN, SHARPEN_STRENGTH_MAX, 2),
            )
          }
        />
      ) : (
        <Note>
          Kernel Laplacian memiliki bobot tetap; pilih Unsharp Boost untuk mengatur
          kekuatan.
        </Note>
      )}
      <BorderModeFields params={params} />
      <Note>{formula}</Note>
    </div>
  )
}

export function ParameterControls() {
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const params = useWorkbenchStore((state) => state.params)

  switch (activeOperation) {
    case 'grayscale':
      return <GrayscaleControls params={params} />
    case 'binary':
      return <BinaryControls params={params} />
    case 'hsv':
      return <HsvControls params={params} />
    case 'ycbcr':
      return <YcbcrControls params={params} />
    case 'arithmetic':
      return <ArithmeticControls params={params} />
    case 'logic':
      return <LogicControls params={params} />
    case 'intensity':
      return <IntensityControls params={params} />
    case 'thresholding':
      return <ThresholdingControls params={params} />
    case 'translate':
      return <TranslateControls params={params} />
    case 'rotate':
      return <RotateControls params={params} />
    case 'scale':
      return <ScaleControls params={params} />
    case 'flip':
      return <FlipControls params={params} />
    case 'histogram':
      return <HistogramControls />
    case 'histogram-stretching':
      return <HistogramStretchingControls params={params} />
    case 'histogram-matching':
      return <HistogramMatchingControls />
    case 'gaussian':
      return <GaussianControls params={params} />
    case 'mean':
      return <UniformLowPassControls params={params} kind="mean" />
    case 'box':
      return <UniformLowPassControls params={params} kind="box" />
    case 'highpass':
      return <HighPassControls params={params} />
    default:
      return <Note>Operasi tidak dikenali pada workbench.</Note>
  }
}
