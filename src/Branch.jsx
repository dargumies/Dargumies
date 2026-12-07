import { useEffect, useRef, useState } from 'react'
import Cursor from './Cursor.jsx'
import { sound, sfx } from './audio.js'
import { wipeIn, wipeTo } from './wipe.js'
import snowImg from './assets/snow-school.jpg'
import snowImg2 from './assets/snow-school-2.jpg'
import './branch.css'

/* «Веб-измерение» (#/branch): рабочий стол своей старой ОС — DARGUMIES 2.6.
   Сайты — значки и окна: Snow School открывается в «Навигаторе», «Твой сайт.exe» — мастер установки,
   «Завершение работы» возвращает в портфолио. Обои и значки рисуются кодом пиксель за пикселем. */

const SNOW_URL = 'https://snow-school-nu.vercel.app'
const TB = 44 // высота панели задач

const TX = {
  ru: {
    start: 'Пуск', shut: 'Завершение работы', shutting: 'Завершение сеанса…', back: 'Возвращаю в портфолио', contact: 'Открываю связь с автором',
    icons: { snow: 'Snow School', wizard: 'Твой сайт.exe', readme: 'readme.txt', home: 'Портфолио' },
    titles: { snow: 'Навигатор — Snow School', wizard: 'Мастер нового сайта', readme: 'readme.txt — Блокнот' },
    go: 'Перейти', ready: 'Готово', loading: 'Загрузка страницы…', connect: 'Соединение с snow-school-nu.vercel.app…',
    snowKind: 'Школа лыж и сноуборда · Шымбулак',
    snowDesc: '3D-рельеф Шымбулака из реальных данных высот, карта трасс, переходы снежной волной и ИИ-ассистент, который сам записывает на урок.',
    stats: [['3D', 'рельеф'], ['AI', 'запись'], ['RU/EN', 'языки']], openSite: 'Открыть сайт',
    menu: ['Файл', 'Правка', 'Вид', 'Справка'], noteMenu: ['Файл', 'Правка', 'Справка'],
    readme: 'ДОБРО ПОЖАЛОВАТЬ В ВЕБ-ИЗМЕРЕНИЕ\n================================\n\nЗдесь живут мои сайты.\n\n* Snow School — школа лыж и сноуборда\n  на Шымбулаке. Открой значок на столе.\n\n* Твой сайт.exe — мастер, который соберёт\n  следующий проект. Он может стать твоим.\n\nОкна таскаются за заголовок,\nсворачиваются и разворачиваются.\nEsc — закрыть окно.\nПуск → Завершение работы — назад в портфолио.\n\n— dargumies\n',
    wiz: {
      next: 'Далее >', prev: '< Назад', cancel: 'Отмена', finish: 'Обсудить проект', close: 'Закрыть',
      s1t: 'Мастер нового сайта', s1: 'Мастер поможет превратить идею в работающий сайт: от макета до бэкенда.\n\nНажмите «Далее», чтобы продолжить.',
      s2t: 'Выберите компоненты', s2: 'Отметьте, что должно быть в вашем сайте.',
      parts: ['Дизайн и UI/UX', 'Фронтенд на React', '3D и анимации', 'Бэкенд и база данных', 'ИИ-ассистент'],
      space: (n) => `Потребуется места: ${n} ${n === 1 ? 'идея' : n < 5 ? 'идеи' : 'идей'}`,
      s3t: 'Установка', log: ['Распаковка идей…', 'Рисую макет…', 'Собираю компоненты…', 'Подключаю базу…', 'Полирую детали…'],
      s4t: 'Почти готово', s4: 'Осталось одно: обсудить детали и сроки. Это бесплатно и ни к чему не обязывает.',
    },
  },
  en: {
    start: 'Start', shut: 'Shut down', shutting: 'Ending session…', back: 'Returning to the portfolio', contact: 'Opening contact with the author',
    icons: { snow: 'Snow School', wizard: 'Your site.exe', readme: 'readme.txt', home: 'Portfolio' },
    titles: { snow: 'Navigator — Snow School', wizard: 'New Site Wizard', readme: 'readme.txt — Notepad' },
    go: 'Go', ready: 'Done', loading: 'Loading page…', connect: 'Connecting to snow-school-nu.vercel.app…',
    snowKind: 'Ski & snowboard school · Shymbulak',
    snowDesc: 'A 3D Shymbulak terrain from real elevation data, a slope map, snow-wave transitions and an AI assistant that books lessons in chat.',
    stats: [['3D', 'terrain'], ['AI', 'booking'], ['RU/EN', 'languages']], openSite: 'Open the site',
    menu: ['File', 'Edit', 'View', 'Help'], noteMenu: ['File', 'Edit', 'Help'],
    readme: 'WELCOME TO THE WEB DIMENSION\n============================\n\nMy sites live here.\n\n* Snow School — a ski and snowboard school\n  in Shymbulak. Open the icon on the desktop.\n\n* Your site.exe — a wizard that builds\n  the next project. It could be yours.\n\nDrag windows by the title bar,\nminimise and maximise them.\nEsc closes a window.\nStart → Shut down returns to the portfolio.\n\n— dargumies\n',
    wiz: {
      next: 'Next >', prev: '< Back', cancel: 'Cancel', finish: 'Start a project', close: 'Close',
      s1t: 'New Site Wizard', s1: 'This wizard turns an idea into a working site: from the mockup to the backend.\n\nClick Next to continue.',
      s2t: 'Select components', s2: 'Tick what your site should have.',
      parts: ['Design and UI/UX', 'React frontend', '3D and animation', 'Backend and database', 'AI assistant'],
      space: (n) => `Space required: ${n} idea${n === 1 ? '' : 's'}`,
      s3t: 'Installing', log: ['Unpacking ideas…', 'Drawing the mockup…', 'Assembling components…', 'Connecting the database…', 'Polishing details…'],
      s4t: 'Almost done', s4: 'One thing left: talk through the details and the timeline. It is free and commits you to nothing.',
    },
  },
}

