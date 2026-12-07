import { useEffect, useRef, useState } from 'react'
import Cursor from './Cursor.jsx'
import { sound, sfx } from './audio.js'
import snowImg from './assets/snow-school.jpg'
import snowImg2 from './assets/snow-school-2.jpg'
import './sites.css'

/* Каталог сайтов (#/sites): каждый сайт — игровой картридж. «Вставить» = открыть сайт. */
const SITES = [
  {
    id: 'snow', status: 'live', url: 'https://snow-school-nu.vercel.app', host: 'snow-school-nu.vercel.app',
    img: snowImg, img2: snowImg2, name: 'SNOW SCHOOL', code: 'SNW-01', year: '2026', color: '#ffd400',
    stack: ['React', 'Three.js', 'R3F', 'FastAPI', 'Qwen AI'],
    ru: { kind: 'Школа лыж и сноуборда · Шымбулак', desc: '3D-рельеф Шымбулака из реальных данных высот, карта трасс, переходы снежной волной и ИИ-ассистент, который сам записывает на урок.', stats: [['3D', 'рельеф'], ['AI', 'запись'], ['RU/EN', 'языки']] },
    en: { kind: 'Ski & snowboard school · Shymbulak', desc: 'A 3D Shymbulak terrain from real elevation data, a slope map, snow-wave transitions and an AI assistant that books lessons in chat.', stats: [['3D', 'terrain'], ['AI', 'booking'], ['RU/EN', 'languages']] },
  },
]

const TX = {
  ru: {
    back: 'портфолио', title: 'ВЫБЕРИ', title2: 'САЙТ', sub: 'Каждый сайт — картридж. Вставляй и играй: откроется живая версия.',
    live: 'LIVE', soon: 'СКОРО', insert: 'Вставить картридж', inserting: 'ЗАГРУЗКА…', locked: 'Картридж ещё в сборке',
    yours: 'Твой сайт', yoursSub: 'Пустой слот. Давай соберём следующий картридж вместе.', yoursBtn: 'Обсудить проект',
    slots: (a, b) => `${a} / ${b} СЛОТОВ ЗАНЯТО`, cur: 'играть', press: 'НАЖМИ ▶ ЧТОБЫ НАЧАТЬ', soundOn: 'Звук включён', soundOff: 'Звук выключен',
  },
  en: {
    back: 'portfolio', title: 'SELECT', title2: 'SITE', sub: 'Every site is a cartridge. Insert it and play: the live version opens.',
    live: 'LIVE', soon: 'SOON', insert: 'Insert cartridge', inserting: 'LOADING…', locked: 'Cartridge still in the works',
    yours: 'Your site', yoursSub: 'An empty slot. Let’s build the next cartridge together.', yoursBtn: 'Start a project',
    slots: (a, b) => `${a} / ${b} SLOTS USED`, cur: 'play', press: 'PRESS ▶ TO START', soundOn: 'Sound on', soundOff: 'Sound off',
  },
}

const getLang = () => { try { return localStorage.getItem('dg-lang') || 'ru' } catch { return 'ru' } }
const getMode = () => { try { return localStorage.getItem('dg-mode') || 'light' } catch { return 'light' } }

