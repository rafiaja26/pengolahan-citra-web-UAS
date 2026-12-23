import { useRef, useState, type ChangeEvent } from 'react'
import { ChevronDown, Upload } from 'lucide-react'
import {
  TEST_IMAGE_PRESETS,
  type TestImagePresetId,
} from '../../engine/testImages'
import { ACCEPTED_IMAGE_ACCEPT, loadImageFile } from '../../lib/imageIo'
import {
  loadSecondaryPreset,
  setSecondaryImage,
  useWorkbenchStore,
} from '../../store/useWorkbenchStore'
import { BufferCanvas } from './BufferCanvas'

export function DualImageSlot() {
  const secondaryImage = useWorkbenchStore((state) => state.secondaryImage)
  const secondaryPresetId = useWorkbenchStore((state) => state.secondaryPresetId)
  const secondaryName = useWorkbenchStore((state) => state.secondaryName)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const thumbnailScale = secondaryImage
    ? Math.min(268 / secondaryImage.width, 112 / secondaryImage.height)
    : 1

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setErrorMessage(null)
    try {
      const loaded = await loadImageFile(file)
      setSecondaryImage(loaded.buffer, loaded.fileName)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat berkas citra B',
      )
    } finally {
      setUploading(false)
    }
  }

  function handlePresetChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value
    if (!value || value === 'upload') return
    setErrorMessage(null)
    loadSecondaryPreset(value as TestImagePresetId)
  }

  return (
    <section
      aria-labelledby="secondary-image-heading"
      className="border border-hairline bg-canvas"
    >
      <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
        <h3
          id="secondary-image-heading"
          className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted"
        >
          Citra B / Referensi
        </h3>
        <span className="font-mono text-[9px] tabular-nums text-ink-muted">
          {secondaryImage
            ? `${secondaryImage.width}×${secondaryImage.height}`
            : '—'}
        </span>
      </header>

      <div className="space-y-2 p-2.5">
        <div className="workbench-grid flex h-32 items-center justify-center overflow-hidden border border-hairline">
          {secondaryImage ? (
            <BufferCanvas
              buffer={secondaryImage}
              scale={thumbnailScale}
              ariaLabel={`Pratinjau citra B: ${secondaryName}`}
              className="pointer-events-none"
            />
          ) : (
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
              Belum Ada Citra B
            </span>
          )}
        </div>

        <div className="truncate font-mono text-[9.5px] text-ink-secondary" title={secondaryName}>
          {secondaryName}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_ACCEPT}
            className="hidden"
            aria-label="Unggah Citra B"
            onChange={handleFileChange}
          />
          <div className="relative min-w-0 flex-1">
            <select
              aria-label="Pilih preset citra B"
              title="Preset citra B / Referensi"
              value={secondaryPresetId ?? 'upload'}
              onChange={handlePresetChange}
              className="h-7 w-full appearance-none rounded-sm border border-hairline bg-elevated pl-2 pr-6 font-mono text-[10px] text-ink transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
            >
              {secondaryPresetId === null && (
                <option value="upload">Citra B · Unggahan</option>
              )}
              {TEST_IMAGE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={11}
              strokeWidth={1.5}
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Unggah Citra B (PNG, JPG, WebP · maks. 1600 px)"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-sm border border-hairline bg-elevated px-2 text-[10px] font-medium text-ink transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-wait disabled:opacity-70"
          >
            <Upload size={12} strokeWidth={1.5} aria-hidden="true" />
            <span>{uploading ? 'Memuat…' : 'Unggah'}</span>
          </button>
        </div>

        {errorMessage && (
          <p role="alert" className="font-mono text-[9.5px] leading-snug text-accent">
            {errorMessage}
          </p>
        )}
      </div>
    </section>
  )
}
