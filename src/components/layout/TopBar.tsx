import { useRef, useState, type ChangeEvent } from 'react'
import { ChevronDown, Download, RotateCcw, Upload } from 'lucide-react'
import {
  TEST_IMAGE_PRESETS,
  type TestImagePresetId,
} from '../../engine/testImages'
import {
  ACCEPTED_IMAGE_ACCEPT,
  exportBufferAsPng,
  loadImageFile,
} from '../../lib/imageIo'
import {
  loadSourcePreset,
  resetWorkbench,
  setSourceImage,
  useWorkbenchStore,
  type ViewMode,
} from '../../store/useWorkbenchStore'

export type { ViewMode } from '../../store/useWorkbenchStore'

const VIEW_MODES: ReadonlyArray<{ value: ViewMode; label: string }> = [
  { value: 'split', label: 'Split' },
  { value: 'side-by-side', label: 'Berdampingan' },
  { value: 'result', label: 'Hasil' },
]

interface TopBarProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

export function TopBar({ viewMode, onViewModeChange }: TopBarProps) {
  const sourcePresetId = useWorkbenchStore((state) => state.sourcePresetId)
  const sourceImage = useWorkbenchStore((state) => state.sourceImage)
  const resultImage = useWorkbenchStore((state) => state.resultImage)
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setErrorMessage(null)
    try {
      const loaded = await loadImageFile(file)
      setSourceImage(loaded.buffer, loaded.fileName)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat berkas citra',
      )
    } finally {
      setUploading(false)
    }
  }

  function handlePresetChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value
    if (!value || value === 'upload') return
    setErrorMessage(null)
    loadSourcePreset(value as TestImagePresetId)
  }

  function handleReset() {
    setErrorMessage(null)
    resetWorkbench()
  }

  async function handleExport() {
    const buffer = resultImage ?? sourceImage
    if (!buffer || exporting) return
    setExporting(true)
    setErrorMessage(null)
    try {
      await exportBufferAsPng(buffer, `hasil-${activeOperation}.png`)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal mengekspor PNG',
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <header className="flex h-11 shrink-0 items-stretch border-b border-hairline bg-panel">
      <div className="flex w-60 shrink-0 items-center gap-2.5 border-r border-hairline px-3">
        <div
          aria-hidden="true"
          className="flex h-5 w-5 shrink-0 items-center justify-center border border-ink-muted"
        >
          <span className="h-1.5 w-1.5 bg-ink-secondary" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            Pengolahan Citra
          </div>
          <div className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
            Digital Workbench
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center px-3">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-sm border border-hairline bg-elevated px-2 font-mono text-[10px] tracking-tight text-ink-secondary">
          <span className="text-ink">NPM 2517051031</span>
          <span aria-hidden="true" className="text-ink-muted">
            •
          </span>
          <span className="text-ink">Penapisan Spasial</span>
        </span>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 border-l border-hairline px-3">
        {errorMessage && (
          <span
            role="alert"
            title={errorMessage}
            className="max-w-[160px] truncate font-mono text-[10px] text-accent"
          >
            {errorMessage}
          </span>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_ACCEPT}
          className="hidden"
          aria-label="Unggah Citra A"
          onChange={handleFileChange}
        />
        <button
          type="button"
          title="Unggah Citra A (PNG, JPG, WebP · maks. 1600 px)"
          aria-busy={uploading}
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-accent bg-accent px-2.5 text-[11px] font-semibold text-canvas transition-colors hover:border-[#E96C4D] hover:bg-[#E96C4D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:cursor-wait disabled:opacity-70"
        >
          <Upload size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="whitespace-nowrap">
            {uploading ? 'Memuat…' : 'Upload Citra A'}
          </span>
        </button>

        <div className="relative">
          <select
            id="preset-citra-a"
            aria-label="Pilih preset citra uji A"
            title="Preset citra uji A"
            value={sourcePresetId ?? 'upload'}
            onChange={handlePresetChange}
            className="h-7 max-w-[146px] appearance-none rounded-sm border border-hairline bg-elevated pl-2 pr-6 font-mono text-[10px] text-ink transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            {sourcePresetId === null && (
              <option value="upload">Citra A · Unggahan</option>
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

        <div
          role="group"
          aria-label="Mode tampilan kanvas"
          className="flex items-center rounded-sm border border-hairline bg-canvas p-0.5"
        >
          {VIEW_MODES.map((mode) => {
            const active = mode.value === viewMode
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={active}
                onClick={() => onViewModeChange(mode.value)}
                className={`relative h-6 rounded-sm px-2 font-mono text-[10px] tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                  active
                    ? 'bg-elevated text-ink after:absolute after:inset-x-1.5 after:bottom-0.5 after:h-px after:bg-accent'
                    : 'text-ink-muted hover:text-ink-secondary'
                }`}
              >
                {mode.label}
              </button>
            )
          })}
        </div>

        <span aria-hidden="true" className="mx-1 h-5 w-px bg-hairline" />

        <button
          type="button"
          title="Atur ulang workbench ke kondisi awal"
          onClick={handleReset}
          className="inline-flex h-7 items-center gap-1.5 rounded-sm px-2 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
        >
          <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
          <span className="whitespace-nowrap">Reset</span>
        </button>

        <button
          type="button"
          title="Ekspor hasil sebagai PNG"
          disabled={(!resultImage && !sourceImage) || exporting}
          onClick={handleExport}
          className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-hairline bg-elevated px-2.5 text-[11px] font-medium text-ink transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={13} strokeWidth={1.5} aria-hidden="true" />
          <span className="whitespace-nowrap">
            {exporting ? 'Mengekspor…' : 'Export PNG'}
          </span>
        </button>
      </div>
    </header>
  )
}
