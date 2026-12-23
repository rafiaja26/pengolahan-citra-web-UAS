import { readHsvAt, readYcbcrAt } from '../../engine/color'
import { useWorkbenchStore, type RgbTuple } from '../../store/useWorkbenchStore'

function ReadoutItem({
  label,
  value,
  title,
}: {
  label: string
  value: string
  title?: string
}) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1.5 whitespace-nowrap"
    >
      <span className="text-[9px] uppercase tracking-[0.1em] text-ink-muted">
        {label}
      </span>
      <span className="text-ink-secondary">{value}</span>
    </span>
  )
}

function Divider() {
  return <span aria-hidden="true" className="mx-1.5 h-3 w-px shrink-0 bg-hairline" />
}

function RgbReadout({
  label,
  pixel,
}: {
  label: string
  pixel: RgbTuple | null
}) {
  return (
    <span
      title={
        pixel
          ? `RGB ${label.toLowerCase()} pada piksel aktif: R=${pixel[0]}, G=${pixel[1]}, B=${pixel[2]}`
          : `RGB ${label.toLowerCase()}: arahkan kursor ke citra`
      }
      className="inline-flex items-center gap-1.5 whitespace-nowrap"
    >
      <span className="text-[9px] uppercase tracking-[0.1em] text-ink-muted">
        {label}
      </span>
      {pixel ? (
        <>
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 border border-hairline"
            style={{
              backgroundColor: `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`,
            }}
          />
          <span className="text-ink-secondary">
            {pixel[0]},{pixel[1]},{pixel[2]}
          </span>
        </>
      ) : (
        <span className="text-ink-muted">—</span>
      )}
    </span>
  )
}

export function StatusBar() {
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const resultImage = useWorkbenchStore((state) => state.resultImage)
  const processingTimeMs = useWorkbenchStore((state) => state.processingTimeMs)
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const hoverPixel = useWorkbenchStore((state) => state.hoverPixel)

  const sourceDims = sourceImage
    ? `${sourceImage.width}×${sourceImage.height}`
    : '—×—'
  const resultDims = resultImage
    ? `${resultImage.width}×${resultImage.height}`
    : null
  const dimensionValue = resultDims
    ? resultDims === sourceDims
      ? `${resultDims} px`
      : `${sourceDims} → ${resultDims} px`
    : `${sourceDims} px`

  const timeValue =
    processingTimeMs === null
      ? '— ms'
      : processingTimeMs < 1
        ? `${processingTimeMs.toFixed(2)} ms`
        : `${processingTimeMs.toFixed(1)} ms`

  let conversionReadout: { label: string; value: string } | null = null
  if (hoverPixel && sourceImage) {
    if (activeOperation === 'hsv') {
      const hsv = readHsvAt(sourceImage, hoverPixel.x, hoverPixel.y)
      if (hsv) {
        conversionReadout = {
          label: 'HSV',
          value: `H ${Math.round(hsv.h)}° S ${hsv.s.toFixed(2)} V ${hsv.v.toFixed(2)}`,
        }
      }
    } else if (activeOperation === 'ycbcr') {
      const ycbcr = readYcbcrAt(sourceImage, hoverPixel.x, hoverPixel.y)
      if (ycbcr) {
        conversionReadout = {
          label: 'YCbCr',
          value: `Y ${ycbcr.y} Cb ${ycbcr.cb} Cr ${ycbcr.cr}`,
        }
      }
    }
  }

  return (
    <footer className="flex h-7 shrink-0 items-center overflow-hidden border-t border-hairline bg-panel px-3 font-mono text-[10px] tabular-nums">
      <ReadoutItem label="Dimensi" value={dimensionValue} />
      <Divider />
      <ReadoutItem
        label="Waktu Proses"
        value={timeValue}
        title="Waktu komputasi operasi aktif (milidetik)"
      />

      <div className="ml-auto flex min-w-0 items-center">
        <ReadoutItem
          label="Piksel"
          value={hoverPixel ? `(${hoverPixel.x}, ${hoverPixel.y})` : '(—, —)'}
        />
        <Divider />
        <RgbReadout label="Asli" pixel={hoverPixel?.original ?? null} />
        <Divider />
        <RgbReadout label="Hasil" pixel={hoverPixel?.result ?? null} />
        {conversionReadout && (
          <>
            <Divider />
            <ReadoutItem
              label={conversionReadout.label}
              value={conversionReadout.value}
              title={`Nilai asli ${conversionReadout.label} pada piksel aktif`}
            />
          </>
        )}
      </div>
    </footer>
  )
}
