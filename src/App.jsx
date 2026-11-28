import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, isConfigured } from './lib/supabase.js'
import ScriptCard from './components/ScriptCard.jsx'
import ScriptModal from './components/ScriptModal.jsx'
import UpcomingCard from './components/UpcomingCard.jsx'
import RequestModal from './components/RequestModal.jsx'
import AdminLogin from './components/AdminLogin.jsx'
import AdminPanel from './components/AdminPanel.jsx'
import SocialLinks from './components/SocialLinks.jsx'
import TutorialModal from './components/TutorialModal.jsx'
import { AnimatePresence } from 'motion/react'
import { gsap } from 'gsap'
import { startSmooth } from './lib/smooth.js'
import { sfx, soundOn, setSound, pasangSuaraGlobal } from './lib/sound.js'

export default function App() {
  const [scripts, setScripts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const [showRequest, setShowRequest] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const heroRef = useRef(null)
  const [tab, setTab] = useState('semua')
  const [snd, setSnd] = useState(soundOn())
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const [isAdmin, setIsAdmin] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [showPanel, setShowPanel] = useState(false)

  // Tombol rahasia: ketuk logo 5x dalam 2 detik.
  const taps = useRef({ count: 0, timer: null })

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('scripts')
      .select('*, script_variants(*)')
      .order('created_at', { ascending: false })
    if (error) {
      setLoadError(error.message)
    } else {
      setLoadError('')
      setScripts(
        data.map((s) => ({
          ...s,
          script_variants: [...(s.script_variants || [])].sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          ),
        }))
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Suara untuk semua tombol di web (lihat lib/sound.js).
  useEffect(() => pasangSuaraGlobal(), [])

  // Scroll halus (Lenis).
  useEffect(() => startSmooth(), [])

  // Animasi pembuka hero (GSAP). Dilewati kalau pengunjung memilih "kurangi gerakan".
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.from('.hero-circle', { autoAlpha: 0, duration: 1.4 }, 0)
        .from('.hero-small', { y: 14, autoAlpha: 0, duration: 0.6 }, 0.1)
        .from('.hero-big > span', { y: 38, autoAlpha: 0, duration: 0.8, stagger: 0.14 }, 0.25)
        .from('.hero .art', { autoAlpha: 0, duration: 0.7, stagger: 0.12 }, 0.6)
    }, heroRef)
    return () => ctx.revert()
  }, [])

  // Keamanan: sesi admin tidak pernah dipulihkan. Setiap halaman dibuka/di-refresh,
  // sesi lama yang tersisa di browser dihapus, jadi login harus diulang.
  useEffect(() => {
    if (isConfigured) supabase.auth.signOut()
  }, [])

  function onLogoTap() {
    const t = taps.current
    t.count += 1
    clearTimeout(t.timer)
    t.timer = setTimeout(() => (t.count = 0), 2000)
    if (t.count >= 5) {
      t.count = 0
      if (!showPanel) setShowLogin(true)
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    setIsAdmin(false)
    setShowPanel(false)
  }

  function showToast(msg) {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2400)
  }

  function handleDownload(variant) {
    // Query Supabase baru dikirim saat .then() dipanggil, jadi wajib ada.
    supabase.rpc('increment_variant_downloads', { variant_id: variant.id }).then(({ error }) => {
      if (error) console.error('Gagal mencatat download:', error.message)
    })
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return scripts
    return scripts.filter((s) => {
      const names = (s.script_variants || []).map((v) => v.replace_name).join(' ')
      return `${s.title} ${names}`.toLowerCase().includes(q)
    })
  }, [scripts, query])

  const published = filtered.filter((s) => s.status !== 'upcoming')
  const hasKind = (s, free) => (s.script_variants || []).some((v) => (v.is_free !== false) === free)
  const count = { semua: published.length, free: published.filter((s) => hasKind(s, true)).length, premium: published.filter((s) => hasKind(s, false)).length }
  const shown = published.filter((s) => tab === 'semua' || hasKind(s, tab === 'free'))
  const upcoming = filtered.filter((s) => s.status === 'upcoming')
  const openScript = scripts.find((s) => s.id === openId)

  return (
    <div className="app">
      <header className="top">
        <div className="logo" onClick={onLogoTap} role="img" aria-label="Nacht">
          <img className="logo-img" src="/logo.png" alt="" draggable="false" />
          <span className="logo-text">Nacht</span>
        </div>
        <div className="top-actions">
          <input
            className="search"
            type="search"
            placeholder="Cari script atau replace..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            className="btn btn-snd"
            aria-pressed={snd}
            aria-label={snd ? 'Efek suara aktif. Ketuk untuk mematikan' : 'Efek suara mati. Ketuk untuk menyalakan'}
            onClick={() => { const v = !snd; setSound(v); setSnd(v); if (v) sfx.klik() }}
          >
            <span aria-hidden="true">{snd ? '🔊' : '🔇'}</span> {snd ? 'ON' : 'OFF'}
          </button>
          <button className="btn" data-sfx="buka" onClick={() => setShowTutorial(true)}>
            📖 Cara Pasang
          </button>
          {isConfigured && (
            <button className="btn btn-request" data-sfx="buka" onClick={() => setShowRequest(true)}>
              Request Script
            </button>
          )}
        </div>
      </header>

      <section className="hero" ref={heroRef}>
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-circle">
            <img src="/art/circle.svg" alt="" draggable="false" />
          </div>
        </div>
        <div className="hero-copy">
          <h1>
            <span className="hero-small">Welcome to the</span>
            <span className="hero-big"><span>Nacht</span> <span>Website</span></span>
          </h1>
        </div>
        <div className="hero-art" aria-hidden="true">
          <img className="art imp-2" src="/art/imp-2.webp" alt="" draggable="false" />
          <img className="art imp-4" src="/art/imp-4.webp" alt="" draggable="false" />
          <img className="art imp-1" src="/art/imp-1.webp" alt="" draggable="false" />
          <img className="art imp-3" src="/art/imp-3.webp" alt="" draggable="false" />
        </div>
      </section>

      {!isConfigured && (
        <div className="notice">
          Supabase belum dikonfigurasi. Isi <code>VITE_SUPABASE_URL</code> dan{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> (lihat README).
        </div>
      )}

      {isAdmin && showPanel && (
        <AdminPanel
          scripts={scripts}
          onChanged={load}
          onClose={logout}
          onLogout={logout}
        />
      )}

      <main>
        {loading && (
          <div className="grid">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div className="card skel" key={i}>
                <div className="card-thumb" />
                <div className="card-body"><span className="sk-line" /><span className="sk-line short" /></div>
              </div>
            ))}
          </div>
        )}
        {loadError && <p className="error center">Gagal memuat data: {loadError}</p>}
        {!loading && !loadError && filtered.length === 0 && (
          <div className="empty">
            <img src="/art/inkwell.webp" alt="" draggable="false" />
            <p className="muted">{query ? 'Tidak ada hasil.' : 'Belum ada script.'}</p>
          </div>
        )}
        {published.length > 0 && (
          <div className="tabs sticky" role="group" aria-label="Filter script">
            {[['semua', 'Semua'], ['free', 'Free'], ['premium', 'Premium']].map(([k, n]) => (
              <button key={k} className={`tab ${tab === k ? 'on' : ''}`} aria-pressed={tab === k} data-sfx="buka" onClick={() => setTab(k)}>
                {n} <b>{count[k]}</b>
              </button>
            ))}
          </div>
        )}
        {published.length > 0 && shown.length === 0 && <p className="muted center">Belum ada script di bagian ini.</p>}
        {shown.length > 0 && (
          <div className="grid">
            {shown.map((item, i) => (
              <ScriptCard key={item.id} item={item} index={i} onOpen={(s) => setOpenId(s.id)} />
            ))}
          </div>
        )}

        {upcoming.length > 0 && (
          <section className="upcoming">
            <h2 className="section-title">
              <img src="/art/crossed.webp" alt="" draggable="false" />
              Segera hadir
            </h2>
            <div className="grid">
              {upcoming.map((item) => (
                <UpcomingCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="foot">
        <img className="foot-swirl" src="/art/swirl.webp" alt="" draggable="false" />
        <div className="foot-main">
          <p className="foot-title">Ikuti Nacht untuk update script terbaru</p>
          <SocialLinks variant="full" />
          <p className="foot-credit">Nacht. Created by Akira</p>
        </div>
        <img className="foot-apple" src="/art/apple.webp" alt="" draggable="false" />
      </footer>

      <AnimatePresence>
        {openScript && (
          <ScriptModal
            key={openScript.id}
            script={openScript}
            onClose={() => setOpenId(null)}
            onDownload={handleDownload}
            onToast={showToast}
          />
        )}
      </AnimatePresence>

      {toast && <div className="toast" role="status">{toast}</div>}

      <AnimatePresence>
        {showTutorial && <TutorialModal key="tutorial" onClose={() => setShowTutorial(false)} />}
      </AnimatePresence>

      {showRequest && <RequestModal onClose={() => setShowRequest(false)} />}

      {showLogin && (
        <AdminLogin
          onClose={() => setShowLogin(false)}
          onSuccess={() => {
            setShowLogin(false)
            setIsAdmin(true)
            setShowPanel(true)
          }}
        />
      )}
    </div>
  )
}
