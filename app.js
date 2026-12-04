'use strict';
/* RP Management: jobs, invoices and inventory for Rowland Plumbing.
   Sections: helpers · price book · state and saving · derived data · stock moves ·
   views · sheets · material picker · job · invoice and quote · inventory · sharing and PDFs ·
   customers · photos · receipts · completion report · restock · settings · events · start-up */
{
const { business: BIZ, services: SERVICES, templates: TEMPLATES } = window.RP_CONTENT;
const LOGO = window.RP_LOGO;

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const round = n => Math.round(n * 1000) / 1000;
const usd = n => '$' + num(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = n => '$' + Math.round(num(n)).toLocaleString('en-US');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const initials = n => String(n || '').trim().split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
const telHref = p => String(p || '').replace(/[^\d+]/g, '');
const webShort = u => String(u || '').replace(/^https?:\/\/(www\.)?|\/$/g, '');
const keyOf = (name, size) => (String(name || '').trim() + '|' + String(size || '').trim()).toLowerCase();

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; };
const addDays = (n, from) => { const d = parseDate(from) || new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const at = (n, h, m = 0) => `${addDays(n)}T${pad(h)}:${pad(m)}`;
const dayOf = s => (s || '').slice(0, 10);
const fmtDay = s => { const d = parseDate(s); return d ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : ''; };
const fmtTime = s => { const d = parseDate(s); return d && s.length > 10 ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''; };
const nearDay = s => { const d = dayOf(s); return d === today() ? 'Today' : d === addDays(1) ? 'Tomorrow' : d === addDays(-1) ? 'Yesterday' : ''; };
const relDay = s => nearDay(s) || fmtDay(s);
const shortDay = s => { const d = parseDate(s); return nearDay(s) || (d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''); };

const ICON = {
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  garage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8M7 17h10"/></svg>',
  storage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg>'
};

/* ================= price book ================= */
const FLAT = [], BYNAME = {};
CATALOG.forEach(([, cat, types], ci) => types.forEach(([sub, items], si) => items.forEach(str => {
  const [n, u, sizeStr] = str.split('|');
  const sizes = sizeStr.split(',').map(p => { const i = p.lastIndexOf('='); return { z: p.slice(0, i), p: num(p.slice(i + 1)) }; });
  const it = { fi: FLAT.length, ci, si, n, u, sizes, cat, sub, hay: [n, sub, cat, sizes.map(s => s.z).join(' ')].join(' ').toLowerCase() };
  FLAT.push(it); BYNAME[n.toLowerCase()] = it;
})));
const catalogItem = name => BYNAME[String(name || '').toLowerCase()];
const priceOf = (name, size) => { const it = catalogItem(name); if (!it) return 0; return (it.sizes.find(s => s.z === size) || it.sizes[0]).p; };

/* ================= state and saving ================= */
const QUOTE_TERMS = 'This quote covers the work and materials listed. Material prices are estimates and can change with supplier pricing. If we find hidden conditions once work starts, like damaged or out-of-code piping, we will explain what we found and price it before doing any extra work.';
const DEF_CFG = { company: BIZ.company, owner: BIZ.owner, phone: BIZ.phone, web: BIZ.web, area: BIZ.area, rate: 125, tax: 7, crew: ['Mike', 'John', 'Luis'], sample: false, quoteDays: 30, quoteTerms: QUOTE_TERMS, warranty: '' };
const COLS = ['jobs', 'invoices', 'locs', 'items', 'customers'];
const DATA_KEY = 'rp-mgmt-data-v1', UI_KEY = 'rp-mgmt-ui-v1';
let S = { jobs: [], invoices: [], locs: [], items: [], customers: [], cfg: { ...DEF_CFG } };

let mode = 'loading';            // loading | cloud | local
let DB = null, DL = null;        // shared database and downloads, when this view has them
let canWrite = null, readOnly = false, cloudFresh = false, cloudEmpty = false, loadSlow = false;
const UNSUB = [];

const sampleData = () => ({ ...window.RP_CONTENT.sample({ at, addDays, today, catalogItem, priceOf }), cfg: { ...DEF_CFG, sample: true } });

function loadLocal() {
  try { const o = JSON.parse(localStorage.getItem(DATA_KEY) || 'null'); if (o && Array.isArray(o.jobs)) return o; } catch (e) { /* storage blocked or empty */ }
  return sampleData();
}
function saveLocal() {
  if (mode !== 'local') return;
  try { localStorage.setItem(DATA_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: keep working in memory */ }
}

/* Shared database writes: one at a time per document, four documents at once, newest state wins. */
const PEND = new Map(), FLYING = new Set();
const FATAL = ['invalid_argument', 'transform_error', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'];
function write(path, data) {
  if (mode !== 'cloud' || !DB) return;
  PEND.set(path, data === null ? null : clone(data));
  syncLabel(); pump();
}
function pump() {
  for (const path of PEND.keys()) { if (FLYING.size >= 4) break; if (!FLYING.has(path)) send(path); }
}
async function send(path) {
  FLYING.add(path);
  const data = PEND.get(path);
  let ok = false, fatal = '';
  for (let i = 0; i < 4 && !ok && !fatal && DB; i++) {
    try { const ref = DB.doc(path); if (data === null) await ref.delete(); else await ref.set(data); ok = true; }
    catch (e) { const code = e && e.code; if (FATAL.includes(code)) fatal = code; else await sleep(500 * (i + 1) + Math.random() * 400); }
  }
  FLYING.delete(path);
  if (PEND.get(path) === data) PEND.delete(path);
  if (fatal === 'quota_exceeded') toast('Storage is full. Delete old records to make room.');
  else if (fatal && canWrite !== true) { setReadOnly(); return; }
  else if (fatal || !ok) toast('Couldn’t save that change. Check your connection and try again.');
  syncLabel(); pump();
}
function setReadOnly() {
  if (readOnly) return;
  readOnly = true; PEND.clear();
  toast('You have view-only access, so changes aren’t saved.');
  syncLabel();
}
function applySnap(col, docs) {
  const out = [], seen = new Set();
  docs.forEach(d => { const p = `${col}/${d.id}`; seen.add(d.id); if (!PEND.has(p)) out.push(d); else if (PEND.get(p) !== null) out.push(clone(PEND.get(p))); });
  PEND.forEach((v, p) => { if (v !== null && p.startsWith(col + '/') && p.split('/').length === 2 && !seen.has(v.id)) out.push(clone(v)); });
  S[col] = out;
}

function put(col, obj) {
  const list = S[col], i = list.findIndex(x => x.id === obj.id);
  if (i < 0) list.push(obj); else list[i] = obj;
  write(`${col}/${obj.id}`, obj); saveLocal();
}
function drop(col, id) {
  S[col] = S[col].filter(x => x.id !== id);
  write(`${col}/${id}`, null); saveLocal();
}
function putCfg() { write('meta/settings', S.cfg); saveLocal(); }
function replaceAll(next) {
  S.jobs.forEach(j => dropJobPhotos(j.id));
  COLS.forEach(c => {
    const list = next[c] || [], keep = new Set(list.map(o => o.id));
    S[c].filter(o => !keep.has(o.id)).forEach(o => write(`${c}/${o.id}`, null));
    S[c] = list; S[c].forEach(o => write(`${c}/${o.id}`, o));
  });
  S.cfg = next.cfg; putCfg();
}

/* ================= derived data ================= */
const JOB_STATUS = { scheduled: 'Scheduled', active: 'In progress', hold: 'On hold', done: 'Complete' };
const INV_STATUS = { quote: 'Quote', draft: 'Draft', unpaid: 'Unpaid', overdue: 'Overdue', paid: 'Paid' };
const DIFF = { e: { label: 'Easy', hrs: 0.5 }, m: { label: 'Medium', hrs: 1.5 }, h: { label: 'Hard', hrs: 4 } };
const LOC_TYPES = { truck: 'Truck or van', garage: 'Garage or shop', storage: 'Storage or other' };
const UNITS = ['ea', 'ft', 'stick', 'coil', 'box', 'pk', 'roll', 'can', 'kit', 'tube', 'set'];

const jobById = id => S.jobs.find(j => j.id === id);
const invById = id => S.invoices.find(v => v.id === id);
const itemById = id => S.items.find(i => i.id === id);
const locById = id => S.locs.find(l => l.id === id);
const locName = id => (locById(id) || {}).name || 'No location';
const sortedLocs = () => [...S.locs].sort((a, b) => num(a.ts) - num(b.ts));
const invoicesOf = jobId => S.invoices.filter(v => v.jobId === jobId);
const isQuote = v => v.status === 'quote';
const byStart = (a, b) => (a.start || '9').localeCompare(b.start || '9');

/* Progress is weighted by each task's estimated hours, so a hard task counts for more than a quick one. */
const taskWeight = t => num(t.hrs) || (DIFF[t.diff] || DIFF.m).hrs;
function progress(job) {
  const tasks = job.tasks || [];
  const total = tasks.reduce((a, t) => a + taskWeight(t), 0);
  const done = tasks.filter(t => t.done).reduce((a, t) => a + taskWeight(t), 0);
  return { pct: total ? Math.round(done / total * 100) : 0, count: tasks.length, doneCount: tasks.filter(t => t.done).length, hrs: round(total), doneHrs: round(done) };
}
function onHand(name, size) {
  const k = keyOf(name, size);
  const rows = S.items.filter(i => num(i.qty) > 0 && keyOf(i.name, i.size) === k);
  return { qty: round(rows.reduce((a, r) => a + num(r.qty), 0)), rows };
}
function invTotals(v) {
  const labor = num(v.hours) * num(v.rate);
  const mats = (v.lines || []).reduce((a, l) => a + num(l.qty) * num(l.price), 0);
  const tax = mats * num(S.cfg.tax) / 100;
  return { labor, mats, tax, total: labor + mats + tax };
}
const invState = v => v.status === 'unpaid' && v.due && v.due < today() ? 'overdue' : v.status;
const invLabel = v => v.num ? '#' + v.num : 'No number yet';
const sumTotals = list => list.reduce((a, v) => a + invTotals(v).total, 0);
const isLow = i => num(i.min) > 0 && num(i.qty) <= num(i.min);
const lowStock = () => S.items.filter(isLow);

/* Everything open jobs still need that all inventories together can't cover. */
function toBuy() {
  const need = new Map();
  S.jobs.filter(j => j.status !== 'done').forEach(j => (j.mats || []).filter(m => !m.used).forEach(m => {
    const k = keyOf(m.name, m.size);
    const n = need.get(k) || { key: k, name: m.name, size: m.size || '', unit: m.unit || 'ea', qty: 0, jobs: [], loc: j.loc };
    n.qty = round(n.qty + num(m.qty));
    if (!n.jobs.includes(j.title)) n.jobs.push(j.title);
    need.set(k, n);
  }));
  return [...need.values()].map(n => ({ ...n, have: onHand(n.name, n.size).qty })).filter(n => n.have < n.qty).map(n => ({ ...n, short: round(n.qty - n.have) }));
}

/* ================= stock moves ================= */
function addStock(locId, it, qty) {
  const k = keyOf(it.name, it.size);
  let row = S.items.find(x => x.loc === locId && keyOf(x.name, x.size) === k);
  if (row) row.qty = round(num(row.qty) + qty);
  else {
    const c = catalogItem(it.name);
    row = { id: uid(), loc: locId, name: it.name, size: it.size || '', qty: round(qty), unit: it.unit || (c ? c.u : 'ea'), min: 0, len: 0, bin: '', cost: num(it.price) || num(it.cost) || priceOf(it.name, it.size), cat: c ? c.cat : (it.cat || 'Other'), sub: c ? c.sub : (it.sub || '') };
  }
  put('items', row);
  return row;
}
function buy(locId, it, qty) {
  if (!locId || !locById(locId)) { toast('Create an inventory first, then add purchases to it.'); return false; }
  addStock(locId, it, qty);
  toast(`Added ${qty} ${it.unit || ''} to ${locName(locId)}.`);
  return true;
}
/* Take a job's unused materials out of inventory, from the job's own location first. */
function useMaterials(job) {
  let used = 0, short = 0;
  (job.mats || []).forEach(m => {
    if (m.used) return;
    const h = onHand(m.name, m.size);
    if (h.qty < num(m.qty)) { short++; return; }
    let need = num(m.qty); const from = [];
    h.rows.sort((a, b) => (b.loc === job.loc) - (a.loc === job.loc)).forEach(r => {
      if (need <= 0) return;
      const take = Math.min(need, num(r.qty));
      r.qty = round(num(r.qty) - take); need = round(need - take);
      from.push({ loc: r.loc, qty: take }); put('items', r);
    });
    m.used = true; m.from = from; used++;
  });
  if (used) put('jobs', job);
  return { used, short };
}
function undoUse(job, matId) {
  const m = (job.mats || []).find(x => x.id === matId);
  if (!m || !m.used) return;
  const fallback = locById(job.loc) ? job.loc : (sortedLocs()[0] || {}).id;
  (m.from && m.from.length ? m.from : [{ loc: fallback, qty: num(m.qty) }]).forEach(f => {
    const loc = locById(f.loc) ? f.loc : fallback;
    if (loc) addStock(loc, m, num(f.qty));
  });
  m.used = false; delete m.from;
  put('jobs', job);
}

/* ================= shell: tabs, toast, render ================= */
const UI = { tab: 'home', jobFilter: 'open', jobQuery: '', invFilter: 'all', loc: 'all', itemQuery: '', restockLoc: 'all' };
const OPEN = {};
try { const u = JSON.parse(localStorage.getItem(UI_KEY) || '{}'); ['jobFilter', 'invFilter', 'loc'].forEach(k => { if (typeof u[k] === 'string') UI[k] = u[k]; }); } catch (e) { /* no saved filters */ }
const saveUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify({ jobFilter: UI.jobFilter, invFilter: UI.invFilter, loc: UI.loc })); } catch (e) { /* fine */ } };
const isOpen = (key, fallback) => key in OPEN ? OPEN[key] : fallback;
const TABS = ['home', 'jobs', 'invoices', 'inventory'];

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}
function syncLabel() {
  let text = '', cls = '';
  if (mode === 'cloud') {
    if (PEND.size) { text = 'Saving…'; cls = 'busy'; }
    else if (readOnly) text = 'View only';
    else if (cloudFresh) { text = 'Synced'; cls = 'ok'; }
    else { text = 'Offline copy'; cls = 'busy'; }
  } else if (mode === 'local') text = 'This device';
  const el = $('#sync');
  el.className = 'sync' + (cls ? ' ' + cls : '');
  el.innerHTML = text ? `<i></i><span>${text}</span>` : '';
}
function keepFocus(root) {
  const a = document.activeElement;
  if (!a || !a.id || !root.contains(a)) return null;
  let sel = null; try { if (a.selectionStart != null) sel = [a.selectionStart, a.selectionEnd]; } catch (e) { /* not a text field */ }
  return { id: a.id, sel };
}
function restoreFocus(f) {
  if (!f) return;
  const el = document.getElementById(f.id); if (!el) return;
  el.focus({ preventScroll: true });
  if (f.sel) try { el.setSelectionRange(f.sel[0], f.sel[1]); } catch (e) { /* not a text field */ }
}
function render() {
  const view = $('#view'), focus = keepFocus(view);
  view.innerHTML = mode === 'loading' ? vLoading() : ({ home: vHome, jobs: vJobs, invoices: vInvoices, inventory: vInventory }[UI.tab] || vHome)();
  restoreFocus(focus);
  $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === UI.tab ? 'page' : 'false'));
  syncLabel();
}
function go(tab) {
  UI.tab = TABS.includes(tab) ? tab : 'home';
  try { if (location.hash.slice(1) !== UI.tab) location.hash = UI.tab; } catch (e) { /* hash not available here */ }
  render(); window.scrollTo(0, 0);
}

/* ================= views ================= */
function vLoading() {
  return `<div class="loading"><div class="logo"><img src="${LOGO}" alt="Rowland Plumbing"></div>
  <p>${loadSlow ? 'Still trying to reach your saved data. Check your connection.' : 'Loading your jobs, invoices and stock…'}</p>
  ${loadSlow ? '<button class="btn" data-act="uselocal">Work on this device for now</button>' : ''}</div>`;
}

const pipe = (pct, tall) => `<span class="pipe${tall ? ' tall' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span>`;
function jobSpan(j) {
  if (!j.start) return 'No date set';
  const d = relDay(j.start), t = fmtTime(j.start);
  if (!j.end) return t ? `${d} · ${t}` : d;
  return dayOf(j.end) === dayOf(j.start) ? `${d} · ${t} to ${fmtTime(j.end)}` : `${d} ${t} to ${relDay(j.end)} ${fmtTime(j.end)}`;
}

