import { useEffect, useMemo, useRef, useState } from 'react'
import Cursor from './Cursor.jsx'
import { sound, sfx } from './audio.js'
import { wipeIn, wipeTo } from './wipe.js'
import './realms.css'

/* «Карта миров» (#/realms): старый пергамент на столе при свечах. Две земли — два Minecraft-сервера.
   Береговые линии и знаки «прорисовываются» чернилами, земля по клику открывает письмо с печатью → Discord.
   Вся карта генерируется кодом (SVG), карта наклоняется вслед за мышью. */

const WORLDS = [
  {
    id: 'reliquary', url: 'https://discord.gg/K6gjBUbymV', name: 'Reliquary', mono: 'R',
    c: [340, 440], R: 162, seed: 21, wash: '#c8902e', seal: '#8e1414', coords: '47°N · 12°W',
    ru: { d: 'Minecraft-сервер, где у каждой вещи есть история. Магия, расы и эффекты — на моих плагинах.' },
    en: { d: 'A Minecraft server where every item has a story. Magic, races and effects run on my plugins.' },
  },
  {
    id: 'silvaris', url: 'https://discord.gg/h55eja4MbT', name: 'Сильварис', nameEn: 'Silvaris', mono: 'С',
    c: [868, 400], R: 166, seed: 8, wash: '#4f8a3c', seal: '#1f5a36', coords: '51°N · 4°E',
    ru: { d: 'Лесной Minecraft-сервер, который живёт и растёт. Магия, расы и эффекты — на моих плагинах.' },
    en: { d: 'A forest Minecraft server that lives and grows. Magic, races and effects run on my plugins.' },
  },
]

const TX = {
  ru: { back: 'Портфолио', title: 'Карта миров', sub: 'сервера Minecraft', land: 'Земли', plugins: 'Плагины', plug: 'магия · расы · эффекты', go: 'Войти в Discord', hint: 'нажми на землю — откроется письмо', dragons: 'здесь водятся драконы', unknown: 'неизведанные воды', leagues: 'лиги', north: 'С', strait: 'пролив', close: 'Закрыть' },
  en: { back: 'Portfolio', title: 'Map of Worlds', sub: 'Minecraft servers', land: 'Lands of', plugins: 'Plugins', plug: 'magic · races · effects', go: 'Join the Discord', hint: 'tap a land to open the letter', dragons: 'here be dragons', unknown: 'uncharted waters', leagues: 'leagues', north: 'N', strait: 'strait', close: 'Close' },
}

const getLang = () => { try { return localStorage.getItem('dg-lang') || 'ru' } catch { return 'ru' } }
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
const f = (n) => n.toFixed(1)

/* ---------- геометрия ---------- */
function smooth(pts, closed = true) {
  const n = pts.length, at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return closed ? d + 'Z' : d
}
function blob(cx, cy, R, seed, sx = 1.15, sy = 1, N = 96) {
  const r = rng(seed)
  const ks = [2, 3, 4, 5, 7, 9, 13, 17].map((k, i) => ({ k, a: (0.5 + r() * 0.5) * 0.2 / (i * 0.55 + 1), p: r() * 6.283 }))
  return Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2
    let m = 1; ks.forEach((o) => { m += o.a * Math.sin(o.k * a + o.p) })
    m += (r() - 0.5) * 0.025
    return [cx + Math.cos(a) * R * m * sx, cy + Math.sin(a) * R * m * sy]
  })
}
const scaleAbout = (pts, c, s) => pts.map(([x, y]) => [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s])
function inside(pt, poly) {
  let ins = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ins = !ins
  }
  return ins
}

