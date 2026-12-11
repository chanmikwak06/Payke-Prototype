// 05 · Compare (Figma 619:23760): C0a–C0c tray, C1 Differences, C2 Everything, C3 Your pick, C · Menu.
import { html, useState, useMemo, useEffect, asset, cx, yen } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, ListRow, Sheet, Thumb, Pills, AskBar, Menu, Label, Button as Btn } from '../components.js';
import { byId, PRODUCTS, usd } from '../data/products.js';
import { buildCompare, short, smartCompare } from '../services/ai.js';


function Picker({ title, list, onPick, onClose, search }) {
  const [q, setQ] = useState('');
  const shown = list.filter(p => (p.name + p.nameJa + p.brand).toLowerCase().includes(q.toLowerCase()));
  return html`<${Sheet} label=${title} onClose=${onClose}>
    <h2 class="t-title" style=${{ marginBottom: 12 }}>${title}</h2>
    ${search && html`<label class="btn glass" style=${{ height: 44, justifyContent: 'flex-start', gap: 8, marginBottom: 8 }}><${Icon} name="search" size=${16} />
      <input aria-label="Search by name" placeholder="Search by name" value=${q} onInput=${e => setQ(e.target.value)} style=${{ border: 0, outline: 0, background: 'transparent', flex: 1, fontSize: 15 }} /></label>`}
    <div style=${{ overflow: 'auto' }}>${shown.length ? shown.map(p => html`<button key=${p.id} class="prow press" onClick=${() => onPick(p.id)}><${Thumb} p=${p} size=${44} />
      <span class="txt"><span class="name">${p.name}</span><span class="t-small">${p.sub}</span></span></button>`) : html`<p class="t-small" style=${{ padding: '12px 0' }}>Nothing here yet.</p>`}</div>
  </${Sheet}>`;
}

