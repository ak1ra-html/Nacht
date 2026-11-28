import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'

const PEMBUAT = 'Akira' // nama pembuat yang tampil di Ringkasan

// Ringkasan untuk memantau isi dan aktivitas web (dihitung dari data yang sudah dimuat).
export default function StatsPanel({ scripts, newRequests }) {
  const variants = scripts.flatMap((s) => (s.script_variants || []).map((v) => ({ ...v, script: s.title })))
  const live = scripts.filter((s) => s.status !== 'upcoming').length
  const upcoming = scripts.length - live
  const free = variants.filter((v) => v.is_free !== false).length
  const paid = variants.length - free
  const terbaru = [...scripts].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0]
  const tgl = terbaru && terbaru.created_at
    ? new Date(terbaru.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    : ''
  const kartu = [
    ['Script tayang', live, upcoming ? `${upcoming} segera hadir` : ''],
    ['Replace gratis', free, ''],
    ['Replace premium', paid, ''],
    ['Request baru', newRequests, newRequests ? 'cek tab Request' : 'belum ada'],
  ]
  const box = useRef(null)
  const sig = kartu.map((k) => k[1]).join(',')
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.stat-n[data-n]').forEach((el) => {
        const o = { v: 0 }
        gsap.to(o, { v: Number(el.dataset.n), duration: 0.9, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) } })
      })
    }, box)
    return () => ctx.revert()
  }, [sig])

  return (
    <div className="stats" ref={box}>
      <div className="stat-grid">
        {kartu.map(([n, v, s]) => (
          <div className="stat" key={n}>
            <span className="stat-n" data-n={v}>{v}</span>
            <span className="stat-l">{n}</span>
            {s && <span className="stat-s">{s}</span>}
          </div>
        ))}
      </div>

      <div className="stat wide">
        <span className="stat-l">Script terbaru</span>
        <span className="stat-n txt">{terbaru ? terbaru.title : 'Belum ada script'}</span>
        {tgl && <span className="stat-s">Ditambahkan {tgl}</span>}
      </div>

      <div className="stat wide kredit">
        <span className="stat-l">Dibuat oleh</span>
        <span className="stat-n txt">{PEMBUAT}</span>
      </div>
    </div>
  )
}
