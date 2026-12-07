import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Sites from './Sites.jsx'
import Branch from './Branch.jsx'
import Realms from './Realms.jsx'
import './styles.css'
import './fx.css'

// #/sites — каталог-картриджи, #/branch — «веб-измерение» (телевизор), #/realms — «хранилище миров» (сервера Minecraft);
// между страницами перезагружаемся начисто
const route = () => {
  const h = location.hash
  return h.startsWith('#/sites') ? 'sites' : h.startsWith('#/branch') ? 'branch' : h.startsWith('#/realms') ? 'realms' : 'main'
}
const page = route()
addEventListener('hashchange', () => { if (route() !== page) location.reload() })

const PAGES = { sites: Sites, branch: Branch, realms: Realms, main: App }
const Page = PAGES[page]
createRoot(document.getElementById('root')).render(<Page />)