function buildLand(w) {
  const coast = blob(w.c[0], w.c[1], w.R, w.seed)
  const r = rng(w.seed * 7 + 1)
  const marks = [] // [d, kind]
  const [cx, cy] = w.c
  let cap, river = null
  if (w.id === 'reliquary') {
    // горный хребет с северо-запада на восток — две гряды, задняя выше
    const inner = scaleAbout(coast, w.c, 0.84)
    const peaks = []
    for (let i = 0; i < 13; i++) { const t = i / 12; peaks.push([cx - 150 + t * 220 + (r() - 0.5) * 10, cy - 92 + Math.sin(t * 2.6) * 26 + t * 34, 40 + r() * 24]) }
    for (let i = 0; i < 9; i++) { const t = i / 8; peaks.push([cx - 128 + t * 200 + (r() - 0.5) * 12, cy - 56 + Math.sin(t * 2.6) * 24 + t * 34, 24 + r() * 14]) }
    for (const [x, y, h] of peaks) {
      if (!inside([x, y], inner)) continue
      const wd = h * 0.62
      marks.push([`M${f(x - wd)} ${f(y)} L${f(x - wd * 0.35)} ${f(y - h * 0.62)} L${f(x)} ${f(y - h)} L${f(x + wd * 0.3)} ${f(y - h * 0.55)} L${f(x + wd)} ${f(y)}`, 'peak'])
      for (let j = 1; j <= 3; j++) marks.push([`M${f(x + wd * 0.12 * j)} ${f(y - h * (0.8 - j * 0.18))} l${f(wd * 0.22)} ${f(h * 0.2)}`, 'hatch'])
    }
    cap = [cx + 60, cy + 70]
    const lake = [cx - 92, cy + 58]
    // холмы
    const hills = []
    for (let k = 0; k < 300 && hills.length < 16; k++) {
      const x = cx - 170 + r() * 340, y = cy + 2 + r() * 120
      if (!inside([x, y], scaleAbout(coast, w.c, 0.8)) || Math.hypot(x - cap[0], y - cap[1]) < 50 || Math.hypot(x - lake[0], y - lake[1]) < 46) continue
      if (hills.some((q) => Math.hypot(q[0] - x, q[1] - y) < 30)) continue
      hills.push([x, y])
      marks.push([`M${f(x - 11)} ${f(y)} Q${f(x)} ${f(y - 12)} ${f(x + 11)} ${f(y)} M${f(x + 2)} ${f(y - 6)} l4 4`, 'hill'])
    }
    // озеро и дорога к замку
    marks.push([smooth(blob(lake[0], lake[1], 22, 77, 1.5, 0.8, 18)), 'lake'])
    marks.push([`M${f(lake[0] + 34)} ${f(lake[1] + 4)} C${f(lake[0] + 80)} ${f(lake[1] + 30)} ${f(cap[0] - 70)} ${f(cap[1] + 20)} ${f(cap[0] - 28)} ${f(cap[1] - 2)}`, 'road'])
    // руины: обломанные колонны
    const ru = [cx - 20, cy - 4]
    marks.push([`M${ru[0] - 14} ${ru[1]} V${ru[1] - 16} l3 -3 M${ru[0] - 5} ${ru[1]} V${ru[1] - 22} M${ru[0] + 4} ${ru[1]} V${ru[1] - 11} l2 2 M${ru[0] - 20} ${ru[1]} H${ru[0] + 12} M${ru[0] - 8} ${ru[1] - 22} H${ru[0] - 2}`, 'ruin'])
    const [x, y] = cap
    // замок-хранилище: стена с зубцами, две башни, купол с реликвией
    const merl = (x0, x1, yy) => { let s = ''; for (let xx = x0; xx < x1 - 1; xx += 6) s += ` M${xx} ${yy} v-4 h3 v4`; return s }
    marks.push([`M${x - 20} ${y} V${y - 18} H${x + 20} V${y} Z${merl(x - 20, x + 20, y - 18)} M${x - 30} ${y} V${y - 32} H${x - 20} V${y} M${x + 20} ${y} V${y - 32} H${x + 30} V${y} M${x - 32} ${y - 32} L${x - 25} ${y - 44} L${x - 18} ${y - 32} M${x + 18} ${y - 32} L${x + 25} ${y - 44} L${x + 32} ${y - 32} M${x - 10} ${y - 18} Q${x} ${y - 40} ${x + 10} ${y - 18} M${x} ${y - 34} V${y - 48} M${x - 4} ${y - 43} H${x + 4} M${x - 5} ${y} V${y - 10} Q${x} ${y - 15} ${x + 5} ${y - 10} V${y} M${x - 40} ${y + 1} H${x + 40}`, 'cap'])
  } else {
    // река
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      pts.push([cx - 30 + t * 120 + Math.sin(t * 9) * 16, cy - 100 + t * 260 + Math.cos(t * 7) * 10])
    }
    river = pts
    marks.push([smooth(pts, false), 'river'])
    cap = [cx - 70, cy + 20]
    // лес
    const trees = []
    const inner = scaleAbout(coast, w.c, 0.86)
    for (let k = 0; k < 900 && trees.length < 78; k++) {
      const p = [cx - w.R * 1.15 + r() * w.R * 2.3, cy - w.R + r() * w.R * 2]
      if (!inside(p, inner)) continue
      if (trees.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 25)) continue
      if (pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 22)) continue
      if (Math.hypot(p[0] - cap[0], p[1] - cap[1]) < 46) continue
      trees.push(p)
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => {
      const s = 0.8 + r() * 0.5
      const crown = blob(x, y - 11 * s, 8 * s, w.seed + i * 13, 1, 1.1, 10)
      marks.push([`${smooth(crown)} M${f(x)} ${f(y - 3 * s)} V${f(y + 4)}`, 'tree'])
    })
    const [x, y] = cap
    const big = [[-10, -22, 13], [10, -24, 13], [0, -36, 14]].map(([dx, dy, rr], i) => smooth(blob(x + dx, y + dy, rr, 99 + i, 1, 1, 12))).join(' ')
    marks.push([`${big} M${x - 3} ${y - 12} V${y + 6} M${x + 3} ${y - 12} V${y + 6} M${x - 3} ${y + 6} q-8 2 -12 6 M${x + 3} ${y + 6} q8 2 12 6`, 'cap'])
  }
  // подпись — в море под землёй, лёгкой дугой
  const by = Math.max(...coast.filter(([x]) => Math.abs(x - cx) < 150).map((p) => p[1])) + 40
  const label = `M${cx - 220} ${f(by + 6)} Q${cx} ${f(by - 30)} ${cx + 220} ${f(by + 6)}`
  return { coast, d: smooth(coast), rings: [1.05, 1.1, 1.16].map((s) => smooth(scaleAbout(coast, w.c, s))), marks, cap, river, label }
}

