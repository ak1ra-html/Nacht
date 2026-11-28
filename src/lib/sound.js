// Efek suara dibuat sendiri (WAV di memori) lalu diputar lewat <audio>: lebih andal di HP
// (Samsung Browser, Chrome Android, iOS) dibanding WebAudio. Tanpa file audio tambahan.
let on = true
try { on = localStorage.getItem('nacht_snd') !== '0' } catch { /* abaikan */ }
export const soundOn = () => on
export function setSound(v) {
  on = v
  try { localStorage.setItem('nacht_snd', v ? '1' : '0') } catch { /* abaikan */ }
}

const RATE = 22050
// notes: [frekuensi Hz, durasi detik, mulai detik, 'tri' (opsional)]
export function buatWav(notes) {
  const n = Math.ceil(Math.max(...notes.map(([, d, s]) => s + d)) * RATE)
  const pcm = new Int16Array(n)
  for (const [f, d, s, type] of notes) {
    const a = Math.floor(s * RATE), m = Math.floor(d * RATE)
    for (let i = 0; i < m && a + i < n; i++) {
      const ph = 2 * Math.PI * f * (i / RATE)
      const w = type === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : Math.sin(ph)
      const env = Math.min(1, i / 200) * Math.pow(1 - i / m, 2)
      pcm[a + i] += Math.round(w * env * 0.8 * 32767)
    }
  }
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf)
  const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, n * 2, true)
  new Int16Array(buf, 44).set(pcm)
  return new Blob([buf], { type: 'audio/wav' })
}

const NADA = {
  klik: [[760, 0.07, 0]],
  buka: [[440, 0.08, 0], [660, 0.1, 0.07]],
  tutup: [[520, 0.08, 0], [340, 0.1, 0.07]],
  download: [[660, 0.07, 0], [990, 0.11, 0.07]],
  beli: [[520, 0.06, 0, 'tri'], [780, 0.06, 0.06, 'tri'], [1040, 0.12, 0.12, 'tri']],
}
const cache = {}
let ctx
// Cadangan kalau <audio> ditolak browser: nada sederhana lewat WebAudio.
function cadangan(nama) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.resume) ctx.resume()
    const t = ctx.currentTime
    for (const [f, d, s, ty] of NADA[nama]) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = ty === 'tri' ? 'triangle' : 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.35, t + s); g.gain.exponentialRampToValueAtTime(0.0001, t + s + d)
      o.connect(g); g.connect(ctx.destination); o.start(t + s); o.stop(t + s + d)
    }
  } catch { /* abaikan */ }
}
function siapkan(nama) {
  if (!cache[nama]) {
    cache[nama] = new Audio(URL.createObjectURL(buatWav(NADA[nama])))
    cache[nama].preload = 'auto'
  }
  return cache[nama]
}
function play(nama) {
  if (!on) return
  try {
    const a = siapkan(nama)
    a.currentTime = 0
    a.volume = 1
    const p = a.play()
    if (p && p.catch) p.catch(() => cadangan(nama))
  } catch {
    cadangan(nama)
  }
}
export const sfx = Object.fromEntries(Object.keys(NADA).map((k) => [k, () => play(k)]))

// Suara untuk SEMUA tombol/tautan/kartu di web. Diputar saat jari diangkat (pointerup), jadi tetap
// terdengar walau tombol langsung membuka tab baru atau menutup jendela. Enter/Spasi lewat click.
const TUTUP = /^(✕\s*)?(tutup|batal|selesai|keluar)\b/i
const TARGET = '[data-sfx],button,a[href],[role=button],select,summary'
export function pasangSuaraGlobal() {
  let last = 0
  const bunyi = (e) => {
    const t = e.target
    if (!(t instanceof Element)) return
    let nama
    if (t.classList.contains('overlay')) nama = 'tutup' // ketuk area gelap = tutup jendela
    else {
      const el = t.closest(TARGET)
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return
      nama = el.dataset.sfx || (TUTUP.test(el.textContent.trim()) ? 'tutup' : 'klik')
    }
    const now = Date.now()
    if (now - last < 150) return // cegah bunyi ganda
    last = now
    sfx[nama]()
  }
  const keyboard = (e) => { if (e.detail === 0) bunyi(e) }
  const awal = () => Object.keys(NADA).forEach(siapkan) // muat semua nada saat sentuhan pertama
  document.addEventListener('pointerup', bunyi, true)
  document.addEventListener('click', keyboard, true)
  document.addEventListener('pointerdown', awal, { once: true, capture: true })
  return () => {
    document.removeEventListener('pointerup', bunyi, true)
    document.removeEventListener('click', keyboard, true)
    document.removeEventListener('pointerdown', awal, true)
  }
}
