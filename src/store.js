// App state: the traveler's profile (from onboarding), Saved, Recent, Compare tray, Payke AI history,
// and a navigation stack (push / pop / replace) that drives the screen transitions.
import { html, createContext, useContext, useState, useEffect, useCallback, useRef, persist } from './lib.js';

const DEFAULT_PROFILE = {
  language: 'English', city: 'Tokyo', country: 'Japan',
  dates: { from: '2026-12-07', to: '2026-12-14' },
  interests: ['skincare', 'drinks', 'souvenirs', 'snacks'],
  alerts: ['fragrance', 'alcohol'],
  priority: 'value',
};
// Sample content so Saved / Recent / History are populated on first open (matches the Figma screens).
const now = Date.now(), h = 36e5;
const SAMPLE = {
  saved: ['melano-cc', 'senka-perfect-whip', 'pocari-sweat', 'tsujiri-matcha-milk', 'tokyo-banana'],
  recent: [
    { id: 'senka-perfect-whip', how: 'Scanned · barcode', at: now - 1 * h },
    { id: 'melano-cc', how: 'Opened from a search', at: now - 2 * h },
    { id: 'tokyo-banana', how: 'Asked Payke', at: now - 26 * h },
    { id: 'pocari-sweat', how: 'Scanned · photo', at: now - 30 * h },
  ],
  history: [
    { q: 'Is it OK for sensitive skin?', productId: 'senka-perfect-whip', kind: 'product', at: now - 1.2 * h },
    { q: 'Which sunscreen is the best value?', kind: 'compare', label: 'Compare · 3 sunscreens', at: now - 3 * h },
    { q: 'Where can I find Tokyo Banana near Shibuya?', productId: 'tokyo-banana', kind: 'product', at: now - 27 * h },
    { q: 'Can I use this with retinol?', productId: 'melano-cc', kind: 'product', at: now - 31 * h },
    { q: 'A good gift from Tokyo under ¥2,000?', kind: 'search', label: 'Search', at: now - 52 * h },
  ],
  compare: ['biore-uv-aqua-rich', 'anessa-perfect-uv-milk', 'skin-aqua-tone-up'],
};

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

function usePersisted(key, initial) {
  const [v, setV] = useState(() => persist.get(key, initial));
  useEffect(() => { persist.set(key, v); }, [key, v]);
  return [v, setV];
}

const routeFromHash = () => {
  const m = location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/);
  return m ? { name: m[1], params: m[2] ? { id: m[2] } : {} } : null;
};

export function AppProvider({ children }) {
  const [onboarded, setOnboarded] = usePersisted('onboarded', false);
  const [profile, setProfile] = usePersisted('profile', DEFAULT_PROFILE);
  const [saved, setSaved] = usePersisted('saved', SAMPLE.saved);
  const [recent, setRecent] = usePersisted('recent', SAMPLE.recent);
  const [history, setHistory] = usePersisted('history', SAMPLE.history);
  const [compare, setCompare] = usePersisted('compare', SAMPLE.compare);

  const first = routeFromHash() || { name: onboarded ? 'home' : 'splash', params: {} };
  const [stack, setStack] = useState(first.name === 'home' ? [first] : [{ name: 'home', params: {} }, first].filter((s, i, a) => i === 0 || s.name !== 'home'));
  const [motion, setMotion] = useState({ type: 'none', n: 0 });
  const [toast, setToast] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [forceOffline, setForceOffline] = useState(false);
  const toastTimer = useRef();

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);

  const top = stack[stack.length - 1];
  useEffect(() => {
    const id = top.params?.id ? '/' + top.params.id : '';
    window.history.replaceState(null, '', `#/${top.name}${id}`);
  }, [top]);

  const go = useCallback((type, fn) => { setMotion(m => ({ type, n: m.n + 1 })); setStack(fn); }, []);
  const nav = {
    push: (name, params = {}) => go('push', s => [...s, { name, params }]),
    sheet: (name, params = {}) => go('sheet', s => [...s, { name, params, sheet: true }]),
    pop: () => go(stack[stack.length - 1]?.sheet ? 'sheet-pop' : 'pop', s => (s.length > 1 ? s.slice(0, -1) : s)),
    replace: (name, params = {}) => go('fade', s => [...s.slice(0, -1), { name, params }]),
    reset: (name = 'home', params = {}) => go('fade', () => (name === 'home' ? [{ name, params }] : [{ name: 'home', params: {} }, { name, params }])),
    popTo: name => go('pop', s => { const i = s.map(x => x.name).lastIndexOf(name); return i >= 0 ? s.slice(0, i + 1) : s; }),
  };

  const say = (text, action) => {
    clearTimeout(toastTimer.current);
    setToast({ text, action, n: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const app = {
    onboarded, setOnboarded, profile, setProfile,
    saved, recent, history, compare, stack, top, motion, toast, ...nav, say,
    online: online && !forceOffline, forceOffline, setForceOffline,
    isSaved: id => saved.includes(id),
    toggleSave(id) {
      const has = saved.includes(id);
      setSaved(s => (has ? s.filter(x => x !== id) : [id, ...s]));
      say(has ? 'Removed from your list' : 'Saved to your list');
    },
    addRecent(id, how) { setRecent(r => [{ id, how, at: Date.now() }, ...r.filter(x => !(x.id === id && Date.now() - x.at < 6e4))].slice(0, 40)); },
    addHistory(entry) { setHistory(hs => [{ ...entry, at: Date.now() }, ...hs].slice(0, 60)); },
    clearHistory() { setHistory([]); say('History cleared'); },
    addToCompare(id) {
      setCompare(c => (c.includes(id) ? c : c.length >= 3 ? [...c.slice(1), id] : [...c, id]));
    },
    removeFromCompare(id) { setCompare(c => c.filter(x => x !== id)); },
    setCompareList: setCompare,
    resetAll() { persist.clear(); location.hash = ''; location.reload(); },
  };
  return html`<${Ctx.Provider} value=${app}>${children}</${Ctx.Provider}>`;
}
