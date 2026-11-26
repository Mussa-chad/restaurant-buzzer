export const pad = n => String(n).padStart(3, '0')
export const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const ord = n => { const s = ['th','st','nd','rd'], v = n % 100; return s[(v - 20) % 10] || s[v] || s[0] }
export function buzz() {
  try { navigator.vibrate?.([300, 150, 300, 150, 600]) } catch {}
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(), t = c.currentTime
    ;[0, .25, .5].forEach(d => {
      const o = c.createOscillator(), g = c.createGain()
      o.frequency.value = 880; o.connect(g); g.connect(c.destination)
      g.gain.setValueAtTime(.2, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .2)
      o.start(t + d); o.stop(t + d + .2)
    })
  } catch {}
}