const getLang = () => { try { return localStorage.getItem('dg-lang') || 'ru' } catch { return 'ru' } }
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
const narrow = () => innerWidth < 760

/* ---------- пиксельные значки 16×16 ---------- */
const K = '#1a0606', C = '#ECE9D3', B = '#3E0202', G = '#d9b44a', W = '#ffffff', L = '#8fc3dc', S = '#b9b29a'
function icon(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16
  const g = c.getContext('2d')
  draw((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) })
  return c.toDataURL()
}
const ICONS = {}
function makeIcons() {
  if (ICONS.snow) return ICONS
  ICONS.snow = icon((p) => {
    p(0, 1, 16, 14, K); p(1, 2, 14, 2, B); p(13, 2, 1, 1, G); p(11, 2, 1, 1, C)
    p(1, 5, 14, 9, L); p(11, 6, 2, 2, G)
    for (let r = 0; r < 7; r++) p(5 - r, 7 + r, 2 * r + 1, 1, r < 2 ? W : C)
    for (let r = 0; r < 4; r++) p(11 - r, 10 + r, 2 * r + 1, 1, r < 1 ? W : C)
  })
  ICONS.wizard = icon((p) => {
    p(1, 1, 14, 14, K); p(2, 2, 12, 12, B); p(4, 2, 8, 5, C); p(9, 3, 2, 3, K)
    p(4, 9, 8, 5, C); p(5, 10, 6, 1, K); p(5, 12, 4, 1, K); p(14, 0, 2, 2, G); p(13, 1, 1, 1, G)
  })
  ICONS.readme = icon((p) => {
    p(2, 0, 12, 16, K); p(3, 1, 10, 14, W); p(3, 1, 10, 2, B); p(5, 0, 1, 2, G); p(8, 0, 1, 2, G); p(11, 0, 1, 2, G)
    ;[5, 7, 9, 11, 13].forEach((y, i) => p(4, y, [8, 7, 8, 5, 6][i], 1, S))
  })
  ICONS.home = icon((p) => {
    for (let r = 0; r < 7; r++) p(7 - r, 1 + r, 2 + 2 * r, 1, r === 6 ? K : B)
    p(2, 8, 12, 8, K); p(3, 8, 10, 7, C); p(7, 10, 3, 5, B); p(4, 10, 2, 2, L); p(11, 10, 1, 2, L); p(12, 2, 2, 4, K)
  })
  ICONS.logo = icon((p) => { for (let r = 0; r < 8; r++) { const w = r < 4 ? 2 * r + 2 : 16 - 2 * r; p(8 - w / 2, 4 + r, w, 1, r % 2 ? G : '#f0cf6c') } })
  return ICONS
}