function vHome() {
  const t = today();
  const open = S.jobs.filter(j => j.status !== 'done');
  const active = open.filter(j => j.status === 'active'), hold = open.filter(j => j.status === 'hold');
  const onToday = open.filter(j => j.status === 'active' || (j.status === 'scheduled' && dayOf(j.start) <= t && dayOf(j.end || j.start) >= t));
  const upcoming = open.filter(j => j.status !== 'hold').sort(byStart).slice(0, 5);
  const unpaid = S.invoices.filter(v => v.status === 'unpaid'), overdue = unpaid.filter(v => invState(v) === 'overdue');
  const paid30 = S.invoices.filter(v => v.status === 'paid' && (v.paidOn || v.date) >= addDays(-30));
  const quotes = S.invoices.filter(isQuote);
  const openInv = S.invoices.filter(v => v.status !== 'paid' && !isQuote(v)).sort((a, b) => (a.due || '').localeCompare(b.due || '')).slice(0, 4);
  const need = toBuy(), low = lowStock();
  const hr = new Date().getHours(), hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const first = (S.cfg.owner || '').trim().split(/\s+/)[0];

  const jobRow = j => { const p = progress(j); return `<button class="row" data-act="job" data-id="${esc(j.id)}">
    <span class="when">${esc(fmtTime(j.start) || 'Any time')}<small>${esc(shortDay(j.start))}</small></span>
    <span class="grow"><span class="t">${esc(j.title)}</span><span class="s">${esc(j.customer || 'No customer')}${(j.crew || []).length ? ' · ' + esc(j.crew.join(', ')) : ''}</span>${pipe(p.pct)}</span>
    <span class="pill ${esc(j.status)}">${p.pct}%</span></button>`; };
  const needRow = n => `<button class="row" data-act="shopping"><span class="grow"><span class="t">${esc(n.name)}</span><span class="s">${n.size ? esc(n.size) + ' · ' : ''}${esc(n.jobs.join(', '))}</span></span>
    <span class="rt num"><b class="lowdot">Buy ${n.short}</b><span class="s">have ${n.have} of ${n.qty}</span></span></button>`;
  const lowRow = i => `<button class="row" data-act="item" data-id="${esc(i.id)}"><span class="grow"><span class="t">${esc(i.name)}</span><span class="s">${i.size ? esc(i.size) + ' · ' : ''}${esc(locName(i.loc))}${i.bin ? ' · ' + esc(i.bin) : ''}</span></span>
    <span class="rt num"><b class="lowdot">${esc(i.qty)} ${esc(i.unit || '')}</b><span class="s">alert at ${esc(i.min)}</span></span></button>`;

  return `${cloudEmpty ? `<div class="banner"><span class="grow">Nothing is saved here yet. Load the sample jobs, invoices and stock to try things out, or start adding your own.</span><button class="btn sm" data-act="loadsample">Load sample data</button></div>` : ''}
  <section class="hero"><div class="hero-in">
    <div class="hero-l">
      <div class="logo"><img src="${LOGO}" alt="Rowland Plumbing"></div>
      <div><h1>${hello}${first ? ', ' + esc(first) : ''}</h1><div class="d">${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))} · ${plural(onToday.length, 'job')} on today</div></div>
      <div class="acts"><button class="btn sm" data-act="newjob">${ICON.plus}Job</button><button class="btn sm" data-act="newinv">${ICON.plus}Invoice</button><button class="btn sm" data-act="newitem">${ICON.plus}Stock item</button><button class="btn sm" data-act="customers">Customers</button></div>
    </div>
    <div class="kpis">
      <button class="kpi" data-tab="jobs"><b>${open.length}</b><span>Open jobs</span><em>${active.length} in progress${hold.length ? `, ${hold.length} on hold` : ''}</em></button>
      <button class="kpi" data-tab="invoices"><b>${usd0(sumTotals(unpaid))}</b><span>Unpaid</span><em>${plural(unpaid.length, 'invoice')}${overdue.length ? `, ${overdue.length} overdue` : ''}</em></button>
      <button class="kpi" data-act="shopping"><b>${need.length}</b><span>Materials to buy</span><em>short for open jobs</em></button>
      <button class="kpi" data-act="lowlist"><b>${low.length}</b><span>Running low</span><em>at or under alert level</em></button>
    </div>
  </div></section>
  ${S.cfg.sample ? '<p class="sample">Sample jobs, invoices and stock are loaded so you can try everything. Clear them in Settings when you’re ready for real data.</p>' : ''}
  <div class="grid2"><div>
    <section class="sec"><div class="sh"><h2>Today and upcoming</h2><button class="link" data-tab="jobs">All jobs</button></div>
      <div class="list">${upcoming.map(jobRow).join('') || '<div class="empty">No upcoming jobs. Tap Job above to schedule one.</div>'}</div></section>
    <section class="sec"><div class="sh"><h2>Materials to buy</h2>${need.length ? '<button class="link" data-act="shopping">Shopping list</button>' : ''}</div>
      <div class="list">${need.slice(0, 5).map(needRow).join('') || '<div class="empty">Nothing to buy. Stock covers every open job.</div>'}${need.length > 5 ? `<button class="row" data-act="shopping"><span class="grow s">And ${need.length - 5} more on the shopping list</span></button>` : ''}</div></section>
  </div><div>
    <section class="sec"><div class="sh"><h2>Running low</h2><button class="link" data-tab="inventory">Inventory</button></div>
      <div class="list">${low.slice(0, 5).map(lowRow).join('') || '<div class="empty">All stock is above its alert level.</div>'}${low.length > 5 ? `<button class="row" data-act="lowlist"><span class="grow s">And ${low.length - 5} more running low</span></button>` : ''}</div></section>
    <section class="sec"><div class="sh"><h2>Invoices</h2><button class="link" data-tab="invoices">All invoices</button></div>
      <div class="sum"><div><b>${usd0(sumTotals(unpaid))}</b><span>Unpaid</span></div><div><b${overdue.length ? ' class="lowdot"' : ''}>${usd0(sumTotals(overdue))}</b><span>Overdue</span></div><div><b>${usd0(sumTotals(paid30))}</b><span>Paid, 30 days</span></div></div>
      <div class="list">${openInv.map(v => invRow(v)).join('') || '<div class="empty">No open invoices.</div>'}${quotes.length ? `<button class="row" data-act="quotes"><span class="grow"><span class="t">${plural(quotes.length, 'quote')} waiting on a yes</span><span class="s">Approve one and it becomes the invoice</span></span><span class="amt num">${usd0(sumTotals(quotes))}</span></button>` : ''}</div></section>
    <section class="sec">${bizCard()}</section>
  </div></div>`;
}

function bizCard() {
  const c = S.cfg, web = /^https:\/\//.test(c.web) ? c.web : BIZ.web;
  return `<div class="card biz">
    <div class="sh" style="margin:0"><h2>${esc(c.company)}</h2><button class="btn sm p" data-act="sharebiz">${ICON.share}Share</button></div>
    <p>${esc(BIZ.tagline)}. ${esc(c.owner)}, owner. Fully licensed and insured, serving ${esc(c.area)}.</p>
    <div class="acts"><a class="btn sm" href="tel:${esc(telHref(c.phone))}">Call ${esc(c.phone)}</a><a class="btn sm" href="${esc(web)}" target="_blank" rel="noopener">${esc(webShort(web))}</a></div>
    <details class="more" data-k="services"${isOpen('services', false) ? ' open' : ''}><summary>Services we offer</summary><div class="svc">${SERVICES.map(([n, d]) => `<div><b>${esc(n)}</b><span class="hint">${esc(d)}</span></div>`).join('')}</div></details>
    <p class="verse">“${esc(BIZ.verse)}” ${esc(BIZ.verseRef)}</p>
  </div>`;
}

const JOB_FILTERS = { open: ['Open', j => j.status !== 'done'], active: ['In progress', j => j.status === 'active'], scheduled: ['Scheduled', j => j.status === 'scheduled'], hold: ['On hold', j => j.status === 'hold'], done: ['Complete', j => j.status === 'done'], all: ['All', () => true] };
function jobCard(j) {
  const p = progress(j), invs = invoicesOf(j.id), v = invs.find(x => !isQuote(x)) || invs[0], crew = j.crew || [];
  return `<button class="card job" data-act="job" data-id="${esc(j.id)}">
    <span class="jtop"><span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span>${v ? `<span class="pill ${invState(v)}">${isQuote(v) ? 'Quote' : esc(v.num ? '#' + v.num : 'Invoice')} · ${usd0(invTotals(v).total)}${isQuote(v) ? '' : ' ' + INV_STATUS[invState(v)]}</span>` : '<span class="pill">No invoice</span>'}</span>
    <span class="tt">${esc(j.title)}</span>
    <span class="m">${esc(j.customer || 'No customer')}${j.address ? ' · ' + esc(j.address) : ''}</span>
    <span class="m">${esc(jobSpan(j))}</span>
    ${pipe(p.pct)}
    <span class="pmeta"><span><b>${p.pct}%</b> done</span><span>${p.doneCount} of ${plural(p.count, 'task')}</span></span>
    <span class="jfoot"><span class="crew">${crew.map(c => `<span class="av">${esc(initials(c))}</span>`).join('')}</span><span class="m">${esc(crew.join(', ') || 'No crew assigned')}</span></span>
  </button>`;
}
function jobList() {
  const q = UI.jobQuery.trim().toLowerCase(), f = (JOB_FILTERS[UI.jobFilter] || JOB_FILTERS.open)[1];
  const rank = { active: 0, scheduled: 1, hold: 2, done: 3 };   // working jobs first, finished ones last and newest first
  const list = S.jobs.filter(f).filter(j => !q || [j.title, j.customer, j.address, j.desc, (j.crew || []).join(' ')].join(' ').toLowerCase().includes(q))
    .sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'done' ? byStart(b, a) : byStart(a, b)));
  return list.map(jobCard).join('') || `<div class="card empty">${q ? 'No jobs match that search.' : 'No jobs here yet. Tap Create job to add one.'}</div>`;
}
function vJobs() {
  if (!JOB_FILTERS[UI.jobFilter]) UI.jobFilter = 'open';
  return `<div class="head"><h1>Jobs</h1><div class="acts"><button class="btn" data-act="customers">Customers</button><button class="btn p" data-act="newjob">${ICON.plus}Create job</button></div></div>
  <div class="seg">${Object.entries(JOB_FILTERS).map(([k, [label, f]]) => `<button class="chip" data-act="jobfilter" data-k="${k}" aria-pressed="${UI.jobFilter === k}">${label} <span class="c">${S.jobs.filter(f).length}</span></button>`).join('')}</div>
  <div class="search">${ICON.search}<input id="jobq" type="search" placeholder="Search jobs, customers, addresses" value="${esc(UI.jobQuery)}" autocomplete="off" aria-label="Search jobs"></div>
  <div class="jobs" id="joblist">${jobList()}</div>`;
}

const INV_FILTERS = { all: ['All', () => true], quote: ['Quotes', v => isQuote(v)], draft: ['Draft', v => v.status === 'draft'], unpaid: ['Unpaid', v => v.status === 'unpaid'], overdue: ['Overdue', v => invState(v) === 'overdue'], paid: ['Paid', v => v.status === 'paid'] };
function invRow(v, withShare) {
  const j = jobById(v.jobId), s = invState(v);
  const main = `<span class="grow"><span class="t">${esc(j ? j.customer || j.title : 'Job removed')} <span class="pill ${s}">${INV_STATUS[s]}</span></span>
    <span class="s">${esc(invLabel(v))}${j ? ' · ' + esc(j.title) : ''}</span>
    <span class="s">${v.status === 'paid' ? 'Paid ' + esc(fmtDay(v.paidOn || v.date)) : (isQuote(v) ? 'Valid until ' : 'Due ') + esc(fmtDay(v.due))}</span></span>
    <span class="amt num">${usd(invTotals(v).total)}</span>`;
  if (!withShare) return `<button class="row" data-act="inv" data-id="${esc(v.id)}">${main}</button>`;
  return `<div class="row" style="padding:0 6px 0 0"><button class="row" style="border:0" data-act="inv" data-id="${esc(v.id)}">${main}</button><button class="ib" data-act="shareinv" data-id="${esc(v.id)}" aria-label="Share ${isQuote(v) ? 'quote' : 'invoice'} ${esc(invLabel(v))} as a PDF">${ICON.share}</button></div>`;
}
function vInvoices() {
  if (!INV_FILTERS[UI.invFilter]) UI.invFilter = 'all';
  const list = S.invoices.filter(INV_FILTERS[UI.invFilter][1]).sort((a, b) => (b.date || '').localeCompare(a.date || '') || num(b.ts) - num(a.ts));
  const unpaid = S.invoices.filter(INV_FILTERS.unpaid[1]), overdue = S.invoices.filter(INV_FILTERS.overdue[1]), draft = S.invoices.filter(INV_FILTERS.draft[1]);
  return `<div class="head"><h1>Invoices</h1><div class="acts"><button class="btn" data-act="newquote">${ICON.plus}Quote</button><button class="btn p" data-act="newinv">${ICON.plus}Create invoice</button></div></div>
  <div class="sum"><div><b>${usd0(sumTotals(unpaid))}</b><span>${unpaid.length} unpaid</span></div><div><b${overdue.length ? ' class="lowdot"' : ''}>${usd0(sumTotals(overdue))}</b><span>${overdue.length} overdue</span></div><div><b>${usd0(sumTotals(draft))}</b><span>${plural(draft.length, 'draft')}</span></div></div>
  <div class="seg">${Object.entries(INV_FILTERS).map(([k, [label, f]]) => `<button class="chip" data-act="invfilter" data-k="${k}" aria-pressed="${UI.invFilter === k}">${label} <span class="c">${S.invoices.filter(f).length}</span></button>`).join('')}</div>
  <div class="list">${list.map(v => invRow(v, true)).join('') || `<div class="empty">${S.invoices.length ? 'No invoices with this status.' : 'No invoices yet. Create one from a job.'}</div>`}</div>
  <p class="hint" style="margin-top:12px">Send a quote as a PDF the customer can sign. Approve it and it becomes the invoice. Share any invoice as a one-page PDF summary to copy into your invoicing app.</p>`;
}

function itemRow(i) {
  const where = UI.loc === 'all' ? locName(i.loc) + (i.bin ? ', ' + i.bin : '') : (i.bin || 'No bin set');
  return `<div class="irow"><button class="nmb" data-act="item" data-id="${esc(i.id)}"><span class="t">${esc(i.name)}</span>
    <span class="s">${i.size ? esc(i.size) + ' · ' : ''}${esc(where)}${num(i.len) ? ` · ${esc(i.len)} ft each` : ''}${isLow(i) ? ' · <span class="lowdot">Low</span>' : ''}</span></button>
    <div class="step"><button data-act="qty" data-id="${esc(i.id)}" data-d="-1" aria-label="Remove one">−</button><span>${esc(i.qty)}<small>${esc(i.unit || 'ea')}</small></span><button data-act="qty" data-id="${esc(i.id)}" data-d="1" aria-label="Add one">+</button></div></div>`;
}
function visibleItems() {
  const q = UI.itemQuery.trim().toLowerCase();
  return S.items.filter(i => (UI.loc === 'all' || i.loc === UI.loc) && (!q || [i.name, i.size, i.bin, i.cat, i.sub].join(' ').toLowerCase().includes(q)));
}
function itemGroups() {
  if (!S.locs.length) return '<div class="card empty">Create an inventory first, like Main Truck or Home Garage.</div>';
  const items = visibleItems(), groups = {};
  items.forEach(i => { (groups[i.cat || 'Other'] = groups[i.cat || 'Other'] || []).push(i); });
  const order = [...CATALOG.map(c => c[1]), ...Object.keys(groups).filter(g => !CATALOG.some(c => c[1] === g))];
  const searching = !!UI.itemQuery.trim();
  return order.filter(c => groups[c]).map(c => `<details class="grp" data-k="cat:${esc(c)}"${searching || isOpen('cat:' + c, true) ? ' open' : ''}><summary>${esc(c)}<span>${plural(groups[c].length, 'item')}</span></summary>
    <div class="list">${groups[c].sort((a, b) => a.name.localeCompare(b.name) || String(a.size).localeCompare(String(b.size), 'en', { numeric: true })).map(itemRow).join('')}</div></details>`).join('')
    || `<div class="card empty">${searching ? 'No items match that search.' : 'Nothing stocked here yet. Tap Add item.'}</div>`;
}
function locSummary() {
  const L = locById(UI.loc), items = visibleItems();
  const value = items.reduce((a, i) => a + num(i.qty) * num(i.cost), 0), low = items.filter(isLow).length;
  return `<span class="ic">${ICON[L ? L.type : 'storage'] || ICON.storage}</span>
    <div class="tx"><h3>${L ? esc(L.name) : 'All inventory'}</h3><div class="hint">${L ? (L.note ? esc(L.note) + ' · ' : '') : plural(S.locs.length, 'location') + ' · '}${plural(items.length, 'item')} · about ${usd0(value)}${low ? ` · <span class="lowdot">${low} low</span>` : ''}</div></div>
    <div class="acts">${low ? `<button class="btn sm" data-act="restocklist" data-id="${esc(L ? L.id : 'all')}">Restock list</button>` : ''}${L ? `<button class="btn sm" data-act="editloc" data-id="${esc(L.id)}">Edit</button>` : ''}<button class="btn sm cu" data-act="newitem">${ICON.plus}Add item</button></div>`;
}
function vInventory() {
  if (UI.loc !== 'all' && !locById(UI.loc)) UI.loc = 'all';
  const count = id => S.items.filter(i => i.loc === id).length;
  return `<div class="head"><h1>Inventory</h1><div class="acts"><button class="btn" data-act="pricebook">Price book</button><button class="btn p" data-act="newloc">${ICON.plus}Create inventory</button></div></div>
  <div class="seg"><button class="chip" data-act="locfilter" data-k="all" aria-pressed="${UI.loc === 'all'}">All inventory <span class="c">${S.items.length}</span></button>${sortedLocs().map(l => `<button class="chip" data-act="locfilter" data-k="${esc(l.id)}" aria-pressed="${UI.loc === l.id}">${esc(l.name)} <span class="c">${count(l.id)}</span></button>`).join('')}</div>
  <div class="card loc" id="locsum">${locSummary()}</div>
  <div class="search">${ICON.search}<input id="itemq" type="search" placeholder="Search items, sizes, bins" value="${esc(UI.itemQuery)}" autocomplete="off" aria-label="Search inventory"></div>
  <div id="itemlist">${itemGroups()}</div>`;
}

/* ================= sheets ================= */
const STACK = [];
function openSheet(renderFn, opts = {}) {
  const el = $('#sheet');
  if (STACK.length) STACK[STACK.length - 1].y = el.scrollTop;
  STACK.push({ render: renderFn, live: !!opts.live, form: !!opts.form, tag: opts.tag || '' });
  el.innerHTML = renderFn(); el.scrollTop = 0;
  $('#scrim').classList.add('open'); document.body.classList.add('locked');
  el.focus({ preventScroll: true });
}
/* Repaint a live sheet after data changes, keeping what the person is typing. */
function refreshSheet() {
  const top = STACK[STACK.length - 1];
  if (!top || !top.live) return;
  const el = $('#sheet'), y = el.scrollTop, focus = keepFocus(el), kept = {};
  $$('[data-keep]', el).forEach(i => { kept[i.id] = i.value; });
  el.innerHTML = top.render();
  Object.entries(kept).forEach(([id, v]) => { const i = document.getElementById(id); if (i) i.value = v; });
  el.scrollTop = y; restoreFocus(focus);
}
function back() {
  STACK.pop();
  const top = STACK[STACK.length - 1];
  if (!top) return closeSheet();
  const el = $('#sheet'); el.innerHTML = top.render(); el.scrollTop = top.y || 0;
}
function closeSheet() {
  STACK.length = 0;
  $('#scrim').classList.remove('open'); document.body.classList.remove('locked');
  render();
}
const sheetHead = title => `<div class="shd">${STACK.length > 1 ? `<button class="ib" data-act="back" aria-label="Back">${ICON.back}</button>` : ''}<h2>${title}</h2><button class="ib" data-act="close" aria-label="Close">${ICON.close}</button></div>`;
const gone = what => sheetHead(what) + `<div class="sb"><p class="empty">This ${what.toLowerCase()} was deleted.</p></div>`;
const options = (pairs, selected) => pairs.map(([v, label]) => `<option value="${esc(v)}"${String(v) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`).join('');
const locOptions = selected => options(sortedLocs().map(l => [l.id, l.name]), selected);
/* Destructive buttons ask for a second tap instead of a browser confirm. */
function sure(el, label) {
  if (el.dataset.sure) return true;
  el.dataset.sure = '1'; const was = el.innerHTML; el.textContent = label;
  setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.innerHTML = was; } }, 4000);
  return false;
}

