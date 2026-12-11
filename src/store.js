// App state: the traveler's profile (from onboarding), Saved, Recent, Compare tray, Payke AI history,
// and a navigation stack (push / pop / replace) that drives the screen transitions.
import { html, createContext, useContext, useState, useEffect, useCallback, useRef, persist } from './lib.js';
import { transitionFor, DEFAULT_TRANSITION } from './transitions.js';

const DEFAULT_PROFILE = {
  language: 'English', city: 'Tokyo', country: 'Japan',
  dates: { from: '2026-12-07', to: '2026-12-14' },
  interests: ['skincare', 'drinks', 'souvenirs', 'snacks'],
  alerts: ['fragrance', 'alcohol'],
  priority: ['value'],
};
// Onboarding (Get started) begins from nothing chosen; priority undefined = not answered yet ([] = “None”).
export const EMPTY_PROFILE = { language: null, city: null, country: null, dates: null, interests: [], alerts: [], alertsSet: false, priority: undefined };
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
};

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

function usePersisted(key, initial) {
  const [v, setV] = useState(() => persist.get(key, initial));
  useEffect(() => { persist.set(key, v); }, [key, v]);
  return [v, setV];
}

export function AppProvider({ children }) {
  const [onboarded, setOnboarded] = usePersisted('onboarded', false);
  const [profile, setProfile] = usePersisted('profile', DEFAULT_PROFILE);
  const [saved, setSaved] = usePersisted('saved', SAMPLE.saved);
  const [recent, setRecent] = usePersisted('recent', SAMPLE.recent);
  const [history, setHistory] = usePersisted('history', SAMPLE.history);
  const [compare, setCompare] = usePersisted('compare-list', []); // empty until the user adds an item (new key: drops the old sample list)

  // Every launch (including a reload) opens on the splash; it then goes to onboarding or, once onboarded, Home.
  const [stack, setStack] = useState([{ name: 'home', params: {} }, { name: 'splash', params: {} }]);
  const [motion, setMotion] = useState({ kind: 'none', trans: null, n: 0 });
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

  // Each stack entry remembers the Figma transition it arrived with; Back plays it in reverse.
  const go = useCallback((kind, trans, fn) => { setMotion(m => ({ kind, trans, n: m.n + 1 })); setStack(fn); }, []);
  const topName = stack[stack.length - 1]?.name;
  const nav = {
    push: (name, params = {}) => { const trans = transitionFor(topName, name); go('push', trans, s => [...s, { name, params, trans }]); },
    sheet: (name, params = {}) => { const trans = transitionFor(topName, name); go('push', trans, s => [...s, { name, params, trans }]); },
    pop: type => go('pop', type === 'none' ? { type: 'instant', dur: 0 } : stack[stack.length - 1]?.trans || DEFAULT_TRANSITION, s => (s.length > 1 ? s.slice(0, -1) : s)),
    replace: (name, params = {}, type) => { const trans = type === 'none' ? { type: 'instant', dur: 0 } : transitionFor(topName, name); go('push', trans, s => [...s.slice(0, -1), { name, params, trans }]); },
    reset: (name = 'home', params = {}) => { const trans = transitionFor(topName, name); go('push', trans, () => (name === 'home' ? [{ name, params, trans }] : [{ name: 'home', params: {} }, { name, params, trans }])); },
    popTo: name => go('pop', stack[stack.length - 1]?.trans || DEFAULT_TRANSITION, s => { const i = s.map(x => x.name).lastIndexOf(name); return i >= 0 ? s.slice(0, i + 1) : s; }),
  };

  const say = (text, action, ms = 2600) => {
    clearTimeout(toastTimer.current);
    setToast({ text, action, n: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), ms);
  };

  const app = {
    onboarded, setOnboarded, profile, setProfile,
    saved, recent, history, compare, stack, top, motion, toast, ...nav, say,
    online: online && !forceOffline, forceOffline, setForceOffline,
    isSaved: id => saved.includes(id),
    toggleSave(id) {
      const has = saved.includes(id);
      setSaved(s => (has ? s.filter(x => x !== id) : [id, ...s]));
      say(has ? 'Removed from your list' : 'Saved to your list', null, 1600); // P1c → P1 after 1.60 s
    },
    addRecent(id, how) { setRecent(r => [{ id, how, at: Date.now() }, ...r.filter(x => !(x.id === id && Date.now() - x.at < 6e4))].slice(0, 40)); },
    addHistory(entry) { // asking the same thing again moves it to the top instead of listing it twice
      setHistory(hs => [{ ...entry, at: Date.now() }, ...hs.filter(h => !(h.q === entry.q && h.productId === entry.productId && h.kind === entry.kind))].slice(0, 60)); },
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
