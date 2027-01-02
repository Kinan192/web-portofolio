import ProjectPreview from '@/components/projects/ProjectPreview'

const KINDS = [
  { value: 'forecast', label: 'Grafik garis' },
  { value: 'sentiment', label: 'Sentimen' },
  { value: 'telemetry', label: 'Sensor' },
  { value: 'image', label: 'Gambar utama' },
] as const
export type PreviewKind = (typeof KINDS)[number]['value']

/** Empat kartu radio kecil yang menampilkan mini pratinjau kartu proyek. */
export default function PreviewKindPicker({ value, onChange, thumbnailUrl }: { value: PreviewKind; onChange: (value: PreviewKind) => void; thumbnailUrl?: string | null }) {
  return (
    <fieldset className="preview-picker">
      <legend>Yang tampil di kartu</legend>
      {KINDS.map(kind => (
        <label className="preview-option" key={kind.value} aria-disabled={kind.value === 'image' && !thumbnailUrl}>
          <input type="radio" name="preview-kind" value={kind.value} checked={value === kind.value} disabled={kind.value === 'image' && !thumbnailUrl} onChange={() => onChange(kind.value)} />
          {kind.value === 'image'
            ? (thumbnailUrl
              ? <ProjectPreview kind="image" image={{ src: thumbnailUrl, srcset: '', alt: '' }} />
              : <div className="project-visual visual-image-placeholder" aria-hidden="true">Belum ada</div>)
            : <ProjectPreview kind={kind.value} />}
          {kind.label}
        </label>
      ))}
    </fieldset>
  )
}