/* ================= material picker ================= */
/* Search the price book or drill down: category, type, item, size. Used on jobs, invoices and inventory. */
const PK = {}, PKCB = {};
function pkInit(id, opts = {}) { PK[id] = { c: '', s: '', i: '', z: '', q: 1, custom: '', unit: 'ea', query: '', inline: false, onPick: null, ...opts }; }
const pkItem = p => p.i !== '' && p.i !== 'x' ? FLAT[p.i] : null;
function pkResults(id) {
  const words = PK[id].query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.join('').length < 2) return '';
  const hits = FLAT.filter(it => words.every(w => it.hay.includes(w))).slice(0, 8);
  return `<div class="res">${hits.map(it => `<button type="button" data-act="pkpick" data-pid="${esc(id)}" data-i="${it.fi}">${esc(it.n)}<small>${esc(it.cat)} › ${esc(it.sub)}</small></button>`).join('') || '<div class="empty">No match. Pick a category and type below, then choose “Other”.</div>'}</div>`;
}
function pkHTML(id) {
  const p = PK[id], e = esc(id), cat = CATALOG[p.c], type = cat && cat[2][p.s], it = pkItem(p);
  const items = type ? type[1].map(s => catalogItem(s.split('|')[0])) : [];
  const stock = it ? onHand(it.n, p.z) : null;
  return `<div class="pk" id="pk-${e}">
    <div class="search">${ICON.search}<input id="${e}-query" data-pkq="${e}" type="search" placeholder="Search the price book, like 3/4 elbow" value="${esc(p.query)}" autocomplete="off" aria-label="Search the price book"></div>
    <div id="pkr-${e}">${pkResults(id)}</div>
    <div class="two">
      <div class="f"><label for="${e}-c">Category</label><select id="${e}-c" data-pk="${e}" data-k="c"><option value="">Choose…</option>${options(CATALOG.map((c, i) => [i, c[1]]), p.c)}</select></div>
      <div class="f"><label for="${e}-s">Type</label><select id="${e}-s" data-pk="${e}" data-k="s"${cat ? '' : ' disabled'}><option value="">Choose…</option>${cat ? options(cat[2].map((s, i) => [i, s[0]]), p.s) : ''}</select></div>
    </div>
    <div class="f"><label for="${e}-i">Item</label><select id="${e}-i" data-pk="${e}" data-k="i"${type ? '' : ' disabled'}><option value="">Choose…</option>${options(items.map(x => [x.fi, x.n]), p.i)}${type ? `<option value="x"${p.i === 'x' ? ' selected' : ''}>Other, type it in…</option>` : ''}</select></div>
    ${p.i === 'x' ? `<div class="f"><label for="${e}-custom">Item name</label><input id="${e}-custom" data-pkv="${e}" data-k="custom" value="${esc(p.custom)}" placeholder="What is it?"></div>
    <div class="three"><div class="f"><label for="${e}-z">Size</label><input id="${e}-z" data-pkv="${e}" data-k="z" value="${esc(p.z)}" placeholder="3/4"></div><div class="f"><label for="${e}-unit">Unit</label><select id="${e}-unit" data-pkv="${e}" data-k="unit">${options(UNITS.map(u => [u, u]), p.unit)}</select></div><div class="f"><label for="${e}-q">Quantity</label><input id="${e}-q" data-pkv="${e}" data-k="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.q)}"></div></div>` : ''}
    ${it ? `<div class="three"><div class="f span2"><label for="${e}-z">Size</label><select id="${e}-z" data-pk="${e}" data-k="z">${options(it.sizes.map(s => [s.z, `${s.z || 'One size'} · about ${usd(s.p)}`]), p.z)}</select></div><div class="f"><label for="${e}-q">Quantity (${esc(it.u)})</label><input id="${e}-q" data-pkv="${e}" data-k="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.q)}"></div></div>
    <p class="hint">${stock.qty ? `On hand now: ${stock.qty} ${esc(it.u)} (${stock.rows.map(r => `${esc(locName(r.loc))} ${r.qty}`).join(', ')})` : 'None on hand in any inventory.'}</p>` : ''}
    ${p.inline ? '' : `<div class="acts"><button type="button" class="btn cu" data-act="pkadd" data-pid="${e}"${it || p.i === 'x' ? '' : ' disabled'}>${ICON.plus}Add material</button></div>`}
  </div>`;
}
function pkPaint(id) { const el = document.getElementById('pk-' + id); if (el) el.outerHTML = pkHTML(id); }
function pkValue(id) {
  const p = PK[id], cat = CATALOG[p.c];
  if (p.i === 'x') {
    if (!p.custom.trim()) return null;
    return { name: p.custom.trim(), size: String(p.z || '').trim(), unit: p.unit, qty: num(p.q), price: 0, cat: cat ? cat[1] : 'Other', sub: cat && cat[2][p.s] ? cat[2][p.s][0] : '' };
  }
  const it = pkItem(p); if (!it) return null;
  const size = it.sizes.some(s => s.z === p.z) ? p.z : it.sizes[0].z;
  return { name: it.n, size, unit: it.u, qty: num(p.q), price: priceOf(it.n, size), cat: it.cat, sub: it.sub };
}
function pkChange(el) {
  const id = el.dataset.pk, k = el.dataset.k, p = PK[id], v = el.value;
  if (!p) return;
  if (k === 'c') Object.assign(p, { c: v === '' ? '' : +v, s: '', i: '', z: '' });
  else if (k === 's') Object.assign(p, { s: v === '' ? '' : +v, i: '', z: '' });
  else if (k === 'i') { p.i = v === '' || v === 'x' ? v : +v; p.z = pkItem(p) ? pkItem(p).sizes[0].z : ''; }
  else if (k === 'z') p.z = v;
  pkPaint(id);
  const again = document.getElementById(el.id); if (again) again.focus({ preventScroll: true });
  if ((k === 'i' || k === 'z') && p.onPick) p.onPick();
}

