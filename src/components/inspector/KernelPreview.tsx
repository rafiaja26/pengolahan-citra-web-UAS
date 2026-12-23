import { useMemo } from 'react'
import { Grid3x3 } from 'lucide-react'
import { kernelForOperation } from '../../store/operationExecutor'
import { useWorkbenchStore } from '../../store/useWorkbenchStore'

type WeightSign = 'positive' | 'negative' | 'zero'

function formatWeight(weight: number): string {
  if (!Number.isFinite(weight) || Math.abs(weight) < 5e-5) return '0'
  const rounded = Math.round(weight)
  if (Math.abs(weight - rounded) < 1e-9) return String(rounded)
  return Number(weight.toFixed(4)).toString()
}

function weightSign(weight: number): WeightSign {
  if (!Number.isFinite(weight) || Math.abs(weight) < 5e-5) return 'zero'
  return weight > 0 ? 'positive' : 'negative'
}

function formatDecimal(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '0'
  return value.toFixed(decimals)
}

function kernelDescriptor(operationId: string, params: Record<string, unknown>): string {
  if (operationId === 'gaussian') {
    const sigma = typeof params.sigma === 'number' && Number.isFinite(params.sigma)
      ? params.sigma
      : 1
    return `Gaussian · σ = ${formatDecimal(sigma, 2)}`
  }
  if (operationId === 'mean') return 'Mean · bobot seragam 1/k²'
  if (operationId === 'box') return 'Box · bobot seragam 1/k²'
  if (operationId === 'highpass') {
    if (params.variant === 'laplacian-8') return 'Laplacian-8'
    if (params.variant === 'unsharp-boost') {
      const strength = typeof params.strength === 'number' && Number.isFinite(params.strength)
        ? params.strength
        : 1
      return `Unsharp Boost · s = ${formatDecimal(strength, 2)}`
    }
    return 'Laplacian-4'
  }
  return operationId
}

const CELL_STYLE: Record<WeightSign, { backgroundColor: string; borderColor: string; color: string }> = {
  positive: {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-hairline)',
    color: 'var(--text-primary)',
  },
  negative: {
    backgroundColor: 'rgba(224, 90, 58, 0.14)',
    borderColor: 'rgba(224, 90, 58, 0.42)',
    color: 'var(--text-primary)',
  },
  zero: {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-hairline)',
    color: 'var(--text-muted)',
  },
}

export function KernelPreview() {
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const params = useWorkbenchStore((state) => state.params)

  const kernel = useMemo(
    () => kernelForOperation(activeOperation, params),
    [activeOperation, params],
  )

  if (!kernel) return null

  const isHighPass = activeOperation === 'highpass'
  const nature = isHighPass ? 'Sharpening' : 'Smoothing'
  const family = isHighPass ? 'High-Pass Filter' : 'Low-Pass Filter'
  const descriptor = kernelDescriptor(activeOperation, params)
  const { size, weights, weightSum } = kernel
  const cellTextClass =
    size === 3 ? 'h-9 text-[10.5px]' : size === 5 ? 'h-7 text-[9px]' : 'h-6 text-[7.5px]'

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Grid3x3
            size={12}
            strokeWidth={1.5}
            aria-hidden="true"
            className="text-ink-muted"
          />
          <h4 className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
            Matriks Kernel
          </h4>
        </div>
        <span className="rounded-sm border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-ink-muted">
          {`${size}×${size}`}
        </span>
      </div>

      <p className="font-mono text-[9.5px] leading-snug tabular-nums text-ink-secondary">
        {`${family} · ${descriptor}`}
      </p>

      <div className="grid grid-cols-2 gap-1.5">
        <div className="border border-hairline bg-canvas px-2 py-1.5">
          <span className="block font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink-muted">
            Total Bobot Kernel
          </span>
          <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-ink">
            {`Σw = ${weightSum.toFixed(4)}`}
          </span>
        </div>
        <div className="border border-hairline bg-canvas px-2 py-1.5">
          <span className="block font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink-muted">
            Sifat Filter
          </span>
          <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-ink">
            {nature}
          </span>
        </div>
      </div>

      <div
        role="group"
        aria-label={`Matriks kernel ${size}×${size}`}
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {weights.flatMap((row, rowIndex) =>
          row.map((weight, columnIndex) => {
            const sign = weightSign(weight)
            return (
              <span
                key={`${rowIndex}-${columnIndex}`}
                data-kernel-cell=""
                data-weight-sign={sign}
                title={`w[${rowIndex}][${columnIndex}] = ${weight.toFixed(6)}`}
                className={`flex items-center justify-center overflow-hidden rounded-sm border font-mono tabular-nums ${cellTextClass}`}
                style={CELL_STYLE[sign]}
              >
                {formatWeight(weight)}
              </span>
            )
          }),
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] tabular-nums text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-sm border"
            style={{
              backgroundColor: CELL_STYLE.positive.backgroundColor,
              borderColor: CELL_STYLE.positive.borderColor,
            }}
          />
          Positif
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-sm border"
            style={{
              backgroundColor: CELL_STYLE.negative.backgroundColor,
              borderColor: CELL_STYLE.negative.borderColor,
            }}
          />
          Negatif
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-sm border border-hairline"
            style={{ backgroundColor: CELL_STYLE.zero.backgroundColor }}
          />
          Nol
        </span>
      </div>
    </div>
  )
}
