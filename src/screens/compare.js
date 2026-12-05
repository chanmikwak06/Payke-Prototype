// 05 · Compare (Figma 619:23760): C0a–C0c tray, C1 Differences, C2 Everything, C3 Your pick, C · Menu.
import { html, useState, useMemo, asset, cx } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, ListRow, Sheet, Thumb, Pills, AskBar, Menu, Label, Button as Btn } from '../components.js';
import { byId, PRODUCTS } from '../data/products.js';
import { buildCompare } from '../services/ai.js';

const short = p => p.name.split(' ').slice(0, 3).join(' ');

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
  return html`<${Screen} label="Compare up to 3">
    <${TopBar} />
    <div class="body no-pad-b">
      <h1 class="t-title" style=${{ marginTop: 4 }}>Compare up to 3</h1><p class="t-label" style=${{ marginTop: 4 }}>${status}</p>
      <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 16 }}>
        ${[0, 1, 2].map(i => { const p = items[i];
          return p ? html`<div key=${p.id} class="fade-up" style=${{ display: 'grid', gap: 6 }}>
              <div style=${{ position: 'relative' }}><button class="thumb press" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 16 }} aria-label=${`Swap ${p.name}`} onClick=${() => setPick('saved')}><img src=${asset(p.image)} alt="" /></button>
                <button aria-label=${`Remove ${p.name}`} onClick=${() => app.removeFromCompare(p.id)} style=${{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, display: 'grid', placeItems: 'center' }}><${Icon} name="close" size=${14} /></button></div>
              <p style=${{ fontSize: 12, lineHeight: '15px', margin: 0 }}>${p.name}</p>${i === 0 && app.recent[0]?.id === p.id && html`<p class="t-label" style=${{ fontSize: 9 }}>Scanned</p>`}</div>`
            : html`<div key=${'e' + i} style=${{ display: 'grid', gap: 6 }}><button class="press" aria-label="Add item" onClick=${() => setPick('search')}
                style=${{ aspectRatio: '1', borderRadius: 16, border: '1.5px dashed #cfcfcf', display: 'grid', placeItems: 'center' }}><${Icon} name="plus" size=${22} /></button>
                <p class="t-muted" style=${{ fontSize: 12, margin: 0 }}>Add item</p></div>`; })}</div>
      ${n < 3 ? html`<${Label} style=${{ margin: '26px 0 4px' }}>Add from</${Label}>
        <${ListRow} icon="scan" label="Scan a product" onClick=${() => app.push('scan')} />
        <${ListRow} icon="bookmark" label="From your Saved list" onClick=${() => setPick('saved')} />
        <${ListRow} icon="search" label="Search by name" onClick=${() => setPick('search')} />`
        : html`<p class="t-small" style=${{ marginTop: 18 }}>Tap an item to swap it, or × to remove it.</p>`}
    </div>
    <div class="footer">${n < 2 && html`<p class="t-small" style=${{ textAlign: 'center', fontSize: 12 }}>Add at least one more item to compare.</p>`}
      <${Button} disabled=${n < 2} onClick=${() => app.push('compare-view')}>${n < 2 ? 'Compare' : `Compare ${n} items`}</${Button}></div>
    ${pick && html`<${Picker} title=${pick === 'saved' ? 'From your Saved list' : 'Search by name'} search=${pick === 'search'}
      list=${(pick === 'saved' ? app.saved.map(byId) : PRODUCTS).filter(p => p && !app.compare.includes(p.id))} onPick=${add} onClose=${() => setPick(null)} />`}
  </${Screen}>`;
}