/* ================= job: detail and form ================= */
function matRow(j, m) {
  const h = onHand(m.name, m.size), short = round(num(m.qty) - h.qty);
  const have = h.qty ? `have ${h.qty} (${h.rows.map(r => esc(locName(r.loc))).join(', ')})` : 'none in stock';
  const state = m.used ? `<span class="pill paid">Used</span><button class="link" data-act="undouse" data-id="${esc(j.id)}" data-m="${esc(m.id)}">Undo</button>`
    : short <= 0 ? '<span class="pill paid">In stock</span>'
    : `<button class="btn sm cu" data-act="buymat" data-id="${esc(j.id)}" data-m="${esc(m.id)}">Bought ${short}</button>`;
  return `<div class="mline"><div class="tx"><div class="t">${esc(m.name)}</div><div class="s">${m.size ? esc(m.size) + ' · ' : ''}Need ${esc(m.qty)} ${esc(m.unit || '')}${m.used ? '' : ' · ' + have}</div></div>
    <div class="mact">${state}<button class="x" data-act="delmat" data-id="${esc(j.id)}" data-m="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">×</button></div></div>`;
}
function jobSheet(id) {
  const j = jobById(id); if (!j) return gone('Job');
  const p = progress(j), invs = invoicesOf(id), tel = telHref(j.phone), pid = 'jm_' + id, mats = j.mats || [], cid = custIdOf(j), billed = invs.some(v => !isQuote(v));
  const ready = mats.filter(m => !m.used && onHand(m.name, m.size).qty >= num(m.qty)).length;
  const shortCount = mats.filter(m => !m.used).length - ready;
  return sheetHead(esc(j.title)) + `<div class="sb">
    <div class="acts"><select id="jobstatus" data-change="jobstatus" data-id="${esc(id)}" style="width:auto;flex:1 1 150px" aria-label="Job status">${options(Object.entries(JOB_STATUS), j.status)}</select><button class="btn" data-act="editjob" data-id="${esc(id)}">Edit job</button></div>
    <div class="box">
      <div>${cid ? `<button class="link" style="padding:0;font-size:17px;font-weight:700" data-act="cust" data-id="${esc(cid)}">${esc(j.customer)} ›</button>` : '<b style="font-size:17px">No customer yet</b>'}<div class="hint">${esc([j.phone, j.address].filter(Boolean).join(' · '))}</div></div>
      ${tel || j.address ? `<div class="acts">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a><a class="btn sm" href="sms:${esc(tel)}">Text</a>` : ''}${j.address ? `<a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(j.address)}" target="_blank" rel="noopener">Directions</a>` : ''}</div>` : ''}
      <div><b>${esc(jobSpan(j))}</b><div class="hint">${j.status === 'done' && j.doneOn ? `Completed ${esc(fmtDay(j.doneOn))} · ` : ''}Stock comes from ${esc(locName(j.loc))}</div></div>
      <div class="acts">${(j.crew || []).map(c => `<span class="pill cu">${esc(c)}</span>`).join('') || '<span class="hint">No crew assigned</span>'}</div>
      ${j.desc ? `<p>${esc(j.desc)}</p>` : ''}
    </div>
    <div class="box">
      <h3>Progress <span class="big num">${p.pct}%</span></h3>
      ${pipe(p.pct, true)}
      <p class="hint">${p.doneCount} of ${plural(p.count, 'task')} done, ${p.doneHrs} of ${p.hrs} estimated hours. Each task counts by its hours, so one hard task moves the bar more than several quick ones.</p>
      <div>${(j.tasks || []).map(t => `<div class="task${t.done ? ' dn' : ''}"><label><input type="checkbox" data-change="tasktoggle" data-id="${esc(id)}" data-t="${esc(t.id)}"${t.done ? ' checked' : ''}><span class="tn">${esc(t.name)}</span></label><span class="diff ${esc(t.diff)}">${(DIFF[t.diff] || DIFF.m).label}</span><span class="hint num">${esc(taskWeight(t))} h</span><button class="x" data-act="deltask" data-id="${esc(id)}" data-t="${esc(t.id)}" aria-label="Delete task ${esc(t.name)}">×</button></div>`).join('') || '<p class="hint">No tasks yet. Add your own below or start from a template.</p>'}</div>
      <div class="f"><label for="taskname">Add a task</label><input id="taskname" data-keep placeholder="Like: connect upstairs fixtures" autocomplete="off"></div>
      <div class="three"><div class="f"><label for="taskdiff">Difficulty</label><select id="taskdiff" data-keep>${options(Object.entries(DIFF).map(([k, d]) => [k, d.label]), 'm')}</select></div><div class="f"><label for="taskhrs">Est. hours</label><input id="taskhrs" data-keep type="number" inputmode="decimal" step="0.25" min="0" placeholder="Auto"></div><button class="btn p" data-act="addtask" data-id="${esc(id)}">Add task</button></div>
      <div class="f"><label for="jobtpl">Add a service template</label><select id="jobtpl" data-change="jobtemplate" data-id="${esc(id)}"><option value="">Choose a template to add its tasks and materials…</option>${options(Object.keys(TEMPLATES).map(k => [k, k]), '')}</select></div>
    </div>
    <div class="box">
      <h3>Materials <span class="hint">${mats.length ? `${ready} ready, ${shortCount} to buy` : ''}</span></h3>
      <div>${mats.map(m => matRow(j, m)).join('') || '<p class="hint">No materials yet. Add them here, from a template, or from this job’s invoice.</p>'}</div>
      ${ready ? `<div class="acts"><button class="btn p" data-act="usemats" data-id="${esc(id)}">Mark ${ready} used</button></div><p class="hint">Takes them out of inventory, ${esc(locName(j.loc))} first. Setting the job to Complete does this for you.</p>` : ''}
      <details class="more" data-k="addmat:${esc(id)}"${isOpen('addmat:' + id, false) ? ' open' : ''}><summary>Add material</summary><div>${pkHTML(pid)}</div></details>
    </div>
    ${photosBox(j)}
    <div class="box">
      <h3>Quote and invoice</h3>
      ${invs.length ? `<div class="list">${invs.map(v => invRow(v)).join('')}</div>` : '<p class="hint">Nothing yet. Send a quote first, or go straight to the invoice.</p>'}
      <div class="acts"><button class="btn" data-act="newquote" data-job="${esc(id)}">${ICON.plus}Create quote</button><button class="btn${billed ? '' : ' cu'}" data-act="newinv" data-job="${esc(id)}">${ICON.plus}${billed ? 'Add another invoice' : 'Create invoice'}</button></div>
    </div>
    ${costsBox(j)}
    <div class="acts end"><button class="btn d" data-act="deljob" data-id="${esc(id)}">Delete job</button></div>
  </div>`;
}
function openJob(id) {
  const pid = 'jm_' + id;
  pkInit(pid);
  PKCB[pid] = val => { const j = jobById(id); if (!j) return; addJobMat(j, val); put('jobs', j); toast(`Added ${val.name}.`); refreshSheet(); };
  openSheet(() => jobSheet(id), { live: true });
  loadPhotos(id);
}
function addJobMat(j, it) {
  j.mats = j.mats || [];
  const k = keyOf(it.name, it.size), m = j.mats.find(x => !x.used && keyOf(x.name, x.size) === k);
  if (m) m.qty = round(num(m.qty) + num(it.qty));
  else j.mats.push({ id: uid(), name: it.name, size: it.size || '', qty: num(it.qty), unit: it.unit || 'ea', used: false });
}
const newTasks = tpl => tpl.tasks.map(([name, diff, hrs]) => ({ id: uid(), name, diff, hrs, done: false }));
function applyTemplate(j, name) {
  const tpl = TEMPLATES[name]; if (!tpl) return;
  j.tasks = (j.tasks || []).concat(newTasks(tpl));
  tpl.mats.forEach(([n, size, qty]) => addJobMat(j, { name: n, size, qty, unit: (catalogItem(n) || {}).u }));
}
function jobForm(id, custId) {
  const ex = id && jobById(id), pre = (!ex && custId && custById(custId)) || null;
  const j = ex || { id: uid(), ts: Date.now(), title: '', customer: pre ? pre.name : '', phone: pre ? pre.phone : '', address: pre ? pre.address : '', desc: '', status: 'scheduled', start: at(1, 8), end: at(1, 12), crew: [], loc: (sortedLocs()[0] || {}).id || '', tasks: [], mats: [] };
  openSheet(() => sheetHead(ex ? 'Edit job' : 'Create job') + `<form class="sb" id="jobform" data-id="${esc(j.id)}" data-new="${ex ? '' : '1'}">
    ${ex ? '' : `<div class="f"><label for="jt">Start from a service template</label><select id="jt" data-change="formtemplate"><option value="">None, I’ll add tasks myself</option>${options(Object.keys(TEMPLATES).map(k => [k, k]), '')}</select><span class="hint">Fills in the usual tasks and materials for that service.</span></div>`}
    <div class="f"><label for="jtitle">Job title <b>*</b></label><input id="jtitle" required maxlength="80" value="${esc(j.title)}" placeholder="Water heater swap"></div>
    <div class="f"><label for="jcid">Customer</label><select id="jcid" data-change="jobcust"><option value="">New customer, type the details below</option>${options(allCustomers().map(c => [c.id, c.name]), ex ? custIdOf(ex) : pre ? pre.id : '')}</select></div>
    <div class="two stack"><div class="f"><label for="jcust">Customer name</label><input id="jcust" value="${esc(j.customer)}" autocomplete="off"></div><div class="f"><label for="jphone">Phone</label><input id="jphone" type="tel" value="${esc(j.phone)}" autocomplete="off"></div></div>
    <div class="f"><label for="jaddr">Address</label><input id="jaddr" value="${esc(j.address)}" placeholder="Street, city, state, ZIP" autocomplete="off"></div>
    <div class="f"><label for="jdesc">Job description</label><textarea id="jdesc" placeholder="What’s wrong and what are we doing about it?">${esc(j.desc)}</textarea></div>
    <div class="two"><div class="f"><label for="jstat">Status</label><select id="jstat">${options(Object.entries(JOB_STATUS), j.status)}</select></div><div class="f"><label for="jloc">Pull materials from</label><select id="jloc">${locOptions(j.loc) || '<option value="">No inventory yet</option>'}</select></div></div>
    <div class="two stack"><div class="f"><label for="jstart">Start</label><input id="jstart" type="datetime-local" value="${esc(j.start)}"></div><div class="f"><label for="jend">End</label><input id="jend" type="datetime-local" value="${esc(j.end)}"></div></div>
    <div class="f"><span class="lab">Who’s working it</span><div class="acts">${(S.cfg.crew || []).concat((j.crew || []).filter(c => !(S.cfg.crew || []).includes(c))).map(c => `<button type="button" class="chip" data-act="toggle" data-crew="${esc(c)}" aria-pressed="${(j.crew || []).includes(c)}">${esc(c)}</button>`).join('') || '<span class="hint">Add your crew in Settings.</span>'}</div></div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${ex ? 'Save changes' : 'Create job'}</button></div>
  </form>`, { form: true });
}

/* ================= invoice: detail, form, sharing ================= */
function lineRow(v, j, l) {
  const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size));
  const h = onHand(l.name, l.size), short = round(num(l.qty) - h.qty);
  const state = isQuote(v) ? '' : m && m.used ? '<span class="pill paid">Used on job</span>' : short <= 0 ? '<span class="pill paid">In stock</span>'
    : `<button class="btn sm cu" data-act="buyline" data-id="${esc(v.id)}" data-l="${esc(l.id)}">Bought ${short}</button>`;
  return `<div class="mline"><div class="tx"><div class="t">${esc(l.name)}</div><div class="s">${l.size ? esc(l.size) + ' · ' : ''}${esc(l.qty)} ${esc(l.unit || '')} at ${usd(l.price)} = <b class="num">${usd(num(l.qty) * num(l.price))}</b>${m && m.used ? '' : ` · have ${h.qty}`}</div></div><div class="mact">${state}</div></div>`;
}
function invSheet(id) {
  const v = invById(id); if (!v) return gone('Invoice');
  const j = jobById(v.jobId), t = invTotals(v), s = invState(v), lines = v.lines || [], q = isQuote(v);
  const anyShort = !q && lines.some(l => { const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); return !(m && m.used) && onHand(l.name, l.size).qty < num(l.qty); });
  return sheetHead(`${q ? 'Quote' : 'Invoice'} ${esc(v.num ? '#' + v.num : '(no number yet)')}`) + `<div class="sb">
    <div class="acts"><span class="pill big ${s}">${INV_STATUS[s]}</span><span class="grow"></span><button class="btn p" data-act="shareinv" data-id="${esc(id)}">${ICON.share}Share PDF</button><button class="btn" data-act="editinv" data-id="${esc(id)}">Edit</button></div>
    ${q ? `<div class="banner q"><span class="grow">When the customer says yes, approve it. The quote becomes a draft invoice and its materials go on the job and the shopping list.</span><button class="btn sm p" data-act="approvequote" data-id="${esc(id)}">Approve quote</button></div>` : ''}
    <div class="box">
      <div class="two"><div><div class="lab">${q ? 'Prepared for' : 'Bill to'}</div><b>${esc(j ? j.customer || 'No customer' : 'Job removed')}</b><div class="hint">${esc(j ? j.address : '')}</div></div>
      <div><div class="lab">Job</div>${j ? `<button class="link" style="padding:0" data-act="job" data-id="${esc(j.id)}">${esc(j.title)}</button>` : '<span class="hint">Removed</span>'}<div class="hint">Dated ${esc(fmtDay(v.date))}, ${q ? 'valid until' : 'due'} ${esc(fmtDay(v.due))}</div></div></div>
      <div class="tot"><div><span>Labor, ${esc(v.hours || 0)} h at ${usd(v.rate)}</span><span class="num">${usd(t.labor)}</span></div><div><span>Materials, ${plural(lines.length, 'line')}</span><span class="num">${usd(t.mats)}</span></div><div><span>Tax on materials, ${esc(S.cfg.tax)}%</span><span class="num">${usd(t.tax)}</span></div><div class="g"><span>Total</span><span class="num">${usd(t.total)}</span></div></div>
      ${q ? '' : `<div class="acts">${v.status === 'draft' ? `<button class="btn sm" data-act="invstatus" data-id="${esc(id)}" data-s="unpaid">Mark sent</button>` : ''}${v.status !== 'paid' ? `<button class="btn sm" data-act="invstatus" data-id="${esc(id)}" data-s="paid">Mark paid</button>` : `<span class="hint">Paid ${esc(fmtDay(v.paidOn || v.date))}</span><button class="link" data-act="invstatus" data-id="${esc(id)}" data-s="unpaid">Undo</button>`}</div>`}
      ${v.approvedOn ? `<p class="hint">From a quote approved ${esc(fmtDay(v.approvedOn))}.</p>` : ''}
      ${v.notes ? `<p class="hint">${esc(v.notes)}</p>` : ''}
    </div>
    <div class="box">
      <h3>${q ? 'Materials quoted' : 'Materials and shopping'}</h3>
      <p class="hint">${q ? 'These go on the job and the shopping list once the quote is approved.' : 'Shop from this list. Tap Bought as you pick items up and they go straight into inventory, ready for the job to use.'}</p>
      <div>${lines.map(l => lineRow(v, j, l)).join('') || `<p class="hint">No materials on this ${q ? 'quote' : 'invoice'}.</p>`}</div>
      ${anyShort ? `<div class="two" style="align-items:end"><div class="f"><label for="buyloc">Put purchases in</label><select id="buyloc" data-keep>${locOptions(j ? j.loc : '')}</select></div><button class="btn cu" data-act="buyall" data-id="${esc(id)}">Bought everything</button></div>` : ''}
    </div>
    <div class="acts end"><button class="btn d" data-act="delinv" data-id="${esc(id)}">${q ? 'Delete quote' : 'Delete invoice'}</button></div>
  </div>`;
}
const openInv = id => openSheet(() => invSheet(id), { live: true });

let DRAFT = null;
function invForm(id, jobId, kind) {
  if (!S.jobs.length) { toast('Create a job first. Every quote and invoice belongs to a job.'); return; }
  const ex = id && invById(id), q = ex ? isQuote(ex) : kind === 'quote';
  DRAFT = ex ? clone(ex) : { id: uid(), ts: Date.now(), num: '', jobId: jobId || '', date: today(), due: addDays(q ? Math.max(1, num(S.cfg.quoteDays)) || 30 : 14), status: q ? 'quote' : 'draft', hours: '', rate: S.cfg.rate, notes: '', lines: [] };
  pkInit('inv');
  PKCB.inv = val => {
    const k = keyOf(val.name, val.size), l = DRAFT.lines.find(x => keyOf(x.name, x.size) === k);
    if (l) l.qty = round(num(l.qty) + val.qty); else DRAFT.lines.push({ id: uid(), name: val.name, size: val.size, qty: val.qty, unit: val.unit, price: val.price });
    paintLines(); toast(`Added ${val.name}.`);
  };
  const jobs = [...S.jobs].sort((a, b) => (a.status === 'done') - (b.status === 'done') || byStart(a, b));
  openSheet(() => sheetHead((ex ? 'Edit ' : 'Create ') + (q ? 'quote' : 'invoice')) + `<form class="sb" id="invform" data-new="${ex ? '' : '1'}">
    <div class="f"><label for="vjob">Job <b>*</b></label><select id="vjob" required data-change="invjob"><option value="">Choose a job…</option>${options(jobs.map(j => [j.id, `${j.title}${j.customer ? ' · ' + j.customer : ''}`]), DRAFT.jobId)}</select></div>
    ${q ? `<div class="f"><label for="vnum">Quote #</label><input id="vnum" value="${esc(DRAFT.num)}" placeholder="Optional" autocomplete="off"><input type="hidden" id="vstat" value="quote"></div>`
      : `<div class="two"><div class="f"><label for="vnum">Invoice #</label><input id="vnum" value="${esc(DRAFT.num)}" placeholder="Leave blank for now" autocomplete="off"></div><div class="f"><label for="vstat">Status</label><select id="vstat">${options([['draft', 'Draft'], ['unpaid', 'Unpaid'], ['paid', 'Paid']], DRAFT.status)}</select></div></div>`}
    <div class="two"><div class="f"><label for="vdate">${q ? 'Quote date' : 'Invoice date'}</label><input id="vdate" type="date" value="${esc(DRAFT.date)}"></div><div class="f"><label for="vdue">${q ? 'Valid until' : 'Due date'}</label><input id="vdue" type="date" value="${esc(DRAFT.due)}"></div></div>
    ${q ? '' : `<div class="acts"><span class="lab">Terms</span>${[['On receipt', 0], ['Net 15', 15], ['Net 30', 30]].map(([l, n]) => `<button type="button" class="chip" data-act="terms" data-n="${n}">${l}</button>`).join('')}</div>`}
    <div class="box"><h3>Labor</h3>
      <div class="two"><div class="f"><label for="vhours">Hours to complete</label><input id="vhours" type="number" inputmode="decimal" min="0" step="0.25" value="${esc(DRAFT.hours)}" placeholder="6"></div><div class="f"><label for="vrate">Rate, $ per hour</label><input id="vrate" type="number" inputmode="decimal" min="0" step="1" value="${esc(DRAFT.rate)}"></div></div>
      <p class="hint" id="vjobhint"></p></div>
    <div class="box"><h3>Materials needed <button type="button" class="btn sm" data-act="copymats">Copy from job</button></h3>
      <div id="vlines"></div>
      <details class="more" data-k="invadd"${isOpen('invadd', true) ? ' open' : ''}><summary>Add from the price book</summary><div>${pkHTML('inv')}</div></details></div>
    <div class="f"><label for="vnotes">Notes</label><textarea id="vnotes" placeholder="${q ? 'Anything the customer should know. This prints on the quote.' : 'Anything to remember when you build the real invoice'}">${esc(DRAFT.notes)}</textarea></div>
    <div class="box"><div class="tot" id="vtotals"></div><p class="hint">Material prices are rough estimates from the price book. Change any of them on its line.</p></div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${q ? 'Save quote' : 'Save invoice'}</button></div>
  </form>`, { form: true });
  if (!ex && DRAFT.jobId) copyFromJob(true); else { paintLines(); paintJobHint(); }
}
function readDraft() {
  if (!$('#invform')) return;
  Object.assign(DRAFT, { num: $('#vnum').value.trim(), status: $('#vstat').value, jobId: $('#vjob').value, date: $('#vdate').value, due: $('#vdue').value, hours: num($('#vhours').value), rate: num($('#vrate').value), notes: $('#vnotes').value.trim() });
}
function paintLines() {
  const el = $('#vlines'); if (!el) return;
  el.innerHTML = DRAFT.lines.map(l => `<div class="ln"><div><b>${esc(l.name)}</b><div class="hint">${l.size ? esc(l.size) + ' · ' : ''}per ${esc(l.unit || 'ea')}</div></div><b class="num" data-linetotal>${usd(num(l.qty) * num(l.price))}</b>
    <div class="ctl"><label>Qty <input type="number" inputmode="decimal" min="0" step="any" value="${esc(l.qty)}" data-line="${esc(l.id)}" data-k="qty" aria-label="Quantity of ${esc(l.name)}"></label><label>$ each <input type="number" inputmode="decimal" min="0" step="0.01" value="${esc(l.price)}" data-line="${esc(l.id)}" data-k="price" aria-label="Price each for ${esc(l.name)}"></label><button type="button" class="x" data-act="delline" data-l="${esc(l.id)}" aria-label="Remove ${esc(l.name)}">×</button></div></div>`).join('')
    || '<p class="hint">No materials yet. Copy them from the job or add from the price book.</p>';
  paintTotals();
}
function paintTotals() {
  const el = $('#vtotals'); if (!el) return;
  readDraft(); const t = invTotals(DRAFT);
  el.innerHTML = `<div><span>Labor</span><span class="num">${usd(t.labor)}</span></div><div><span>Materials</span><span class="num">${usd(t.mats)}</span></div><div><span>Tax on materials, ${esc(S.cfg.tax)}%</span><span class="num">${usd(t.tax)}</span></div><div class="g"><span>Total</span><span class="num">${usd(t.total)}</span></div>`;
}
function paintJobHint() {
  const el = $('#vjobhint'); if (!el) return;
  const j = jobById($('#vjob').value), p = j && progress(j);
  el.textContent = p && p.hrs ? `This job’s tasks add up to about ${p.hrs} hours.` : '';
}
function copyFromJob(quiet) {
  readDraft();
  const j = jobById(DRAFT.jobId);
  if (!j) { toast('Choose a job first.'); return; }
  let added = 0;
  (j.mats || []).forEach(m => {
    if (DRAFT.lines.some(l => keyOf(l.name, l.size) === keyOf(m.name, m.size))) return;
    DRAFT.lines.push({ id: uid(), name: m.name, size: m.size || '', qty: num(m.qty), unit: m.unit || 'ea', price: priceOf(m.name, m.size) }); added++;
  });
  const p = progress(j);
  if (!num(DRAFT.hours) && p.hrs) { DRAFT.hours = p.hrs; $('#vhours').value = p.hrs; }
  paintLines(); paintJobHint();
  if (added) toast(`Pulled ${plural(added, 'material')} from the job.`); else if (!quiet) toast('No new materials on that job.');
}

/* The printed-looking sheet shown before export. A quote is written for the customer; an invoice summary is for re-keying. */
function invoicePaper(v) {
  const j = jobById(v.jobId) || {}, t = invTotals(v), c = S.cfg, q = isQuote(v), terms = (c.quoteTerms || '').trim();
  return `<div class="paper">
    <div class="ph"><div><img src="${LOGO}" alt="Rowland Plumbing"><div>${esc(c.phone)} · ${esc(webShort(c.web))}</div></div>
      <div class="r"><div class="big">${q ? 'Quote' : 'Invoice summary'}</div><div>${q ? esc(v.num ? '#' + v.num : '') : `${esc(invLabel(v))} · ${INV_STATUS[invState(v)]}`}</div><div>Dated ${esc(fmtDay(v.date))}</div><div>${q ? 'Valid until' : 'Due'} ${esc(fmtDay(v.due))}</div></div></div>
    <div class="cols"><div><div class="k">${q ? 'Prepared for' : 'Bill to'}</div><b>${esc(j.customer || '')}</b><div>${esc(j.phone || '')}</div><div>${esc(j.address || '')}</div></div>
      <div><div class="k">Job</div><b>${esc(j.title || '')}</b>${q ? '' : `<div>${esc(j.start ? fmtDay(j.start) : '')}${j.end && dayOf(j.end) !== dayOf(j.start) ? ' to ' + esc(fmtDay(j.end)) : ''}</div><div>${(j.crew || []).length ? 'Crew: ' + esc(j.crew.join(', ')) : ''}</div>`}</div></div>
    ${j.desc ? `<div><div class="k">${q ? 'Scope of work' : 'Work'}</div>${esc(j.desc)}</div>` : ''}
    ${q && (j.tasks || []).length ? `<div><div class="k">What’s included</div>${j.tasks.map(x => `<div>• ${esc(x.name)}</div>`).join('')}</div>` : ''}
    <div><div class="k">Labor</div><table><tr><td>${esc(v.hours || 0)} hours at ${usd(v.rate)} per hour</td><td class="r">${usd(t.labor)}</td></tr></table></div>
    <div><div class="k">Materials</div><table><tr><th>Item</th><th class="r">Qty</th><th class="r">Each</th><th class="r">Total</th></tr>
      ${(v.lines || []).map(l => `<tr><td>${esc(l.name)}${l.size ? ', ' + esc(l.size) : ''}</td><td class="r">${esc(l.qty)} ${esc(l.unit || '')}</td><td class="r">${usd(l.price)}</td><td class="r">${usd(num(l.qty) * num(l.price))}</td></tr>`).join('') || '<tr><td colspan="4">No materials</td></tr>'}</table></div>
    <table><tr><td>Labor</td><td class="r">${usd(t.labor)}</td></tr><tr><td>Materials</td><td class="r">${usd(t.mats)}</td></tr><tr><td>Tax on materials, ${esc(c.tax)}%</td><td class="r">${usd(t.tax)}</td></tr><tr><td><b>${q ? 'Quote total' : 'Total'}</b></td><td class="r big">${usd(t.total)}</td></tr></table>
    ${v.notes ? `<div><div class="k">Notes</div>${esc(v.notes)}</div>` : ''}
    ${q ? `${terms ? `<div><div class="k">Terms</div>${esc(terms)}</div>` : ''}<div><div class="k">Acceptance</div>I accept this quote and authorize the work described above.<div class="sign"><div>Signature</div><div>Date</div></div></div>
    <div class="note">${esc(c.company)} · ${esc(c.owner)}, owner · Fully licensed and insured</div>` : '<div class="note">Reference summary for building the customer invoice. Material prices are estimates.</div>'}
  </div>`;
}
function invoiceText(v) {
  const j = jobById(v.jobId) || {}, t = invTotals(v), q = isQuote(v), terms = (S.cfg.quoteTerms || '').trim();
  return [q ? `${S.cfg.company} quote${v.num ? ' #' + v.num : ''}` : `${S.cfg.company} invoice summary, ${invLabel(v)} (${INV_STATUS[invState(v)]})`,
    `${q ? 'Prepared for' : 'Bill to'}: ${[j.customer, j.phone, j.address].filter(Boolean).join(', ')}`, `Job: ${j.title || ''}`, `Dated ${fmtDay(v.date)}, ${q ? 'valid until' : 'due'} ${fmtDay(v.due)}`,
    ...(q && j.desc ? ['', 'Scope of work: ' + j.desc] : []), '',
    `Labor: ${v.hours || 0} h x ${usd(v.rate)} = ${usd(t.labor)}`, 'Materials:',
    ...(v.lines || []).map(l => `  ${l.qty} ${l.unit || ''} ${l.name}${l.size ? ', ' + l.size : ''} @ ${usd(l.price)} = ${usd(num(l.qty) * num(l.price))}`),
    `Materials total: ${usd(t.mats)}`, `Tax on materials (${S.cfg.tax}%): ${usd(t.tax)}`, `${q ? 'QUOTE TOTAL' : 'TOTAL'}: ${usd(t.total)}`, ...(v.notes ? ['', 'Notes: ' + v.notes] : []), ...(q && terms ? ['', 'Terms: ' + terms] : [])].join('\n');
}
const NATIVE_DL = !window.claude;   // outside Claude (the hosted app), the browser saves files itself
const canDL = () => !!DL || NATIVE_DL;
const NO_PDF = 'PDF download isn’t available in this view. Copy it as text, or screenshot the sheet above.';
function shareInvoice(id) {
  openSheet(() => { const v = invById(id); if (!v) return gone('Invoice'); const q = isQuote(v);
    return sheetHead(q ? 'Share quote' : 'Share invoice summary') + `<div class="sb">${invoicePaper(v)}
    <div class="acts">${canDL() ? `<button class="btn p" data-act="pdfinv" data-id="${esc(id)}">Download PDF</button>` : ''}<button class="btn" data-act="copyinv" data-id="${esc(id)}">Copy as text</button></div>
    <p class="hint" id="dlmsg">${!canDL() ? NO_PDF : q ? 'Download the PDF and text or email it to the customer. It has a line for their signature.' : 'Download the PDF, then use it to build the real invoice in your invoicing app.'}</p></div>`; });
}

/* ================= inventory: locations, items, lists ================= */
function locForm(id) {
  const ex = id && locById(id), l = ex || { id: uid(), ts: Date.now(), name: '', type: 'truck', note: '' };
  const count = S.items.filter(i => i.loc === l.id).length;
  openSheet(() => sheetHead(ex ? 'Edit inventory' : 'Create inventory') + `<form class="sb" id="locform" data-id="${esc(l.id)}">
    <div class="f"><label for="lname">Where does this inventory live? <b>*</b></label><input id="lname" required maxlength="40" value="${esc(l.name)}" placeholder="Main Truck, John’s Truck, Home Garage"></div>
    <div class="f"><span class="lab">Kind of place</span><div class="acts">${Object.entries(LOC_TYPES).map(([k, t]) => `<button type="button" class="chip" data-act="loctype" data-k="${k}" aria-pressed="${l.type === k}">${t}</button>`).join('')}</div><input type="hidden" id="ltype" value="${esc(l.type)}"></div>
    <div class="f"><label for="lnote">Note</label><input id="lnote" value="${esc(l.note)}" placeholder="Who drives it or where it’s kept"></div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delloc" data-id="${esc(l.id)}" style="margin-right:auto">Delete</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${ex ? 'Save' : 'Create inventory'}</button></div>
    ${ex && count ? `<p class="hint">Deleting this inventory also deletes the ${plural(count, 'item')} in it. Move anything you want to keep first.</p>` : ''}
  </form>`, { form: true });
}
function itemForm(id) {
  if (!S.locs.length) { toast('Create an inventory first, like Main Truck.'); locForm(); return; }
  const ex = id && itemById(id), known = ex && catalogItem(ex.name), locs = sortedLocs();
  pkInit('item', { inline: true });
  if (known) Object.assign(PK.item, { c: known.ci, s: known.si, i: known.fi, z: ex.size, q: ex.qty });
  else if (ex) { const ci = Math.max(0, CATALOG.findIndex(c => c[1] === ex.cat)), si = Math.max(0, CATALOG[ci][2].findIndex(t => t[0] === ex.sub)); Object.assign(PK.item, { c: ci, s: si, i: 'x', custom: ex.name, z: ex.size, unit: ex.unit || 'ea', q: ex.qty }); }
  if (!ex) PK.item.onPick = () => { /* prefill cost and stick or coil length from the price book */
    const it = pkItem(PK.item); if (!it) return;
    const cost = $('#icost'), len = $('#ilen'), feet = /(\d+) ft/.exec(it.n);
    if (cost) cost.value = priceOf(it.n, PK.item.z);
    if (len) len.value = feet && /stick|coil/.test(it.u) ? feet[1] : '';
  };
  const startLoc = ex ? ex.loc : (UI.loc !== 'all' && locById(UI.loc) ? UI.loc : locs[0].id);
  openSheet(() => sheetHead(ex ? 'Edit item' : 'Add item') + `<form class="sb" id="itemform" data-id="${esc(id || '')}">
    <div class="f"><label for="iloc">Inventory <b>*</b></label><select id="iloc">${locOptions(startLoc)}</select></div>
    ${pkHTML('item')}
    <div class="three"><div class="f"><label for="imin">Low alert at</label><input id="imin" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex ? ex.min || '' : '')}" placeholder="5"></div><div class="f"><label for="ilen">Length, ft each</label><input id="ilen" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex && num(ex.len) ? ex.len : '')}" placeholder="Pipe"></div><div class="f"><label for="icost">Cost each, $</label><input id="icost" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(ex ? ex.cost : '')}"></div></div>
    <div class="f"><label for="ibin">Bin or shelf</label><input id="ibin" value="${esc(ex ? ex.bin : '')}" placeholder="Drawer 2, Bin A1, roof rack" autocomplete="off"></div>
    ${ex && locs.length > 1 ? `<div class="box"><h3>Move to another inventory</h3><div class="three"><div class="f span2"><label for="moveto">To</label><select id="moveto">${options(locs.filter(l => l.id !== ex.loc).map(l => [l.id, l.name]), '')}</select></div><div class="f"><label for="moveqty">Quantity</label><input id="moveqty" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex.qty)}"></div></div><div class="acts"><button type="button" class="btn" data-act="move" data-id="${esc(id)}">Move</button></div></div>` : ''}
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delitem" data-id="${esc(id)}" style="margin-right:auto">Delete</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${ex ? 'Save' : 'Save item'}</button></div>
  </form>`, { form: true });
}
function priceBookList(query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return CATALOG.map(([, cat, types]) => {
    const body = types.map(([type, items]) => {
      const rows = items.map(s => catalogItem(s.split('|')[0])).filter(it => words.every(w => it.hay.includes(w)));
      return rows.length ? `<div class="subh">${esc(type)}</div><div class="list">${rows.map(it => `<div class="row"><span class="grow"><span class="t">${esc(it.n)}</span><span class="s">${it.sizes.map(s => `${esc(s.z || 'One size')} ${usd(s.p)}`).join(' · ')} per ${esc(it.u)}</span></span></div>`).join('')}</div>` : '';
    }).join('');
    return body ? `<details class="grp"${words.length ? ' open' : ''}><summary>${esc(cat)}<span>${plural(types.length, 'type')}</span></summary>${body}</details>` : '';
  }).join('') || '<div class="empty">Nothing in the price book matches that.</div>';
}
function priceBook() {
  openSheet(() => sheetHead('Materials price book') + `<div class="sb"><p class="hint">${FLAT.length} common plumbing materials in ${CATALOG.length} categories, with rough retail prices for quoting. Pick from these when you add materials to a job, an invoice or an inventory.</p>
    <div class="search" style="margin:0">${ICON.search}<input id="pbq" type="search" placeholder="Search, like sanitary tee" autocomplete="off" aria-label="Search the price book"></div><div id="pblist">${priceBookList('')}</div></div>`);
}
function shoppingSheet() {
  openSheet(() => { const need = toBuy(); return sheetHead('Shopping list') + `<div class="sb">
    <p class="hint">Everything open jobs need that isn’t covered by stock in any inventory. Tap Bought as you shop and items land in the inventory you choose.</p>
    ${need.length ? `<div class="two" style="align-items:end"><div class="f"><label for="buyloc">Put purchases in</label><select id="buyloc" data-keep>${locOptions(need[0].loc)}</select></div><button class="btn" data-act="copyshop">Copy list</button></div>` : ''}
    <div class="list">${need.map(n => `<div class="row"><span class="grow"><span class="t">${esc(n.name)}</span><span class="s">${n.size ? esc(n.size) + ' · ' : ''}${esc(n.jobs.join(', '))} · have ${n.have} of ${n.qty}</span></span><button class="btn sm cu" data-act="buyneed" data-k="${esc(n.key)}">Bought ${n.short}</button></div>`).join('') || '<div class="empty">Nothing to buy. Stock covers every open job.</div>'}</div></div>`; }, { live: true });
}
/* ================= sharing the business, PDFs ================= */
const bizMessage = () => { const c = S.cfg; return `${c.company}\n${BIZ.tagline}\n\n${c.owner}, owner. Fully licensed and insured, serving ${c.area}.\n\nServices: ${SERVICES.map(s => s[0]).join(', ')}.\n\nCall or text ${c.phone}\n${c.web}`; };
function shareBiz() {
  const c = S.cfg, body = encodeURIComponent(bizMessage());
  openSheet(() => sheetHead('Share Rowland Plumbing') + `<div class="sb">
    <div class="paper"><img src="${LOGO}" alt="Rowland Plumbing" style="max-width:280px">
      <div class="big">${esc(BIZ.tagline)}</div><div>${esc(BIZ.about)}</div>
      <div>${SERVICES.map(([n, d]) => `<p style="margin-bottom:6px"><b>${esc(n)}.</b> ${esc(d)}</p>`).join('')}</div>
      <div><b>${esc(c.phone)}</b> · ${esc(webShort(c.web))}</div><div class="note">${esc(BIZ.verseRef)}</div></div>
    <div class="acts">${canDL() ? '<button class="btn p" data-act="pdfbiz">Download one-page PDF</button>' : ''}<a class="btn" href="${esc(c.web)}" target="_blank" rel="noopener">Open website</a></div>
    <p class="hint" id="dlmsg">${canDL() ? 'The PDF has the logo, who you are, every service and how to reach you. Attach it to a text or email.' : 'PDF download isn’t available in this view. Use the message below instead.'}</p>
    <div class="f"><label for="bizmsg">Short message to text or email</label><textarea id="bizmsg" rows="10">${esc(bizMessage())}</textarea></div>
    <div class="acts"><button class="btn p" data-act="copybiz">Copy message</button><a class="btn" href="sms:?&body=${body}">Text it</a><a class="btn" href="mailto:?subject=${encodeURIComponent(c.company)}&body=${body}">Email it</a></div>
    <p class="hint">Text and Email open your phone’s own apps where that’s allowed. If nothing opens, copy the message and paste it in.</p>
  </div>`);
}

let jsPdfLoad = null;
function loadJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!jsPdfLoad) jsPdfLoad = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'jspdf.umd.min.js';   // jsPDF 2.5.1, shipped with the app so PDFs work without a CDN
    s.onload = () => window.jspdf ? resolve(window.jspdf) : reject(new Error('PDF library missing'));
    s.onerror = () => { jsPdfLoad = null; reject(new Error('PDF library did not load')); };
    document.head.appendChild(s);
  });
  return jsPdfLoad;
}
/* The built-in PDF fonts only cover Latin-1, so swap typographic characters and drop the rest. */
const pdfSafe = s => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/›/g, '>').replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, '');
const NAVY = [29, 65, 125], INK = [20, 26, 43], GREY = [86, 98, 117];
async function newPdf() {
  const { jsPDF } = await loadJsPDF();
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = 612, M = 48, R = W - M;
  const k = { doc, W, M, R, y: M,
    font(style, size, color = INK) { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); },
    text(s, x, y, opts) { doc.text(pdfSafe(s), x, y, opts); },
    wrap(s, width) { return doc.splitTextToSize(pdfSafe(s), width); },
    label(s, x, y) { k.font('bold', 9, GREY); k.text(s, x, y); k.font('normal', 10); },
    room(h) { if (k.y + h > 740) { doc.addPage(); k.y = M; } },
    rule(y, weight = 2, color = NAVY) { doc.setDrawColor(...color); doc.setLineWidth(weight); doc.line(M, y, R, y); } };
  return k;
}
async function invoicePDF(v) {
  const k = await newPdf(), { doc, M, R, W } = k, j = jobById(v.jobId) || {}, t = invTotals(v), c = S.cfg, mid = W / 2 + 6, q = isQuote(v);
  pdfHeader(k, q ? 'Quote' : 'Invoice summary', q ? [v.num ? '#' + v.num : '', `Dated ${fmtDay(v.date)}`, `Valid until ${fmtDay(v.due)}`].filter(Boolean) : [`${invLabel(v)}  |  ${INV_STATUS[invState(v)]}`, `Dated ${fmtDay(v.date)}`, `Due ${fmtDay(v.due)}`]);
  k.font('normal', 10);
  pdfParties(k, q ? 'Prepared for' : 'Bill to', [j.customer || '', j.phone || '', ...k.wrap(j.address || '', mid - M - 16)], 'Job',
    [...k.wrap(j.title || '', R - mid), ...(q ? [] : [j.start ? fmtDay(j.start) + (j.end && dayOf(j.end) !== dayOf(j.start) ? ' to ' + fmtDay(j.end) : '') : '', ...((j.crew || []).length ? k.wrap('Crew: ' + j.crew.join(', '), R - mid) : [])])]);
  if (j.desc) pdfPara(k, q ? 'Scope of work' : 'Work', j.desc);
  if (q && (j.tasks || []).length) pdfList(k, 'What’s included', j.tasks.map(x => x.name));

  k.room(70); k.label('Labor', M, k.y); k.y += 14;
  k.text(`${v.hours || 0} hours at ${usd(v.rate)} per hour`, M, k.y); k.text(usd(t.labor), R, k.y, { align: 'right' }); k.y += 24;

  k.label('Materials', M, k.y); k.y += 8;
  const col = { qty: R - 150, each: R - 72 };
  const head = () => { doc.setFillColor(236, 240, 247); doc.rect(M, k.y, R - M, 18, 'F'); k.font('bold', 9, GREY); k.text('Item', M + 6, k.y + 12); k.text('Qty', col.qty, k.y + 12, { align: 'right' }); k.text('Each', col.each, k.y + 12, { align: 'right' }); k.text('Total', R - 6, k.y + 12, { align: 'right' }); k.y += 18; k.font('normal', 9.5); };
  head();
  (v.lines || []).forEach(l => {
    const name = k.wrap(l.name + (l.size ? ', ' + l.size : ''), col.qty - M - 70), h = name.length * 12 + 7;
    if (k.y + h > 740) { doc.addPage(); k.y = M; head(); }
    doc.text(name, M + 6, k.y + 12);
    k.text(`${l.qty} ${l.unit || ''}`, col.qty, k.y + 12, { align: 'right' }); k.text(usd(l.price), col.each, k.y + 12, { align: 'right' }); k.text(usd(num(l.qty) * num(l.price)), R - 6, k.y + 12, { align: 'right' });
    k.y += h; k.rule(k.y, 0.5, [222, 227, 235]);
  });
  if (!(v.lines || []).length) { k.text('No materials', M + 6, k.y + 12); k.y += 20; }

  k.y += 20; k.room(110);
  const tx = R - 210; k.font('normal', 10);
  [['Labor', t.labor], ['Materials', t.mats], [`Tax on materials, ${c.tax}%`, t.tax]].forEach(([a, b]) => { k.text(a, tx, k.y); k.text(usd(b), R, k.y, { align: 'right' }); k.y += 15; });
  doc.setDrawColor(...INK); doc.setLineWidth(1.2); doc.line(tx, k.y - 5, R, k.y - 5); k.y += 12;
  k.font('bold', 15, NAVY); k.text(q ? 'Quote total' : 'Total', tx, k.y); k.text(usd(t.total), R, k.y, { align: 'right' }); k.y += 28;
  if (v.notes) pdfPara(k, 'Notes', v.notes);
  if (q) {
    if ((c.quoteTerms || '').trim()) pdfPara(k, 'Terms', c.quoteTerms.trim());
    if (k.y + 51 > 759) { doc.addPage(); k.y = M; }   // keep the signature lines with the quote when they still fit above the footer
    k.label('Acceptance', M, k.y); k.y += 14; k.text('I accept this quote and authorize the work described above.', M, k.y); k.y += 26;
    doc.setDrawColor(...INK); doc.setLineWidth(0.8);
    [[M, 220, 'Signature'], [M + 244, 170, 'Printed name'], [M + 438, R - M - 438, 'Date']].forEach(([x, w, lab]) => { doc.line(x, k.y, x + w, k.y); k.font('normal', 8.5, GREY); k.text(lab, x, k.y + 11); });
  }
  pdfFooter(k, q ? `${c.company}  |  ${c.owner}, owner  |  ${c.phone}  |  Fully licensed and insured` : 'Reference summary for building the customer invoice. Material prices are estimates.');
  return doc.output('blob');
}
async function businessPDF() {
  const k = await newPdf(), { doc, M, R } = k, c = S.cfg, colW = (R - M - 24) / 2;
  doc.addImage(LOGO, 'PNG', M, k.y, 250, 64); k.y += 92;
  k.font('bold', 20, NAVY); k.text(BIZ.tagline, M, k.y); k.y += 12; k.rule(k.y); k.y += 22;
  k.font('normal', 10.5); const about = k.wrap(BIZ.about, R - M); doc.text(about, M, k.y, { lineHeightFactor: 1.35 }); k.y += about.length * 14.2 + 14;
  k.font('bold', 13, NAVY); k.text('What we do', M, k.y); k.y += 18;
  for (let i = 0; i < SERVICES.length; i += 2) {
    k.font('normal', 9.5, GREY);   // set the font before wrapping so lines are measured at the size they print
    const cells = SERVICES.slice(i, i + 2).map(([n, d]) => ({ n, lines: k.wrap(d, colW) }));
    cells.forEach((cell, n) => { const x = M + n * (colW + 24); k.font('bold', 10.5); k.text(cell.n, x, k.y); k.font('normal', 9.5, GREY); doc.text(cell.lines, x, k.y + 13); });
    k.y += 13 + Math.max(...cells.map(cell => cell.lines.length)) * 11.5 + 12;
  }
  k.y += 6; doc.setFillColor(...NAVY); doc.roundedRect(M, k.y, R - M, 76, 8, 8, 'F');
  k.font('bold', 17, [255, 255, 255]); k.text(`Call or text ${c.phone}`, M + 20, k.y + 31);
  k.font('normal', 11, [255, 255, 255]); k.text(`${webShort(c.web)}   |   ${c.owner}, owner   |   Fully licensed and insured`, M + 20, k.y + 51);
  k.text(`Serving ${c.area}`, M + 20, k.y + 66); k.y += 100;
  k.font('italic', 9.5, GREY); const verse = k.wrap(`"${BIZ.verse}" ${BIZ.verseRef}`, R - M); doc.text(verse, M, k.y);
  return doc.output('blob');
}
async function download(btn, build, filename) {
  const msg = $('#dlmsg'), say = s => { if (msg && msg.isConnected) msg.textContent = s; };
  btn.disabled = true; say('Building the PDF…');
  try {
    const blob = await build(), name = filename.replace(/[^\w.-]+/g, '-');
    if (DL) await DL.save({ filename: name, data: blob });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    say('PDF saved.');
  }
  catch (e) {
    const code = e && e.code;
    say(code === 'declined' ? 'Download cancelled.' : code === 'host_unavailable' ? 'This app can’t save files here. Open RP Management in a browser to download, or use Copy instead.' : 'Couldn’t make the PDF here. Use Copy instead.');
  }
  if (btn.isConnected) btn.disabled = false;
}
async function copyText(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch (e) { toast('Copying was blocked here. Select the text and copy it by hand.'); }
}

/* ================= customers ================= */
/* Saved customers, plus a stand-in for each name that so far only exists on a job. Nothing is written until one is edited. */
const nameKey = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const realCust = id => S.customers.find(c => c.id === id);
const linked = j => !!(j.customerId && realCust(j.customerId));
function allCustomers() {
  const keys = new Set(S.customers.map(c => nameKey(c.name))), virt = new Map();
  S.jobs.forEach(j => {
    const k = nameKey(j.customer);
    if (!k || linked(j) || keys.has(k) || virt.has(k)) return;
    virt.set(k, { id: 'v:' + k, virtual: true, name: j.customer.trim(), phone: j.phone || '', email: '', address: j.address || '', notes: '' });
  });
  return [...S.customers, ...virt.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const custById = id => allCustomers().find(c => c.id === id);
function custJobs(c) {
  const k = nameKey(c.name);
  return S.jobs.filter(j => (!c.virtual && j.customerId === c.id) || (!linked(j) && nameKey(j.customer) === k)).sort((a, b) => byStart(b, a));
}
function custStats(c) {
  const jobs = custJobs(c), invs = jobs.flatMap(j => invoicesOf(j.id)).filter(v => !isQuote(v));
  return { jobs, billed: sumTotals(invs), unpaid: sumTotals(invs.filter(v => v.status === 'unpaid')) };
}
function custIdOf(j) {
  if (linked(j)) return j.customerId;
  const k = nameKey(j.customer); if (!k) return '';
  const r = S.customers.find(c => nameKey(c.name) === k);
  return r ? r.id : 'v:' + k;
}
/* Called when a job is saved: tie it to the customer with that name, creating the customer the first time. */
function linkCustomer(j, picked) {
  const k = nameKey(j.customer);
  if (!k) { delete j.customerId; return; }
  let c = S.customers.find(x => x.id === picked && nameKey(x.name) === k) || S.customers.find(x => nameKey(x.name) === k);
  if (!c) { c = { id: uid(), ts: Date.now(), name: j.customer, phone: j.phone || '', email: '', address: j.address || '', notes: '' }; put('customers', c); }
  else if ((!c.phone && j.phone) || (!c.address && j.address)) { c.phone = c.phone || j.phone; c.address = c.address || j.address; put('customers', c); }
  j.customerId = c.id;
}
let custQuery = '';
function custList() {
  const q = custQuery.trim().toLowerCase();
  const list = allCustomers().filter(c => !q || [c.name, c.phone, c.email, c.address, ...custJobs(c).map(j => j.address)].join(' ').toLowerCase().includes(q));
  return list.map(c => { const s = custStats(c); return `<button class="row" data-act="cust" data-id="${esc(c.id)}"><span class="grow"><span class="t">${esc(c.name)}</span><span class="s">${esc([c.phone, c.address].filter(Boolean).join(' · ') || 'No contact details yet')}</span></span>
    <span class="rt num"><b>${plural(s.jobs.length, 'job')}</b><span class="s">${s.unpaid ? `<span class="lowdot">${usd0(s.unpaid)} unpaid</span>` : usd0(s.billed) + ' billed'}</span></span></button>`; }).join('')
    || `<div class="empty">${q ? 'No customers match that search.' : 'No customers yet. They’re added as you create jobs, or tap New customer.'}</div>`;
}
function customersSheet() {
  custQuery = '';
  openSheet(() => sheetHead('Customers') + `<div class="sb">
    <div class="acts"><span class="hint grow">${plural(allCustomers().length, 'customer')}. Everyone you’ve done a job for is here.</span><button class="btn p" data-act="newcust">${ICON.plus}New customer</button></div>
    <div class="search" style="margin:0">${ICON.search}<input id="custq" data-keep type="search" placeholder="Search names, phones, addresses" autocomplete="off" aria-label="Search customers"></div>
    <div class="list" id="custlist">${custList()}</div></div>`, { live: true });
}
function custSheet(id) {
  const c = custById(id); if (!c) return gone('Customer');
  const s = custStats(c), tel = telHref(c.phone), byAddr = new Map();
  s.jobs.forEach(j => { const a = (j.address || c.address || 'No address on file').trim(), k = nameKey(a); if (!byAddr.has(k)) byAddr.set(k, { addr: a, jobs: [] }); byAddr.get(k).jobs.push(j); });
  const jobRow = j => {
    const all = invoicesOf(j.id), v = all.find(x => !isQuote(x)) || all[0], used = (j.mats || []).filter(m => m.used).map(m => m.name + (m.size ? ' ' + m.size : ''));
    return `<button class="row" data-act="job" data-id="${esc(j.id)}"><span class="grow"><span class="t">${esc(j.title)} <span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span></span>
      <span class="s">${esc(j.start ? fmtDay(j.start) : 'No date')}${(j.crew || []).length ? ' · ' + esc(j.crew.join(', ')) : ''}</span>
      ${used.length ? `<span class="s">Installed: ${esc(used.slice(0, 4).join(', '))}${used.length > 4 ? ` and ${used.length - 4} more` : ''}</span>` : ''}</span>
      ${v ? `<span class="rt num"><b>${usd0(invTotals(v).total)}</b><span class="s">${INV_STATUS[invState(v)]}</span></span>` : ''}</button>`;
  };
  return sheetHead(esc(c.name)) + `<div class="sb">
    <div class="box">
      <div><b style="font-size:17px">${esc(c.name)}</b><div class="hint">${esc([c.phone, c.email].filter(Boolean).join(' · ') || 'No phone or email yet')}</div>${c.address ? `<div class="hint">${esc(c.address)}</div>` : ''}</div>
      <div class="acts">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a><a class="btn sm" href="sms:${esc(tel)}">Text</a>` : ''}${c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">Email</a>` : ''}${c.address ? `<a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">Directions</a>` : ''}<button class="btn sm" data-act="editcust" data-id="${esc(c.id)}">Edit</button></div>
      ${c.notes ? `<p>${esc(c.notes)}</p>` : ''}
    </div>
    <div class="sum" style="margin:0"><div><b>${s.jobs.length}</b><span>${s.jobs.length === 1 ? 'Job' : 'Jobs'}</span></div><div><b>${usd0(s.billed)}</b><span>Billed</span></div><div><b${s.unpaid ? ' class="lowdot"' : ''}>${usd0(s.unpaid)}</b><span>Unpaid</span></div></div>
    <div class="acts"><button class="btn cu" data-act="newjob" data-cust="${esc(c.id)}">${ICON.plus}New job for this customer</button></div>
    ${[...byAddr.values()].map(g => `<div class="box"><h3>${esc(g.addr)} <span class="hint">${plural(g.jobs.length, 'job')}</span></h3><div class="list">${g.jobs.map(jobRow).join('')}</div></div>`).join('') || '<p class="empty">No jobs for this customer yet.</p>'}
  </div>`;
}
const openCust = id => openSheet(() => custSheet(id), { live: true, tag: 'cust' });
function custForm(id) {
  const ex = id && custById(id), c = ex || { id: '', name: '', phone: '', email: '', address: '', notes: '' }, saved = ex && !ex.virtual;
  openSheet(() => sheetHead(ex ? 'Edit customer' : 'New customer') + `<form class="sb" id="custform" data-id="${esc(c.id)}">
    <div class="f"><label for="cname">Name <b>*</b></label><input id="cname" required maxlength="80" value="${esc(c.name)}" autocomplete="off"></div>
    <div class="two stack"><div class="f"><label for="cphone">Phone</label><input id="cphone" type="tel" value="${esc(c.phone)}" autocomplete="off"></div><div class="f"><label for="cemail">Email</label><input id="cemail" type="email" value="${esc(c.email)}" autocomplete="off"></div></div>
    <div class="f"><label for="caddr">Main address</label><input id="caddr" value="${esc(c.address)}" placeholder="Street, city, state, ZIP" autocomplete="off"></div>
    <div class="f"><label for="cnotes">Notes</label><textarea id="cnotes" placeholder="Gate code, pets, where the shutoff is, how they like to be reached">${esc(c.notes)}</textarea></div>
    <div class="acts end">${saved ? `<button type="button" class="btn d" data-act="delcust" data-id="${esc(c.id)}" style="margin-right:auto">Delete</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save customer</button></div>
    ${saved ? '<p class="hint">Deleting removes the saved contact details. Their jobs and invoices stay.</p>' : ''}
  </form>`, { form: true });
}

