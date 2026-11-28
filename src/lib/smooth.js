// Scroll halus (Lenis). Dimatikan otomatis kalau pengunjung memilih "kurangi gerakan".
// Di HP, sentuhan tetap memakai scroll bawaan browser (Lenis hanya menghaluskan roda mouse/touchpad).
import Lenis from 'lenis'

export function startSmooth() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const lenis = new Lenis({ lerp: 0.1 })
  let raf = requestAnimationFrame(function loop(t) {
    lenis.raf(t)
    raf = requestAnimationFrame(loop)
  })
  return () => {
    cancelAnimationFrame(raf)
    lenis.destroy()
  }
}