function buildDecor() {
  const r = rng(404)
  const waves = []
  for (let k = 0; k < 400 && waves.length < 34; k++) {
    const x = 60 + r() * 1080, y = 170 + r() * 600
    if (WORLDS.some((w) => Math.hypot((x - w.c[0]) / 1.15, y - w.c[1]) < w.R * 1.62)) continue
    if (x > 960 && y > 600) continue // роза ветров
    if (x < 400 && y < 170) continue
    if (waves.some((q) => Math.hypot(q[0] - x, q[1] - y) < 60)) continue
    waves.push([x, y])
  }
  // рваный край пергамента
  const edge = []
  const jag = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const t = i / n; edge.push([x0 + (x1 - x0) * t + (r() - 0.5) * (y0 === y1 ? 4 : 10), y0 + (y1 - y0) * t + (r() - 0.5) * (x0 === x1 ? 4 : 10)]) } }
  jag(6, 8, 1194, 6, 60); jag(1194, 6, 1192, 814, 40); jag(1192, 814, 8, 812, 60); jag(8, 812, 6, 8, 40)
  const edgeD = 'M' + edge.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L') + 'Z'
  return { waves, edgeD }
}

function Compass({ x, y, north }) {
  const pts = (n, R1, R2, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i * Math.PI) / n - Math.PI / 2, rr = i % 2 ? R2 : R1; return `${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)}` }).join(' ')
  const ticks = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, r1 = 44, r2 = i % 4 ? 48 : 52; return `M${f(x + Math.cos(a) * r1)} ${f(y + Math.sin(a) * r1)} L${f(x + Math.cos(a) * r2)} ${f(y + Math.sin(a) * r2)}` }).join(' ')
  const half = (a, R, w, fill) => {
    const tip = [x + Math.cos(a) * R, y + Math.sin(a) * R], l = [x + Math.cos(a - Math.PI / 2) * w, y + Math.sin(a - Math.PI / 2) * w]
    return <path className="ink" pathLength="1" d={`M${f(x)} ${f(y)} L${f(tip[0])} ${f(tip[1])} L${f(l[0])} ${f(l[1])} Z`} fill={fill} />
  }
  return (
    <g className="mp-compass" style={{ '--d': '2.2s' }}>
      <circle className="ink" pathLength="1" cx={x} cy={y} r="44" fill="none" />
      <path className="ink" pathLength="1" d={ticks} />
      <polygon className="ink thin" pathLength="1" points={pts(4, 36, 9, Math.PI / 4)} fill="#ead8ae" />
      {[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 - Math.PI / 2; return <g key={i}>{half(a, 62, 10, '#2b1a10')}<path className="ink" pathLength="1" d={`M${f(x)} ${f(y)} L${f(x + Math.cos(a) * 62)} ${f(y + Math.sin(a) * 62)} L${f(x + Math.cos(a + Math.PI / 2) * 10)} ${f(y + Math.sin(a + Math.PI / 2) * 10)} Z`} fill="#d9b44a" /></g> })}
      <circle cx={x} cy={y} r="4" fill="#8e1414" />
      <text className="lbl" x={x} y={y - 70} textAnchor="middle" fontSize="20">{north}</text>
    </g>
  )
}