/* ================= photos ================= */
/* Job photos are saved beside the job (jobs/<id>/photos) and load when the job is opened, so the main lists stay light. */
const PHOTOS = {}, PHOTO_BUSY = {}, RC = {};
const photoKey = jobId => 'rp-mgmt-photos-' + jobId;
const photoPath = (jobId, id) => `jobs/${jobId}/photos/${id}`;
const safeImg = d => /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d || '') ? d : '';
const photosOf = (jobId, kind) => (PHOTOS[jobId] || []).filter(p => p.kind === kind && safeImg(p.data)).sort((a, b) => num(a.ts) - num(b.ts));
async function loadPhotos(jobId) {
  if (PHOTO_BUSY[jobId]) return;
  PHOTO_BUSY[jobId] = true;
  try {
    if (mode === 'cloud' && DB) {
      const snap = await DB.collection(`jobs/${jobId}/photos`).get();
      const got = snap.docs.map(d => ({ ...(d.data() || {}), id: d.id })).filter(g => PEND.get(photoPath(jobId, g.id)) !== null);
      const saving = (PHOTOS[jobId] || []).filter(p => PEND.has(photoPath(jobId, p.id)) && !got.some(g => g.id === p.id));
      PHOTOS[jobId] = got.concat(saving);
    } else if (!PHOTOS[jobId]) {
      let list = []; try { list = JSON.parse(localStorage.getItem(photoKey(jobId)) || '[]'); } catch (e) { /* none saved */ }
      PHOTOS[jobId] = Array.isArray(list) ? list : [];
    }
  } catch (e) { PHOTOS[jobId] = PHOTOS[jobId] || []; }
  PHOTO_BUSY[jobId] = false; refreshSheet();
}
function savePhotosLocal(jobId) {
  if (mode !== 'local') return true;
  try { localStorage.setItem(photoKey(jobId), JSON.stringify(PHOTOS[jobId] || [])); return true; } catch (e) { return false; }
}
function addPhoto(jobId, kind, img) {
  const p = { id: uid(), kind, ts: Date.now(), data: img.data, w: img.w, h: img.h };
  PHOTOS[jobId] = (PHOTOS[jobId] || []).concat(p);
  write(photoPath(jobId, p.id), p);
  if (!savePhotosLocal(jobId)) toast('This browser is out of room for photos, so this one won’t be kept after you close the app.');
  return p;
}
function dropPhoto(jobId, id) {
  PHOTOS[jobId] = (PHOTOS[jobId] || []).filter(p => p.id !== id);
  write(photoPath(jobId, id), null); savePhotosLocal(jobId);
}
async function dropJobPhotos(jobId) {
  delete PHOTOS[jobId]; delete RC[jobId];
  if (mode !== 'cloud' || !DB) { try { localStorage.removeItem(photoKey(jobId)); } catch (e) { /* nothing saved */ } return; }
  try { const snap = await DB.collection(`jobs/${jobId}/photos`).get(); snap.docs.forEach(d => write(photoPath(jobId, d.id), null)); } catch (e) { /* nothing to clean up */ }
}
/* Phone photos run several megabytes. Shrink each to a small JPEG so it saves fast and fits in a PDF. */
function shrinkPhoto(file, max = 1100, cap = 180000) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode'));
      img.onload = () => {
        let scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), q = 0.72, data = '', w = 0, h = 0;
        for (let i = 0; i < 7; i++) {
          w = Math.max(1, Math.round(img.naturalWidth * scale)); h = Math.max(1, Math.round(img.naturalHeight * scale));
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
          data = cv.toDataURL('image/jpeg', q);
          if (data.length <= cap) break;
          scale *= 0.8; q = Math.max(0.5, q - 0.05);
        }
        if (data.length <= cap && safeImg(data)) resolve({ data, w, h }); else reject(new Error('size'));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
