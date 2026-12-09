// Screen-to-screen transitions, read from the prototype connections on the Figma page
// "Payke — Interface Design V2" (use_figma, read-only). Key: "fromRoute>toRoute". Going back plays the
// arriving transition in reverse, like Figma's Back action.
// Smart Animate between separate screens runs as a crossfade with the same duration and easing; layers that
// Figma would morph inside one screen (Home mark, scan corners, O6 → Home) are animated in those screens.
const IOS = 'cubic-bezier(0.32,0.72,0,1)', BREATH = 'cubic-bezier(0.45,0,0.55,1)', EXPO = 'cubic-bezier(0.16,1,0.3,1)';
const t = (type, dur, ease = IOS) => ({ type, dur, ease });
const SA = (d, e) => t('smart', d, e), DIS = (d, e) => t('dissolve', d, e);
const PUSH_L = t('pushLeft', 450), PUSH_R = t('pushRight', 450), TOP = t('moveInTop', 450), NONE = t('instant', 0);

export const TRANSITIONS = {
  // Onboarding (O0 → O6)
  'splash>welcome': NONE, 'welcome>ob-language': SA(450), 'ob-language>ob-trip': SA(450), 'ob-trip>ob-interests': SA(450),
  'ob-interests>ob-alerts': SA(450), 'ob-alerts>ob-priority': SA(450), 'ob-priority>ob-ready': NONE, 'ob-ready>home': DIS(400, EXPO),
  'welcome>scan': TOP,
  // Home (H1)
  'home>profile': PUSH_L, 'home>saved': PUSH_L, 'home>scan': TOP, 'home>results': SA(600, EXPO),
  'profile>home': PUSH_R, 'saved>home': PUSH_R, 'history>home': PUSH_R,
  // Results (Q1–Q4)
  'results>product': SA(450), 'results>results': SA(450), 'results>saved': SA(450), 'results>home': SA(450), 'results>scan': DIS(300),
  // Product (P1–P7)
  'product>ask': SA(450), 'product>where': PUSH_L, 'product>results': SA(400), 'product>saved': DIS(300),
  'product>compare': SA(400), 'product>compare-view': SA(400),
  'where>staff-show': TOP, 'where>staff': TOP, 'staff>ask': SA(450), 'staff>staff-show': TOP,
  // Payke AI (A0/A1)
  'ask>product': SA(450), 'ask>ask': SA(450), 'ask>results': SA(450), 'ask>where': PUSH_L,
  // Scan (S0–S7)
  'scan>product': SA(500), 'scan>scan-type': PUSH_L, 'scan>home': DIS(300, 'ease-out'), 'scan>results': DIS(300, 'ease-out'),
  'scan>compare': SA(400), 'scan-unknown>scan': DIS(300, 'ease-out'), 'scan-unknown>scan-type': PUSH_L, 'scan-type>product': SA(450),
  'scan>scan-unknown': SA(450),
  // Compare (C0–C3)
  'compare>compare-view': SA(400), 'compare>product': SA(400), 'compare>scan': DIS(300), 'compare>saved': DIS(300),
  'compare-view>product': SA(400), 'compare-view>staff-show': TOP, 'compare-view>results': DIS(300), 'compare-view>ob-priority': SA(450),
  // Saved (V0–V3)
  'saved>product': SA(450), 'saved>staff-show': SA(450), 'saved>scan': DIS(300), 'saved>results': DIS(300),
  // Profile (R1)
  'profile>ob-language': SA(400), 'profile>ob-trip': SA(400), 'profile>ob-alerts': SA(400), 'profile>ob-priority': SA(400), 'profile>history': SA(400),
};
export const DEFAULT_TRANSITION = SA(450);
export const transitionFor = (from, to) => TRANSITIONS[`${from}>${to}`] || DEFAULT_TRANSITION;

// WAAPI keyframes for the entering screen and the screen underneath. `back` plays the reverse.
export function frames(type, back) {
  const K = {
    smart: [[{ opacity: 0 }, { opacity: 1 }], [{ opacity: 1 }, { opacity: 0 }]],
    dissolve: [[{ opacity: 0 }, { opacity: 1 }], null],
    pushLeft: [[{ transform: 'translateX(100%)' }, { transform: 'none' }], [{ transform: 'none' }, { transform: 'translateX(-100%)' }]],
    pushRight: [[{ transform: 'translateX(-100%)' }, { transform: 'none' }], [{ transform: 'none' }, { transform: 'translateX(100%)' }]],
    moveInTop: [[{ transform: 'translateY(-100%)' }, { transform: 'none' }], null],
  }[type];
  if (!K) return [null, null];
  return back ? [K[0] && [...K[0]].reverse(), K[1] && [...K[1]].reverse()] : K;
}