/* ---------- страница ---------- */
export default function Realms() {
  const [lang, setLang] = useState(getLang)
  const [hover, setHover] = useState(null)
  const [sel, setSel] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const sheet = useRef()
  const t = TX[lang]
  const lands = useMemo(() => WORLDS.map(buildLand), [])
  const decor = useMemo(buildDecor, [])

  useEffect(() => {
    const r = document.documentElement
    r.dataset.page = 'realms'; r.dataset.mode = 'dark'; r.dataset.zone = 'paper'
    wipeIn('center')
    const show = (e) => { if (e.persisted) location.reload() }
    addEventListener('pageshow', show)
    return () => removeEventListener('pageshow', show)
  }, [])
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem('dg-lang', lang) } catch {} }, [lang])
  useEffect(() => {
    const first = () => {
      if (sound.on && !sound.ready) { sound.set(true); sound.theme('paper', true) }
      removeEventListener('pointerdown', first); removeEventListener('keydown', first)
    }
    addEventListener('pointerdown', first); addEventListener('keydown', first)
    return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first) }
  }, [])
  const back = () => {
    if (leaving) return
    setLeaving(true); sfx('close')
    setTimeout(() => wipeTo('#work', { extra: ['dg-return', 'work'] }), 200)
  }
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') { if (sel) setSel(null); else back() }
      else if (e.key === 'ArrowLeft' || e.key === '1') pick('reliquary')
      else if (e.key === 'ArrowRight' || e.key === '2') pick('silvaris')
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const pick = (id) => { if (id === sel) return; setSel(id); sfx('pick') }

  // наклон пергамента за мышью
  const tilt = (e) => {
    if (!sheet.current || matchMedia('(pointer: coarse)').matches) return
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5
    sheet.current.style.setProperty('--rx', f(-y * 5) + 'deg')
    sheet.current.style.setProperty('--ry', f(x * 7) + 'deg')
  }

  const w = WORLDS.find((x) => x.id === sel)
  const nm = (x) => (lang === 'en' && x.nameEn ? x.nameEn : x.name)

  return (
    <div className={`map ${leaving ? 'leaving' : ''}`} onPointerMove={tilt}>
      <Cursor />
      <div className="mp-table" aria-hidden="true" />
      <div className="mp-candle" aria-hidden="true" />

      <header className="mp-bar">
        <button className="mp-back" onClick={back} data-cursor="↩"><span aria-hidden="true">←</span>{t.back}</button>
        <button className="mp-chip" onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}><span className={lang === 'ru' ? 'on' : ''}>RU</span> / <span className={lang === 'en' ? 'on' : ''}>EN</span></button>
      </header>

      <main className="mp-stage">
        <div className="mp-sheet" ref={sheet}>
          <svg className="mp-svg" viewBox="0 0 1200 820" role="img" aria-label={t.title}>
            <defs>
              <filter id="mpPaper" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="4" seed="7" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.12  0 0 0 -1.6 1.15" />
              </filter>
              <filter id="mpGrain" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="2" />
                <feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0.35 0" />
              </filter>
              <filter id="mpBurn" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="14" /></filter>
              <filter id="mpWash" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="5" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation="1.4" />
              </filter>
              <filter id="mpInk"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="9" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" /></filter>
              <clipPath id="mpEdge"><path d={decor.edgeD} /></clipPath>
              {lands.map((l, i) => <path key={i} id={`mpLbl${i}`} d={l.label} />)}
            </defs>

            <g clipPath="url(#mpEdge)">
              <rect width="1200" height="820" fill="#ead8ae" />
              <rect width="1200" height="820" filter="url(#mpPaper)" />
              <rect width="1200" height="820" filter="url(#mpGrain)" />
              <circle cx="1010" cy="250" r="54" fill="none" stroke="#8a5a2a" strokeOpacity=".14" strokeWidth="9" />
              <path d={decor.edgeD} fill="none" stroke="#5a3214" strokeWidth="40" strokeOpacity=".55" filter="url(#mpBurn)" />

              <g className="mp-ink" filter="url(#mpInk)">
                {/* рамка с делениями */}
                <rect className="ink thin" pathLength="1" x="30" y="30" width="1140" height="760" fill="none" style={{ '--d': '0s' }} />
                <rect className="ink" pathLength="1" x="40" y="40" width="1120" height="740" fill="none" style={{ '--d': '.1s' }} />
                <path className="ink thin" pathLength="1" style={{ '--d': '.3s' }} d={Array.from({ length: 28 }, (_, i) => `M${40 + i * 40} 30 V40 M${40 + i * 40} 780 V790`).join(' ') + Array.from({ length: 19 }, (_, i) => ` M30 ${40 + i * 40} H40 M1160 ${40 + i * 40} H1170`).join('')} />

                {/* волны */}
                {decor.waves.map(([x, y], i) => (
                  <path key={i} className="ink thin" pathLength="1" style={{ '--d': 1.6 + i * 0.02 + 's' }} d={`M${f(x - 14)} ${f(y)} q7 -6 14 0 q7 6 14 0`} />
                ))}

                {/* земли */}
                {lands.map((l, i) => {
                  const wd = WORLDS[i], on = hover === wd.id || sel === wd.id
                  return (
                    <g key={wd.id} className={`mp-land ${on ? 'on' : ''} ${sel === wd.id ? 'sel' : ''}`} style={{ '--wash': wd.wash }}>
                      {l.rings.map((d, k) => <path key={k} className="ink ring" pathLength="1" d={d} style={{ '--d': 0.5 + i * 0.3 + k * 0.15 + 's', opacity: 0.55 - k * 0.15 }} />)}
                      <path className="mp-wash" d={l.d} filter="url(#mpWash)" />
                      <path className="ink coast" pathLength="1" d={l.d} style={{ '--d': 0.3 + i * 0.3 + 's' }} />
                      {l.marks.map(([d, kind], k) => (
                        <path key={k} className={`ink ${kind === 'hatch' || kind === 'hill' || kind === 'ruin' ? 'thin' : ''} ${kind === 'river' || kind === 'lake' ? 'river' : ''} ${kind === 'road' ? 'road' : ''}`} pathLength="1" d={d}
                          style={{ '--d': 1.1 + i * 0.25 + k * (kind === 'tree' ? 0.012 : 0.03) + 's' }}
                          fill={kind === 'cap' || kind === 'peak' || kind === 'tree' ? '#e6d2a4' : kind === 'lake' ? 'rgba(70,110,140,.28)' : 'none'} />
                      ))}
                      <text className="lbl name" style={{ '--d': 2 + i * 0.2 + 's' }}><textPath href={`#mpLbl${i}`} startOffset="50%" textAnchor="middle">{nm(wd).toUpperCase()}</textPath></text>
                      <path className="mp-hit" d={l.d}
                        onPointerEnter={() => { setHover(wd.id); sfx('hover') }} onPointerLeave={() => setHover(null)}
                        onClick={() => pick(wd.id)} data-cursor={lang === 'ru' ? 'открыть' : 'open'} />
                      {sel === wd.id && (
                        <g className="mp-pin" transform={`translate(${l.cap[0] + 30} ${l.cap[1] - 46})`}>
                          <ellipse cx="4" cy="34" rx="9" ry="3" fill="rgba(40,20,5,.35)" />
                          <path d="M0 0 L3 34" stroke="#3b2a1a" strokeWidth="2" />
                          <circle r="9" fill={wd.seal} /><circle cx="-3" cy="-3" r="3" fill="rgba(255,255,255,.45)" />
                        </g>
                      )}
                    </g>
                  )
                })}

                {/* маршрут и кораблик */}
                <path className="ink route" pathLength="1" style={{ '--d': '2.3s' }} d="M548 500 C575 600 650 620 668 520" />
                <g className="mp-ship" style={{ '--d': '2.5s' }}>
                  <path className="ink" pathLength="1" d="M594 606 q26 14 52 0 l-6 10 q-20 8 -40 0 Z M620 606 V570 M620 572 L644 600 H620 M620 576 L602 598 H620" fill="rgba(234,216,174,.7)" />
                </g>
                <text className="lbl small" x="606" y="452" textAnchor="middle" style={{ '--d': '2.6s' }}>{t.strait}</text>

                {/* морской змей */}
                <g className="mp-serpent" style={{ '--d': '2.4s' }}>
                  <path className="ink" pathLength="1" d="M470 728 q14 -26 28 0 M512 728 q14 -30 28 0 M554 728 q12 -24 24 0 M578 728 l18 -18 l8 4 l-6 6 l10 2 l-12 6 Z M440 732 q30 6 60 0 t60 0 t60 0" fill="none" />
                </g>
                <text className="lbl hand" x="540" y="766" textAnchor="middle" style={{ '--d': '2.7s' }}>{t.dragons}</text>
                <text className="lbl hand" x="1030" y="120" textAnchor="middle" style={{ '--d': '2.8s' }} transform="rotate(8 1030 120)">{t.unknown}</text>

                {/* масштаб */}
                <g style={{ '--d': '2.4s' }}>
                  {[0, 1, 2, 3, 4].map((i) => <rect key={i} className="ink thin" pathLength="1" x={70 + i * 30} y="742" width="30" height="7" fill={i % 2 ? '#2b1a10' : 'none'} />)}
                  <text className="lbl small" x="70" y="768">0</text>
                  <text className="lbl small" x="220" y="768" textAnchor="end">100 {t.leagues}</text>
                </g>

                <Compass x={1068} y={688} north={t.north} />

                {/* картуш */}
                <g className="mp-cart">
                  <path className="ink" pathLength="1" style={{ '--d': '.2s' }} fill="rgba(234,216,174,.85)" d="M70 74 H390 q-14 30 0 60 H70 q14 -30 0 -60 Z M70 74 l-22 8 l12 22 l-12 22 l22 8 M390 74 l22 8 l-12 22 l12 22 l-22 8" />
                  <text className="lbl title" x="230" y="112" textAnchor="middle" style={{ '--d': '.9s' }}>{t.title}</text>
                  <text className="lbl hand" x="230" y="162" textAnchor="middle" style={{ '--d': '1.1s' }}>{t.sub}</text>
                </g>
              </g>
            </g>
          </svg>
        </div>
        <p className="mp-hint">{t.hint}</p>
      </main>

      {w && (
        <aside className={`mp-letter ${w.id === 'silvaris' ? 'l' : ''}`} key={w.id + lang} style={{ '--seal': w.seal, '--wash': w.wash }}>
          <button className="mp-x" onClick={() => setSel(null)} aria-label={t.close}>×</button>
          <small>{t.land} · {w.coords}</small>
          <h2>{nm(w)}</h2>
          <p>{w[lang].d}</p>
          <p className="mp-plug"><b>{t.plugins}:</b> {t.plug}</p>
          <a className="mp-seal" href={w.url} target="_blank" rel="noopener noreferrer" data-cursor="Discord ↗">
            <span className="seal" aria-hidden="true"><i>{w.mono}</i></span>
            <span className="go"><b>{t.go}</b><em>discord.gg ↗</em></span>
          </a>
        </aside>
      )}
    </div>
  )
}