async function onPhotoPick(el) {
  const jobId = el.dataset.id, kind = el.dataset.photo, files = [...el.files].slice(0, 8);
  el.value = '';
  if (!files.length || !jobById(jobId)) return;
  if (readOnly) return viewOnly();
  let good = 0, bad = 0;
  toast(files.length > 1 ? 'Adding photos…' : 'Adding photo…');
  for (const f of files) {
    try { const img = await shrinkPhoto(f); if (kind === 'receipt') RC[jobId] = img; else addPhoto(jobId, kind, img); good++; } catch (e) { bad++; }
  }
  refreshSheet();
  toast(bad ? `Couldn’t read ${plural(bad, 'photo')}. Try a JPG or PNG.` : kind === 'receipt' ? 'Receipt photo attached. Enter the total and tap Add receipt.' : `Added ${plural(good, 'photo')}.`);
}
const photoBtn = (jobId, kind, label, multi) => `<label class="btn sm">${ICON.plus}${label}<input type="file" accept="image/*"${multi ? ' multiple' : ''} hidden data-photo="${kind}" data-id="${esc(jobId)}"></label>`;
const thumbs = (jobId, list) => `<div class="thumbs">${list.map(p => `<button data-act="photo" data-id="${esc(jobId)}" data-p="${esc(p.id)}" aria-label="Open photo"><img src="${esc(p.data)}" alt=""></button>`).join('')}</div>`;
function photosBox(j) {
  const id = j.id, before = photosOf(id, 'before'), after = photosOf(id, 'after');
  return `<div class="box"><h3>Photos <span class="hint">${PHOTOS[id] ? `${before.length} before, ${after.length} after` : 'Loading…'}</span></h3>
    <div><div class="lab">Before</div>${before.length ? thumbs(id, before) : '<p class="hint">Snap the problem before you start.</p>'}</div>
    <div><div class="lab">After</div>${after.length ? thumbs(id, after) : '<p class="hint">Snap the finished work. Both sets print on the completion report.</p>'}</div>
    <div class="acts">${photoBtn(id, 'before', 'Before', true)}${photoBtn(id, 'after', 'After', true)}<button class="btn sm p" data-act="report" data-id="${esc(id)}">Completion report</button></div></div>`;
}
function photoSheet(jobId, pid) {
  openSheet(() => {
    const p = (PHOTOS[jobId] || []).find(x => x.id === pid); if (!p) return gone('Photo');
    return sheetHead({ before: 'Before photo', after: 'After photo', receipt: 'Receipt photo' }[p.kind] || 'Photo') + `<div class="sb"><img class="full" src="${esc(safeImg(p.data))}" alt="">
      <div class="acts end"><button class="btn d" data-act="delphoto" data-id="${esc(jobId)}" data-p="${esc(pid)}">Delete photo</button></div></div>`;
  });
}

/* ================= receipts and what the job made ================= */
function jobMoney(j) {
  const invs = invoicesOf(j.id), bills = invs.filter(v => !isQuote(v)), quotes = invs.filter(isQuote);
  const beforeTax = list => list.reduce((a, v) => { const t = invTotals(v); return a + t.labor + t.mats; }, 0);
  const quoted = !bills.length && quotes.length > 0, billed = beforeTax(quoted ? quotes : bills);
  const receipts = (j.receipts || []).reduce((a, r) => a + num(r.amount), 0);
  const est = (j.mats || []).reduce((a, m) => a + num(m.qty) * priceOf(m.name, m.size), 0);
  return { billed, quoted, receipts, left: billed - receipts, est, has: invs.length > 0 };
}
function costsBox(j) {
  const id = j.id, m = jobMoney(j), rc = j.receipts || [], pend = RC[id];
  return `<div class="box"><h3>Costs and receipts</h3>
    <div class="sum" style="margin:0"><div><b>${usd0(m.billed)}</b><span>${m.quoted ? 'Quoted' : 'Billed'}, before tax</span></div><div><b>${usd0(m.receipts)}</b><span>${plural(rc.length, 'receipt')}</span></div><div><b${m.left < 0 ? ' class="lowdot"' : ''}>${m.has ? usd0(m.left) : '–'}</b><span>Left after materials</span></div></div>
    <p class="hint">${m.has ? 'Left after materials is what the job brings in once the receipts are paid, before wages and overhead.' : 'Create a quote or invoice to see what’s left after materials.'}${m.est ? ` The price book puts this job’s materials at about ${usd0(m.est)}.` : ''}</p>
    <div>${rc.map(r => { const p = r.photo && (PHOTOS[id] || []).find(x => x.id === r.photo && safeImg(x.data)); return `<div class="mline">${p ? `<button class="thumb1" data-act="photo" data-id="${esc(id)}" data-p="${esc(p.id)}" aria-label="Open receipt photo"><img src="${esc(p.data)}" alt=""></button>` : ''}<div class="tx"><div class="t">${esc(r.vendor || 'Receipt')}</div><div class="s">${esc(fmtDay(r.date))}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
      <div class="mact"><b class="num">${usd(r.amount)}</b><button class="x" data-act="delreceipt" data-id="${esc(id)}" data-r="${esc(r.id)}" aria-label="Remove receipt">×</button></div></div>`; }).join('') || '<p class="hint">No receipts yet. Add one each time you buy for this job.</p>'}</div>
    <details class="more" data-k="addrc:${esc(id)}"${isOpen('addrc:' + id, false) ? ' open' : ''}><summary>Add a receipt</summary><div class="rcform">
      <div class="two"><div class="f"><label for="rcvendor">Store</label><input id="rcvendor" data-keep placeholder="Supply house" autocomplete="off"></div><div class="f"><label for="rcamt">Total paid, $</label><input id="rcamt" data-keep type="number" inputmode="decimal" min="0" step="0.01"></div></div>
      <div class="two"><div class="f"><label for="rcdate">Date</label><input id="rcdate" data-keep type="date" value="${today()}"></div><div class="f"><label for="rcnote">Note</label><input id="rcnote" data-keep placeholder="What it was for" autocomplete="off"></div></div>
      <div class="acts">${pend ? `<span class="thumb1"><img src="${esc(safeImg(pend.data))}" alt="Receipt photo"></span><button class="link" data-act="clearrc" data-id="${esc(id)}">Remove photo</button>` : photoBtn(id, 'receipt', 'Photo of receipt', false)}<span class="grow"></span><button class="btn p" data-act="addreceipt" data-id="${esc(id)}">Add receipt</button></div>
    </div></details></div>`;
}

/* ================= job completion report ================= */
function reportData(j) {
  const tasks = j.tasks || [];
  return { done: j.status === 'done', title: j.status === 'done' ? 'Job completion report' : 'Job progress report', when: j.doneOn || dayOf(j.end || j.start) || today(),
    finished: tasks.filter(t => t.done), open: tasks.filter(t => !t.done), used: (j.mats || []).filter(m => m.used),
    before: photosOf(j.id, 'before'), after: photosOf(j.id, 'after'), warranty: (S.cfg.warranty || '').trim() };
}
function reportPaper(j) {
  const d = reportData(j), c = S.cfg;
  const pics = (label, list) => list.length ? `<div><div class="k">${label}</div><div class="pics">${list.map(p => `<img src="${esc(p.data)}" alt="${label} photo">`).join('')}</div></div>` : '';
  return `<div class="paper">
    <div class="ph"><div><img src="${LOGO}" alt="Rowland Plumbing"><div>${esc(c.phone)} · ${esc(webShort(c.web))}</div></div>
      <div class="r"><div class="big">${d.title}</div><div>${d.done ? 'Completed ' + esc(fmtDay(d.when)) : `${JOB_STATUS[j.status] || ''}, ${progress(j).pct}% done`}</div></div></div>
    <div class="cols"><div><div class="k">Customer</div><b>${esc(j.customer || '')}</b><div>${esc(j.phone || '')}</div><div>${esc(j.address || '')}</div></div>
      <div><div class="k">Job</div><b>${esc(j.title)}</b><div>${esc(j.start ? fmtDay(j.start) : '')}</div><div>${(j.crew || []).length ? 'Crew: ' + esc(j.crew.join(', ')) : ''}</div></div></div>
    ${j.desc ? `<div><div class="k">What we were called for</div>${esc(j.desc)}</div>` : ''}
    <div><div class="k">Work completed</div>${d.finished.map(t => `<div>✓ ${esc(t.name)}</div>`).join('') || '<div>No tasks checked off yet.</div>'}</div>
    ${!d.done && d.open.length ? `<div><div class="k">Still to do</div>${d.open.map(t => `<div>○ ${esc(t.name)}</div>`).join('')}</div>` : ''}
    ${d.used.length ? `<div><div class="k">Parts and materials installed</div><table>${d.used.map(m => `<tr><td>${esc(m.name)}${m.size ? ', ' + esc(m.size) : ''}</td><td class="r">${esc(m.qty)} ${esc(m.unit || '')}</td></tr>`).join('')}</table></div>` : ''}
    ${pics('Before', d.before)}${pics('After', d.after)}
    ${d.warranty ? `<div><div class="k">Warranty</div>${esc(d.warranty)}</div>` : ''}
    <div class="note">Thank you for choosing ${esc(c.company)}. Questions about this work? Call or text ${esc(c.phone)}.</div>
  </div>`;
}
function reportText(j) {
  const d = reportData(j), c = S.cfg;
  return [`${c.company}: ${d.title.toLowerCase()}`, `${j.title}${d.done ? ', completed ' + fmtDay(d.when) : ''}`, [j.customer, j.address].filter(Boolean).join(', '), '',
    'Work completed:', ...(d.finished.length ? d.finished.map(t => '  - ' + t.name) : ['  (nothing checked off yet)']),
    ...(d.used.length ? ['', 'Parts and materials installed:', ...d.used.map(m => `  - ${m.qty} ${m.unit || ''} ${m.name}${m.size ? ', ' + m.size : ''}`)] : []),
    ...(d.warranty ? ['', 'Warranty: ' + d.warranty] : []), '', `Questions about this work? Call or text ${c.phone}.`].join('\n');
}
function reportSheet(id) {
  openSheet(() => {
    const j = jobById(id); if (!j) return gone('Job');
    const n = photosOf(id, 'before').length + photosOf(id, 'after').length;
    return sheetHead('Completion report') + `<div class="sb">${reportPaper(j)}
    <div class="acts">${canDL() ? `<button class="btn p" data-act="pdfreport" data-id="${esc(id)}">Download PDF</button>` : ''}<button class="btn" data-act="copyreport" data-id="${esc(id)}">Copy as text</button></div>
    <p class="hint" id="dlmsg">${canDL() ? `Send the PDF to the customer when the job wraps up. ${n ? `It includes the ${plural(n, 'photo')}.` : 'Add before and after photos on the job and they print here too.'}` : NO_PDF}${(S.cfg.warranty || '').trim() ? '' : ' Add your warranty wording in Settings and it prints on every report.'}</p></div>`;
  }, { live: true });
}

/* ================= restock list ================= */
const restockQty = i => Math.max(1, Math.ceil(num(i.min) * 2 - num(i.qty)));
const restockAll = () => UI.restockLoc === 'all' || !locById(UI.restockLoc);
const restockRows = () => lowStock().filter(i => restockAll() || i.loc === UI.restockLoc)
  .sort((a, b) => locName(a.loc).localeCompare(locName(b.loc)) || String(a.bin || '').localeCompare(String(b.bin || ''), 'en', { numeric: true }) || a.name.localeCompare(b.name));
