import gsap from 'gsap'

/* Пиксельная шторка между страницами: экран зарастает квадратами от точки клика,
   на новой странице они рассыпаются. Флаг в sessionStorage говорит новой странице «начни закрытой». */
const COLS = 16, ROWS = 10, KEY = 'dg-wipe'
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function layer() {
  const el = document.createElement('div')
  el.className = 'wipe'
  el.setAttribute('aria-hidden', 'true')
  el.style.setProperty('--cols', COLS)
  for (let i = 0; i < COLS * ROWS; i++) el.appendChild(document.createElement('i'))
  document.body.appendChild(el)
  return el
}

/** Закрыть экран квадратами (от x,y в долях экрана) и перейти по hash. */
export function wipeTo(hash, { x = 0.5, y = 0.5, extra } = {}) {
  try { sessionStorage.setItem(KEY, '1'); if (extra) sessionStorage.setItem(extra[0], extra[1]) } catch {}
  if (reduced) { location.hash = hash; return }
  const el = layer()
  let done = false
  const go = () => { if (done) return; done = true; location.hash = hash }
  gsap.fromTo(el.children, { scale: 0 }, {
    scale: 1.02, duration: 0.32, ease: 'power2.in',
    stagger: { grid: [ROWS, COLS], from: [x, y], amount: 0.55 },
    onComplete: go,
  })
  setTimeout(go, 1300) // страховка: в фоновой вкладке анимации могут стоять
}

/** На новой странице: если пришли через шторку — рассыпать её. */
export function wipeIn(from = 'center') {
  let had = false
  try { had = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY) } catch {}
  if (!had || reduced) return false
  const el = layer()
  gsap.set(el.children, { scale: 1.02 })
  gsap.to(el.children, {
    scale: 0, duration: 0.4, ease: 'power2.out', delay: 0.15,
    stagger: { grid: [ROWS, COLS], from, amount: 0.7 },
    onComplete: () => el.remove(),
  })
  setTimeout(() => el.remove(), 2500) // страховка для фоновой вкладки
  return true
}