function Cartridge({ s, t, lang, i }) {
  const [state, setState] = useState('idle')
  const ref = useRef()
  const c = s[lang]
  const tilt = (e) => {
    if (!matchMedia('(pointer: fine)').matches) return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    ref.current.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`)
    ref.current.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`)
    ref.current.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`)
  }
  const reset = () => { ref.current.style.setProperty('--rx', '0deg'); ref.current.style.setProperty('--ry', '0deg') }
  const insert = () => {
    if (state === 'busy') return
    setState('busy'); sfx('coin')
    setTimeout(() => sfx('enter'), 260)
    setTimeout(() => setState('idle'), 1600)
  }
  const live = s.status === 'live'
  return (
    <article className={`cart-wrap ${live ? 'is-live' : 'is-soon'} ${state === 'busy' ? 'busy' : ''}`} style={{ '--c': s.color, '--i': i }}>
      <a
        ref={ref}
        className="cart"
        href={live ? s.url : undefined}
        target="_blank"
        rel="noreferrer"
        onClick={live ? insert : (e) => { e.preventDefault(); sfx('bump') }}
        onPointerMove={tilt}
        onPointerLeave={reset}
        data-cursor={live ? t.cur : t.soon}
        aria-label={live ? `${t.insert}: ${s.name}` : `${s.name} — ${t.locked}`}
        aria-disabled={!live}
      >
        <span className="cart-ridge" aria-hidden="true" />
        <span className="cart-label">
          {live ? <>
            <img src={s.img} alt="" />
            <img className="alt" src={s.img2} alt="" />
          </> : <span className="cart-pixmtn" aria-hidden="true" />}
          <span className="cart-badge">{live ? <><i />{t.live}</> : t.soon}</span>
          <span className="cart-name">{s.name}</span>
          <span className="cart-load" aria-hidden="true">{t.inserting}<b /></span>
        </span>
        <span className="cart-meta" aria-hidden="true"><b>{s.code}</b><span>{s.year}</span><span>▼</span></span>
        <span className="cart-grip" aria-hidden="true" />
        <span className="cart-pins" aria-hidden="true" />
        <span className="cart-glare" aria-hidden="true" />
      </a>

      <div className="cart-info">
        <p className="cart-kind">{c.kind}</p>
        <p className="cart-desc">{c.desc}</p>
        {c.stats && <div className="cart-stats">{c.stats.map(([a, b]) => <span key={a}><b>{a}</b>{b}</span>)}</div>}
        <div className="cart-tags">{s.stack.map((x) => <span key={x}>{x}</span>)}</div>
        {live
          ? <a className="cart-btn" href={s.url} target="_blank" rel="noreferrer" onClick={insert}><span>▶</span>{t.insert}<em>{s.host}</em></a>
          : <span className="cart-btn off">■ {t.locked}</span>}
      </div>
    </article>
  )
}

export default function Sites() {
  const [lang, setLang] = useState(getLang)
  const [mode, setMode] = useState(getMode)
  const [on, setOn] = useState(sound.on)
  const t = TX[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem('dg-lang', lang) } catch {}
  }, [lang])
  useEffect(() => {
    const r = document.documentElement
    r.dataset.mode = mode; r.dataset.page = 'sites'
    r.style.setProperty('--night', mode === 'dark' ? '1' : '0')
    try { localStorage.setItem('dg-mode', mode) } catch {}
  }, [mode])
  useEffect(() => sound.sub(setOn), [])
  // звук стартует с первого жеста (так требуют браузеры), если его не выключали
  useEffect(() => {
    const first = () => {
      if (sound.on && !sound.ready) { sound.set(true); sound.theme('frost', mode === 'dark') }
      removeEventListener('pointerdown', first); removeEventListener('keydown', first)
    }
    addEventListener('pointerdown', first); addEventListener('keydown', first)
    return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sound.ready) sound.theme('frost', mode === 'dark') }, [mode])

  const used = SITES.filter((s) => s.status === 'live').length
  return (
    <div className="sites">
      <Cursor />
      <div className="st-snow" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${(i * 29) % 100}%`, animationDelay: `${-(i * 0.9) % 8}s`, animationDuration: `${6 + (i % 6)}s` }} />)}</div>

      <header className="st-bar">
        <a href="#top" className="st-back" data-cursor="←"><span>←</span>dargumies <small>/ {t.back}</small></a>
        <div className="st-tools">
          <button className={'snd st-snd' + (on ? ' on' : '')} onClick={() => sound.toggle()} aria-pressed={on} aria-label={on ? t.soundOn : t.soundOff} title={on ? t.soundOn : t.soundOff}>
            <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d="M1 6h3l4-4v12l-4-4H1z" fill="currentColor" /></svg>
            <span className="eq" aria-hidden="true"><i /><i /><i /></span>
          </button>
          <button className="st-chip" onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>{mode === 'dark' ? '☀' : '☾'}</button>
          <button className="st-chip" onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}><span className={lang === 'ru' ? 'on' : ''}>RU</span>/<span className={lang === 'en' ? 'on' : ''}>EN</span></button>
        </div>
      </header>

      <main className="st-main">
        <section className="st-hero">
          <p className="st-slots">{t.slots(used, SITES.length + 1)}</p>
          <h1 className="st-title"><span>{t.title}</span><span className="o">{t.title2}<i className="caret" aria-hidden="true" /></span></h1>
          <p className="st-sub">{t.sub}</p>
          <p className="st-press" aria-hidden="true">{t.press}</p>
        </section>

        <section className="st-shelf">
          {SITES.map((s, i) => <Cartridge key={s.id} s={s} t={t} lang={lang} i={i} />)}
          <article className="cart-wrap is-empty" style={{ '--i': SITES.length }}>
            <a className="cart cart-slot" href="./#contact" data-cursor="+">
              <span className="slot-plus">+</span>
              <span className="slot-txt">{t.yours}</span>
            </a>
            <div className="cart-info">
              <p className="cart-kind">EMPTY SLOT</p>
              <p className="cart-desc">{t.yoursSub}</p>
              <a className="cart-btn ghost" href="./#contact"><span>✦</span>{t.yoursBtn}</a>
            </div>
          </article>
        </section>
      </main>
      <footer className="st-foot"><span>© 2026 Dargumies</span><span>SITES ✦ CATALOG</span></footer>
    </div>
  )
}