function restockSheet(loc) {
  UI.restockLoc = loc && locById(loc) ? loc : 'all';
  openSheet(() => {
    const all = restockAll(), rows = restockRows(), low = lowStock(), count = id => low.filter(i => i.loc === id).length;
    return sheetHead('Restock list') + `<div class="sb">
    <p class="hint">Everything at or under its alert level. The suggested amount brings each item back to twice that level. Tap Bought as you restock and the count goes up.</p>
    <div class="f"><label for="restockloc">Inventory</label><select id="restockloc" data-change="restockloc">${options([['all', `All inventory (${low.length} low)`], ...sortedLocs().map(l => [l.id, `${l.name} (${count(l.id)} low)`])], all ? 'all' : UI.restockLoc)}</select></div>
    <div class="list">${rows.map(i => `<div class="row"><span class="grow"><span class="t">${esc(i.name)}</span><span class="s">${i.size ? esc(i.size) + ' · ' : ''}${all ? esc(locName(i.loc)) + ' · ' : ''}${i.bin ? esc(i.bin) + ' · ' : ''}have ${esc(i.qty)}, alert at ${esc(i.min)}</span></span><button class="btn sm cu" data-act="restock" data-id="${esc(i.id)}" data-n="${restockQty(i)}">Bought ${restockQty(i)}</button></div>`).join('') || `<div class="empty">Nothing is running low${all ? '' : ' in ' + esc(locName(UI.restockLoc))}.</div>`}</div>
    ${rows.length ? `<div class="acts">${canDL() ? '<button class="btn p" data-act="pdfrestock">Download PDF</button>' : ''}<button class="btn" data-act="copyrestock">Copy list</button></div><p class="hint" id="dlmsg">${canDL() ? 'The PDF is a checklist with tick boxes, sorted by bin, to print or pull up at the supply house.' : NO_PDF}</p>` : ''}
  </div>`; }, { live: true });
}
const restockName = () => restockAll() ? 'All inventory' : locName(UI.restockLoc);
const restockText = () => `${S.cfg.company} restock list, ${restockName()}\n` + restockRows().map(i => `- ${restockQty(i)} ${i.unit || ''} ${i.name}${i.size ? ', ' + i.size : ''}${restockAll() ? ` (${locName(i.loc)})` : ''}`).join('\n');

/* ================= PDF pieces shared by the quote, report and restock list ================= */
function pdfHeader(k, title, lines) {
  const { doc, M, R } = k, c = S.cfg;
  doc.addImage(LOGO, 'PNG', M, k.y, 190, 48.7);
  k.font('bold', 20, NAVY); k.text(title, R, k.y + 16, { align: 'right' });
  k.font('normal', 10); lines.forEach((s, i) => k.text(s, R, k.y + 32 + i * 13, { align: 'right' }));
  k.y += 68; k.font('normal', 9.5, GREY); k.text(`${c.phone}  |  ${webShort(c.web)}`, M, k.y);
  k.y += 10; k.rule(k.y); k.y += 24;
}
function pdfParties(k, la, left, lb, right) {
  const mid = k.W / 2 + 6; left = left.filter(Boolean); right = right.filter(Boolean);
  k.label(la, k.M, k.y); k.label(lb, mid, k.y); k.y += 14;
  left.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10); k.text(s, k.M, k.y + i * 13); });
  right.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10); k.text(s, mid, k.y + i * 13); });
  k.y += Math.max(left.length, right.length, 1) * 13 + 12;
}
function pdfPara(k, label, text) {
  k.font('normal', 10); const lines = k.wrap(text, k.R - k.M);
  k.room(Math.min(lines.length, 6) * 13 + 26); k.label(label, k.M, k.y); k.y += 14;
  lines.forEach(s => { k.room(13); k.doc.text(s, k.M, k.y); k.y += 13; });
  k.y += 10;
}
function pdfList(k, label, items, tick) {
  const { doc, M, R } = k;
  k.room(44); k.label(label, M, k.y); k.y += 14;
  items.forEach(s => {
    k.font('normal', 10); const lines = k.wrap(s, R - M - 16); k.room(lines.length * 13);
    if (tick) { doc.setDrawColor(...NAVY); doc.setLineWidth(1.4); doc.line(M + 1, k.y - 4, M + 4, k.y - 1); doc.line(M + 4, k.y - 1, M + 10, k.y - 8); }
    else { doc.setFillColor(...INK); doc.circle(M + 4, k.y - 3.5, 1.5, 'F'); }
    doc.text(lines, M + 16, k.y); k.y += lines.length * 13;
  });
  k.y += 10;
}
function pdfFooter(k, text) {
  const { doc, M, R } = k, pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); k.font('normal', 8.5, GREY); k.text(text, M, 768); if (pages > 1) k.text(`Page ${p} of ${pages}`, R, 768, { align: 'right' }); }
}
async function reportPDF(j) {
  const k = await newPdf(), { doc, M, R, W } = k, d = reportData(j), c = S.cfg, mid = W / 2 + 6;
  pdfHeader(k, d.title, [d.done ? `Completed ${fmtDay(d.when)}` : `${JOB_STATUS[j.status] || ''}, ${progress(j).pct}% done`]);
  k.font('normal', 10);
  pdfParties(k, 'Customer', [j.customer || '', j.phone || '', ...k.wrap(j.address || '', mid - M - 16)], 'Job', [...k.wrap(j.title || '', R - mid), j.start ? fmtDay(j.start) : '', ...((j.crew || []).length ? k.wrap('Crew: ' + j.crew.join(', '), R - mid) : [])]);
  if (j.desc) pdfPara(k, 'What we were called for', j.desc);
  if (d.finished.length) pdfList(k, 'Work completed', d.finished.map(t => t.name), true); else pdfPara(k, 'Work completed', 'No tasks checked off yet.');
  if (!d.done && d.open.length) pdfList(k, 'Still to do', d.open.map(t => t.name));
  if (d.used.length) {
    k.room(50); k.label('Parts and materials installed', M, k.y); k.y += 6;
    d.used.forEach(m => {
      k.font('normal', 10); const name = k.wrap(m.name + (m.size ? ', ' + m.size : ''), R - M - 110), h = name.length * 12 + 7;
      k.room(h); doc.text(name, M, k.y + 12); k.text(`${m.qty} ${m.unit || ''}`, R, k.y + 12, { align: 'right' });
      k.y += h; k.rule(k.y, 0.5, [222, 227, 235]);
    });
    k.y += 18;
  }
  const pics = (label, list) => {
    if (!list.length) return;
    const gap = 14, cw = (R - M - gap) / 2, rows = [];
    for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2).map(p => { const r = num(p.h) / (num(p.w) || 1) || 0.75; let w = cw, h = cw * r; if (h > 240) { h = 240; w = h / r; } return { p, w, h }; }));
    rows.forEach((row, n) => {
      const rh = Math.max(...row.map(x => x.h));
      k.room(rh + (n ? 12 : 30));
      if (!n) { k.label(label, M, k.y); k.y += 8; }
      row.forEach((x, col) => { try { doc.addImage(x.p.data, /png/.test(x.p.data.slice(0, 20)) ? 'PNG' : 'JPEG', M + col * (cw + gap), k.y, x.w, x.h); } catch (e) { /* leave out a photo the PDF can't read */ } });
      k.y += rh + 12;
    });
    k.y += 8;
  };
  pics('Before', d.before); pics('After', d.after);
  if (d.warranty) pdfPara(k, 'Warranty', d.warranty);
  k.room(30); k.font('bold', 11, NAVY); k.text(`Thank you for choosing ${c.company}.`, M, k.y + 4);
  pdfFooter(k, `${c.company}  |  ${c.owner}, owner  |  ${c.phone}  |  Fully licensed and insured`);
  return doc.output('blob');
}
async function restockPDF() {
  const k = await newPdf(), { doc, M, R } = k, rows = restockRows(), all = restockAll();
  pdfHeader(k, 'Restock list', [restockName(), fmtDay(today()), plural(rows.length, 'item')]);
  const col = { item: M + 26, have: R - 96, buy: R - 6 };
  const head = () => { doc.setFillColor(236, 240, 247); doc.rect(M, k.y, R - M, 18, 'F'); k.font('bold', 9, GREY); k.text('Item', col.item, k.y + 12); k.text('Have', col.have, k.y + 12, { align: 'right' }); k.text('Buy', col.buy, k.y + 12, { align: 'right' }); k.y += 18; };
  head();
  rows.forEach(i => {
    k.font('normal', 10);
    const name = k.wrap(i.name + (i.size ? ', ' + i.size : ''), col.have - col.item - 60), sub = [all ? locName(i.loc) : '', i.bin].filter(Boolean).join('  |  '), h = name.length * 12 + (sub ? 12 : 0) + 10;
    if (k.y + h > 740) { doc.addPage(); k.y = M; head(); }
    doc.setDrawColor(...INK); doc.setLineWidth(0.9); doc.rect(M + 5, k.y + 5, 11, 11);
    k.font('normal', 10); doc.text(name, col.item, k.y + 14);
    if (sub) { k.font('normal', 8.5, GREY); k.text(sub, col.item, k.y + 14 + name.length * 12); }
    k.font('normal', 10); k.text(`${i.qty} ${i.unit || ''}`, col.have, k.y + 14, { align: 'right' });
    k.font('bold', 11, NAVY); k.text(`${restockQty(i)} ${i.unit || ''}`, col.buy, k.y + 14, { align: 'right' });
    k.y += h; k.rule(k.y, 0.5, [222, 227, 235]);
  });
  pdfFooter(k, `${S.cfg.company}  |  Suggested amounts bring each item back to twice its alert level.`);
  return doc.output('blob');
}

/* ================= settings ================= */
function settings() {
  const c = S.cfg, where = mode === 'cloud' ? (readOnly ? 'You’re viewing shared data. You have view-only access, so changes aren’t saved.' : 'Saved to this app’s shared database. Everyone with edit access sees the same jobs, invoices and stock on any device.') : 'Saved in this browser on this device only.';
  openSheet(() => sheetHead('Settings') + `<form class="sb" id="cfgform">
    <div class="box"><h3>Business</h3>
      <div class="two stack"><div class="f"><label for="cco">Company</label><input id="cco" value="${esc(c.company)}"></div><div class="f"><label for="cow">Owner</label><input id="cow" value="${esc(c.owner)}"></div></div>
      <div class="two stack"><div class="f"><label for="cph">Phone</label><input id="cph" type="tel" value="${esc(c.phone)}"></div><div class="f"><label for="cwe">Website</label><input id="cwe" type="url" value="${esc(c.web)}"></div></div>
      <div class="f"><label for="car">Service area</label><input id="car" value="${esc(c.area)}"></div></div>
    <div class="box"><h3>Invoicing</h3>
      <div class="two"><div class="f"><label for="cra">Labor rate, $ per hour</label><input id="cra" type="number" inputmode="decimal" min="0" value="${esc(c.rate)}"></div><div class="f"><label for="ctx">Tax on materials, %</label><input id="ctx" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(c.tax)}"></div></div>
      <p class="hint">Starts at 7% (Florida 6% plus Seminole County 1%). Check the current rate, or set 0 to leave tax off.</p></div>
    <div class="box"><h3>Quotes and reports</h3>
      <div class="f"><label for="cqd">Quotes are good for, days</label><input id="cqd" type="number" inputmode="numeric" min="1" step="1" value="${esc(c.quoteDays)}"></div>
      <div class="f"><label for="cqt">Terms printed on every quote</label><textarea id="cqt" rows="5">${esc(c.quoteTerms)}</textarea></div>
      <div class="f"><label for="cwa">Warranty note printed on completion reports</label><textarea id="cwa" rows="3" placeholder="Your own warranty wording. Left blank, reports print without one.">${esc(c.warranty)}</textarea></div></div>
    <div class="box"><h3>Crew</h3><div class="f"><label for="ccr">One name per line</label><textarea id="ccr" rows="4">${esc((c.crew || []).join('\n'))}</textarea></div></div>
    <div class="acts end"><button class="btn p" type="submit">Save settings</button></div>
    <div class="box danger"><h3>Data</h3><p class="hint">${where}</p>
      <div class="acts"><button type="button" class="btn" data-act="loadsample">Reset to sample data</button><button type="button" class="btn d" data-act="wipe">Clear all data</button></div></div>
  </form>`, { form: true });
}

/* ================= events ================= */
/* A: taps. Anything in CHANGES_DATA is blocked for view-only visitors. */
const CHANGES_DATA = new Set(['qty', 'deltask', 'addtask', 'delmat', 'buymat', 'usemats', 'undouse', 'deljob', 'delinv', 'delitem', 'delloc', 'buyline', 'buyall', 'buyneed', 'move', 'invstatus', 'loadsample', 'wipe', 'approvequote', 'addreceipt', 'delreceipt', 'delphoto', 'restock', 'delcust']);
const A = {
  settings, pricebook: priceBook, sharebiz: shareBiz, shopping: shoppingSheet, lowlist: () => restockSheet('all'), restocklist: el => restockSheet(el.dataset.id),
  close: closeSheet, back,
  customers: customersSheet, cust: el => openCust(el.dataset.id), newcust: () => custForm(), editcust: el => custForm(el.dataset.id),
  delcust: el => { if (!sure(el, 'Tap again to delete')) return; const id = el.dataset.id; S.jobs.filter(j => j.customerId === id).forEach(j => { delete j.customerId; put('jobs', j); }); drop('customers', id); STACK.pop(); if (STACK.length && STACK[STACK.length - 1].tag === 'cust') STACK.pop(); if (STACK.length) { STACK.push({}); back(); } else closeSheet(); toast('Customer deleted.'); },
  quotes: () => { UI.invFilter = 'quote'; saveUI(); go('invoices'); },
  newquote: el => invForm(null, el.dataset.job, 'quote'),
  approvequote: el => {
    const v = invById(el.dataset.id); if (!v || !isQuote(v)) return;
    const j = jobById(v.jobId);
    Object.assign(v, { status: 'draft', approvedOn: today(), date: today(), due: addDays(14) }); put('invoices', v);
    if (j) { syncJobMats(j, v); put('jobs', j); }
    refreshSheet(); toast('Quote approved. It’s now a draft invoice and its materials are on the job.');
  },
  report: el => reportSheet(el.dataset.id),
  pdfreport: el => { const j = jobById(el.dataset.id); if (j) download(el, () => reportPDF(j), `Rowland-Plumbing-report-${j.customer || j.title}.pdf`); },
  copyreport: el => { const j = jobById(el.dataset.id); if (j) copyText(reportText(j), 'Report copied.'); },
  photo: el => photoSheet(el.dataset.id, el.dataset.p),
  delphoto: el => {
    if (!sure(el, 'Tap again to delete')) return;
    const j = jobById(el.dataset.id), pid = el.dataset.p; dropPhoto(el.dataset.id, pid);
    if (j && (j.receipts || []).some(r => r.photo === pid)) { j.receipts.forEach(r => { if (r.photo === pid) r.photo = ''; }); put('jobs', j); }
    back(); toast('Photo deleted.');
  },
  addreceipt: el => {
    const id = el.dataset.id, j = jobById(id), amt = Math.round(num($('#rcamt').value) * 100) / 100; if (!j) return;
    if (amt <= 0) { toast('Enter the total paid.'); $('#rcamt').focus(); return; }
    const p = RC[id] ? addPhoto(id, 'receipt', RC[id]) : null; delete RC[id];
    j.receipts = (j.receipts || []).concat({ id: uid(), vendor: $('#rcvendor').value.trim(), amount: amt, date: $('#rcdate').value || today(), note: $('#rcnote').value.trim(), photo: p ? p.id : '' });
    put('jobs', j); ['rcvendor', 'rcamt', 'rcnote'].forEach(k => { $('#' + k).value = ''; }); refreshSheet(); toast('Receipt added.');
  },
  delreceipt: el => { const j = jobById(el.dataset.id); if (!j) return; const r = (j.receipts || []).find(x => x.id === el.dataset.r); if (r && r.photo) dropPhoto(j.id, r.photo); j.receipts = (j.receipts || []).filter(x => x.id !== el.dataset.r); put('jobs', j); refreshSheet(); },
  clearrc: el => { delete RC[el.dataset.id]; refreshSheet(); },
  restock: el => { const i = itemById(el.dataset.id), n = num(el.dataset.n); if (!i || n <= 0) return; i.qty = round(num(i.qty) + n); put('items', i); refreshSheet(); toast(`Added ${n} to ${locName(i.loc)}.`); },
  pdfrestock: el => download(el, restockPDF, `Rowland-Plumbing-restock-${restockName()}.pdf`),
  copyrestock: () => copyText(restockText(), 'Restock list copied.'),
  newjob: el => jobForm(null, el.dataset.cust), editjob: el => jobForm(el.dataset.id), job: el => openJob(el.dataset.id),
  newinv: el => invForm(null, el.dataset.job), editinv: el => invForm(el.dataset.id), inv: el => openInv(el.dataset.id), shareinv: el => shareInvoice(el.dataset.id),
  newloc: () => locForm(), editloc: el => locForm(el.dataset.id), newitem: () => itemForm(), item: el => itemForm(el.dataset.id),
  jobfilter: el => { UI.jobFilter = el.dataset.k; saveUI(); render(); },
  invfilter: el => { UI.invFilter = el.dataset.k; saveUI(); render(); },
  locfilter: el => { UI.loc = el.dataset.k; saveUI(); render(); },
  toggle: el => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
  loctype: el => { $$('[data-act=loctype]').forEach(b => b.setAttribute('aria-pressed', b === el)); $('#ltype').value = el.dataset.k; },
  uselocal: () => startLocal(),

  qty: el => { const i = itemById(el.dataset.id); if (!i) return; i.qty = Math.max(0, round(num(i.qty) + num(el.dataset.d))); put('items', i); render(); },
  addtask: el => {
    const name = $('#taskname').value.trim(); if (!name) { $('#taskname').focus(); return; }
    const j = jobById(el.dataset.id); if (!j) return;
    const diff = $('#taskdiff').value;
    j.tasks = (j.tasks || []).concat({ id: uid(), name, diff, hrs: num($('#taskhrs').value) || DIFF[diff].hrs, done: false });
    put('jobs', j); $('#taskname').value = ''; $('#taskhrs').value = ''; refreshSheet(); $('#taskname').focus();
  },
  deltask: el => { const j = jobById(el.dataset.id); if (!j) return; j.tasks = j.tasks.filter(t => t.id !== el.dataset.t); put('jobs', j); refreshSheet(); },
  delmat: el => { const j = jobById(el.dataset.id); if (!j) return; const m = j.mats.find(x => x.id === el.dataset.m); if (m && m.used) undoUse(j, m.id); j.mats = j.mats.filter(x => x.id !== el.dataset.m); put('jobs', j); refreshSheet(); },
  buymat: el => { const j = jobById(el.dataset.id), m = j && j.mats.find(x => x.id === el.dataset.m); if (!m) return; const short = round(num(m.qty) - onHand(m.name, m.size).qty); if (short > 0) buy(locById(j.loc) ? j.loc : (sortedLocs()[0] || {}).id, m, short); refreshSheet(); },
  usemats: el => { const j = jobById(el.dataset.id); if (!j) return; const r = useMaterials(j); refreshSheet(); toast(r.used ? `Took ${plural(r.used, 'material')} out of inventory.` : 'Nothing in stock to use yet.'); },
  undouse: el => { const j = jobById(el.dataset.id); if (!j) return; undoUse(j, el.dataset.m); refreshSheet(); toast('Put back in inventory.'); },
  deljob: el => { if (!sure(el, 'Tap again to delete this job')) return; dropJobPhotos(el.dataset.id); invoicesOf(el.dataset.id).forEach(v => drop('invoices', v.id)); drop('jobs', el.dataset.id); closeSheet(); toast('Job deleted.'); },

  terms: el => { $('#vdue').value = addDays(num(el.dataset.n), $('#vdate').value || today()); },
  copymats: () => copyFromJob(false),
  delline: el => { DRAFT.lines = DRAFT.lines.filter(l => l.id !== el.dataset.l); paintLines(); },
  invstatus: el => { const v = invById(el.dataset.id); if (!v) return; v.status = el.dataset.s; if (v.status === 'paid') v.paidOn = today(); else delete v.paidOn; put('invoices', v); refreshSheet(); toast(v.status === 'paid' ? 'Marked paid.' : 'Marked unpaid.'); },
  buyline: el => { const v = invById(el.dataset.id), l = v && v.lines.find(x => x.id === el.dataset.l); if (!l) return; const short = round(num(l.qty) - onHand(l.name, l.size).qty); if (short > 0) buy($('#buyloc').value, l, short); refreshSheet(); },
  buyall: el => {
    const v = invById(el.dataset.id), loc = $('#buyloc').value; if (!v || !locById(loc)) return;
    const j = jobById(v.jobId); let n = 0;
    v.lines.forEach(l => { const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); if (m && m.used) return; const short = round(num(l.qty) - onHand(l.name, l.size).qty); if (short > 0) { addStock(loc, l, short); n++; } });
    refreshSheet(); toast(`Added ${plural(n, 'item')} to ${locName(loc)}.`);
  },
  delinv: el => { if (!sure(el, 'Tap again to delete')) return; drop('invoices', el.dataset.id); closeSheet(); toast('Deleted.'); },
  pdfinv: el => { const v = invById(el.dataset.id); if (!v) return; const j = jobById(v.jobId) || {}; download(el, () => invoicePDF(v), `Rowland-Plumbing-${isQuote(v) ? 'quote' : 'invoice'}-${v.num || 'draft'}-${j.customer || 'summary'}.pdf`); },
  copyinv: el => { const v = invById(el.dataset.id); if (v) copyText(invoiceText(v), isQuote(v) ? 'Quote copied.' : 'Invoice summary copied.'); },

  buyneed: el => { const n = toBuy().find(x => x.key === el.dataset.k); if (n) buy($('#buyloc').value, n, n.short); refreshSheet(); },
  copyshop: () => copyText(`${S.cfg.company} shopping list\n` + toBuy().map(n => `- ${n.short} ${n.unit} ${n.name}${n.size ? ', ' + n.size : ''}`).join('\n'), 'Shopping list copied.'),
  move: el => {
    const i = itemById(el.dataset.id), to = $('#moveto').value, q = Math.min(num($('#moveqty').value), num(i ? i.qty : 0));
    if (!i || !locById(to) || q <= 0) { toast('Enter how many to move.'); return; }
    i.qty = round(num(i.qty) - q); put('items', i); addStock(to, i, q); closeSheet(); toast(`Moved ${q} to ${locName(to)}.`);
  },
  delitem: el => { if (!sure(el, 'Tap again to delete')) return; drop('items', el.dataset.id); closeSheet(); toast('Item deleted.'); },
  delloc: el => { if (!sure(el, 'Tap again to delete')) return; const id = el.dataset.id; S.items.filter(i => i.loc === id).forEach(i => drop('items', i.id)); drop('locs', id); UI.loc = 'all'; saveUI(); closeSheet(); toast('Inventory deleted.'); },

  pkpick: el => { const id = el.dataset.pid, p = PK[id], it = FLAT[+el.dataset.i]; if (!p || !it) return; Object.assign(p, { c: it.ci, s: it.si, i: it.fi, z: it.sizes[0].z, query: '' }); pkPaint(id); if (p.onPick) p.onPick(); const q = document.getElementById(id + '-q'); if (q) q.focus({ preventScroll: true }); },
  pkadd: el => { const id = el.dataset.pid, val = pkValue(id); if (!val) { toast('Pick an item, or choose Other and type its name.'); return; } if (val.qty <= 0) { toast('Enter a quantity.'); return; } Object.assign(PK[id], { i: '', z: '', q: 1, custom: '' }); if (PKCB[id]) PKCB[id](val); pkPaint(id); },

  pdfbiz: el => download(el, businessPDF, 'Rowland-Plumbing-services.pdf'),
  copybiz: () => copyText($('#bizmsg').value, 'Message copied. Paste it into a text or email.'),
  loadsample: el => { if ((S.jobs.length || S.items.length) && !sure(el, 'Tap again to replace everything')) return; replaceAll(sampleData()); cloudEmpty = false; closeSheet(); toast('Sample data loaded.'); },
  wipe: el => { if (!sure(el, 'Tap again to clear everything')) return; replaceAll({ jobs: [], invoices: [], locs: [], items: [], customers: [], cfg: { ...S.cfg, sample: false } }); UI.loc = 'all'; closeSheet(); toast('All data cleared.'); }
};

