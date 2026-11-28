import { useEffect, useState } from 'react'
import { safeUrl, supabase, isConfigured } from '../lib/supabase.js'
import { sfx } from '../lib/sound.js'
import { TUTORIAL } from '../lib/tutorial.js'

export default function TutorialModal({ onClose }) {
  // Daftar diambil dari database (diatur lewat panel admin / bot). Kalau gagal atau tabelnya
  // belum dibuat, dipakai daftar cadangan di src/lib/tutorial.js.
  const [daftar, setDaftar] = useState(null)
  useEffect(() => {
    if (!isConfigured) { setDaftar(TUTORIAL); return }
    supabase.from('tutorials').select('title,url').order('sort_order', { ascending: true }).order('created_at', { ascending: true })
      .then(({ data, error }) => setDaftar(error ? TUTORIAL : (data || []).map((r) => ({ judul: r.title, link: r.url }))))
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        sfx.tutup()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="overlay sheet-wrap" onClick={onClose}>
      <div className="sheet detail" role="dialog" aria-modal="true" aria-label="Tutorial pemasangan" onClick={(e) => e.stopPropagation()}>
        <div className="detail-bar">
          <span className="grabber" aria-hidden="true" />
          <button className="btn detail-close" onClick={onClose}>✕ Tutup</button>
        </div>

        <h2 className="detail-title">Tutorial Pemasangan</h2>

        <div className="tut-list">
          {daftar === null && <p className="muted center">Memuat…</p>}
          {(daftar || []).map((t, i) => {
            const link = safeUrl(t.link)
            const isi = (
              <>
                <span className="tut-play" aria-hidden="true">▶</span>
                <span className="tut-title">{t.judul}</span>
                <span className="tut-go">{link ? 'Tonton ›' : 'Segera hadir'}</span>
              </>
            )
            return link ? (
              <a key={i} className="tut-item" href={link} target="_blank" rel="noopener noreferrer">{isi}</a>
            ) : (
              <div key={i} className="tut-item off" aria-disabled="true">{isi}</div>
            )
          })}
          {daftar && daftar.length === 0 && <p className="muted center">Belum ada tutorial.</p>}
        </div>
      </div>
    </div>
  )
}
