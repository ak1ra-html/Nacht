import { getYouTubeId } from '../lib/helpers.js'

export default function ScriptCard({ item, onOpen }) {
  const variants = item.script_variants || []
  const cover = item.thumbnail_url || variants.find((v) => v.thumbnail_url)?.thumbnail_url
  const hasFree = variants.some((v) => v.is_free !== false)
  const hasPaid = variants.some((v) => v.is_free === false)

  function onKey(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen(item)
    }
  }

  return (
    <article className="card card-click" role="button" data-sfx="buka" tabIndex={0} onClick={() => onOpen(item)} onKeyDown={onKey}>
      <div className="card-thumb">
        {cover ? <img src={cover} alt={item.title} loading="lazy" /> : <div className="thumb-empty">Tanpa gambar</div>}
        <span className="kinds">
          {hasFree && <span className="kind kind-free">Free</span>}
          {hasPaid && <span className="kind kind-paid">Premium</span>}
        </span>
        {getYouTubeId(item.youtube_url) && <span className="badge-video">▶ Preview</span>}
        <span className="badge">{variants.length ? `${variants.length} replace` : 'Belum ada replace'}</span>
      </div>

      <div className="card-body">
        <h3>{item.title}</h3>


        <div className="card-foot">
          <span className="btn btn-primary">Lihat detail</span>
        </div>
      </div>
    </article>
  )
}
