import {
  Activity,
  BookOpen,
  ListOrdered,
  Sigma,
  SlidersHorizontal,
  Waves,
} from 'lucide-react'
import {
  getActiveTheoryVariant,
  getTheoryContent,
  SPATIAL_FREQUENCY_DEEP_DIVE,
  type TheoryEntry,
  type TheoryFormula,
  type TheoryVariant,
} from '../../data/theoryContent'
import { useWorkbenchStore } from '../../store/useWorkbenchStore'

function SectionHeader({
  index,
  title,
  icon: Icon,
}: {
  index: string
  title: string
  icon?: typeof BookOpen
}) {
  return (
    <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        {Icon && (
          <Icon
            size={11}
            strokeWidth={1.5}
            aria-hidden="true"
            className="shrink-0 text-ink-muted"
          />
        )}
        <h4 className="min-w-0 break-words font-mono text-[9px] uppercase leading-snug tracking-[0.14em] text-ink-muted">
          {title}
        </h4>
      </div>
      <span className="shrink-0 font-mono text-[9px] tabular-nums text-ink-muted">
        {index}
      </span>
    </header>
  )
}

function FormulaBlock({ formula }: { formula: TheoryFormula }) {
  return (
    <div className="border-l-2 border-hairline pl-2.5">
      <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">
        {formula.label}
      </div>
      <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed tabular-nums text-ink">
        {formula.expression}
      </pre>
      {formula.note && (
        <p className="mt-1 break-words font-mono text-[9px] leading-snug tabular-nums text-ink-muted">
          {formula.note}
        </p>
      )}
    </div>
  )
}