// C0a–C0c · Compare up to 3
export function CompareTray() {
  const app = useApp(); const items = app.compare.map(byId).filter(Boolean);
  const [pick, setPick] = useState(null);
  const n = items.length;
  const status = n === 0 ? 'Add 2 or 3 items' : n === 1 ? '1 of 3 · Add 1 or 2 more' : n === 2 ? '2 of 3 · Add 1 more, or compare now' : '3 of 3 · Ready';
  const add = id => { app.addToCompare(id); setPick(null); };
  const opt = { borderBottomColor: '#ccc' };  // C0 option rows: #ccc divider per Figma
  return html`<${Screen} label="Compare up to 3">
    <${TopBar} />
    <div class="body no-pad-b">
      <h1 class="t-title" style=${{ marginTop: 12, lineHeight: '24px' }}>Compare up to 3</h1><p class="sources" style=${{ marginTop: 8 }}>${status}</p>
      <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 14, alignItems: 'start', minHeight: 176 }}>
        ${[0, 1, 2].map(i => { const p = items[i];
          return p ? html`<div key=${p.id} class="fade-up">
              <div style=${{ position: 'relative' }}><button class="thumb press" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 20 }} aria-label=${`Swap ${p.name}`} onClick=${() => setPick('saved')}><img src=${asset(p.image)} alt="" style=${{ width: '81.8%' }} /></button>
                <button aria-label=${`Remove ${p.name}`} onClick=${() => app.removeFromCompare(p.id)} style=${{ position: 'absolute', top: 2, right: 2, width: 28, height: 28, display: 'grid', placeItems: 'center' }}><${Icon} name="close" size=${12} /></button></div>
              <p style=${{ margin: '12px 0 0', font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>${p.name}</p>
              ${i === 0 && app.recent[0]?.id === p.id && html`<p style=${{ margin: '4px 0 0', font: '500 10px/13px var(--mono)', letterSpacing: '.02em', textTransform: 'uppercase', color: '#6b6b6b' }}>Scanned</p>`}</div>`
            : html`<div key=${'e' + i}><button class="press" aria-label="Add item" onClick=${() => setPick('search')}
                style=${{ position: 'relative', width: '100%', aspectRatio: '1', borderRadius: 20, background: '#f7f7f7', display: 'grid', placeItems: 'center' }}>
                <svg viewBox="0 0 110 110" preserveAspectRatio="none" aria-hidden="true" style=${{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}><rect x=".5" y=".5" width="109" height="109" rx="19.5" fill="none" stroke="#ccc" stroke-dasharray="4 4" /></svg>
                <${Icon} name="plus" size=${24} /></button>
                <p style=${{ margin: '12px 0 0', font: '400 13px/16px var(--sans)', color: '#6b6b6b' }}>Add item</p></div>`; })}</div>
      ${n < 3 ? html`<p class="sources" style=${{ margin: '28px 0 8px' }}>Add from</p>
        <${ListRow} icon="scan" label="Scan a product" style=${opt} onClick=${() => app.push('scan')} />
        <${ListRow} icon="bookmark" label="From your Saved list" style=${opt} onClick=${() => setPick('saved')} />
        <${ListRow} icon="search" label="Search by name" style=${opt} onClick=${() => setPick('search')} />`
        : html`<p style=${{ margin: '28px 0 0', font: '400 14px/17px var(--sans)', color: 'var(--graphite)' }}>Tap an item to swap it, or × to remove it.</p>`}
    </div>
    <div class="footer" style=${{ gap: 14 }}>${n < 2 && html`<p style=${{ margin: 0, textAlign: 'center', font: '400 13px/16px var(--sans)', color: 'var(--graphite)' }}>${n === 1 ? 'Add one more item to compare.' : 'Add 2 or 3 items to compare.'}</p>`}
      <${Button} disabled=${n < 2} style=${n < 2 ? { color: 'var(--muted)' } : null} onClick=${() => app.push('compare-view')}>${n < 2 ? 'Compare' : `Compare ${n} items`}</${Button}></div>
    ${pick && html`<${Picker} title=${pick === 'saved' ? 'From your Saved list' : 'Search by name'} search=${pick === 'search'}
      list=${(pick === 'saved' ? app.saved.map(byId) : PRODUCTS).filter(p => p && !app.compare.includes(p.id))} onPick=${add} onClose=${() => setPick(null)} />`}
  </${Screen}>`;
}

// C1 Differences · C2 Everything · C3 Your pick
export function CompareView() {
  const app = useApp();
  const data = useMemo(() => buildCompare(app.compare, app.profile), [app.compare, app.profile]);
  // Payke AI's verdict for this traveler replaces the rule verdict when it arrives.
  const [ai, setAi] = useState(null);
  useEffect(() => { let on = true; setAi(null); if (app.compare.length >= 2 && app.online) smartCompare(app.compare, app).then(r => on && r?.verdict && setAi(r)); return () => { on = false; }; }, [app.compare.join(), app.profile]);
  const verdict = ai?.verdict || data.verdict;
  const [view, setView] = useState('diff'); const [pick, setPick] = useState(null); const [menu, setMenu] = useState(false); const [remove, setRemove] = useState(false);
  const { products: ps } = data; const n = ps.length;
  if (n < 2) return html`<${CompareTray} />`;
  const rows = data.diff;
  const word = n === 3 ? 'three' : 'two';
  const cols = { display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 12 };
  const SA = '.4s cubic-bezier(0.32,0.72,0,1)';
  const dim = i => ({ opacity: pick !== null && pick !== i ? .35 : 1, transition: `opacity ${SA}` });
  const pickName = pick !== null ? short(ps[pick]) : null;
  const share = async () => { const text = `Comparing ${ps.map(p => p.name).join(', ')} on Payke`; try { navigator.share ? await navigator.share({ text, url: location.href }) : (await navigator.clipboard.writeText(text), app.say('Copied')); } catch {} };
  const muted = { color: '#6b6b6b' };
  const cellText = c => (c.length > 10 ? html`<span style=${{ font: '400 14px/22px var(--sans)' }}>${c}</span>` : html`<span style=${{ font: '500 16px/22px var(--sans)' }}>${c}</span>`);
  const cell = (r, c, i) => {
    if (r.kind === 'bars') { const vals = r.cells.filter(Boolean), max = Math.max(...vals), min = Math.min(...vals);
      return html`<div key=${i} style=${{ height: 150, position: 'relative', borderBottom: '1px solid #ccc', ...dim(i) }}>
        ${c ? html`<span style=${{ position: 'absolute', left: '50%', bottom: 0, width: 36, marginLeft: -18, height: c / max * 114, background: c === min ? 'var(--ink)' : '#ccc' }}></span>
            <span style=${{ position: 'absolute', left: 0, right: 0, bottom: c / max * 114 + 4, textAlign: 'center', font: '500 16px/22px var(--sans)' }}>${yen(c)}</span>`
          : html`<span style=${{ position: 'absolute', left: 0, right: 0, bottom: 7, textAlign: 'center', font: '400 14px/22px var(--sans)', ...muted }}>No price</span>`}</div>`; }
    const yes = r.kind === 'alert' && c === 'Yes';
    return html`<div key=${i} style=${{ minHeight: 56, borderRadius: 16, background: 'var(--paper)', padding: r.kind === 'price' ? '16px 8px' : '14px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', boxShadow: yes ? 'inset 0 0 0 1.5px var(--ink)' : null, ...dim(i) }}>
      ${r.kind === 'price' ? (c ? html`<span style=${{ font: '500 16px/22px var(--sans)' }}>${yen(c)}</span><span style=${{ marginTop: 2, font: '500 12px/16px var(--mono)', letterSpacing: '.02em', ...muted }}>${usd(c)}</span>`
          : html`<span style=${{ font: '400 14px/22px var(--sans)', ...muted }}>Not listed</span>`)
        : r.kind === 'alert' ? html`<span style=${{ display: 'flex', alignItems: 'center', gap: 6, font: '500 16px/22px var(--sans)', ...(c === 'Not listed' ? muted : null) }}>${yes && html`<${Icon} name="warn" size=${18} />`}${c}</span>`
        : cellText(c)}</div>`;
  };
  const sameText = data.same.map(r => (r.kind === 'price' ? (r.cells[0] ? yen(r.cells[0]) : 'Price not listed') : r.kind === 'alert' ? `${r.label}: ${r.cells[0]}` : r.cells[0])).join(' · ');

  return html`<${Screen} label="Compare">
    <${TopBar} fade right=${html`<${Btn} sm style=${{ font: '500 16px/22px var(--sans)' }} onClick=${() => app.pop()}>Edit</${Btn}>`} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Compare ${n} ${data.kind}</h1>
      <div style=${{ ...cols, marginTop: 24, minHeight: 160, alignItems: 'start' }}>${ps.map((p, i) => html`<button key=${p.id} class="press" aria-pressed=${pick === i} onClick=${() => setPick(pick === i ? null : i)} style=${{ position: 'relative', display: 'block', textAlign: 'left', ...dim(i) }}>
        <span aria-hidden=${pick !== i} style=${{ position: 'absolute', top: -22, left: 0, font: '500 12px/16px var(--mono)', letterSpacing: '.02em', textTransform: 'uppercase', color: 'var(--compare)', opacity: pick === i ? 1 : 0, transition: `opacity ${SA}` }}>Your pick</span>
        <span class="thumb" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 20, boxShadow: pick === i ? 'inset 0 0 0 2px var(--compare)' : 'inset 0 0 0 0 var(--compare)', transition: `box-shadow ${SA}` }}><img src=${asset(p.image)} alt="" style=${{ width: '81.8%' }} /></span>
        <span style=${{ display: 'block', marginTop: 12, font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>${p.name}</span></button>`)}</div>
      ${(pick !== null || verdict) && html`<div class="anim-fade" key=${pick} style=${{ display: 'flex', gap: 8, marginTop: 16 }}>
        <span style=${{ flex: 'none', display: 'flex', marginLeft: -4 }}><${Icon} name="logo" size=${24} /></span>
        <p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${pick !== null ? `${pickName} it is. If you can’t spot it on the shelf, ask the staff.` : verdict}${pick === null && ai && html`<span class="sources" style=${{ display: 'block', marginTop: 4 }}>Payke AI · from the data above</span>`}</p></div>`}
      ${pick !== null && html`<div style=${{ marginTop: 32 }}><${Button} onClick=${() => app.push('staff-show', { id: ps[pick].id, en: 'Do you have this product?', ja: 'この商品はありますか？' })}>Ask staff</${Button}></div>`}
      <div style=${{ margin: '30px 0 -2px' }}><${Pills} items=${[{ id: 'diff', label: 'Differences' }, { id: 'all', label: 'Everything' }]} value=${view} onChange=${setView} /></div>
      ${view === 'all' && data.same.length > 0 && html`<div class="anim-fade" style=${{ marginTop: 40 }}><p class="sources">Same on all ${word}</p>
        <div style=${{ marginTop: 12, minHeight: 56, borderRadius: 16, background: 'var(--paper)', padding: '17px 16px', textAlign: 'center', font: '400 14px/22px var(--sans)', ...muted }}>${sameText}</div></div>`}
      ${rows.map(r => html`<div key=${r.label} style=${{ marginTop: 40 }}><p class="sources">${r.label}</p>
        <div style=${{ ...cols, marginTop: 12 }}>${r.cells.map((c, i) => cell(r, c, i))}</div></div>`)}
    </div>
    <${AskBar} placeholder=${`Ask about these ${word}`} trailing="more" onTrailing=${() => setMenu(true)}
      onAsk=${q => app.push('results', { q, focus: ps.map(p => p.id), label: `Compare · ${n} ${data.kind}` })} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[{ icon: 'share', label: 'Share', onClick: share }, { icon: 'trash', label: 'Remove a product', onClick: () => setRemove(true) }, { icon: 'logo', label: 'Back to Home', onClick: () => app.reset('home') }]} />`}
    ${remove && html`<${Picker} title="Remove a product" list=${ps} onPick=${id => { app.removeFromCompare(id); setRemove(false); setPick(null); }} onClose=${() => setRemove(false)} />`}
  </${Screen}>`;
}
