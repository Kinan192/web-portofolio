import ProjectPreview from '@/components/projects/ProjectPreview'

const KINDS = [
  { value: 'forecast', label: 'Forecast' },
  { value: 'sentiment', label: 'Sentiment' },
  { value: 'telemetry', label: 'Telemetry' },
  { value: 'image', label: 'Gambar' },
] as const
export type PreviewKind = (typeof KINDS)[number]['value']

/** Empat kartu radio kecil yang menampilkan mini pratinjau kartu proyek. */
export default function PreviewKindPicker({ value, onChange, thumbnailUrl }: { value: PreviewKind; onChange: (value: PreviewKind) => void; thumbnailUrl?: string | null }) {
  return (
    <fieldset className="preview-picker">
      <legend>Jenis pratinjau kartu</legend>
      {KINDS.map(kind => (
        <label className="preview-option" key={kind.value}>
          <input type="radio" name="preview-kind" value={kind.value} checked={value === kind.value} onChange={() => onChange(kind.value)} />
          {kind.value === 'image'
            ? (thumbnailUrl
              ? <ProjectPreview kind="image" image={{ src: thumbnailUrl, srcset: '', alt: '' }} />
              : <div className="project-visual visual-image-placeholder" aria-hidden="true">Thumbnail</div>)
            : <ProjectPreview kind={kind.value} />}
          {kind.label}
        </label>
      ))}
    </fieldset>
  )
}