function VariantCard({
  variant,
  active,
}: {
  variant: TheoryVariant
  active: boolean
}) {
  return (
    <article
      data-theory-variant={variant.id}
      data-theory-variant-active={active ? 'true' : 'false'}
      className={`border px-2.5 py-2 ${
        active ? 'border-accent bg-elevated' : 'border-hairline bg-canvas'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h5 className="min-w-0 break-words font-mono text-[10px] font-medium leading-snug tabular-nums text-ink">
          {variant.label}
        </h5>
        {active && (
          <span className="shrink-0 rounded-sm border border-accent px-1 py-px font-mono text-[8px] uppercase tracking-[0.1em] text-accent">
            Aktif
          </span>
        )}
      </div>
      <pre className="mt-1.5 whitespace-pre-wrap break-words font-mono text-[9.5px] leading-relaxed tabular-nums text-ink-secondary">
        {variant.formula}
      </pre>
      <p className="mt-1.5 break-words text-[10.5px] leading-relaxed text-ink-secondary">
        {variant.explanation}
      </p>
      {variant.analysis && (
        <p className="mt-1 break-words font-mono text-[9px] leading-snug tabular-nums text-ink-muted">
          {variant.analysis}
        </p>
      )}
    </article>
  )
}

function NumberedSteps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="space-y-2">
      {steps.map((step, index) => (
        <li key={index} className="flex gap-2">
          <span className="mt-px shrink-0 font-mono text-[9px] tabular-nums text-ink-muted">
            {String(index + 1).padStart(2, '0')}
          </span>
          <p className="min-w-0 break-words text-[11px] leading-relaxed text-ink-secondary">
            {step}
          </p>
        </li>
      ))}
    </ol>
  )
}

function AnalysisList({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2">
          <span
            aria-hidden="true"
            className="mt-[7px] h-1 w-1 shrink-0 border border-ink-muted"
          />
          <p className="min-w-0 break-words text-[11px] leading-relaxed text-ink-secondary">
            {item}
          </p>
        </li>
      ))}
    </ul>
  )
}

function SpatialDeepDive() {
  const dive = SPATIAL_FREQUENCY_DEEP_DIVE
  return (
    <section
      aria-labelledby="spatial-frequency-heading"
      className="border border-hairline bg-canvas"
    >
      <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Waves
            size={11}
            strokeWidth={1.5}
            aria-hidden="true"
            className="shrink-0 text-ink-muted"
          />
          <h4
            id="spatial-frequency-heading"
            className="min-w-0 break-words font-mono text-[9px] uppercase leading-snug tracking-[0.14em] text-ink-muted"
          >
            {dive.heading}
          </h4>
        </div>
        <span className="shrink-0 font-mono text-[9px] tabular-nums text-ink-muted">
          NPM 1
        </span>
      </header>

      <div className="space-y-3 p-2.5">
        <p className="break-words text-[11px] leading-relaxed text-ink-secondary">
          {dive.summary}
        </p>

        <div>
          <h5 className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            Perbandingan Karakteristik
          </h5>
          <div className="mt-1.5 space-y-2">
            {dive.comparison.map((row) => (
              <article
                key={row.name}
                data-spatial-comparison={row.name}
                className="border border-hairline bg-panel px-2.5 py-2"
              >
                <h6 className="break-words font-mono text-[10px] font-medium tabular-nums text-ink">
                  {row.name}
                </h6>
                <dl className="mt-1.5 space-y-1.5">
                  {[
                    ['Frekuensi', row.frequency],
                    ['Tepi', row.edges],
                    ['Derau', row.noise],
                    ['Penggunaan', row.usage],
                  ].map(([label, text]) => (
                    <div key={label} className="border-l border-hairline pl-2">
                      <dt className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink-muted">
                        {label}
                      </dt>
                      <dd className="mt-0.5 break-words text-[10.5px] leading-relaxed text-ink-secondary">
                        {text}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </div>

        <div>
          <h5 className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            Perilaku Frekuensi Spasial
          </h5>
          <div className="mt-1.5">
            <AnalysisList items={dive.frequencyBehavior} />
          </div>
        </div>

        <div>
          <h5 className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            Pengaruh pada Tepi dan Derau
          </h5>
          <div className="mt-1.5">
            <AnalysisList items={dive.edgeAndNoise} />
          </div>
        </div>

        <div>
          <h5 className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            Aturan Praktis Pemilihan Filter
          </h5>
          <div className="mt-1.5">
            <AnalysisList items={dive.practicalRules} />
          </div>
        </div>
      </div>
    </section>
  )
}

function TheoryContentBody({ entry }: { entry: TheoryEntry }) {
  const params = useWorkbenchStore((state) => state.params)
  const activeVariant = getActiveTheoryVariant(entry, params)
  const isSpatial = entry.moduleCode === 'E'

  return (
    <div className="space-y-3">
      <section
        aria-labelledby="theory-summary-heading"
        className="border border-hairline bg-canvas"
      >
        <SectionHeader
          index={`Modul ${entry.moduleCode}`}
          title="Definisi Singkat"
          icon={BookOpen}
        />
        <div className="px-2.5 py-3">
          <h3
            id="theory-summary-heading"
            className="break-words text-[12.5px] font-medium leading-snug text-ink"
          >
            {entry.title}
          </h3>
          <p className="mt-1.5 break-words text-[11px] leading-relaxed text-ink-secondary">
            {entry.definition}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="theory-formulas-heading"
        className="border border-hairline bg-canvas"
      >
        <SectionHeader index="01" title="Rumus Matematis" icon={Sigma} />
        <div className="space-y-3 px-2.5 py-3">
          {entry.formulas.map((formula) => (
            <FormulaBlock key={formula.label} formula={formula} />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="theory-steps-heading"
        className="border border-hairline bg-canvas"
      >
        <SectionHeader index="02" title="Langkah Metode" icon={ListOrdered} />
        <div className="px-2.5 py-3">
          <NumberedSteps steps={entry.steps} />
        </div>
      </section>

      <section
        aria-labelledby="theory-analysis-heading"
        className="border border-hairline bg-canvas"
      >
        <SectionHeader index="03" title="Poin Analisis" icon={Activity} />
        <div className="px-2.5 py-3">
          <AnalysisList items={entry.analysis} />
        </div>
      </section>

      {entry.variants && entry.variants.length > 0 && (
        <section
          aria-labelledby="theory-variants-heading"
          className="border border-hairline bg-canvas"
        >
          <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <SlidersHorizontal
                size={11}
                strokeWidth={1.5}
                aria-hidden="true"
                className="shrink-0 text-ink-muted"
              />
              <h4
                id="theory-variants-heading"
                className="min-w-0 break-words font-mono text-[9px] uppercase leading-snug tracking-[0.14em] text-ink-muted"
              >
                Varian Metode
              </h4>
            </div>
            <span className="shrink-0 font-mono text-[9px] tabular-nums text-ink-muted">
              04 · {entry.variants.length}
            </span>
          </header>
          <div className="space-y-2 px-2.5 py-3">
            {activeVariant && (
              <p className="break-words font-mono text-[9px] leading-snug tabular-nums text-ink-muted">
                Varian aktif ditandai aksen; ubah parameter di tab Kontrol untuk
                membandingkan rumus tiap varian.
              </p>
            )}
            {entry.variants.map((variant) => (
              <VariantCard
                key={variant.id}
                variant={variant}
                active={activeVariant?.id === variant.id}
              />
            ))}
          </div>
        </section>
      )}

      {entry.extraSections?.map((section, index) => (
        <section
          key={section.title}
          aria-label={section.title}
          className="border border-hairline bg-canvas"
        >
          <SectionHeader
            index={String(5 + index).padStart(2, '0')}
            title={section.title}
          />
          <div className="px-2.5 py-3">
            <AnalysisList items={section.items} />
          </div>
        </section>
      ))}

      {isSpatial && <SpatialDeepDive />}
    </div>
  )
}

export function TheoryPanel() {
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const params = useWorkbenchStore((state) => state.params)
  const entry = getTheoryContent(activeOperation, params)

  if (!entry) {
    return (
      <section className="border border-hairline bg-canvas px-3 py-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-secondary">
          Teori operasi tidak ditemukan
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
          Pilih salah satu operasi pada panel kiri untuk menampilkan referensi
          rumus dan metode.
        </p>
      </section>
    )
  }

  return <TheoryContentBody entry={entry} />
}
