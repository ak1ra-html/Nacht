import { motion, AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import { safeUrl } from '../lib/supabase.js'
import { getYouTubeId } from '../lib/helpers.js'
import YouTubePreview from './YouTubePreview.jsx'
import { sfx } from '../lib/sound.js'

// Link beli WhatsApp otomatis berisi pesan "mau beli script X replace Y".
function linkBeli(link, judul, rep) {
  try {
    const u = new URL(link)
    if (u.hostname === 'wa.me' || u.hostname.endsWith('whatsapp.com')) {
      u.searchParams.set('text', `Halo, saya mau beli script ${judul} replace ${rep}`)
    }
    return u.href
  } catch {
    return link
  }
}

const tanggal = (d) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : ''

export default function ScriptModal({ script, onClose, onDownload, onToast }) {
  const variants = script.script_variants || []
  const videoId = getYouTubeId(script.youtube_url)
  const features = (script.features || '').split('\n').map((x) => x.trim()).filter(Boolean)
  const cover = script.thumbnail_url || variants.find((v) => v.thumbnail_url)?.thumbnail_url
  const [open, setOpen] = useState(null)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        sfx.tutup()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden' // halaman di belakang tidak ikut bergulir
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <motion.div
      className="overlay sheet-wrap"
      data-lenis-prevent
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className="sheet detail"
        initial={{ y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 48, opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 340 }} role="dialog" aria-modal="true" aria-label={script.title} onClick={(e) => e.stopPropagation()}>
        <div className="detail-bar">
          <span className="grabber" aria-hidden="true" />
          <button className="btn detail-close" data-sfx="tutup" onClick={onClose}>✕ Tutup</button>
        </div>

        {cover && <img className="detail-cover" src={cover} alt={script.title} />}
        <h2 className="detail-title">{script.title}</h2>
        <p className="detail-date">Ditambahkan: {tanggal(script.created_at)}</p>
        {script.description && <p className="desc detail-desc">{script.description}</p>}

        {videoId && <YouTubePreview videoId={videoId} title={script.title} />}

        {features.length > 0 && (
          <section>
            <h3 className="detail-h">Fitur &amp; Kelebihan</h3>
            <ul className="feat">
              {features.map((f, i) => (
                <li key={i}><span className="tick" aria-hidden="true">✓</span>{f}</li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="detail-h">Pilih Replace Skin</h3>
          <div className="rep-list">
            {variants.map((v) => {
              const raw = safeUrl(v.download_url)
              const free = v.is_free !== false
              const link = raw && !free ? linkBeli(raw, script.title, v.replace_name) : raw
              const img = v.thumbnail_url || cover
              const isOpen = open === v.id
              return (
                <div className={`rep ${isOpen ? 'open' : ''}`} key={v.id}>
                  <div className="rep-row">
                    <button className="rep-main" data-sfx="buka" aria-expanded={isOpen} aria-label={`Lihat gambar replace ${v.replace_name}`} onClick={() => setOpen(isOpen ? null : v.id)}>
                      {img ? <img className="rep-thumb" src={img} alt="" loading="lazy" /> : <span className="rep-thumb empty" />}
                      <span className="rep-info">
                        <strong>{v.replace_name}</strong>
                        <span className={`tag ${free ? 'tag-free' : 'tag-paid'}`}>{free ? 'Gratis' : `Premium${v.price ? ' · ' + v.price : ''}`}</span>
                      </span>
                    </button>
                    {link ? (
                      <a
                        className={`btn rep-act ${free ? 'btn-primary' : 'btn-buy'}`}
                        data-sfx={free ? 'download' : 'beli'}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (free) onDownload(v)
                          onToast(free ? `Membuka download ${v.replace_name}…` : 'Membuka WhatsApp untuk pembelian…')
                        }}
                      >
                        {free ? 'Download' : 'Buy'}
                      </a>
                    ) : (
                      <span className="count">Link tidak valid</span>
                    )}
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && img && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="rep-body">
                          <img src={img} alt={`${script.title} replace ${v.replace_name}`} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
            {variants.length === 0 && <p className="muted">Belum ada replace untuk script ini.</p>}
          </div>
        </section>
      </motion.div>
    </motion.div>
  )
}