/* C: selects and checkboxes that save as soon as they change. */
const C = {
  jobstatus: el => {
    const j = jobById(el.dataset.id); if (!j) return;
    j.status = el.value; let msg = `Status set to ${JOB_STATUS[j.status]}.`;
    if (j.status === 'done') j.doneOn = j.doneOn || today(); else delete j.doneOn;
    if (j.status === 'done') { const r = useMaterials(j); msg = 'Job complete.' + (r.used ? ` Took ${plural(r.used, 'material')} out of inventory.` : '') + (r.short ? ` ${r.short} not in stock, left unused.` : ''); }
    put('jobs', j); refreshSheet(); toast(msg);
  },
  tasktoggle: el => {
    const j = jobById(el.dataset.id), t = j && j.tasks.find(x => x.id === el.dataset.t); if (!t) return;
    t.done = el.checked; if (t.done && j.status === 'scheduled') j.status = 'active';
    put('jobs', j); refreshSheet();
    if (t.done && progress(j).pct === 100 && j.status !== 'done') toast('All tasks done. Set the job to Complete to wrap it up.');
  },
  jobtemplate: el => { const j = jobById(el.dataset.id); if (!j || !el.value) return; applyTemplate(j, el.value); put('jobs', j); toast(`Added the ${el.value} template.`); refreshSheet(); },
  jobcust: el => { const c = custById(el.value); if (!c) return; $('#jcust').value = c.name; $('#jphone').value = c.phone || ''; if (c.address && !$('#jaddr').value.trim()) $('#jaddr').value = c.address; },
  restockloc: el => { UI.restockLoc = el.value; refreshSheet(); },
  formtemplate: el => { const t = $('#jtitle'); if (el.value && !t.value.trim()) t.value = el.value; },
  invjob: () => { if ($('#invform').dataset.new && !DRAFT.lines.length) copyFromJob(true); else { readDraft(); paintJobHint(); } }
};
const CHANGE_SAVES = new Set(['jobstatus', 'tasktoggle', 'jobtemplate']);
const viewOnly = () => { toast('You have view-only access. Ask the owner for edit access to make changes.'); };

/* F: form submits. */
/* Keep a job's material list in step with what its invoice bills. */
function syncJobMats(j, v) {
  j.mats = j.mats || [];
  (v.lines || []).forEach(l => { const m = j.mats.find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); if (!m) j.mats.push({ id: uid(), name: l.name, size: l.size, qty: num(l.qty), unit: l.unit, used: false }); else if (!m.used && num(l.qty) > num(m.qty)) m.qty = num(l.qty); });
}
const F = {
  custform: f => {
    const name = $('#cname').value.trim(); if (!name) { $('#cname').focus(); return; }
    const old = f.dataset.id ? custById(f.dataset.id) : null, saved = old && !old.virtual;
    if (S.customers.some(c => nameKey(c.name) === nameKey(name) && !(saved && c.id === old.id))) { toast('There’s already a customer with that name.'); return; }
    const jobs = old ? custJobs(old) : [];
    const c = { ...(saved ? realCust(old.id) : { id: uid(), ts: Date.now() }), name, phone: $('#cphone').value.trim(), email: $('#cemail').value.trim(), address: $('#caddr').value.trim(), notes: $('#cnotes').value.trim() };
    put('customers', c);
    jobs.forEach(j => { if (j.customerId === c.id && j.customer === c.name) return; j.customerId = c.id; j.customer = c.name; if (c.phone && !j.phone) j.phone = c.phone; put('jobs', j); });
    STACK.pop(); if (STACK.length && STACK[STACK.length - 1].tag === 'cust') STACK.pop();
    openCust(c.id); toast('Customer saved.');
  },
  jobform: f => {
    const ex = jobById(f.dataset.id), j = ex || { id: f.dataset.id, ts: Date.now(), tasks: [], mats: [] };
    const title = $('#jtitle').value.trim(); if (!title) { $('#jtitle').focus(); return; }
    let start = $('#jstart').value, end = $('#jend').value; if (start && end && end < start) end = start;
    Object.assign(j, { title, customer: $('#jcust').value.trim(), phone: $('#jphone').value.trim(), address: $('#jaddr').value.trim(), desc: $('#jdesc').value.trim(), status: $('#jstat').value, loc: $('#jloc').value, start, end, crew: $$('[data-crew][aria-pressed=true]', f).map(b => b.dataset.crew) });
    if (!ex && $('#jt').value) applyTemplate(j, $('#jt').value);
    linkCustomer(j, $('#jcid').value);
    if (j.status === 'done') { j.doneOn = j.doneOn || today(); useMaterials(j); } else delete j.doneOn;
    put('jobs', j); closeSheet(); if (UI.tab !== 'jobs') go('jobs'); openJob(j.id); toast(ex ? 'Job saved.' : 'Job created.');
  },
  invform: () => {
    readDraft();
    const j = jobById(DRAFT.jobId); if (!j) { toast('Choose the job this invoice is for.'); $('#vjob').focus(); return; }
    DRAFT.lines = DRAFT.lines.filter(l => num(l.qty) > 0);
    if (DRAFT.status === 'paid') DRAFT.paidOn = DRAFT.paidOn || today(); else delete DRAFT.paidOn;
    const v = clone(DRAFT); put('invoices', v);
    if (isQuote(v)) { closeSheet(); if (UI.tab !== 'invoices') go('invoices'); openInv(v.id); toast('Quote saved. Share it as a PDF, then approve it when the customer says yes.'); return; }
    syncJobMats(j, v);
    put('jobs', j); closeSheet(); if (UI.tab !== 'invoices') go('invoices'); openInv(v.id); toast('Invoice saved. Its materials are on the job too.');
  },
  locform: f => {
    const name = $('#lname').value.trim(); if (!name) { $('#lname').focus(); return; }
    const l = { ...(locById(f.dataset.id) || { id: f.dataset.id, ts: Date.now() }), name, type: $('#ltype').value, note: $('#lnote').value.trim() };
    put('locs', l); UI.loc = l.id; saveUI(); closeSheet(); if (UI.tab !== 'inventory') go('inventory'); toast('Inventory saved.');
  },
  itemform: f => {
    const val = pkValue('item'); if (!val) { toast('Pick an item, or choose Other and type its name.'); return; }
    const id = f.dataset.id, loc = $('#iloc').value;
    const fields = { loc, name: val.name, size: val.size, qty: round(Math.max(0, val.qty)), unit: val.unit, cat: val.cat, sub: val.sub, min: num($('#imin').value), len: num($('#ilen').value), cost: num($('#icost').value) || val.price, bin: $('#ibin').value.trim() };
    const same = S.items.find(x => x.id !== id && x.loc === loc && keyOf(x.name, x.size) === keyOf(val.name, val.size));
    if (id) { if (same) { toast(`${locName(loc)} already has this item. Use Move to combine them.`); return; } put('items', { ...itemById(id), ...fields }); toast('Item saved.'); }
    else if (same) { same.qty = round(num(same.qty) + fields.qty); if (fields.min) same.min = fields.min; if (fields.bin) same.bin = fields.bin; put('items', same); toast(`Added ${fields.qty} to the ${val.name} already in ${locName(loc)}.`); }
    else { put('items', { id: uid(), ...fields }); toast(`Added to ${locName(loc)}.`); }
    closeSheet();
  },
  cfgform: () => {
    const web = $('#cwe').value.trim();
    Object.assign(S.cfg, { company: $('#cco').value.trim() || BIZ.company, owner: $('#cow').value.trim(), phone: $('#cph').value.trim(), web: /^https:\/\//.test(web) ? web : BIZ.web, area: $('#car').value.trim(), rate: num($('#cra').value), tax: num($('#ctx').value), crew: $('#ccr').value.split('\n').map(s => s.trim()).filter(Boolean),
      quoteDays: Math.max(1, Math.round(num($('#cqd').value)) || 30), quoteTerms: $('#cqt').value.trim(), warranty: $('#cwa').value.trim() });
    putCfg(); closeSheet(); toast('Settings saved.');
  }
};

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { if (STACK.length) closeSheet(); go(tab.dataset.tab); return; }
  const el = e.target.closest('[data-act]');
  if (!el || !A[el.dataset.act]) return;
  e.preventDefault();
  if (readOnly && CHANGES_DATA.has(el.dataset.act)) return viewOnly();
  A[el.dataset.act](el);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.type === 'file' && el.dataset.photo) return onPhotoPick(el);
  if (el.dataset.pk) return pkChange(el);
  const fn = C[el.dataset.change]; if (!fn) return;
  if (readOnly && CHANGE_SAVES.has(el.dataset.change)) { viewOnly(); refreshSheet(); return; }
  fn(el);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'jobq') { UI.jobQuery = el.value; $('#joblist').innerHTML = jobList(); }
  else if (el.id === 'itemq') { UI.itemQuery = el.value; $('#itemlist').innerHTML = itemGroups(); $('#locsum').innerHTML = locSummary(); }
  else if (el.id === 'pbq') $('#pblist').innerHTML = priceBookList(el.value);
  else if (el.id === 'custq') { custQuery = el.value; $('#custlist').innerHTML = custList(); }
  else if (el.dataset.pkq) { const id = el.dataset.pkq; PK[id].query = el.value; document.getElementById('pkr-' + id).innerHTML = pkResults(id); }
  else if (el.dataset.pkv) PK[el.dataset.pkv][el.dataset.k] = el.value;
  else if (el.dataset.line) { const l = DRAFT.lines.find(x => x.id === el.dataset.line); if (!l) return; l[el.dataset.k] = num(el.value); $('[data-linetotal]', el.closest('.ln')).textContent = usd(num(l.qty) * num(l.price)); paintTotals(); }
  else if (el.id === 'vhours' || el.id === 'vrate') paintTotals();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const fn = F[e.target.id]; if (!fn) return;
  if (readOnly) return viewOnly();
  fn(e.target);
});
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.k; if (k) OPEN[k] = e.target.open; }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && STACK.length) back();
  else if (e.key === 'Enter' && e.target.id === 'taskname') { e.preventDefault(); const b = $('[data-act=addtask]'); if (b) b.click(); }
  else if (e.key === 'Enter' && e.target.dataset && (e.target.dataset.pkq || e.target.dataset.pkv) && !PK[e.target.dataset.pkq || e.target.dataset.pkv].inline) e.preventDefault();
});
$('#scrim').addEventListener('click', e => { const top = STACK[STACK.length - 1]; if (e.target.id === 'scrim' && top && !top.form) closeSheet(); });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== UI.tab) { UI.tab = h; render(); } });

/* ================= start-up ================= */
function startLocal() {
  UNSUB.splice(0).forEach(off => { try { off(); } catch (e) { /* already closed */ } });
  DB = null; PEND.clear(); mode = 'local'; loadSlow = false;
  S = loadLocal(); S.cfg = { ...DEF_CFG, ...(S.cfg || {}) };
  COLS.forEach(c => { if (!Array.isArray(S[c])) S[c] = []; });
  saveLocal(); render();
}
/* Shared database: subscribe once per collection, show data as soon as every collection has answered. */
function startCloud(db) {
  const got = {}, fresh = {}, all = [...COLS, 'meta'];
  let entered = false;
  const slow = setTimeout(() => { if (!entered) { loadSlow = true; render(); } }, 10000);
  const update = (key, isFresh) => {
    if (mode === 'local') return;
    if (isFresh) fresh[key] = true;
    if (!entered) {
      if (!all.every(k => k in got)) return;
      entered = true; clearTimeout(slow); DB = db; mode = 'cloud'; loadSlow = false;
      COLS.forEach(c => applySnap(c, got[c]));
    } else if (key !== 'meta') applySnap(key, got[key]);
    if (!PEND.has('meta/settings')) S.cfg = { ...DEF_CFG, ...(got.meta || {}) };
    cloudFresh = all.every(k => fresh[k]);
    cloudEmpty = cloudFresh && !got.meta && COLS.every(c => !S[c].length);
    render(); refreshSheet();
  };
  const failed = () => { if (!entered) { clearTimeout(slow); startLocal(); } else { readOnly = true; cloudFresh = false; syncLabel(); toast('Lost the connection to your saved data. Reload to try again.'); } };
  COLS.forEach(c => UNSUB.push(db.collection(c).onSnapshot(snap => {
    got[c] = snap.docs.map(d => ({ ...clone(d.data() || {}), id: d.id }));
    update(c, !snap.metadata.fromCache);
  }, failed)));
  UNSUB.push(db.doc('meta/settings').onSnapshot(snap => {
    got.meta = snap.exists ? clone(snap.data()) : null;
    update('meta', !snap.metadata.fromCache);
  }, failed));
}
async function start() {
  $('#mark').src = window.RP_MARK;
  const h = location.hash.slice(1); if (TABS.includes(h)) UI.tab = h;
  const claude = window.claude;
  if (!claude || typeof claude.use !== 'function') return startLocal();
  render();
  const use = name => Promise.resolve().then(() => claude.use(name)).catch(() => null);
  use('downloads').then(d => { DL = d; const m = $('#dlmsg'); if (d && m && STACK.length && !STACK[STACK.length - 1].form) { const el = $('#sheet'), y = el.scrollTop; el.innerHTML = STACK[STACK.length - 1].render(); el.scrollTop = y; } });
  const [db, user] = await Promise.all([use('db'), use('user')]);
  if (!db) return startLocal();
  try { canWrite = user ? await user.can('data.write') : null; } catch (e) { canWrite = null; }
  readOnly = canWrite === false;
  startCloud(db);
}
start();
}
