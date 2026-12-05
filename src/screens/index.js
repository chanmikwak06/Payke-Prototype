// Route table: route id → screen component, with the Figma frame it implements.
import { Splash, Welcome, Language, Trip, Interests, Alerts, Priority, Ready } from './onboarding.js';
import { Home } from './home.js';
import { Results } from './search.js';
import { Scan, ScanType, ScanUnknown, Matches } from './scan.js';
import { Product, Where, Staff, StaffShow } from './product.js';
import { CompareTray, CompareView } from './compare.js';
import { Saved, StaffList } from './saved.js';
import { Ask } from './ai.js';
import { Profile, History } from './profile.js';

const FIGMA = 'https://www.figma.com/design/zilp3zDLqOjVf3hMqN6FdN/Payke-Global-%E2%80%94-UX-Foundation?node-id=';
const demo = { id: 'senka-perfect-whip', q: 'What do travelers pick up here?' };

export const ROUTES = {
  splash: { C: Splash, label: 'Splash', node: '619-26706' },
  welcome: { C: Welcome, label: 'O0 Welcome', node: '619-25102' },
  'ob-language': { C: Language, label: 'O1 Language', node: '619-25136' },
  'ob-trip': { C: Trip, label: 'O2 Trip', node: '619-25171' },
  'ob-interests': { C: Interests, label: 'O3 Interests', node: '619-25792' },
  'ob-alerts': { C: Alerts, label: 'O4 Alerts', node: '619-25842' },
  'ob-priority': { C: Priority, label: 'O5 Priority', node: '619-25869' },
  'ob-ready': { C: Ready, label: 'O6 Ready', node: '619-26546' },
  home: { C: Home, label: 'H1 Home', node: '619-22578' },
  results: { C: Results, label: 'Q1 Results', node: '619-22665', defaults: demo },
  scan: { C: Scan, label: 'S1 Scan', node: '619-22908' },
  'scan-type': { C: ScanType, label: 'S6 Type number', node: '619-22776' },
  'scan-unknown': { C: ScanUnknown, label: 'S5 Not in Payke', node: '619-22755', defaults: { code: '4901234567894' } },
  matches: { C: Matches, label: 'Photo matches', node: '619-23036' },
  product: { C: Product, label: 'P1 Product', node: '619-23165', defaults: demo },
  where: { C: Where, label: 'P5 Where to find', node: '619-23472', defaults: demo },
  staff: { C: Staff, label: 'P6 Ask staff', node: '668-2252', defaults: demo },
  'staff-show': { C: StaffShow, label: 'P7 Question shown', node: '619-23548', defaults: { ...demo, en: 'Do you have this product?', ja: 'この商品はありますか？' } },
  compare: { C: CompareTray, label: 'C0 Compare tray', node: '664-2274' },
  'compare-view': { C: CompareView, label: 'C1 Compare', node: '619-23761' },
  saved: { C: Saved, label: 'V1 Saved', node: '619-24049' },
  'staff-list': { C: StaffList, label: 'Saved · staff view', node: '619-24049' },
  ask: { C: Ask, label: 'A1 Payke AI', node: '619-24142', defaults: { id: 'senka-perfect-whip', q: 'Is it OK for sensitive skin?' } },
  profile: { C: Profile, label: 'R1 Profile', node: '619-24185' },
  history: { C: History, label: 'R1e History', node: '665-2216' },
};
export const figmaUrl = route => FIGMA + (ROUTES[route]?.node || '619-22365');
