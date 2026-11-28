import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { normalizeUrl } from '../lib/helpers.js'

export default function TutorialManager() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [judul, setJudul] = useState('')
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('tutorials')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (e) setError('Gagal memuat. Sudah menjalankan 07-tutorials.sql? (' + e.message + ')')
    else { setError(''); setRows(data || []) }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function tambah(e) {
    e.preventDefault()
    if (!judul.trim()) return
    setBusy(true); setError('')
    const url = link.trim() ? normalizeUrl(link.trim()) : null
    const urut = rows.length ? Math.max(...rows.map((r) => r.sort_order || 0)) + 1 : 1
    const { error: e2 } = await supabase.from('tutorials').insert({ title: judul.trim(), url, sort_order: urut })
    setBusy(false)
    if (e2) return setError('Gagal menambah: ' + e2.message)
    setJudul(''); setLink(''); load()
  }

  async function hapus(r) {
    if (!window.confirm(`Hapus tutorial "${r.title}"?`)) return
    const { error: e2 } = await supabase.from('tutorials').delete().eq('id', r.id)
    if (e2) setError('Gagal menghapus: ' + e2.message)
    else load()
  }

  async function ubahLink(r) {
    const baru = window.prompt('Link YouTube (kosongkan = "Segera hadir")', r.url || '')
    if (baru === null) return
    const url = baru.trim() ? normalizeUrl(baru.trim()) : null
    const { error: e2 } = await supabase.from('tutorials').update({ url }).eq('id', r.id)
    if (e2) setError('Gagal menyimpan: ' + e2.message)
    else load()
  }

  async function geser(i, arah) {
    const a = rows[i], b = rows[i + arah]
    if (!a || !b) return
    // Tukar urutan dua tutorial; indeks dipakai agar urutan selalu unik.
    await supabase.from('tutorials').update({ sort_order: i + arah }).eq('id', a.id)
    await supabase.from('tutorials').update({ sort_order: i }).eq('id', b.id)
    load()
  }

  return (
    <div className="tut-admin">
      <form className="tut-form" onSubmit={tambah}>
        <h3>Tambah tutorial</h3>
        <label>
          Judul tombol
          <input value={judul} onChange={(e) => setJudul(e.target.value)} maxLength={80} placeholder="Cara pasang script" required />
        </label>
        <label>
          Link YouTube (boleh kosong: tampil "Segera hadir")
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." />
        </label>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Tambah'}</button>
      </form>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Memuat…</p>}
      {!loading && rows.length === 0 && !error && <p className="muted">Belum ada tutorial. Tambahkan di atas.</p>}

      <div className="tut-rows">
        {rows.map((r, i) => (
          <div className="tut-row" key={r.id}>
            <div className="tut-row-main">
              <strong>{r.title}</strong>
              <span className="muted">{r.url ? r.url : 'Segera hadir (belum ada link)'}</span>
            </div>
            <div className="row">
              <button className="btn" aria-label="Naikkan" disabled={i === 0} onClick={() => geser(i, -1)}>↑</button>
              <button className="btn" aria-label="Turunkan" disabled={i === rows.length - 1} onClick={() => geser(i, 1)}>↓</button>
              <button className="btn" onClick={() => ubahLink(r)}>Ubah link</button>
              <button className="btn btn-danger" onClick={() => hapus(r)}>Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