/* ---------- обои: ночная гора с луной, дизеринг 4×4 в палитре сайта ---------- */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
function ridge(n, seed, rough) {
  const r = rng(seed), size = 1 << Math.ceil(Math.log2(n + 1)), a = new Float32Array(size + 1)
  a[0] = r(); a[size] = r()
  for (let step = size, amp = 1; step > 1; step >>= 1, amp *= rough) {
    for (let i = step >> 1; i < size; i += step) a[i] = (a[i - (step >> 1)] + a[i + (step >> 1)]) / 2 + (r() - 0.5) * amp
  }
  let lo = Infinity, hi = -Infinity; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
  return Array.from(a.slice(0, n), (v) => (v - lo) / (hi - lo))
}
function paintWall(cv) {
  const vw = innerWidth, vh = innerHeight - TB
  const Wd = Math.round(Math.min(480, Math.max(200, vw / 3))), Ht = Math.max(120, Math.round(Wd * vh / vw))
  cv.width = Wd; cv.height = Ht
  const g = cv.getContext('2d'), img = g.createImageData(Wd, Ht), d = img.data
  const P = { ink: [20, 4, 5], dusk: [38, 5, 7], bur: [62, 2, 2], wine: [98, 20, 16], cream: [236, 233, 211], gold: [217, 180, 74], pale: [196, 186, 160] }
  const far = ridge(Wd, 3, 0.55).map((v) => Ht * 0.34 + (1 - v) * Ht * 0.26)
  const near = ridge(Wd, 11, 0.5).map((v) => Ht * 0.58 + (1 - v) * Ht * 0.16)
  const ground = Ht * 0.86
  const mx = Wd * 0.76, my = Ht * 0.2, mr = Math.max(6, Wd * 0.04)
  const sr = rng(5)
  const stars = new Set(); for (let i = 0; i < Wd * Ht * 0.003; i++) stars.add(Math.floor(sr() * Wd) + Math.floor(sr() * Ht * 0.55) * Wd)
  const pick = (levels, v, th) => { const f = Math.max(0, Math.min(0.999, v)) * (levels.length - 1); const i = Math.floor(f); return f - i > th ? levels[i + 1] : levels[i] }
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
    const th = (BAYER[y & 3][x & 3] + 0.5) / 16
    let col
    if (y < far[x]) {
      const md = Math.hypot(x - mx, y - my)
      const halo = Math.max(0, 1 - md / (mr * 3.2)) * 0.45
      col = pick([P.ink, P.dusk, P.bur, P.wine], (y / far[x]) ** 1.6 * 0.85 + halo, th)
      if (md < mr && Math.hypot(x - mx - mr * 0.45, y - my + mr * 0.25) > mr * 0.92) col = md > mr - 1.2 && th > 0.5 ? P.pale : P.gold
      else if (stars.has(x + y * Wd) && y < far[x] - 4) col = P.cream
    } else if (y < near[x]) {
      const dep = y - far[x], lit = far[Math.min(Wd - 1, x + 3)] > far[Math.max(0, x - 3)] + 0.6
      const snow = 1 - dep / (5 + (far[x] < Ht * 0.45 ? 6 : 2))
      col = snow > th ? (lit ? P.cream : P.pale) : pick(lit ? [P.wine, P.bur] : [P.bur, P.dusk], dep / 40, th)
    } else if (y < ground) {
      const dep = y - near[x], lit = near[Math.min(Wd - 1, x + 3)] > near[Math.max(0, x - 3)] + 0.6
      const snow = 1 - dep / 5
      col = snow > th ? (lit ? P.cream : P.pale) : pick(lit ? [P.dusk, P.ink] : [P.ink, P.ink], dep / 20, th)
    } else {
      col = pick([P.pale, P.cream, P.pale, P.wine], 0.1 + ((y - ground) / (Ht - ground)) * 0.9, th)
    }
    const o = (y * Wd + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  // ёлки на краю поля
  const tr = rng(17)
  g.fillStyle = 'rgb(20,4,5)'
  for (let x = 4; x < Wd; x += 5 + Math.floor(tr() * 14)) {
    if (tr() < 0.35) continue
    const h = 6 + Math.floor(tr() * 9), base = Math.round(ground + 2 + tr() * 4)
    for (let r = 0; r < h; r++) { const w = 1 + Math.floor(r / 2) * 2; g.fillRect(x - (w >> 1), base - h + r, w, 1) }
    g.fillRect(x, base, 1, 2)
  }
}

/* ---------- окно ---------- */
function Win({ id, st, active, title, onFocus, onMin, onMax, onClose, onMove, children, foot }) {
  const drag = useRef(null)
  const down = (e) => {
    if (e.button !== 0 || st.max || narrow() || e.target.closest('button')) return
    drag.current = { dx: e.clientX - st.x, dy: e.clientY - st.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    if (!drag.current) return
    const x = Math.min(innerWidth - 80, Math.max(80 - st.w, e.clientX - drag.current.dx))
    const y = Math.min(innerHeight - TB - 30, Math.max(0, e.clientY - drag.current.dy))
    onMove(id, x, y)
  }
  const up = () => { drag.current = null }
  if (!st.open || st.min) return null
  return (
    <section className={`os-win ${active ? 'on' : ''} ${st.max ? 'max' : ''}`} style={{ left: st.x, top: st.y, width: st.w, height: st.h, zIndex: st.z }} onPointerDown={() => onFocus(id)} aria-label={title}>
      <header className="os-title" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => onMax(id)}>
        <i className="os-ticon" style={{ backgroundImage: `url(${ICONS[id]})` }} />
        <span>{title}</span>
        <div className="os-ctl">
          <button onClick={() => onMin(id)} aria-label="Minimize"><b className="i-min" /></button>
          <button onClick={() => onMax(id)} aria-label="Maximize"><b className="i-max" /></button>
          <button onClick={() => onClose(id)} aria-label="Close"><b className="i-x">×</b></button>
        </div>
      </header>
      <div className="os-body">{children}</div>
      {foot}
    </section>
  )
}

/* ---------- Навигатор: Snow School ---------- */
function Navigator({ t, visiting, onVisit }) {
  const [p, setP] = useState(0)
  useEffect(() => {
    let v = 0
    const iv = setInterval(() => { v = Math.min(100, v + 7 + Math.random() * 12); setP(v); if (v >= 100) clearInterval(iv) }, 120)
    return () => clearInterval(iv)
  }, [])
  const vp = visiting ? Math.min(100, visiting) : p
  return (
    <>
      <div className="os-menu">{t.menu.map((m) => <span key={m}><u>{m[0]}</u>{m.slice(1)}</span>)}</div>
      <div className="os-tool">
        <button className="os-btn sq" aria-label="Back" disabled>◀</button>
        <button className="os-btn sq" aria-label="Forward" disabled>▶</button>
        <button className="os-btn sq" aria-label="Reload" onClick={() => setP(0)}>↻</button>
        <div className="os-addr"><b>URL</b>{SNOW_URL}</div>
        <button className="os-btn pri" onClick={onVisit}>{t.go}</button>
      </div>
      <div className="os-page">
        <figure className="pg-hero">
          <img src={snowImg} alt="Snow School" draggable="false" />
          <figcaption>SNOW<br />SCHOOL</figcaption>
        </figure>
        <div className="pg-in">
          <p className="pg-kind">{t.snowKind}</p>
          <p className="pg-desc">{t.snowDesc}</p>
          <ul className="pg-stats">{t.stats.map(([a, b]) => <li key={a}><b>{a}</b>{b}</li>)}</ul>
          <p className="pg-stack">React · Three.js · R3F · FastAPI · Qwen AI</p>
          <img className="pg-shot" src={snowImg2} alt="" draggable="false" />
          <button className="os-btn pri big" onClick={onVisit}>{t.openSite} ↗</button>
        </div>
      </div>
      <div className="os-status">
        <span className="os-sbox">{visiting ? t.connect : vp < 100 ? t.loading : t.ready}</span>
        <span className="os-prog"><i style={{ width: vp + '%' }} /></span>
        <span className="os-sbox sm">SSL</span>
      </div>
    </>
  )
}

/* ---------- Мастер нового сайта ---------- */
function Wizard({ t, onClose, onFinish }) {
  const w = t.wiz
  const [step, setStep] = useState(0)
  const [parts, setParts] = useState([true, true, false, true, false])
  const [prog, setProg] = useState(0)
  useEffect(() => {
    if (step !== 2) return
    let v = 0
    const iv = setInterval(() => { v += 4 + Math.random() * 6; setProg(Math.min(100, v)); if (v >= 100) { clearInterval(iv); setTimeout(() => setStep(3), 350) } }, 110)
    return () => clearInterval(iv)
  }, [step])
  const n = parts.filter(Boolean).length
  return (
    <div className="os-wiz">
      <div className="wz-side" aria-hidden="true"><i style={{ backgroundImage: `url(${ICONS.wizard})` }} /><span>2.6</span></div>
      <div className="wz-main">
        <div className="wz-body" key={step}>
          {step === 0 && <><h3>{w.s1t}</h3><p className="wz-pre">{w.s1}</p></>}
          {step === 1 && (
            <>
              <h3>{w.s2t}</h3><p>{w.s2}</p>
              <ul className="wz-list">
                {w.parts.map((x, i) => (
                  <li key={x}><label><input type="checkbox" checked={parts[i]} onChange={() => setParts(parts.map((v, j) => (j === i ? !v : v)))} /><b aria-hidden="true" />{x}</label></li>
                ))}
              </ul>
              <p className="wz-space">{w.space(Math.max(1, n))}</p>
            </>
          )}
          {step === 2 && (
            <>
              <h3>{w.s3t}</h3>
              <p className="wz-log">{w.log[Math.min(w.log.length - 1, Math.floor(prog / (100 / w.log.length)))]}</p>
              <span className="os-prog wide"><i style={{ width: prog + '%' }} /></span>
              <p className="wz-pct">{Math.round(prog)}%</p>
            </>
          )}
          {step === 3 && <><h3>{w.s4t}</h3><p className="wz-pre">{w.s4}</p></>}
        </div>
        <footer className="wz-foot">
          {step < 3 ? (
            <>
              <button className="os-btn" disabled={step === 0 || step === 2} onClick={() => setStep(step - 1)}>{w.prev}</button>
              <button className="os-btn pri" disabled={step === 2 || (step === 1 && n === 0)} onClick={() => setStep(step + 1)}>{w.next}</button>
              <button className="os-btn" onClick={onClose}>{w.cancel}</button>
            </>
          ) : (
            <>
              <button className="os-btn pri" onClick={onFinish}>{w.finish}</button>
              <button className="os-btn" onClick={onClose}>{w.close}</button>
            </>
          )}
        </footer>
      </div>
    </div>
  )
}

/* ---------- рабочий стол ---------- */
const DEF = { snow: { w: 660, h: 520 }, wizard: { w: 560, h: 380 }, readme: { w: 420, h: 360 } }
function initWins() {
  const vw = innerWidth, vh = innerHeight - TB, m = narrow()
  const place = (id, x, y, open, z) => ({ ...DEF[id], w: Math.min(DEF[id].w, vw - 24), h: Math.min(DEF[id].h, vh - 24), x, y, open, min: false, max: m, z })
  return {
    snow: place('snow', Math.max(130, Math.round(vw * 0.16)), Math.max(14, Math.round(vh * 0.06)), true, 3),
    readme: place('readme', Math.max(150, vw - 420 - Math.round(vw * 0.06)), Math.max(30, Math.round(vh * 0.32)), !m, 2),
    wizard: place('wizard', Math.round(vw / 2 - 280), Math.round(vh / 2 - 200), false, 1),
  }
}

export default function Branch() {
  const [lang, setLang] = useState(getLang)
  const t = TX[lang]
  const [wins, setWins] = useState(initWins)
  const [active, setActive] = useState('snow')
  const [sel, setSel] = useState(null)
  const [startOpen, setStartOpen] = useState(false)
  const [boot, setBoot] = useState(true)
  const [off, setOff] = useState(null) // текст экрана выключения
  const [visiting, setVisiting] = useState(0)
  const [on, setOn] = useState(sound.on)
  const [clock, setClock] = useState('')
  const wallRef = useRef(), zTop = useRef(10)
  makeIcons()

  useEffect(() => {
    const r = document.documentElement
    r.dataset.page = 'branch'; r.dataset.mode = 'light'; r.dataset.zone = 'paper'
    wipeIn('center')
    const show = (e) => { if (e.persisted) location.reload() }
    addEventListener('pageshow', show)
    const b = setTimeout(() => setBoot(false), 1900)
    return () => { removeEventListener('pageshow', show); clearTimeout(b) }
  }, [])
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem('dg-lang', lang) } catch {} }, [lang])
  useEffect(() => sound.sub(setOn), [])
  useEffect(() => {
    const first = () => {
      if (sound.on && !sound.ready) { sound.set(true); sound.theme('paper', false) }
      removeEventListener('pointerdown', first); removeEventListener('keydown', first)
    }
    addEventListener('pointerdown', first); addEventListener('keydown', first)
    return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first) }
  }, [])
  useEffect(() => {
    const tick = () => { const d = new Date(); setClock(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`) }
    tick(); const iv = setInterval(tick, 15000)
    return () => clearInterval(iv)
  }, [])
  useEffect(() => {
    let tm
    const draw = () => wallRef.current && paintWall(wallRef.current)
    const rs = () => { clearTimeout(tm); tm = setTimeout(draw, 200) }
    draw(); addEventListener('resize', rs)
    return () => { removeEventListener('resize', rs); clearTimeout(tm) }
  }, [])

  const patch = (id, v) => setWins((w) => ({ ...w, [id]: { ...w[id], ...v } }))
  const focus = (id) => { if (active === id && wins[id].z === zTop.current) return; zTop.current += 1; patch(id, { z: zTop.current }); setActive(id) }
  const open = (id) => {
    setStartOpen(false); setSel(id)
    if (id === 'home') { shutdown('work'); return }
    zTop.current += 1
    patch(id, { open: true, min: false, z: zTop.current, ...(narrow() ? { max: true } : {}) })
    setActive(id); sfx('pick')
  }
  const close = (id) => { patch(id, { open: false, max: narrow() }); sfx('close'); if (active === id) setActive(null) }
  const minimize = (id) => { patch(id, { min: true }); sfx('toggle'); if (active === id) setActive(null) }
  const maximize = (id) => { if (narrow()) return; patch(id, { max: !wins[id].max }); sfx('toggle') }
  const move = (id, x, y) => patch(id, { x, y })
  const task = (id) => {
    const w = wins[id]
    if (w.min) { zTop.current += 1; patch(id, { min: false, z: zTop.current }); setActive(id) }
    else if (active === id) minimize(id)
    else focus(id)
  }
  const shutdown = (to) => {
    if (off) return
    setStartOpen(false); sfx('tvoff')
    setOff(to === 'contact' ? t.contact : t.back)
    setTimeout(() => wipeTo('#' + to, { extra: ['dg-return', to] }), 1300)
  }
  const visit = () => {
    if (visiting) return
    zTop.current += 1
    patch('snow', { max: true, z: zTop.current }); setActive('snow'); sfx('enter')
    let v = 0
    const iv = setInterval(() => { v += 9 + Math.random() * 10; setVisiting(Math.min(100, v)); if (v >= 100) { clearInterval(iv); setTimeout(() => { location.href = SNOW_URL }, 250) } }, 90)
  }

  useEffect(() => {
    const key = (e) => {
      if (e.key !== 'Escape') return
      if (startOpen) setStartOpen(false)
      else if (active && wins[active]?.open) close(active)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const openList = ['snow', 'wizard', 'readme'].filter((id) => wins[id].open)
  const winProps = (id) => ({ id, st: wins[id], active: active === id, title: t.titles[id], onFocus: focus, onMin: minimize, onMax: maximize, onClose: close, onMove: move })
  const desk = [['snow', t.icons.snow], ['wizard', t.icons.wizard], ['readme', t.icons.readme], ['home', t.icons.home]]

  return (
    <div className="os" onPointerDown={(e) => { if (!e.target.closest('.os-startm,.os-start')) setStartOpen(false) }}>
      <Cursor />
      <canvas className="os-wall" ref={wallRef} aria-hidden="true" onPointerDown={() => setSel(null)} />

      <nav className="os-icons" aria-label="Desktop">
        {desk.map(([id, label]) => (
          <button key={id} className={`os-ic ${sel === id ? 'sel' : ''}`}
            onClick={() => { if (narrow()) open(id); else { setSel(id); sfx('hover') } }}
            onDoubleClick={() => open(id)}
            onKeyDown={(e) => { if (e.key === 'Enter') open(id) }}>
            <i style={{ backgroundImage: `url(${ICONS[id]})` }} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <Win {...winProps('snow')}><Navigator t={t} visiting={visiting} onVisit={visit} /></Win>
      <Win {...winProps('wizard')}><Wizard key={wins.wizard.open ? 'o' : 'c'} t={t} onClose={() => close('wizard')} onFinish={() => shutdown('contact')} /></Win>
      <Win {...winProps('readme')}>
        <div className="os-menu">{t.noteMenu.map((m) => <span key={m}><u>{m[0]}</u>{m.slice(1)}</span>)}</div>
        <textarea className="os-note" key={lang} defaultValue={t.readme} spellCheck="false" aria-label="readme.txt" />
      </Win>

      {startOpen && (
        <div className="os-startm" role="menu">
          <div className="os-band"><b>DARGUMIES</b> 2.6</div>
          <ul>
            {desk.slice(0, 3).map(([id, label]) => (
              <li key={id}><button role="menuitem" onClick={() => open(id)}><i style={{ backgroundImage: `url(${ICONS[id]})` }} />{label}</button></li>
            ))}
            <li className="sep" />
            <li><button role="menuitem" onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}><i className="txt">Aa</i>{lang === 'ru' ? 'English' : 'Русский'}</button></li>
            <li><button role="menuitem" onClick={() => shutdown('work')}><i style={{ backgroundImage: `url(${ICONS.home})` }} />{t.shut}…</button></li>
          </ul>
        </div>
      )}

      <footer className="os-bar">
        <button className={`os-start ${startOpen ? 'on' : ''}`} onClick={() => { setStartOpen(!startOpen); sfx('click') }}>
          <i style={{ backgroundImage: `url(${ICONS.logo})` }} aria-hidden="true" />{t.start}
        </button>
        <div className="os-tasks">
          {openList.map((id) => (
            <button key={id} className={`os-task ${active === id && !wins[id].min ? 'on' : ''}`} onClick={() => task(id)}>
              <i style={{ backgroundImage: `url(${ICONS[id]})` }} aria-hidden="true" /><span>{t.titles[id]}</span>
            </button>
          ))}
        </div>
        <div className="os-tray">
          <button onClick={() => sound.toggle()} aria-pressed={on} aria-label="Sound" className="tr-snd">{on ? '♪' : '×'}</button>
          <button onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')} className="tr-lang">{lang.toUpperCase()}</button>
          <span className="tr-clock">{clock}</span>
        </div>
      </footer>

      {boot && (
        <div className="os-boot" onPointerDown={() => setBoot(false)}>
          <p>DARGUMIES BIOS v2.6 · 2026</p>
          <p>{lang === 'ru' ? 'Память' : 'Memory'}: 640K ........ OK</p>
          <p>{lang === 'ru' ? 'Снег на Шымбулаке' : 'Snow on Shymbulak'} ...... OK</p>
          <p>{lang === 'ru' ? 'Загрузка веб-измерения' : 'Loading the web dimension'}<span className="bt-bar"><i /></span></p>
          <small>{lang === 'ru' ? 'клик — пропустить' : 'click to skip'}</small>
        </div>
      )}
      {off && <div className="os-off"><p>{t.shutting}</p><small>{off}</small></div>}
    </div>
  )
}