// C1 Differences · C2 Everything · C3 Your pick
export function CompareView() {
  const app = useApp();
  const data = useMemo(() => buildCompare(app.compare, app.profile), [app.compare, app.profile]);
  const [view, setView] = useState('diff'); const [pick, setPick] = useState(null); const [menu, setMenu] = useState(false); const [remove, setRemove] = useState(false);
  const { products: ps } = data; const n = ps.length;
  if (n < 2) return html`<${CompareTray} />`;
  const rows = view === 'diff' ? data.diff : [...data.diff];
  const cols = { display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 8 };
  const dim = i => (pick !== null && pick !== i ? { opacity: .35, transition: 'opacity .3s' } : { transition: 'opacity .3s' });
  const pickName = pick !== null ? short(ps[pick]) : null;
  const share = async () => { const text = `Comparing ${ps.map(p => p.name).join(', ')} on Payke`; try { navigator.share ? await navigator.share({ text, url: location.href }) : (await navigator.clipboard.writeText(text), app.say('Copied')); } catch {} };

  return html`<${Screen} label="Compare">
    <${TopBar} right=${html`<${Btn} sm onClick=${() => app.pop()}>Edit</${Btn}>`} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 4 }}>Compare ${n} ${data.kind}</h1>
      <div style=${{ ...cols, marginTop: 14 }}>${ps.map((p, i) => html`<button key=${p.id} class="press" aria-pressed=${pick === i} onClick=${() => setPick(pick === i ? null : i)} style=${{ display: 'grid', gap: 6, textAlign: 'left', ...dim(i) }}>
        ${pick === i && html`<span class="t-label" style=${{ fontSize: 9, position: 'absolute', marginTop: -14 }}>Your pick</span>`}
        <span class="thumb" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 16, outline: pick === i ? '2px solid var(--ink)' : 'none' }}><img src=${asset(p.image)} alt="" /></span>
        <span style=${{ fontSize: 12, lineHeight: '15px' }}>${p.name}</span></button>`)}</div>
      ${(pick !== null || data.verdict) && html`<div class="fade-up" key=${pick} style=${{ display: 'flex', gap: 8, margin: '16px 0 4px', fontSize: 13, lineHeight: '19px', color: 'var(--graphite)' }}>
        <span style=${{ flex: 'none', marginTop: 1 }}><${Icon} name="logo" size=${16} /></span>
        <span>${pick !== null ? `${pickName} it is. If you can’t spot it on the shelf, ask the staff.` : data.verdict}</span></div>`}
      ${pick !== null && html`<div style=${{ margin: '14px 0 4px' }}><${Button} onClick=${() => app.push('staff', { id: ps[pick].id })}>Ask staff</${Button}></div>`}
      <div style=${{ margin: '16px 0 6px' }}><${Pills} items=${[{ id: 'diff', label: 'Differences' }, { id: 'all', label: 'Everything' }]} value=${view} onChange=${setView} /></div>
      ${view === 'all' && data.same.length > 0 && html`<${Label} style=${{ margin: '18px 0 8px' }}>Same on all ${n === 3 ? 'three' : 'two'}</${Label}>
        ${data.same.map(r => html`<div key=${r.label} class="glass glass-sm" style=${{ borderRadius: 16, padding: '12px', textAlign: 'center', fontSize: 13, color: 'var(--graphite)' }}>${r.cells[0]}</div>`)}`}
      <div key=${view} class="stagger">${rows.map(r => { const max = r.bars && Math.max(...r.bars);
        return html`<div key=${r.label}><${Label} style=${{ margin: '18px 0 8px' }}>${r.label}</${Label}>
          <div style=${cols}>${r.cells.map((c, i) => html`<div key=${i} class="glass glass-sm" style=${{ borderRadius: 16, minHeight: 56, padding: '8px', display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 13, lineHeight: '17px', position: 'relative', overflow: 'hidden',
              outline: r.alert && c !== 'None' && c !== 'Not listed' ? '1.5px solid var(--ink)' : 'none', ...dim(i) }}>
            ${r.bars && html`<span aria-hidden="true" style=${{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: `${(r.bars[i] / max) * 100}%`, background: 'rgba(26,26,26,.07)' }}></span>`}
            <span style=${{ position: 'relative' }}>${r.alert && c !== 'None' && c !== 'Not listed' && html`<${Icon} name="warn" size=${12} /> `}${c}</span></div>`)}</div></div>`; })}</div>
      ${view === 'diff' && data.same.length > 0 && html`<p class="t-small t-muted" style=${{ marginTop: 18, fontSize: 12 }}>Same on all: ${data.same.map(r => r.cells[0]).join(' · ')}</p>`}
    </div>
    <${AskBar} placeholder=${`Ask about these ${n === 3 ? 'three' : 'two'}`} trailing="more" onTrailing=${() => setMenu(true)}
      onAsk=${q => { app.addHistory({ q, kind: 'compare', label: `Compare · ${n} ${data.kind}` }); app.push('results', { q: `${q} ${data.kind}` }); }} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[{ icon: 'share', label: 'Share', onClick: share }, { icon: 'trash', label: 'Remove a product', onClick: () => setRemove(true) }]} />`}
    ${remove && html`<${Picker} title="Remove a product" list=${ps} onPick=${id => { app.removeFromCompare(id); setRemove(false); setPick(null); }} onClose=${() => setRemove(false)} />`}
  </${Screen}>`;
}
