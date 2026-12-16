'use strict';
/* RP Manager: jobs, invoices and inventory for Rowland Plumbing.
   Sections: helpers · price book · state and saving · derived data · stock moves ·
   views · sheets · material picker · job · invoice and estimate · inventory · sharing and PDFs ·
   customers · photos · receipts · completion report · restock · settings · events · start-up */
{
const { business: BIZ, services: SERVICES, templates: TEMPLATES } = window.RP_CONTENT;
const LOGO = window.RP_LOGO, LOCKUP = window.RP_LOCKUP || window.RP_LOGO;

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
/* One saved formatter per date style. Making a new one for every row was the slowest part of a long list. */
const DFMT = {}, dfmt = (k, o) => DFMT[k] || (DFMT[k] = new Intl.DateTimeFormat('en-US', o));
const fmtDay = s => { const d = parseDate(s); return d ? dfmt('day', { weekday: 'short', month: 'short', day: 'numeric' }).format(d) : ''; };
const fmtTime = s => { const d = parseDate(s); return d && s.length > 10 ? dfmt('time', { hour: 'numeric', minute: '2-digit' }).format(d) : ''; };
const nearDay = s => { const d = dayOf(s); return d === today() ? 'Today' : d === addDays(1) ? 'Tomorrow' : d === addDays(-1) ? 'Yesterday' : ''; };
const relDay = s => nearDay(s) || fmtDay(s);
const fmtLong = s => { const d = parseDate(s); return d ? dfmt('long', { month: 'short', day: 'numeric', year: 'numeric' }).format(d) : ''; };
const shortDay = s => { const d = parseDate(s); return nearDay(s) || (d ? dfmt('short', { month: 'short', day: 'numeric' }).format(d) : ''); };

const ICON = {
  portal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  garage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8M7 17h10"/></svg>',
  storage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 7 0 0 1-11.3 6.4L4 20l1.4-3.7A7 7 0 0 1 4 12a8 7 0 0 1 16 0z"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg>'
};

/* ================= price book ================= */
const FLAT = [], BYNAME = {};
const KINDS = { material: 'Material', tool: 'Tool', equipment: 'Equipment', safety: 'Safety Gear' };
const KIND_HEADS = { material: 'Materials', tool: 'Tools', equipment: 'Equipment', safety: 'Safety Gear' };
const CATALOG0 = JSON.parse(JSON.stringify(CATALOG));
const PBR = (typeof CATALOG_RENAMES !== 'undefined' && CATALOG_RENAMES) || { cat: {}, type: {}, item: {} };
function buildFlat() {
  FLAT.length = 0; Object.keys(BYNAME).forEach(k => delete BYNAME[k]);
  CATALOG.forEach(([, cat, types, kind], ci) => types.forEach(([sub, items], si) => items.forEach(str => {
    const [n, u, sizeStr] = str.split('|');
    const sizes = sizeStr.split(',').map(p => { const i = p.lastIndexOf('='); const v = num(p.slice(i + 1)); return { z: p.slice(0, i), p: v, base: v }; });
    const it = { fi: FLAT.length, ci, si, n, u, sizes, cat, sub, kind: kind || 'material', hay: [n, sub, cat, sizes.map(s => s.z).join(' ')].join(' ').toLowerCase() };
    FLAT.push(it); BYNAME[n.toLowerCase()] = it;
  })));
  Object.entries(PBR.item).forEach(([o, m]) => { const t = BYNAME[m.n.toLowerCase()]; if (t && !BYNAME[o]) BYNAME[o] = t; });
}
buildFlat();
/* Rebuild the Category and Type menus from the built-in list plus the owner's edits (renamed, hidden, added). */
let CAT_SIG = null;
function applyCatalogEdits() {
  const e = catEdits(), sig = JSON.stringify(e); if (sig === CAT_SIG) return; CAT_SIG = sig;
  const out = [];
  CATALOG0.forEach(c0 => {
    if (e.hide.includes('c:' + c0[1])) return;
    const types = c0[2].filter(t => !e.hide.includes('t:' + c0[1] + '|' + t[0])).map(t => [e.renT[c0[1] + '|' + t[0]] || t[0], [...t[1]]]);
    if (types.length) out.push([c0[0], e.ren[c0[1]] || c0[1], types, c0[3]]);
  });
  e.add.forEach(a => { if (!out.some(c => c[1] === a.name)) out.push(['my', a.name, [], a.kind || 'material']); });
  e.addT.forEach(t => { const c = out.find(x => x[1] === t.cat); if (c && !c[2].some(x => x[0] === t.name)) c[2].push([t.name, []]); });
  CATALOG.length = 0; out.filter(c => c[2].length).forEach(c => CATALOG.push(c));
  buildFlat(); PB_SIG = '';
}
const catalogItem = name => BYNAME[String(name || '').toLowerCase()];
const pbKey = (n, z) => String(n).toLowerCase() + '|' + String(z || '');
/* Apply the owner's own prices and added items from settings onto the built-in price book. */
let PB_SIG = '';
function applyPriceBook() {
  const prices = (S.cfg && S.cfg.prices) || {}, mine = (S.cfg && S.cfg.myItems) || [];
  const sig = JSON.stringify([prices, mine]); if (sig === PB_SIG) return; PB_SIG = sig;
  for (let k = FLAT.length - 1; k >= 0; k--) { const it = FLAT[k]; if (!it.mine) continue;
    const list = CATALOG[it.ci] && CATALOG[it.ci][2][it.si] && CATALOG[it.ci][2][it.si][1]; if (list) { const j = list.indexOf(it.str); if (j >= 0) list.splice(j, 1); }
    FLAT.splice(k, 1); delete BYNAME[it.n.toLowerCase()]; }
  mine.forEach(m => {
    const ci = CATALOG.findIndex(c => c[1] === m.cat), si = ci >= 0 ? CATALOG[ci][2].findIndex(t => t[0] === m.sub) : -1;
    if (si < 0 || !m.n || BYNAME[m.n.toLowerCase()]) return;
    const sizes = (m.sizes && m.sizes.length ? m.sizes : [{ z: '', p: 0 }]).map(x => ({ z: String(x.z || ''), p: num(x.p), base: num(x.p) }));
    const str = m.n.replace(/\|/g, '/') + '|' + (m.u || 'ea') + '|';
    const it = { fi: 0, ci, si, n: m.n, u: m.u || 'ea', sizes, cat: m.cat, sub: m.sub, kind: catKind(CATALOG[ci]), mine: m.id, str, hay: [m.n, m.sub, m.cat, sizes.map(x => x.z).join(' ')].join(' ').toLowerCase() };
    CATALOG[ci][2][si][1].push(str); FLAT.push(it); BYNAME[m.n.toLowerCase()] = it;
  });
  FLAT.forEach((it, i) => { it.fi = i; it.sizes.forEach(z => { const o = prices[pbKey(it.n, z.z)]; z.p = o != null && o !== '' ? num(o) : z.base; }); });
}
const priceOf = (name, size) => { const it = catalogItem(name); if (!it) return 0; return (it.sizes.find(s => s.z === size) || it.sizes[0]).p; };

/* ================= state and saving ================= */
const QUOTE_TERMS = 'This estimate covers the work and materials listed. Material prices are estimates and can change with supplier pricing. If we find hidden conditions once work starts, like damaged or out-of-code piping, we will explain what we found and price it before doing any extra work.';
const PRIVACY = 'We keep your name, contact information and service address only to provide service, billing and warranty support. We never sell or share it.';
const OLD_CARD_FEE = '2.9% + $0.30 card fee applies.', CARD_FEE = '3.3% + $0.30 card fee applies.', STRIPE_PLACEHOLDER = 'https://buy.stripe.com/test_rowlandplumbing';
const DEF_CFG = { simple: true, cardFee: CARD_FEE, privacy: PRIVACY, email: 'mikerowlandplumbing@gmail.com', company: BIZ.company, owner: BIZ.owner, phone: BIZ.phone, web: BIZ.web, area: BIZ.area, rate: 125, tax: 7, crew: [], sample: false, quoteDays: 30, quoteTerms: QUOTE_TERMS, warranty: '', invStart: 10001, license: '', payNote: 'Thank you for your business.', payLink: '', wage: '', zelle: '', venmo: 'Mike-Rowland-21', cashapp: 'michaellrowland', checkTo: 'Rowland Plumbing', checkMail: '234 Cambridge Dr, Longwood, FL 32779', team: [] };
const COLS = ['jobs', 'invoices', 'locs', 'items', 'customers', 'flat', 'equip', 'punches', 'todos', 'buys', 'profiles'];
const DATA_KEY = 'rp-mgmt-data-v1', UI_KEY = 'rp-mgmt-ui-v1';
/* The Customer Portal keeps two more lists, loaded beside the rest but left out of backups: portal (the customer-safe copy of a job) and portalx (what the page reports back). */
const PORTAL_COLS = ['portal', 'portalx'];
let S = { jobs: [], invoices: [], locs: [], items: [], customers: [], flat: [], equip: [], punches: [], books: [], portal: [], portalx: [], cfg: { ...DEF_CFG } };

let UPD_T = 0;
let mode = 'loading';            // loading | cloud | local
let DB = null, DL = null;        // shared database and downloads, when this view has them
let SYNC_ERR = '', canWrite = null, readOnly = false, cloudFresh = false, cloudEmpty = false, loadSlow = false;
const UNSUB = [];

/* The built-in job templates, as Services the owner can edit. */
function tplServices() {
  return Object.entries(TEMPLATES).map(([name, t], i) => {
    const tasks = t.tasks.map(([n, diff, hrs], k) => ({ id: 'st' + i + '-' + k, name: n, diff, hrs }));
    const mats = t.mats.map(([n, size, qty], k) => { const it = catalogItem(n); return { id: 'sm' + i + '-' + k, name: n, size: size || '', qty, unit: it ? it.u : 'ea' }; });
    const hrs = round(tasks.reduce((a, x) => a + num(x.hrs), 0));
    const matCost = mats.reduce((a, m) => a + num(m.qty) * priceOf(m.name, m.size), 0);
    return { id: 'svc-std-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), ts: 100 + i, name, price: Math.round((hrs * num(S.cfg.rate || DEF_CFG.rate) + matCost) / 5) * 5, hrs, note: '', tasks, mats };
  });
}
const sampleData = () => { const d = { ...window.RP_TEST_SAMPLE_FN({ at, addDays, today, catalogItem, priceOf }), cfg: { ...DEF_CFG, crew: ['Mike', 'John', 'Luis'], sample: true, tplSeeded: true, tplVer: 3 } }; d.flat = d.flat.concat(tplServices()); return d; };
if (window.RP_TEST_SAMPLE) window.RP_DBG = { get S() { return S; }, FLAT, archTask: () => archTask(), render: () => render(), invoicePDF: v => invoicePDF(v), put: (c, o) => put(c, o), drop: (c, i) => drop(c, i), isClerk: () => isClerk(), isStaff: () => isStaff() };
/* Existing data gets the templates once, as services. */
let TPL_BUSY = false;
const TPL_VER = 3;   /* bump to add new standard services to existing data (never duplicates a name) */
function seedServices() {
  if (TPL_BUSY || num(S.cfg.tplVer) >= TPL_VER || mode === 'loading' || readOnly || cloudEmpty || !isOwner()) return;
  TPL_BUSY = true;
  setTimeout(() => { const have = new Set(S.flat.map(f => String(f.name).toLowerCase())); tplServices().forEach(f => { if (!have.has(f.name.toLowerCase())) put('flat', f); }); S.cfg.tplSeeded = true; S.cfg.tplVer = TPL_VER; putCfg(); TPL_BUSY = false; render(); }, 0);
}

function loadLocal() {
  try { const o = JSON.parse(localStorage.getItem(DATA_KEY) || 'null'); if (o && Array.isArray(o.jobs)) return o; } catch (e) { /* storage blocked or empty */ }
  return window.RP_TEST_SAMPLE ? sampleData() : freshData(tplServices(), { ...DEF_CFG });
}
function saveLocal() {
  if (mode !== 'local') return;
  try { localStorage.setItem(DATA_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: keep working in memory */ }
}

/* Shared database writes: one at a time per document, four documents at once, newest state wins. */
const PEND = new Map(), FLYING = new Set(), TOUCHED = new Set(), PCOPY = new Map();
/* The copy of a record that is still waiting to save. Made once per save, so a big restore doesn't copy everything again on every sync. */
const pendCopy = p => { const v = PEND.get(p), old = PCOPY.get(p); if (old && old[0] === v) return old[1]; const o = clone(v); PCOPY.set(p, [v, o]); return o; };
const FATAL = ['invalid_argument', 'transform_error', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'];
function write(path, data) {
  if (mode !== 'cloud' || !DB) return;
  TOUCHED.add(path);
  PEND.set(path, data === null ? null : clone(data));
  syncLabel(); pump();
}
function pump() {
  if (typeof NET !== 'undefined' && NET.off && navigator.onLine === false) return;
  for (const path of PEND.keys()) { if (FLYING.size >= 4) break; if (!FLYING.has(path)) send(path); }
}
async function send(path) {
  FLYING.add(path);
  const data = PEND.get(path);
  let ok = false, fatal = '', lastErr = '';
  for (let i = 0; i < 4 && !ok && !fatal && DB; i++) {
    try { const ref = DB.doc(path); if (data === null) await ref.delete(); else await ref.set(data); ok = true; }
    catch (e) { const code = e && e.code; lastErr = (e && (e.message || code)) || ''; if (FATAL.includes(code)) fatal = code; else await sleep(500 * (i + 1) + Math.random() * 400); }
  }
  FLYING.delete(path);
  if (!ok && !fatal && netErr(lastErr)) { netDown(); syncLabel(); if (NET.tries === 0) { NET.tries = 1; setTimeout(netRetry, 8000); } return; }
  if (ok && NET.off && navigator.onLine !== false) netUp();
  if (PEND.get(path) === data) PEND.delete(path);
  if (!PEND.has(path)) PCOPY.delete(path);
  if (fatal === 'quota_exceeded') toast('Storage is full. Delete old records to make room.');
  else if (fatal && canWrite !== true) { setReadOnly(); return; }
  else if (fatal || !ok) { SYNC_ERR = lastErr || SYNC_ERR; console.log('RP save failed:', path, lastErr); toast(/JWT|token|expired|auth/i.test(lastErr) ? 'You were signed out. Close and reopen the app, then sign in again.' : `Couldn’t save that change${lastErr ? ` (${lastErr.slice(0, 80)})` : ''}. Check your connection and try again.`); }
  syncLabel(); pump();
}
function setReadOnly() {
  if (readOnly) return;
  readOnly = true; PEND.clear(); PCOPY.clear();
  toast('You have view-only access, so changes aren’t saved.');
  syncLabel();
}
/* Every sync used to copy every record in the list, so one save meant thousands of copies once there were years of records.
   Now a record is copied again only when the saved version changed, or when this device changed it (so a save that
   failed still falls back to what is really saved). */
const COPIES = {};
function snapDocs(col, snap) {
  const was = COPIES[col] || new Map(), now = COPIES[col] = new Map();
  return snap.docs.map(d => {
    const src = d.data() || {}, old = was.get(d.id), path = `${col}/${d.id}`;
    const pend = PEND.has(path);   // still saving: the list shows the waiting copy, so nothing new is needed here yet
    const obj = old && (pend || (old[0] === src && !TOUCHED.has(path))) ? old[1] : { ...clone(src), id: d.id };
    if (!pend) TOUCHED.delete(path);
    now.set(d.id, [pend && old ? old[0] : src, obj]); return obj;
  });
}
function applySnap(col, docs) {
  const out = [], seen = new Set();
  docs.forEach(d => { const p = `${col}/${d.id}`; seen.add(d.id); if (!PEND.has(p)) out.push(d); else if (PEND.get(p) !== null) out.push(pendCopy(p)); });
  if (PEND.size) PEND.forEach((v, p) => { if (v !== null && p.startsWith(col + '/') && p.split('/').length === 2 && !seen.has(v.id)) out.push(pendCopy(p)); });
  S[col] = out; REV++;
  if (col === 'flat') svcTidy();
  pbTidy(col);
}
/* Service names always read as titles: Water Heater Replacement. Older ones are fixed as they load, and the owner's phone saves the fix. */
function svcTidy() {
  (S.flat || []).forEach(f => { const n = titleCase(String(f.name || '').trim()); if (n && n !== f.name) { f.name = n; if (isOwner() && !readOnly) write(`flat/${f.id}`, f); } });
}

/* Price book names changed (see CATALOG_RENAMES in catalog.js). A stock item, service material, job material or cart line
   saved under an old name, size, category or type moves to the new one. Returns 2 for a real rename, 1 for capital letters only. */
function pbFix(r) {
  if (!r || typeof r !== 'object') return 0;
  let ch = 0;
  const m = r.name && PBR.item[String(r.name).trim().toLowerCase()];
  if (m) { const z = String(r.size || ''); if (m.z && Object.prototype.hasOwnProperty.call(m.z, z)) r.size = m.z[z]; if (r.name !== m.n) { r.name = m.n; ch = 2; } }
  const it = r.name && catalogItem(r.name); if (it && !it.mine && it.n !== r.name) { r.name = it.n; ch = ch || 1; }
  if (r.cat) { const os = r.sub, oc = r.cat, ns = PBR.type[oc + '|' + os], nc = PBR.cat[oc]; if (ns && ns !== os) { r.sub = ns; ch = 2; } if (nc && nc !== oc) { r.cat = nc; ch = 2; } }
  return ch;
}
function pbTidy(col) {
  if (!['items', 'flat', 'jobs', 'buys'].includes(col)) return;
  const save = isOwner() && !readOnly;
  (S[col] || []).forEach(o => {
    let ch = col === 'items' || col === 'buys' ? pbFix(o) : 0;
    if (col === 'flat' || col === 'jobs') (o.mats || []).forEach(x => { ch = Math.max(ch, pbFix(x)); });
    if (ch && save && (col !== 'jobs' || ch === 2)) write(`${col}/${o.id}`, o);   // capital letters alone on a job are fixed on screen, not resaved
  });
}
/* The same for settings: your own prices, your own items and your category edits. Returns true when something moved. */
function pbCfgTidy() {
  const c = S.cfg; if (!c) return false;
  let ch = false;
  const catN = x => PBR.cat[x] || x, typeN = (k, t) => PBR.type[k + '|' + t] || t;
  if (c.prices && Object.keys(c.prices).some(k => PBR.item[k.slice(0, k.lastIndexOf('|'))])) {
    const out = {}; let moved = false; Object.entries(c.prices).forEach(([k, v]) => { const i = k.lastIndexOf('|'), n = k.slice(0, i), z = k.slice(i + 1), m = PBR.item[n]; if (!m) { out[k] = v; return; } const nz = m.z && Object.prototype.hasOwnProperty.call(m.z, z) ? m.z[z] : z, nk = m.n.toLowerCase() + '|' + nz; if (nk !== k) moved = true; if (!(nk in out) || nk !== k) out[nk] = v; }); if (moved) { c.prices = out; ch = true; }
  }
  (c.myItems || []).forEach(x => { const nc = catN(x.cat), ns = typeN(x.cat, x.sub); if (nc !== x.cat || ns !== x.sub) { x.cat = nc; x.sub = ns; ch = true; } });
  const e = c.catalog;
  if (e) {
    const ren = {}; Object.entries(e.ren || {}).forEach(([k, v]) => { ren[catN(k)] = v; if (catN(k) !== k) ch = true; }); if (e.ren) e.ren = ren;
    const renT = {}; Object.entries(e.renT || {}).forEach(([k, v]) => { const i = k.indexOf('|'), oc = k.slice(0, i), ot = k.slice(i + 1), nk = catN(oc) + '|' + typeN(oc, ot); renT[nk] = v; if (nk !== k) ch = true; }); if (e.renT) e.renT = renT;
    if (e.hide) e.hide = e.hide.map(h => { let n = h; if (h.startsWith('c:')) n = 'c:' + catN(h.slice(2)); else if (h.startsWith('t:')) { const k = h.slice(2), i = k.indexOf('|'), oc = k.slice(0, i); n = 't:' + catN(oc) + '|' + typeN(oc, k.slice(i + 1)); } if (n !== h) ch = true; return n; });
    (e.addT || []).forEach(t => { const n = catN(t.cat); if (n !== t.cat) { t.cat = n; ch = true; } });
  }
  return ch;
}

/* The database refuses a Clerk's changes to services, stock and equipment (supabase/roles.sql). Stop them here first, so nothing looks saved and then vanishes. */
const CLERK_COLS = ['flat', 'items', 'locs', 'equip'];
let CLERK_SAID = 0;
function clerkLocked(col) {
  if (!CLERK_COLS.includes(col) || !SB.client || !isClerk()) return false;
  if (Date.now() - CLERK_SAID > 4000) { CLERK_SAID = Date.now(); toast('Clerks can’t change services, stock or equipment.'); }
  return true;
}
function put(col, obj) {
  if (clerkLocked(col)) return;
  if (col === 'flat' && obj.name) obj.name = titleCase(String(obj.name).trim());
  if (col === 'invoices') obj.bal = Math.round(invTotals(obj).balance * 100) / 100;   // the card pay link reads this
  const list = S[col], i = list.findIndex(x => x.id === obj.id);
  if (i < 0) list.push(obj); else list[i] = obj;
  REV++;
  write(`${col}/${obj.id}`, obj); saveLocal();
  if (col === 'jobs') portalQueue(obj.id); else if (col === 'invoices') portalQueue(obj.jobId);   // keep the customer page in step
  if (col === 'jobs' || col === 'invoices' || col === 'customers') planQueue();
}
function drop(col, id) {
  if (clerkLocked(col)) return;
  const inv = col === 'invoices' && invById(id);
  if (inv) setTimeout(() => portalQueue(inv.jobId), 0);
  S[col] = S[col].filter(x => x.id !== id); REV++;
  write(`${col}/${id}`, null); saveLocal();
}
/* Tax and state ID numbers and the owner's own phone and address live in meta/private, which only Owner and Admin can read.
   meta/settings is readable by Crew too, so it never holds them. */
const PRIV_KEYS = ['fein', 'flDoc', 'ficName', 'ficReg', 'rtId', 'ownerPhone', 'ownerAddress'];
let PRIV_DOC = {}, PRIV_MOVED = false;
function putCfg() {
  if (SB.client) { if (!isOwner()) return; const { team: t, punches: _p, ...rest } = S.cfg, priv = {};
    PRIV_KEYS.forEach(k => { if (k in rest) { priv[k] = rest[k]; delete rest[k]; } });
    PRIV_DOC = { ...PRIV_DOC, ...priv };
    write('meta/settings', rest); write('meta/team', { list: t || [] }); write('meta/private', PRIV_DOC); return; }
  write('meta/settings', S.cfg); saveLocal();
}
function freshData(flat, cfg) {
  return { jobs: [], invoices: [], locs: [{ id: 'loc-main', ts: 1, name: 'Inventory', type: 'storage', note: '' }], items: [], customers: [], flat, equip: [], punches: [], cfg: { ...cfg, sample: false, tplSeeded: true } };
}
function replaceAll(next) {
  S.jobs.forEach(j => dropJobPhotos(j.id));
  COLS.forEach(c => {
    const list = next[c] || [], keep = new Set(list.map(o => o.id));
    S[c].filter(o => !keep.has(o.id)).forEach(o => write(`${c}/${o.id}`, null));
    S[c] = list; REV++; S[c].forEach(o => write(`${c}/${o.id}`, o));
  });
  S.cfg = next.cfg; putCfg();
}

/* ================= derived data ================= */
const JOB_STATUS = { request: 'New Request', scheduled: 'Scheduled', progress: 'In Progress', cancelled: 'Cancelled', done: 'Completed' };
const isLive = j => j.status !== 'done' && j.status !== 'cancelled';
/* Five statuses: New Request, Scheduled, In Progress, Cancelled, Completed. The status picked is kept as is.
   Older statuses fold in: the old In progress and On hold become Scheduled; Open becomes Scheduled with a date, New Request without. */
function jobAuto(j) {
  if (j.status === 'active' || j.status === 'hold') j.status = 'scheduled';
  if (!JOB_STATUS[j.status]) j.status = j.start ? 'scheduled' : 'request';
  if (j.status === 'scheduled' && !j.start) j.status = 'request';   // Scheduled needs a date
  return j;
}
/* A job can only be Scheduled with a date. Picking Scheduled on a job with none asks for it in a small box,
   filled in with today at 8 AM; saving the date schedules the job. */
const JOB_START = '08:00', JOB_END = '17:00';
const dayStart = () => `${today()}T${JOB_START}`;
/* Job dates never take the clock's time: tapping an empty start fills in 8 AM today, and an empty end fills in 5 PM on the start's day.
   Both can be changed. Only focusing fills them, so scrolling past the field changes nothing. */
document.addEventListener('focusin', e => {
  const i = e.target; if (!i || i.type !== 'datetime-local' || i.value || !['jstart', 'jend', 'cfmdate'].includes(i.id)) return;
  const s = $('#jstart'), day = i.id === 'jend' && s && s.value ? s.value.slice(0, 10) : today();
  i.value = `${day}T${i.id === 'jend' ? JOB_END : JOB_START}`;
}, true);
function askJobDate(j) {
  confirmBox('When is the job?', 'Pick the job date and time. Saving it sets the job to Scheduled.', 'Schedule', v => {
    const x = jobById(j.id); if (!x) return;
    x.start = v; if (x.end && x.end <= v) delete x.end; x.status = 'scheduled'; jobAuto(x); stampArrival(x); delete x.doneOn;
    put('jobs', x); render(); refreshSheet(); toast(`Scheduled for ${fmtDay(v.slice(0, 10))}${fmtTime(v) ? ', ' + fmtTime(v) : ''}.`);
  }, `<input id="cfmdate" type="datetime-local" value="${esc(dayStart())}" aria-label="Job date and time" style="margin-top:12px">`,
  m => { const i = m.querySelector('#cfmdate'); if (!i.value) { i.focus(); return false; } return i.value; }, true);
}
/* The first time a job is set to In Progress is the arrival time the Customer Portal shows. Moving it back before the work starts clears it. */
function stampArrival(j) {
  if (j.status === 'progress') { if (!j.arrivedAt) j.arrivedAt = new Date().toISOString(); }
  else if (j.status === 'request' || j.status === 'scheduled') delete j.arrivedAt;
  return j;
}
const INV_STATUS = { quote: 'Estimate', unpaid: 'Unpaid', paid: 'Paid', void: 'Voided' };
/* Unpaid with some money in shows as Partly paid. */
const invWord = v => { const s = invState(v); if (s === 'unpaid') { const t = invTotals(v); if (t.paid > 0.005 && t.balance > 0.005) return 'Partly paid'; } return INV_STATUS[s] || ''; };
const isOverdue = v => (v.status === 'unpaid' || v.status === 'draft') && !!v.due && v.due < today();
const PAY_METHODS = ['Check', 'Cash', 'Card', 'Zelle', 'Venmo', 'Bank transfer', 'Other'];
const DIFF = { e: { label: 'Easy', hrs: 0.5 }, m: { label: 'Medium', hrs: 1.5 }, h: { label: 'Hard', hrs: 4 } };
const LOC_TYPES = { truck: 'Truck or van', garage: 'Garage or shop', storage: 'Storage or other' };
const UNITS = ['ea', 'ft', 'stick', 'coil', 'box', 'pk', 'roll', 'can', 'kit', 'tube', 'set'];

/* Fast lookups. Scanning every list for every row made the big lists crawl once there were years of records.
   The index is rebuilt only after something changed: REV goes up on every save, delete, sync and repaint. */
let REV = 0; const IDX = { rev: -1 };
function idx() {
  const J = S.jobs || [], V = S.invoices || [], C = S.customers || [], n = J.length + V.length + C.length;
  if (IDX.rev === REV && IDX.j === J && IDX.v === V && IDX.c === C && IDX.n === n) return IDX;
  const first = list => { const m = new Map(); list.forEach(x => { if (x && !m.has(x.id)) m.set(x.id, x); }); return m; };
  Object.assign(IDX, { rev: REV, j: J, v: V, c: C, n, job: first(J), inv: first(V), cust: first(C), invOf: new Map(), jobsOf: null, refs: null });
  V.forEach(v => { const a = IDX.invOf.get(v.jobId); if (a) a.push(v); else IDX.invOf.set(v.jobId, [v]); });
  return IDX;
}
const jobById = id => idx().job.get(id);
const invById = id => idx().inv.get(id);
const itemById = id => S.items.find(i => i.id === id);
const locById = id => S.locs.find(l => l.id === id);
const locName = id => (locById(id) || {}).name || 'No location';
const sortedLocs = () => [...S.locs].sort((a, b) => num(a.ts) - num(b.ts));
const invoicesOf = jobId => (idx().invOf.get(jobId) || []).slice();
const isQuote = v => v.status === 'quote';
const byStart = (a, b) => (a.start || '9').localeCompare(b.start || '9');

/* Progress is weighted by each task's estimated hours, so a hard task counts for more than a quick one. */
const taskWeight = t => num(t.hrs) || (DIFF[t.diff] || DIFF.m).hrs;
/* Task time: stored in hours, typed in minutes (the default) or hours. */
const unitOf = t => t.u || (num(t.hrs) >= 1 ? 'h' : 'min');
const durTxt = h => { h = num(h); if (h < 1) return `${Math.round(h * 60)} min`; const w = Math.floor(h + 1e-9), m = Math.round((h - w) * 60); return m ? `${w} h ${m} min` : `${w} h`; };
const unitVal = (t, u = unitOf(t)) => num(t.hrs) ? (u === 'min' ? Math.round(num(t.hrs) * 60) : round(num(t.hrs))) : '';
const toHrs = (v, u) => u === 'h' ? num(v) : num(v) / 60;
const unitBtn = (act, u, extra = '') => `<button type="button" class="ut" data-act="${act}" data-u="${u}"${extra} aria-label="Switch between minutes and hours">${u === 'h' ? 'Hr' : 'Min'}</button>`;
function progress(job) {
  const tasks = job.tasks || [];
  const total = tasks.reduce((a, t) => a + taskWeight(t), 0);
  const done = tasks.filter(t => t.done).reduce((a, t) => a + taskWeight(t), 0);
  return { pct: total ? Math.round(done / total * 100) : 0, count: tasks.length, doneCount: tasks.filter(t => t.done).length, hrs: round(total), doneHrs: round(done) };
}
const LEVEL_CATS = new Set(['Fittings', 'Glues, Sealants & Solder', 'Hangers, Supports & Insulation', 'Shop Supplies', 'Personal Protection', 'Job Site Safety']);
const trackOf = i => i.track === 'level' || i.track === 'count' ? i.track : LEVEL_CATS.has(origCatOf(PBR.cat[i.cat] || i.cat)) ? 'level' : 'count';
const levelOf = i => i.level || (num(i.qty) <= 0 ? 'out' : num(i.min) > 0 && num(i.qty) <= num(i.min) ? 'low' : 'full');
const LEVELS = { full: 'Full', low: 'Low', out: 'Out' }, LEVEL_QTY = 9999;
function onHand(name, size) {
  const k = keyOf(name, size);
  const rows = S.items.filter(i => keyOf(i.name, i.size) === k && (trackOf(i) === 'level' ? levelOf(i) !== 'out' : num(i.qty) > 0));
  const level = rows.some(r => trackOf(r) === 'level');
  return { qty: level ? LEVEL_QTY : round(rows.reduce((a, r) => a + num(r.qty), 0)), rows, level };
}
const whereOf = i => [S.locs.length > 1 ? locName(i.loc) : '', i.bin || ''].filter(Boolean).join(', ');
const stockText = i => trackOf(i) === 'level' ? (levelOf(i) === 'out' ? 'out' : 'running low') : `have ${i.qty}, alert at ${i.min}`;
const haveText = h => h.level ? 'on the shelf' : h.qty ? `have ${h.qty} in inventory` : 'none in stock';
/* Every figure on an invoice comes from here. Tax is on materials only; a void invoice owes nothing. */
function invTotals(v) {
  const c = n => Math.round(n * 100) / 100;   // every figure is rounded to the cent so reports add up exactly
  const labor = c(num(v.hours) * num(v.rate));
  const matsAuto = c((v.lines || []).reduce((a, l) => a + c(num(l.qty) * num(l.price)), 0));
  const adjusted = v.matsTotal !== undefined && v.matsTotal !== null && v.matsTotal !== '' && c(num(v.matsTotal)) !== matsAuto;   // a hand-set materials total wins over the line items
  const mats = adjusted ? c(Math.max(0, num(v.matsTotal))) : matsAuto;
  const fees = c((v.fees || []).reduce((a, f) => a + num(f.amount), 0));
  const sub = c(labor + mats + fees);
  const discount = c(Math.min(sub, Math.max(0, v.discType === 'pct' ? sub * num(v.discount) / 100 : num(v.discount))));
  const tax = c(mats * num(S.cfg.tax) / 100), total = c(sub - discount + tax);
  const pays = v.payments || [], paid = v.status === 'paid' && !pays.length ? total : c(pays.reduce((a, p) => a + num(p.amount), 0));
  return { labor, mats, matsAuto, adjusted, fees, sub, discount, tax, total, paid, balance: v.status === 'void' || v.status === 'quote' ? 0 : c(Math.max(0, total - paid)) };
}
function invState(v) { return v.status === 'draft' ? 'unpaid' : INV_STATUS[v.status] ? v.status : 'unpaid'; }
/* Pipe sizes get an inch mark: 1/2 shows as 1/2", 4×3 as 4" × 3". Sizes with their own unit (16 oz, 3 in) stay as they are. */
const szTxt = z => { const t = String(z || '').trim(), parts = t.split(/\s*[×x]\s*/); return t && parts.every(p => /^\d+(?:-\d+\/\d+|\/\d+|\.\d+)?$/.test(p)) ? parts.map(p => p + '"').join(' × ') : t; };
const invLabel = v => v.num ? numTxt(v.num) : 'No number yet';
const sumTotals = list => list.reduce((a, v) => a + invTotals(v).total, 0);
const sumDue = list => list.reduce((a, v) => a + invTotals(v).balance, 0);
/* Numbers run in order and are never reused: the next one is always one past the highest on file. */
/* Numbers look like INV-101154 and EST-101300. Older ones saved as 1043 or E-104 show as INV-1043 and EST-104. */
const NUM_MIN = 100001, INV_START = 101154, EST_START = 101300;   // six digits: INV-101154 and EST-101300 are the first new numbers
const numTxt = n => { const t = String(n == null ? '' : n).trim(); if (/^\d+$/.test(t)) return 'INV-' + t; const e = /^E-?(\d+)$/i.exec(t); return e ? 'EST-' + e[1] : t.toUpperCase(); };
const normNum = (n, quote) => { const t = String(n || '').trim(); if (!t) return ''; if (/^\d+$/.test(t)) return (quote ? 'EST-' : 'INV-') + t; return numTxt(t); };
const numDigits = n => String(n || '').replace(/\D/g, '');
function nextNum(quote) {
  const digits = x => parseInt(String(x || '').replace(/\D/g, ''), 10);
  const nums = S.invoices.map(v => quote ? digits(isQuote(v) ? v.num : v.quoteNum) : isQuote(v) ? NaN : digits(v.num)).filter(Number.isFinite)
  if (!quote && num(S.cfg.invUsed)) nums.push(num(S.cfg.invUsed));
  const n = Math.max(Math.max(NUM_MIN, Math.round(num(quote ? S.cfg.estStart : S.cfg.invStart)) || (quote ? EST_START : INV_START)) - 1, ...nums) + 1;
  return (quote ? 'EST-' : 'INV-') + n;
}
/* Each invoice keeps its own history, so there is a record of what happened and when. */
function logInv(v, what) { v.log = (v.log || []).concat({ at: new Date().toISOString(), what }).slice(-60); }
/* Payments decide paid or unpaid once any are recorded. */
function settle(v) {
  const pays = v.payments || []; if (!pays.length || v.status === 'quote' || v.status === 'void' || v.status === 'draft') return;
  const t = invTotals({ ...v, status: 'unpaid' });
  if (t.total > 0 && t.balance <= 0.005) { v.status = 'paid'; v.paidOn = pays.map(p => p.date).sort().pop() || today(); }
  else { v.status = 'unpaid'; delete v.paidOn; }
}
const isLow = i => trackOf(i) === 'level' ? levelOf(i) !== 'full' : num(i.min) > 0 && num(i.qty) <= num(i.min);
const lowStock = () => S.items.filter(isLow);

/* Everything open jobs still need that all inventories together can't cover. */
function toBuy() {
  const need = new Map();
  S.jobs.filter(isLive).forEach(j => (j.mats || []).filter(m => !m.used).forEach(m => {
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
  if (row) { row.qty = round(num(row.qty) + qty); if (trackOf(row) === 'level') row.level = 'full'; }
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
  toast(`Added ${qty}${it.unit && it.unit !== 'ea' ? ' ' + it.unit : ''} to ${locName(locId)}.`);
  return true;
}
/* Take a job's unused materials out of inventory, from the job's own location first. */
function useMaterials(job, ids, partial) {
  let used = 0, short = 0;
  (job.mats || []).forEach(m => {
    if (m.used || (ids && !ids.includes(m.id))) return;
    const h = onHand(m.name, m.size);
    if (h.qty < num(m.qty)) { short++; if (!partial) return; }
    let need = num(m.qty); const from = [];
    h.rows.sort((a, b) => (b.loc === job.loc) - (a.loc === job.loc)).forEach(r => {
      if (need <= 0) return;
      if (trackOf(r) === 'level') { from.push({ loc: r.loc, qty: 0 }); need = 0; return; }
      const take = Math.min(need, num(r.qty));
      r.qty = round(num(r.qty) - take); need = round(need - take);
      from.push({ loc: r.loc, qty: take }); put('items', r);
    });
    m.used = true; m.from = from; delete m.skip; used++;
  });
  if (used) put('jobs', job);
  return { used, short };
}
/* Shown right after a job is marked Completed: confirm what was actually used. */
function verifyMatsSheet(id) {
  const j = jobById(id); if (!j) return '';
  const list = (j.mats || []).filter(m => !m.used);
  return sheetHead('Verify Materials Used') + `<div class="sb">
    <p class="hint">Uncheck anything you didn’t use.</p>
    <div class="clist">${list.map(m => { const h = onHand(m.name, m.size), sh = round(num(m.qty) - h.qty);
      return `<div class="crow"><label><input type="checkbox" class="vmat" value="${esc(m.id)}" checked><span class="grow"><span class="t">${esc(m.name)}</span><span class="s">${m.size ? esc(szTxt(m.size)) + ' · ' : ''}${esc(m.qty)} ${esc(m.unit || '')}${sh > 0 ? (h.qty ? ` · only ${h.qty} in inventory, takes those` : ' · not in inventory, nothing to take out') : ''}</span></span></label></div>`; }).join('')}</div>
    <div class="acts"><button class="btn link" type="button" data-act="vmatall">Select All</button><button class="btn link" type="button" data-act="vmatnone">Select None</button></div>
    <div class="acts end"><button class="btn" data-act="vmatskip" data-id="${esc(id)}">Skip For Now</button></div>
    <div class="recbar"><button class="btn p big wide" data-act="vmatuse" data-id="${esc(id)}">${AFTER_VERIFY === id ? 'Use Selected and Invoice' : 'Use Selected'}</button></div>
  </div>`;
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
const UI = { tab: 'home', jobFilter: 'auto', jobQuery: '', invFilter: 'auto', loc: 'all', itemQuery: '', restockLoc: 'all', calMonth: 0, calDay: '', dir: 'customers', jobView: 'list' };
const OPEN = {};
try { const u = JSON.parse(localStorage.getItem(UI_KEY) || '{}'); ['loc', 'dir', 'jobView'].forEach(k => { if (typeof u[k] === 'string') UI[k] = u[k]; }); } catch (e) { /* no saved filters */ }
const saveUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify({ jobFilter: UI.jobFilter, invFilter: UI.invFilter, loc: UI.loc, dir: UI.dir, jobView: UI.jobView })); } catch (e) { /* fine */ } };
const isOpen = (key, fallback) => key in OPEN ? OPEN[key] : fallback;
const TABS = ['home', 'calendar', 'jobs', 'invoices', 'inventory'];

let toastTimer;
let LAST_TOAST = '';
function toast(msg) {
  LAST_TOAST = msg; const t = $('#toast'); t.textContent = msg; t.classList.remove('act'); t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}
/* Check-offs: a toast with an Undo button for a few seconds. snap() copies the collections first, so Undo puts every row back. */
function toastUndo(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span><button type="button" class="tundo">Undo</button>`; t.classList.add('on', 'act');
  t.querySelector('.tundo').onclick = () => { clearTimeout(toastTimer); t.classList.remove('on', 'act'); undo(); toast('Undone.'); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on', 'act'), 6000);
}
function snap(cols) {
  const before = {}; cols.forEach(c => { before[c] = new Map((S[c] || []).map(x => [x.id, JSON.stringify(x)])); });
  return () => {
    cols.forEach(c => {
      const was = before[c];
      (S[c] || []).slice().forEach(x => { if (!was.has(x.id)) drop(c, x.id); });
      was.forEach((js, id) => { const cur = (S[c] || []).find(x => x.id === id); if (!cur || JSON.stringify(cur) !== js) put(c, JSON.parse(js)); });
    });
    render(); refreshSheet();
  };
}
const TICK_MS = 650;
function syncLabel() {
  let text = '', cls = '';
  if (mode === 'cloud') {
    if (typeof NET !== 'undefined' && NET.off) { text = PEND.size ? 'Offline · not saved' : 'Offline'; cls = 'off'; }
    else if (PEND.size) { text = 'Saving…'; cls = 'busy'; }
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
  if (a.tagName === 'SELECT' || /^(checkbox|radio|date|time|datetime-local|file)$/.test(a.type)) return null;   // refocusing these on iPhone reopens the picker, so a choice took two taps
  let sel = null; try { if (a.selectionStart != null) sel = [a.selectionStart, a.selectionEnd]; } catch (e) { /* not a text field */ }
  return { id: a.id, sel };
}
function restoreFocus(f) {
  if (!f) return;
  const el = document.getElementById(f.id); if (!el) return;
  el.focus({ preventScroll: true });
  if (f.sel) try { el.setSelectionRange(f.sel[0], f.sel[1]); } catch (e) { /* not a text field */ }
}
/* There is one inventory. Older data with several locations is merged into it once. */
let ONE_INV_BUSY = false;
function oneInventory() {
  if (ONE_INV_BUSY || mode === 'loading' || readOnly || (SB.client && isClerk())) return;
  const locs = sortedLocs(), main = locs[0];
  if (!main && !S.items.length) return;
  if (main && locs.length === 1 && main.name === 'Inventory' && S.items.every(i => i.loc === main.id) && S.jobs.every(j => !j.loc || j.loc === main.id)) return;
  ONE_INV_BUSY = true;
  setTimeout(() => {
    const M = sortedLocs()[0] || { id: 'loc-main', ts: 1 };
    M.name = 'Inventory'; M.type = 'storage'; M.note = ''; put('locs', M);
    S.items.filter(i => i.loc !== M.id).forEach(i => {
      const same = S.items.find(x => x.loc === M.id && x.id !== i.id && keyOf(x.name, x.size) === keyOf(i.name, i.size));
      if (same) { same.qty = round(num(same.qty) + num(i.qty)); same.min = Math.max(num(same.min), num(i.min)); same.cost = same.cost || i.cost; same.bin = same.bin || i.bin; put('items', same); drop('items', i.id); }
      else { i.loc = M.id; put('items', i); }
    });
    S.jobs.filter(j => j.loc && j.loc !== M.id).forEach(j => { j.loc = M.id; (j.mats || []).forEach(m => (m.from || []).forEach(f => { f.loc = M.id; })); put('jobs', j); });
    sortedLocs().filter(l => l.id !== M.id).forEach(l => drop('locs', l.id));
    UI.loc = 'all'; ONE_INV_BUSY = false; render();
  }, 0);
}
function payHandles() {
  if (mode === 'loading' || readOnly || cloudEmpty) return;
  if (!S.cfg.checks1) {   // where checks are mailed
    S.cfg.checks1 = true;
    if (!(S.cfg.checkTo || '').trim()) S.cfg.checkTo = 'Rowland Plumbing';
    if (!(S.cfg.checkMail || '').trim()) S.cfg.checkMail = '234 Cambridge Dr, Longwood, FL 32779';
    setTimeout(putCfg, 0);
  }
  if (!S.cfg.squareOnly) {   // card payments go through Square only
    S.cfg.squareOnly = true; S.cfg.payLink = '';
    if (S.cfg.cardFee == null || S.cfg.cardFee === OLD_CARD_FEE) S.cfg.cardFee = CARD_FEE;
    setTimeout(putCfg, 0);
  }
  if (!S.cfg.num6) {   // legal name, and six-digit numbers starting at INV-101154 and EST-101300
    S.cfg.num6 = true;
    if (S.cfg.legal == null) S.cfg.legal = 'Mike Rowland Plumbing, LLC';
    if (num(S.cfg.invStart) < INV_START) S.cfg.invStart = INV_START; if (num(S.cfg.estStart) < EST_START) S.cfg.estStart = EST_START;
    setTimeout(putCfg, 0);
  }
  if (!S.cfg.handles4) {   // Zelle, as registered with the bank
    S.cfg.handles4 = true;
    if (!(S.cfg.zelle || '').trim()) { S.cfg.zelle = '717-577-6929'; if (!(S.cfg.zelleName || '').trim()) S.cfg.zelleName = 'Mike Rowland Plumbing, LLC'; }
    if (!(S.cfg.license || '').trim()) S.cfg.license = 'CFC1432008';   // Florida certified plumbing contractor license
    setTimeout(putCfg, 0);
  }
  if (S.cfg.handles3) return;
  S.cfg.handles3 = true;
  if (!(S.cfg.venmo || '').trim()) S.cfg.venmo = 'Mike-Rowland-21';
  if (!(S.cfg.cashapp || '').trim()) S.cfg.cashapp = 'michaellrowland';
  if (!(S.cfg.email || '').trim()) S.cfg.email = 'mikerowlandplumbing@gmail.com';
  if (S.cfg.cardFee == null) S.cfg.cardFee = CARD_FEE;
  setTimeout(putCfg, 0);
}
const SIMPLE = () => { let v = ''; try { v = localStorage.getItem('rp-view') || ''; } catch (e) { /* ok */ } if (v) return v === 'simple';
  /* No choice made on this device yet: phones and tablets start Simple, computers start Detailed. */
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); };
const viewHint = () => (SIMPLE() ? 'Simple hides the extras most days don’t need: progress bars, task difficulty and hours, crew tags, the job time clock, costs and receipts, and equipment records.' : 'Detailed shows everything: progress bars, task difficulty and hours, crew tags, the job time clock, costs and receipts, and equipment records.') + ' Nothing is deleted when you switch.';
/* The number on the app icon, like unread texts: your open tasks, plus website requests nobody has opened (Owner and Admin).
   iPhone shows it for the Home Screen app once phone notifications are on. The count is also kept for sw.js, which adds one
   when a notification arrives while the app is closed. */
const BADGE = { n: -1 };
function badgeCount() {
  if (mode === 'loading' || removedMe()) return 0;
  const tasks = todos().filter(t => !t.done && t.who === meId()).length;
  return tasks + (isStaff() ? S.jobs.filter(j => j.unread && j.status === 'request').length : 0);
}
function setBadge() {
  if (!('setAppBadge' in navigator)) return;
  const n = badgeCount(); if (n === BADGE.n) return; BADGE.n = n;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  if (window.caches) caches.open('rp-badge').then(c => c.put('badge-count', new Response(String(n)))).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { BADGE.n = -1; setTimeout(setBadge, 0); } });
function render() {
  if (selBusy($('#view'))) return;
  REV++;
  setTimeout(setBadge, 0);
  document.body.classList.toggle('simple', SIMPLE());
  document.body.classList.toggle('crewview', !isStaff());
  document.body.classList.toggle('notowner', !isOwner());
  document.body.classList.toggle('clerk', isClerk());
  if (SQ_BACK) setTimeout(sqReturn, 0);
  if (!PDFL.cleaned && mode === 'cloud' && cloudFresh && canLink()) { PDFL.cleaned = true; setTimeout(cleanPdfs, 4000); }
  if (!ARCH.pruned && isStaff() && !readOnly && mode === 'cloud' && cloudFresh) { ARCH.pruned = true; setTimeout(pruneOld, 6000); }
  if (!ARCH.bk && isStaff() && !readOnly && (mode === 'local' || (mode === 'cloud' && cloudFresh))) { ARCH.bk = true; setTimeout(backupTask, 1200); setTimeout(checkinTasks, 2000); setTimeout(bankTasks, 2600); setTimeout(planTasks, 3200); }
  if (!ARCH.checked && isOwner() && !readOnly && (mode === 'local' || (mode === 'cloud' && cloudFresh))) { ARCH.checked = true; setTimeout(archTask, 800); }
  document.body.classList.toggle('lockedout', removedMe());
  payHandles();
  movePunches();
  applyCatalogEdits(); applyPriceBook();
  seedServices();
  oneInventory();
  if (AUTH.show && !$('#authform')) paintAuth();
  S.jobs.forEach(jobAuto);
  custNoSweep();
  const drafts = S.invoices.filter(v => v.status === 'draft');
  if (drafts.length && mode !== 'loading' && !readOnly) setTimeout(() => drafts.forEach(v => { v.status = 'unpaid'; if (!v.num) v.num = nextNum(false); v.sentOn = v.sentOn || today(); put('invoices', v); }), 0);
  drafts.forEach(v => { v.status = 'unpaid'; });
  const staleBal = SB.client && mode === 'cloud' && !readOnly ? S.invoices.filter(v => !isQuote(v) && v.status !== 'void' && Math.abs(num(v.bal) - invTotals(v).balance) > 0.004) : [];
  if (staleBal.length) setTimeout(() => staleBal.forEach(v => put('invoices', v)), 0);
  const sqPaid = S.invoices.filter(v => v.sqSettle);
  if (sqPaid.length && mode !== 'loading' && !readOnly) setTimeout(() => sqPaid.forEach(v => { if (!v.sqSettle) return; delete v.sqSettle; settle(v); put('invoices', v); toast(`Card payment received${v.num ? ' for invoice ' + numTxt(v.num) : ''}.`); }), 0);
  if (UI.tab === 'invoices' && !isStaff()) UI.tab = 'home';
  const view = $('#view'), focus = keepFocus(view);
  setTimeout(paintCartBadge, 0);
  view.innerHTML = removedMe() ? vRemoved() : previewBar() + (mode === 'loading' ? vLoading() : ({ home: vHome, calendar: vCalTab, jobs: () => workToggle(vJobs()), invoices: () => workToggle(vInvoices()), inventory: vInventory }[UI.tab] || vHome)());
  restoreFocus(focus);
  const dl = $('#dirlbl'); if (dl) dl.textContent = isStaff() ? 'Directory' : 'Inventory';
  const curDir = (l => l.some(x => x[0] === UI.dir) ? UI.dir : l[0][0])(dirList());
  /* Phone tabs: Work covers Jobs and Invoices, Directory covers its three lists. Desktop side panel: one button each. */
  $$('.tabs button').forEach(b => b.setAttribute('aria-current', (b.dataset.dir ? UI.tab === 'inventory' && curDir === b.dataset.dir : 'desk' in b.dataset ? UI.tab === b.dataset.tab : b.dataset.tab === (UI.tab === 'invoices' ? 'jobs' : UI.tab)) ? 'page' : 'false'));
  syncLabel();
}
function go(tab) {
  UI.tab = TABS.includes(tab) ? tab : 'home';
  for (const k in LISTS) LISTS[k].n = 0;
  if (UI.tab === 'invoices' && !isStaff()) UI.tab = 'home';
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

/* Take a card on the spot: opens Square Point of Sale on the iPhone with the balance filled in (Square's Point of Sale API for mobile web).
   Square sends the person back here, and the payment is recorded on the invoice. */

function sqTake(id) {
  const v = invById(id); if (!v) return; const bal = invTotals(v).balance; if (bal <= 0.005) return toast('Nothing due on this invoice.');
  if (!S.cfg.sqAppId) return toast('Add the Square Application ID in Settings, Ways to Pay first.');
  if (!isIOS()) return toast('Take Card Payment works on the iPhone with the Square Point of Sale app.');
  try { localStorage.setItem('rp-sqtake', JSON.stringify({ id, amt: r2(bal), ts: Date.now() })); } catch (e) { /* ok */ }
  const data = { amount_money: { amount: String(Math.round(bal * 100)), currency_code: 'USD' }, callback_url: SITE_URL, client_id: S.cfg.sqAppId, version: '1.3', state: id,
    notes: `${v.num ? numTxt(v.num) : 'Invoice'}${(jobById(v.jobId) || {}).customer ? ', ' + jobById(v.jobId).customer : ''}`,
    options: { supported_tender_types: ['CARD_FROM_READER', 'KEYED_IN_CARD', 'CASH', 'OTHER'], auto_return: true } };
  location.href = 'square-commerce-v1://payment/create?data=' + encodeURIComponent(JSON.stringify(data));
}
/* Back from Square: record the payment once, after the invoices have loaded. */
let SQ_BACK = null;
try { const q = new URLSearchParams(location.search); if (q.get('data')) { SQ_BACK = JSON.parse(q.get('data')); history.replaceState(null, '', location.pathname); } } catch (e) { SQ_BACK = null; }
function sqReturn() {
  if (!SQ_BACK || mode === 'loading' || (mode === 'cloud' && !cloudFresh)) return; const r = SQ_BACK; SQ_BACK = null;
  let pend = null; try { pend = JSON.parse(localStorage.getItem('rp-sqtake') || 'null'); localStorage.removeItem('rp-sqtake'); } catch (e) { /* ok */ }
  if (r.status !== 'ok') return setTimeout(() => toast(r.error_code === 'payment_canceled' ? 'Card payment canceled. Nothing was recorded.' : `Square didn’t take the payment (${r.error_code || 'unknown error'}).`), 300);
  const v = pend && invById(r.state || pend.id); if (!v) return setTimeout(() => toast('Square took the payment, but the invoice wasn’t found. Record it by hand.'), 300);
  v.payments = (v.payments || []).concat({ id: uid(), amount: pend.amt, date: today(), method: 'Card', note: `Square app${r.transaction_id ? ' ' + r.transaction_id : ''}` });
  settle(v); logInv(v, `Card payment of ${usd(pend.amt)} in the Square app`); put('invoices', v);
  setTimeout(() => { openInv(v.id); toast(v.status === 'paid' ? 'Card payment recorded. Paid in full.' : `Card payment recorded. ${usd(invTotals(v).balance)} still due.`); }, 300);
}
function vHome() {
  const t = today();
  const open = S.jobs.filter(isLive);
  const sched = open.filter(j => (j.status === 'scheduled' || j.status === 'progress') && j.start), unsched = open.filter(j => !j.start);
  const onToday = sched.filter(j => dayOf(j.start) <= t && dayOf(j.end || j.start) >= t);
  const upcoming = sched.filter(j => dayOf(j.end || j.start) >= t).sort(byStart).slice(0, 5);
  const unpaid = S.invoices.filter(v => v.status === 'unpaid'), overdue = unpaid.filter(isOverdue);
  const paid30 = S.invoices.filter(v => v.status === 'paid' && (v.paidOn || v.date) >= addDays(-30));
  const quotes = S.invoices.filter(isQuote);
  const openInv = S.invoices.filter(v => v.status !== 'paid' && v.status !== 'void' && !isQuote(v)).sort((a, b) => (a.due || '').localeCompare(b.due || '')).slice(0, 4);
  const need = toBuy(), low = lowStock();

  const jobRow = j => { const p = progress(j); return `<button class="row jrow${j.unread ? ' unread' : ''}" data-act="job" data-id="${esc(j.id)}">${jobSum(j)}
    ${(j.crew || []).length ? `<span class="s" data-adv>Crew: ${esc(j.crew.join(', '))}</span>` : ''}<span data-adv>${pipe(p.pct)}</span></button>`; };
  const needRow = n => `<button class="row" data-act="shopping"><span class="grow"><span class="t">${esc(n.name)}${n.size ? `, ${esc(szTxt(n.size))}` : ''}</span><span class="s">For ${esc(n.jobs.join(', '))}</span></span>
    <span class="rt num"><b class="lowdot">Buy ${n.short}</b><span class="s">have ${n.have} of ${n.qty}</span></span></button>`;
  const lowRow = i => `<button class="row" data-act="item" data-id="${esc(i.id)}"><span class="grow"><span class="t">${esc(i.name)}${i.size ? `, ${esc(szTxt(i.size))}` : ''}</span><span class="s">${esc(whereOf(i))}</span></span>
    <span class="rt num">${trackOf(i) === 'level' ? `<b class="lowdot">${LEVELS[levelOf(i)]}</b>` : `<b class="lowdot">${esc(i.qty)} ${esc(i.unit || '')}</b><span class="s">alert at ${esc(i.min)}</span>`}</span></button>`;

  const banner = `${SB.client && SB.session && (mode === 'local' || readOnly) && !(SB.me && SB.me.status === 'removed') ? `<div class="banner"><span class="grow"><b>Not saving online.</b> Changes stay on this phone only, and pay links won’t work. Reason: ${esc(SYNC_ERR || 'not connected')}. Send this to Solomon.</span><button class="btn sm p" data-act="reloadapp">Try Again</button></div>` : ''}${cloudEmpty && window.RP_TEST_SAMPLE ? `<div class="banner q"><span class="grow"><b>Welcome to RP Manager.</b> Test build.</span><span class="rowbtns"><button class="btn sm p" data-act="startfresh">Start Fresh</button><button class="btn sm" data-act="loadsample">Try Sample Data</button></span></div>` : ''}`;
    const payCard = payrollDayCard() + nudgeCard();
  /* Simple view (the default): only today's jobs, money owed and what to buy. Detailed view keeps the full dashboard. */
  if (SIMPLE()) {
    const todayList = onToday.slice().sort(byStart), soon = todayList.length ? [] : upcoming.slice(0, 3);
    const myTasks = todos().filter(x => !isRem(x) && !x.done && x.who === meId() && todoSeen(x) && (x.due || '') <= t);
    return `${banner}
  <section class="hero"><div class="hero-in">
    <div class="hero-l">
      <div class="logo"><img src="${LOGO}" alt="Rowland Plumbing"></div>
      <div><h1>${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</h1></div>
    </div>
    <div class="kpis k3">
      <button class="kpi" data-tab="jobs"><b>${onToday.length}</b><span>Jobs Today</span></button>
      <button class="kpi" data-owner data-tab="invoices"><b>${usd0(sumDue(unpaid))}</b><span>Owed to You</span>${overdue.length ? `<em>${overdue.length} past due</em>` : ''}</button>
      <button class="kpi" data-act="shopping"><b>${cartCount()}</b><span>To Buy</span></button>
    </div>
  </div></section>
  ${payCard}
  ${clockCard()}
  ${reqSec(jobRow)}${tomSec()}
  <section class="sec"><div class="sh"><h2>${todayList.length ? 'Today’s Jobs' : 'Coming Up'}</h2><button class="link" data-tab="jobs">All Jobs</button></div>
    <div class="list">${(todayList.length ? todayList : soon).map(jobRow).join('') || '<div class="empty">No jobs scheduled.</div>'}</div></section>
  ${myTasks.length ? `<section class="sec"><div class="sh"><h2>Tasks Due</h2><button class="link" data-act="newtodo">+ New Task</button></div><div class="list">${myTasks.map(todoRow).join('')}</div></section>` : ''}
  <section class="sec" data-owner><div class="sh"><h2>Money Owed</h2><button class="link" data-tab="invoices">All Invoices</button></div>
    <div class="list">${openInv.map(v => invRow(v)).join('') || '<div class="empty">Nothing owed.</div>'}</div></section>
  <section class="sec"><div class="sh"><h2>To Buy</h2>${need.length ? '<button class="link" data-act="shopping">Open Cart</button>' : ''}</div>
    <div class="list">${need.slice(0, 5).map(needRow).join('') || '<div class="empty">Nothing to buy.</div>'}${need.length > 5 ? `<button class="row" data-act="shopping"><span class="grow s">And ${need.length - 5} more</span></button>` : ''}</div></section>`;
  }
  return `${banner}
  <section class="hero"><div class="hero-in">
    <div class="hero-l">
      <div class="logo"><img src="${LOGO}" alt="Rowland Plumbing"></div>
      <div><h1>${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</h1><div class="d">${plural(onToday.length, 'job')} on today</div></div>
    </div>
    <div class="kpis">
      <button class="kpi" data-tab="jobs"><b>${open.length}</b><span>Open jobs</span><em>${sched.length} scheduled${unsched.length ? `, ${unsched.length} not scheduled yet` : ''}</em></button>
      <button class="kpi" data-owner data-tab="invoices"><b>${usd0(sumDue(unpaid))}</b><span>Unpaid</span><em>${plural(unpaid.length, 'invoice')}${overdue.length ? `, ${overdue.length} overdue` : ''}</em></button>
      <button class="kpi" data-act="shopping"><b>${need.length}</b><span>Materials to buy</span><em>short for open jobs</em></button>
      <button class="kpi" data-act="lowlist"><b>${low.length}</b><span>Running low</span><em>at or under alert level</em></button>
    </div>
  </div></section>
  ${quickActs()}
  ${payCard}
  ${nextCard(onToday.slice().sort(byStart)[0] || upcoming[0])}
  ${clockCard()}
  ${reqSec(jobRow)}${tomSec()}
  ${todoCard()}
  ${monthCard()}
  ${weekStrip(sched)}
  ${taxDatesCard()}
  <div class="grid2"><div>
    <section class="sec"><div class="sh"><h2>Today and upcoming</h2><button class="link" data-tab="jobs">View All</button></div>
      <div class="list">${upcoming.map(jobRow).join('') || '<div class="empty">No upcoming jobs. Book one from the Calendar or Jobs tab.</div>'}</div></section>
    <section class="sec"><div class="sh"><h2>Materials to buy</h2>${need.length ? '<button class="link" data-act="shopping">Open Cart</button>' : ''}</div>
      <div class="list">${need.slice(0, 5).map(needRow).join('') || '<div class="empty">Nothing to buy. Stock covers every open job.</div>'}${need.length > 5 ? `<button class="row" data-act="shopping"><span class="grow s">And ${need.length - 5} more on the shopping list</span></button>` : ''}</div></section>
  </div><div>
    <section class="sec"><div class="sh"><h2>Running low</h2><button class="link" data-tab="inventory" data-dir="inventory">View All</button></div>
      <div class="list">${low.slice(0, 5).map(lowRow).join('') || '<div class="empty">All stock is above its alert level.</div>'}${low.length > 5 ? `<button class="row" data-act="lowlist"><span class="grow s">And ${low.length - 5} more running low</span></button>` : ''}</div></section>
    <section class="sec" data-owner><div class="sh"><h2>Invoices</h2><button class="link" data-tab="invoices">View All</button></div>
      <div class="sum"><div><b>${usd0(sumDue(unpaid))}</b><span>Unpaid</span></div><div><b${overdue.length ? ' class="lowdot"' : ''}>${usd0(sumDue(overdue))}</b><span>Overdue</span></div><div><b>${usd0(sumTotals(paid30))}</b><span>Paid, 30 days</span></div></div>
      <div class="list">${openInv.map(v => invRow(v)).join('') || '<div class="empty">No open invoices.</div>'}${quotes.length ? `<button class="row" data-act="quotes"><span class="grow"><span class="t">${plural(quotes.length, 'estimate')} waiting on a yes</span><span class="s">Approve one and it becomes the invoice</span></span><span class="amt num">${usd0(sumTotals(quotes))}</span></button>` : ''}</div></section>
    ${topCustCard()}
    <section class="sec">${bizCard()}</section>
  </div></div>`;
}
/* Detailed Home extras: quick buttons, this month's numbers, the next 7 days, top customers. */
function quickActs() {
  return `<div class="qacts"><button class="qa" data-act="newjob">${ICON.plus}<span>New Job</span></button><button class="qa" data-owner data-act="newpick">${ICON.plus}<span>Estimate or Invoice</span></button><button class="qa" data-act="newtodo">${ICON.plus}<span>New Task</span></button><button class="qa" data-act="shopping"><span class="qn">${cartCount()}</span><span>Cart</span></button></div>`;
}
const daysBetween = (a, b) => Math.round((parseDate(dayOf(b)) - parseDate(dayOf(a))) / 864e5);
function monthCard() {
  if (!isStaff()) return '';
  const t = today(), m0 = t.slice(0, 8) + '01', lm0 = addDays(-1, m0).slice(0, 8) + '01', lmTo = (() => { const d = parseDate(lm0); d.setDate(Math.min(+t.slice(8), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return ymd(d); })();
  const pays = payList(), sumP = (a, b) => pays.filter(p => p.date >= a && p.date <= b).reduce((x, p) => x + p.amount, 0);
  const got = sumP(m0, t), gotLast = sumP(lm0, lmTo), diff = gotLast ? Math.round((got - gotLast) / gotLast * 100) : null;
  const bills = S.invoices.filter(v => !isQuote(v) && v.status !== 'void');
  const billedM = sumTotals(bills.filter(v => dayOf(v.date) >= m0));
  const doneM = S.jobs.filter(j => j.status === 'done' && (j.doneOn || '') >= m0).length;
  const recent = bills.filter(v => dayOf(v.date) >= addDays(-90) && invTotals(v).total > 0), avg = recent.length ? sumTotals(recent) / recent.length : 0;
  const paidR = bills.filter(v => v.status === 'paid' && v.paidOn && v.date && dayOf(v.paidOn) >= addDays(-90)), dtp = paidR.length ? Math.round(paidR.reduce((a, v) => a + Math.max(0, daysBetween(v.date, v.paidOn)), 0) / paidR.length) : null;
  const won = S.invoices.filter(v => v.approvedOn && v.approvedOn >= addDays(-365)).length, lost = S.invoices.filter(v => isQuote(v) && v.approved === false).length, win = won + lost ? Math.round(won / (won + lost) * 100) : null;
  const rows = incomeRows('month').slice(0, 6).reverse(), top = Math.max(1, ...rows.map(r => r.amt));
  const tile = (val, label, sub, cls = '') => `<div class="mt"><b class="${cls}">${val}</b><span>${label}</span>${sub ? `<em>${sub}</em>` : ''}</div>`;
  return `<section class="sec" data-owner><div class="sh"><h2>This Month</h2><button class="link" data-act="income">Income Report</button></div>
    <div class="mtiles">
      ${tile(usd0(got), 'Collected', diff === null ? '' : `<span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '▲' : '▼'} ${Math.abs(diff)}%</span> vs last month`)}
      ${tile(usd0(billedM), 'Invoiced', '')}
      ${tile(doneM, 'Jobs completed', '')}
      ${tile(avg ? usd0(avg) : '—', 'Average job', 'last 90 days')}
      ${tile(dtp === null ? '—' : plural(dtp, 'day'), 'To get paid', 'average, last 90 days')}
      ${tile(win === null ? '—' : win + '%', 'Estimates won', won + lost ? `${won} of ${won + lost}` : 'none decided yet')}
    </div>
    <div class="mbars" role="group" aria-label="Money collected, last 6 months">${rows.map((r, i) => `<button class="mb${i === rows.length - 1 ? ' cur' : ''}" data-act="income" title="${esc(r.label)}: ${esc(usd0(r.amt))}"><span class="mv">${i === rows.length - 1 || r.amt === top ? esc(usd0(r.amt)) : ''}</span><span class="mbar"><i style="height:${r.amt ? Math.max(3, Math.round(r.amt / top * 100)) : 0}%"></i></span><span class="ml">${esc(r.label === 'This Month' ? 'Now' : r.label.slice(0, 3))}</span></button>`).join('')}</div>
    <p class="hint">Money collected each month. Tap a bar for the full report.</p></section>`;
}
function weekStrip(sched) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(i)), max = Math.max(1, ...days.map(d => sched.filter(j => dayOf(j.start) <= d && dayOf(j.end || j.start) >= d).length));
  return `<section class="sec"><div class="sh"><h2>Next 7 Days</h2><button class="link" data-tab="calendar">Calendar</button></div>
    <div class="wk">${days.map((d, i) => { const n = sched.filter(j => dayOf(j.start) <= d && dayOf(j.end || j.start) >= d).length, dt = parseDate(d);
      return `<button class="wd${i === 0 ? ' now' : ''}${n ? ' has' : ''}" data-act="gocalday" data-day="${d}" aria-label="${esc(fmtLong(d))}, ${plural(n, 'job')}"><span class="wn">${i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}</span><b>${dt.getDate()}</b><span class="wc" style="--f:${n / max}">${n || '–'}</span></button>`; }).join('')}</div></section>`;
}
function topCustCard() {
  if (!isStaff()) return '';
  const from = addDays(-365), by = {};
  S.invoices.filter(v => !isQuote(v) && v.status !== 'void' && dayOf(v.date) >= from).forEach(v => {
    const j = jobById(v.jobId); if (!j || !j.customer) return; const k = j.customer.trim().toLowerCase();
    const c = by[k] || (by[k] = { name: j.customer, id: custIdOf(j), total: 0, n: 0 }); c.total += invTotals(v).total; c.n++;
  });
  const list = Object.values(by).sort((a, b) => b.total - a.total).slice(0, 5); if (!list.length) return '';
  return `<section class="sec" data-owner><div class="sh"><h2>Top Customers</h2><span class="hint">last 12 months</span></div>
    <div class="list">${list.map(c => `<button class="row"${c.id && !String(c.id).startsWith('v:') ? ` data-act="cust" data-id="${esc(c.id)}"` : ''}><span class="grow"><span class="t">${esc(c.name)}</span><span class="s">${plural(c.n, 'invoice')}</span></span><span class="amt num">${usd0(c.total)}</span></button>`).join('')}</div></section>`;
}

function nextCard(j) {
  if (!j) return '';
  const id = esc(j.id), tel = telHref(j.phone), isToday = dayOf(j.start) === today();
  return `<section class="next card"><div class="nh"><span class="pill ${isToday ? 'scheduled' : 'open'}">${isToday ? 'Next up today' : 'Next job'}</span><span class="hint">${esc(fmtTime(j.start) || 'Any time')} · ${esc(shortDay(j.start))}</span></div>
    <button class="nt" data-act="job" data-id="${id}"><b>${esc(j.title)}</b><span class="cust">${esc(j.customer || 'No customer')}</span>${j.address ? `<span>${esc(j.address)}</span>` : ''}</button>
    <div class="nbtns">${j.address ? `<a class="btn big" ${dirAttr(j.address)} data-act="jobdir" data-id="${id}">Directions</a>` : `<button class="btn big" data-act="job" data-id="${id}">Open Job</button>`}${tel ? `<button class="btn big" data-act="omw" data-id="${id}">On My Way</button>` : ''}<button class="btn big ok" data-act="completeinv" data-id="${id}">${isStaff() ? 'Complete and Invoice' : 'Mark Job Complete'}</button></div></section>`;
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

/* Work tab filters: All always shows. Each status shows only while some job has it (or while it's the one picked). */
const JOB_COUNTED = ['today', 'request', 'progress'];   // chips that show how many; All and Scheduled don't
const JOB_FILTERS = { all: ['All', () => true], today: ['Today', j => j.status !== 'cancelled' && !!j.start && dayOf(j.start) <= today() && today() <= (dayOf(j.end) || dayOf(j.start))], request: ['Requests', j => j.status === 'request'], scheduled: ['Scheduled', j => j.status === 'scheduled'], progress: ['In Progress', j => j.status === 'progress'] };   // Completed and Cancelled jobs are under All
/* Job summary used on Home and Jobs. Left: status, service, customer, address. Right: date and time, invoice number and status. */
function invTag(j) {
  const invs = invoicesOf(j.id), v = invs.find(x => !isQuote(x) && x.status !== 'void') || invs.find(x => x.status !== 'void') || invs[0];
  if (!v) return '<span class="ist none" data-owner><i></i>No invoice</span>';
  if (!isStaff()) return isQuote(v) || !v.num ? '' : `<span class="ist none"><i></i>${esc(numTxt(v.num))}</span>`;
  const st = invState(v), late = !isQuote(v) && isOverdue(v), cls = isQuote(v) ? 'est' : st === 'paid' ? 'ok' : st === 'void' ? 'none' : 'due';
  return `<span class="ist ${cls}" data-owner><i></i>${isQuote(v) ? 'Estimate' : esc(v.num ? numTxt(v.num) : 'Invoice')} • ${isQuote(v) ? (v.approved === true ? 'Approved' : v.approved === false ? 'Not approved' : v.qSent ? 'Sent' : 'Not sent') : late ? 'Past due' : invWord(v)}</span>`;
}
function jobSum(j) {
  const when = j.start ? `<b>${esc(shortDay(j.start))}</b>${fmtTime(j.start) ? `<span>${esc(fmtTime(j.start))}</span>` : ''}` : '<b class="mute">Not scheduled</b>';
  return `<span class="jsum"><span class="jl"><span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span><span class="tt">${esc(j.title)}</span><span class="cust">${esc(j.customer || 'No customer')}</span>${j.address || j.zip ? `<span class="m">${esc(j.address || 'ZIP ' + j.zip)}${milesTag(j)}</span>` : ''}</span>
    <span class="jr"><span class="jw">${when}</span>${invTag(j)}${j.urgent && isLive(j) ? '<span class="urgtag">Urgent</span>' : ''}</span></span>`;
}
function jobCard(j) {
  const p = progress(j), invs = invoicesOf(j.id), v = invs.find(x => !isQuote(x) && x.status !== 'void') || invs[0], crew = j.crew || [];
  return `<button class="card job${j.unread ? ' unread' : ''}" data-act="job" data-id="${esc(j.id)}">
    ${jobSum(j)}
    <span data-adv>${pipe(p.pct)}</span>
    <span class="pmeta" data-adv><span><b>${p.pct}%</b> done</span><span>${p.doneCount} of ${plural(p.count, 'task')}</span></span>
    <span class="jfoot" data-adv><span class="crew">${crew.map(c => `<span class="av">${esc(initials(c))}</span>`).join('')}</span><span class="m">${esc(crew.join(', ') || 'No crew assigned')}</span></span>
  </button>`;
}
/* Long lists show 60 rows at a time. More are added as you scroll, or with Show More, so every list stays quick with years of records.
   Coming back to the same list keeps as many rows as were showing, so the place isn't lost. */
const PAGE = 60, LISTS = {};
function pageList(key, list, row, sig) {
  const was = LISTS[key], n = Math.min(list.length, Math.max(PAGE, was && was.sig === sig ? was.n : 0));
  LISTS[key] = { list, row, sig, n };
  return list.slice(0, n).map(row).join('') + moreBtn(key);
}
const moreBtn = key => { const L = LISTS[key], left = L ? L.list.length - L.n : 0; return left > 0 ? `<button class="morebtn" data-act="showmore" data-k="${key}">Show More<span>${left} more</span></button>` : ''; };
function showMore(el) {
  const L = LISTS[el.dataset.k]; if (!L || !el.isConnected) return;
  const next = L.list.slice(L.n, L.n + PAGE); L.n += next.length;
  el.insertAdjacentHTML('beforebegin', next.map(L.row).join('')); el.outerHTML = moreBtn(el.dataset.k);
}
let MORE_T = 0;
document.addEventListener('scroll', () => { if (MORE_T) return; MORE_T = requestAnimationFrame(() => { MORE_T = 0; const b = $$('button.morebtn').find(x => x.offsetParent); if (b && b.getBoundingClientRect().top < innerHeight + 500) showMore(b); }); }, true);
function jobList() {
  const q = UI.jobQuery.trim().toLowerCase(), f = JOB_FILTERS[jobF()][1];
  const list = S.jobs.filter(f).filter(j => !q || [j.title, j.customer, j.address, j.desc, (j.crew || []).join(' ')].join(' ').toLowerCase().includes(q))
    .sort(jobF() === 'today' ? (a, b) => (a.start || '').localeCompare(b.start || '') : (a, b) => (b.status === 'request') - (a.status === 'request') || num(b.ts) - num(a.ts));   // Today: earliest first. Otherwise new requests on top, then newest created first
  return pageList('jobs', list, jobCard, jobF() + '|' + q) || `<div class="card empty">${q ? 'No jobs match that search.' : 'No jobs here yet. Tap + New Job to add one.'}</div>`;
}
function vJobs() {
  return `${pageHead('Jobs', `<button class="btn p" data-act="newjob">${ICON.plus}New Job</button>`)}
  <div class="search">${ICON.search}<input id="jobq" type="search" placeholder="Search jobs, customers, addresses" value="${esc(UI.jobQuery)}" autocomplete="off" aria-label="Search jobs"></div>
  <div class="seg">${Object.entries(JOB_FILTERS).filter(([k, [, f]]) => k === 'all' || S.jobs.some(f) || jobF() === k).map(([k, [label, f]]) => `<button class="chip" data-act="jobfilter" data-k="${k}" aria-pressed="${jobF() === k}">${label}${JOB_COUNTED.includes(k) ? ` <span class="c">${S.jobs.filter(f).length}</span>` : ''}</button>`).join('')}</div>
  <div class="jobs" id="joblist">${jobList()}</div>`;
}
/* The Calendar tab: jobs, tasks, invoices due and payments by day. + New adds a task, job or invoice. */
/* Work tab: a Jobs / Invoices switch under the page title, then search right under it, like the Directory. Crew don't get the switch. */
function workToggle(html) {
  if (!isStaff()) return html;
  const sw = `<div class="viewsw worksw" role="group" aria-label="Show"><button data-tab="jobs" aria-pressed="${UI.tab === 'jobs'}">Jobs</button><button data-tab="invoices" aria-pressed="${UI.tab === 'invoices'}">Invoices</button></div>`;
  html = html.replace(/<h1>(Jobs|Invoices)<\/h1>/, (_, t) => `<h1><span class="mobonly">Work</span><span class="deskonly">${t}</span></h1>`);
  const i = html.indexOf('</div></div>'); return i < 0 ? sw + html : html.slice(0, i + 12) + sw + html.slice(i + 12);
}
function vCalTab() {
  return `${pageHead('Calendar', `<button class="btn p" data-act="calnew" data-day="${esc(UI.calDay || today())}">${ICON.plus}New</button>`)}
  ${vCalendar()}`;
}

/* Starting chips: each time you open Jobs, it starts on Requests if there are any, else Scheduled if there are any, else All.
   Invoices start on Unpaid if there are any, else All. Picking a chip (or a link from Home) sticks until you leave the tab. */
const jobF = () => UI.jobFilter !== 'auto' && JOB_FILTERS[UI.jobFilter] ? UI.jobFilter : S.jobs.some(JOB_FILTERS.request[1]) ? 'request' : S.jobs.some(JOB_FILTERS.scheduled[1]) ? 'scheduled' : 'all';
const invF = () => UI.invFilter !== 'auto' && INV_FILTERS[UI.invFilter] ? UI.invFilter : 'unpaid';   // Invoices always opens on Unpaid
const INV_FILTERS = { all: ['All', () => true], unpaid: ['Unpaid', v => invState(v) === 'unpaid'], quote: ['Estimates', v => isQuote(v)], paid: ['Paid', v => v.status === 'paid'], void: ['Voided', v => v.status === 'void'] };
function invRow(v, withShare) {
  const j = jobById(v.jobId), s = invState(v);
  const t = invTotals(v), part = s === 'unpaid' && t.paid > 0.005 && t.balance > 0.005, late = s === 'unpaid' && isOverdue(v), cls = isQuote(v) ? 'est' : s === 'paid' ? 'ok' : s === 'void' ? 'none' : 'due';
  const main = `<span class="grow"><span class="ist ${cls}">${esc(v.num ? numTxt(v.num) : isQuote(v) ? 'Estimate' : 'No number')} • ${late ? 'Past due' : isQuote(v) ? (v.approved === true ? 'Approved' : v.approved === false ? 'Not approved' : v.qSent ? 'Estimate sent' : 'Not sent') : part ? 'Partly paid' : INV_STATUS[s]}</span>
    <span class="t">${esc(j ? j.customer || 'No customer' : 'Job removed')}</span>
    ${j ? `<span class="s ijob">${esc(j.title)}</span>` : ''}</span>
    <span class="amt num">${usd(part ? t.balance : t.total)}${part ? `<small class="of">left of ${usd(t.total)}</small>` : ''}</span>`;
  if (!withShare) return `<button class="row" data-act="inv" data-id="${esc(v.id)}">${main}</button>`;
  return `<div class="row" style="padding:0 6px 0 0"><button class="row" style="border:0" data-act="inv" data-id="${esc(v.id)}">${main}</button>${v.status === 'void' ? '' : `<button class="ib" data-act="shareinv" data-id="${esc(v.id)}" aria-label="Share ${isQuote(v) ? 'estimate' : 'invoice'} ${esc(invLabel(v))} as a PDF">${ICON.share}</button>`}</div>`;
}
let invQuery = '';
function invList() {
  const q = invQuery.trim().toLowerCase().replace(/^#/, '');
  const list = S.invoices.filter(INV_FILTERS[invF()][1]).filter(v => { if (!q) return true; const j = jobById(v.jobId) || {}; return [v.num, j.customer, j.title, j.address].join(' ').toLowerCase().includes(q); }).sort((a, b) => num(b.ts) - num(a.ts) || (b.date || '').localeCompare(a.date || ''));   // newest created first
  return pageList('inv', list, v => invRow(v, true), invF() + '|' + q) || `<div class="empty">${q ? 'No invoices match that search.' : S.invoices.length ? (invF() === 'unpaid' ? 'Nothing unpaid. Every invoice is paid up.' : 'No invoices with this status.') : 'No invoices yet. Create one from a job.'}</div>`;
}
function vInvoices() {
  const unpaid = S.invoices.filter(INV_FILTERS.unpaid[1]), overdue = S.invoices.filter(isOverdue), paid30 = S.invoices.filter(v => v.status === 'paid' && (v.paidOn || v.date) >= addDays(-30));
  return `${pageHead('Invoices', `<button class="btn p" data-act="newpick">${ICON.plus}New Estimate/Invoice</button>`)}
  <div class="search">${ICON.search}<input id="invq" type="search" placeholder="Search invoice #, customer, job" value="${esc(invQuery)}" autocomplete="off" aria-label="Search invoices"></div>
  <div class="tools"><button class="btn" data-act="income">Income</button>${isStaff() ? '<button class="btn" data-act="taxreport">QuickBooks Export</button><button class="btn" data-act="books" data-k="month">Books</button>' : ''}</div>
  <div class="sum"><div><b>${usd0(sumDue(unpaid))}</b><span>${unpaid.length} unpaid</span></div><div><b${overdue.length ? ' class="lowdot"' : ''}>${usd0(sumDue(overdue))}</b><span>${overdue.length} past due</span></div><div><b>${usd0(sumTotals(paid30))}</b><span>Paid, 30 days</span></div></div>
  <div class="seg">${Object.entries(INV_FILTERS).filter(([k]) => k !== 'quote' || invF() === 'quote').map(([k, [label, f]]) => `<button class="chip" data-act="invfilter" data-k="${k}" aria-pressed="${invF() === k}">${label}${k === 'all' ? '' : ` <span class="c">${S.invoices.filter(f).length}</span>`}</button>`).join('')}</div>
  <div class="list" id="invlist">${invList()}</div>
  <p class="hint" style="margin-top:12px">Income shows money received by week, month and year. QuickBooks Export downloads customers, invoices and payments to bring into QuickBooks.</p>`;
}

function itemRow(i) {
  const where = i.bin || (trackOf(i) === 'level' ? 'Shelf stock' : 'No bin set');
  return `<div class="irow"><button class="nmb" data-act="item" data-id="${esc(i.id)}"><span class="t">${esc(i.name)}</span>
    <span class="s">${i.size ? esc(szTxt(i.size)) + ' · ' : ''}${esc(where)}${num(i.len) ? ` · ${esc(i.len)} ft each` : ''}${num(i.cost) ? ` · ${usd(i.cost)} each` : ''}${isLow(i) ? ' · <span class="lowdot">Low</span>' : ''}</span></button>
    ${trackOf(i) === 'level' ? `<div class="lvl" role="group" aria-label="Stock level">${Object.entries(LEVELS).map(([k, l]) => `<button class="l-${k}" data-act="level" data-id="${esc(i.id)}" data-v="${k}" aria-pressed="${levelOf(i) === k}">${l}</button>`).join('')}</div>`
      : `<div class="step"><button data-act="qty" data-id="${esc(i.id)}" data-d="-1" aria-label="Remove one">−</button><span>${esc(i.qty)}<small>${esc(i.unit || 'ea')}</small></span><button data-act="qty" data-id="${esc(i.id)}" data-d="1" aria-label="Add one">+</button></div>`}</div>`;
}
function visibleItems() {
  const q = UI.itemQuery.trim().toLowerCase();
  return S.items.filter(i => (UI.loc === 'all' || i.loc === UI.loc) && (!q || [i.name, i.size, i.bin, i.cat, i.sub].join(' ').toLowerCase().includes(q)));
}
function itemGroups() {
  const items = visibleItems(), groups = {};
  items.forEach(i => { (groups[i.cat || 'Other'] = groups[i.cat || 'Other'] || []).push(i); });
  const order = [...CATALOG.filter(c => catKind(c) === 'material').map(c => c[1]), ...Object.keys(groups).filter(g => !CATALOG.some(c => c[1] === g)), ...CATALOG.filter(c => catKind(c) !== 'material').map(c => c[1])];
  const searching = !!UI.itemQuery.trim();
  return order.filter(c => groups[c]).map(c => `<details class="grp" data-k="cat:${esc(c)}"${searching || isOpen('cat:' + c, true) ? ' open' : ''}><summary>${esc(c)}<span>${plural(groups[c].length, 'item')}</span></summary>
    <div class="list">${groups[c].sort((a, b) => a.name.localeCompare(b.name) || String(a.size).localeCompare(String(b.size), 'en', { numeric: true })).map(itemRow).join('')}</div></details>`).join('')
    || `<div class="card empty">${searching ? 'No items match that search.' : 'Nothing in inventory yet. Tap + New Item to add a material, tool or anything else.'}</div>`;
}
function locSummary() {
  const L = locById(UI.loc), items = visibleItems();
  const value = items.reduce((a, i) => a + num(i.qty) * num(i.cost), 0), low = items.filter(isLow).length;
  return `<span class="ic">${ICON[L ? L.type : 'storage'] || ICON.storage}</span>
    <div class="tx"><h3>${L ? esc(L.name) : 'All inventory'}</h3><div class="hint">${L ? (L.note ? esc(L.note) + ' · ' : '') : plural(S.locs.length, 'location') + ' · '}${plural(items.length, 'item')} · about ${usd0(value)}${low ? ` · <span class="lowdot">${low} low</span>` : ''}</div></div>
    <div class="acts">${low ? `<button class="btn sm" data-act="restocklist" data-id="${esc(L ? L.id : 'all')}">Restock list</button>` : ''}${L ? `<button class="btn sm" data-act="editloc" data-id="${esc(L.id)}">Edit</button>` : ''}<button class="btn sm cu" data-act="newitem">${ICON.plus}New Item</button></div>`;
}
/* Page header: title with one main button, then a row of small tool buttons.
   Directory pages all read the same way: the Customers, Services, Inventory toggle, then search, then that page's own buttons if it has any. */
const pageHead = (title, main, tools) => `<div class="head"><h1>${title}</h1><div class="acts">${main}</div></div>${tools ? `<div class="tools">${tools}</div>` : ''}`;
const DIRS_ALL = [['customers', 'Customers'], ['services', 'Services'], ['inventory', 'Inventory']];
const dirList = () => isStaff() ? DIRS_ALL : DIRS_ALL.filter(x => x[0] === 'inventory');
function vInventory() {
  const DIRS = dirList(), d = DIRS.some(x => x[0] === UI.dir) ? UI.dir : DIRS[0][0];
  const main = {
    customers: `<button class="btn p" data-act="newcust">${ICON.plus}New Customer</button>`,
    services: isStaff() ? `<button class="btn p" data-act="newsvc">${ICON.plus}New Service</button>` : '',
    inventory: `<button class="btn p" data-act="newitem">${ICON.plus}New Item</button>`
  }[d];
  return `${pageHead(DIRS.length > 1 ? `<span class="mobonly">Directory</span><span class="deskonly">${(DIRS.find(x => x[0] === d) || [, 'Directory'])[1]}</span>` : 'Inventory', main)}
  ${DIRS.length > 1 ? `<div class="dirtabs" role="tablist" aria-label="Directory">${DIRS.map(([k, l]) => `<button role="tab" data-act="dirtab" data-k="${k}" aria-selected="${d === k}">${l}</button>`).join('')}</div>` : ''}
  ${d === 'customers' ? dirCustomers() : d === 'services' ? dirServices() : dirInventory()}`;
}
function dirCustomers() {
  return `<div class="search">${ICON.search}<input id="custq" type="search" placeholder="Search names, phones, addresses" value="${esc(custQuery)}" autocomplete="off" aria-label="Search customers"></div>
  <div class="tools even"><button class="btn" data-act="planlist">Maintenance Program</button><button class="btn" data-act="importcust">Import Contacts</button></div>
  <div class="list" id="custlist">${custList()}</div>
`;
}
function dirInventory() {
  UI.loc = 'all';
  const items = S.items, value = items.reduce((a, i) => a + num(i.qty) * num(i.cost), 0), low = items.filter(isLow).length;
  return `<div class="search">${ICON.search}<input id="itemq" type="search" placeholder="Search materials, tools, sizes, bins" value="${esc(UI.itemQuery)}" autocomplete="off" aria-label="Search inventory"></div>
  <div class="tools even"><button class="btn" data-act="pricebook" data-owner>Price Book</button><button class="btn" data-act="catlist" data-onlyowner>Categories</button>${low ? '<button class="btn" data-act="restocklist" data-id="all">Restock List</button>' : ''}</div>
  <div class="sum"><div><b>${items.length}</b><span>${items.length === 1 ? 'item' : 'items'}</span></div><div><b>${usd0(value)}</b><span>stock value</span></div><div><b${low ? ' class="lowdot"' : ''}>${low}</b><span>running low</span></div></div>
  <div id="itemlist">${itemGroups()}</div>`;
}

/* ================= services: what Rowland Plumbing offers ================= */
const svcMatCost = f => (f.mats || []).reduce((a, m) => a + num(m.qty) * (num(m.cost) || priceOf(m.name, m.size)), 0);
let svcQuery = '';
function svcList() {
  const q = svcQuery.trim().toLowerCase(), list = sortedFlat().filter(f => !q || [f.name, f.note, ...(f.tasks || []).map(t => t.name), ...(f.mats || []).map(m => m.name)].join(' ').toLowerCase().includes(q));
  if (q && !list.length) return '<div class="empty">No services match that search.</div>';
  return list.map(f => { const mc = svcMatCost(f); return `<button class="row" data-act="svc" data-id="${esc(f.id)}"><span class="grow"><span class="t">${esc(f.name)}</span>
    <span class="s">${esc([num(f.hrs) ? durTxt(f.hrs) + ' typical' : '', (f.mats || []).length ? plural(f.mats.length, 'material') : '', f.note || ''].filter(Boolean).join(' · ') || 'Tap to add details')}</span></span>
    <span class="rt num"><b>${usd(f.price)}</b>${mc ? `<span class="s">materials about ${usd0(mc)}</span>` : ''}</span></button>`; }).join('')
    || '<div class="empty">No services yet. Tap + New Service to add what you offer, like Water Heater Replacement or Drain Cleaning.</div>';
}
function dirServices() {
  return `<div class="search">${ICON.search}<input id="svcq" type="search" placeholder="Search services, tasks, materials" value="${esc(svcQuery)}" autocomplete="off" aria-label="Search services"></div>
  <div class="list" id="svclist">${svcList()}</div>
`;
}
let SVC = null;
function serviceForm(id) {
  const ex = id && S.flat.find(f => f.id === id);
  SVC = clone(ex || { id: uid(), ts: Date.now(), name: '', price: '', hrs: '', note: '', mats: [] });
  SVC.mats = SVC.mats || []; SVC.tasks = SVC.tasks || [];
  const stale = $('#svprice'); if (stale) stale.removeAttribute('id');   // the last service's price box can still be in the page
  openSheet(() => sheetHead(ex ? 'Edit service' : 'New service') + `<form class="sb" id="svcform">
    <div class="box"><h3>Service Details</h3>
    <div class="f"><label for="svname">Service <b>*</b></label><input id="svname" data-keep required value="${esc(SVC.name)}" placeholder="Water Heater Replacement, 50 Gal Gas" autocomplete="off"></div>
    <div class="two"><div class="f"><label for="svprice">Typical price, $</label><input id="svprice" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(SVC.price)}"></div><div class="f"><label for="svhrs">Typical time, hours</label><input id="svhrs" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(SVC.hrs)}"></div></div>
    <div class="f"><label for="svnote">What’s included</label><textarea id="svnote" data-keep rows="2" placeholder="Remove and haul away the old unit, install new, test and clean up">${esc(SVC.note)}</textarea></div>
    </div>
    <div class="box"><h3>Tasks</h3>
      <div id="svtasks">${svcTasksHTML()}</div>
      <div class="f addf"><label for="svtname">Add a task</label><input id="svtname" data-keep placeholder="Like: Shut off water, drain the tank" autocomplete="off"></div>
      <div class="addrow"><select id="svtdiff" data-keep aria-label="Difficulty">${options(Object.entries(DIFF).map(([k, d]) => [k, d.label]), 'm')}</select><input id="svthrs" data-keep type="number" inputmode="decimal" min="0" step="any" placeholder="Time" aria-label="Time">${unitBtn('tuflip', 'min', ' id="svtu"')}<button type="button" class="btn" data-act="svcaddtask">${ICON.plus}Add</button></div></div>
    <div class="box"><h3>Materials It Takes</h3>
      <div id="svmats">${svcMatsHTML()}</div>
      <datalist id="svmatlist">${FLAT.map(it => `<option value="${esc(it.n)}">`).join('')}</datalist>
      <div class="f addf"><label for="svmname">Add a material</label><input id="svmname" data-keep list="svmatlist" placeholder="Start typing, like PEX" autocomplete="off"></div>
      <div class="addrow"><span class="hint">Quantity</span><input id="svmqty" data-keep type="number" inputmode="decimal" min="0" step="any" value="1" aria-label="Quantity"><button type="button" class="btn" data-act="svcaddmat">${ICON.plus}Add</button></div></div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delsvc" data-id="${esc(id)}" style="margin-right:auto">Delete Service</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save service</button></div>
  </form>`, { form: true });
}
function svcTasksHTML() {
  if (!SVC.tasks.length) return '<p class="hint">No tasks yet.</p>';
  const hrs = SVC.tasks.reduce((a, t) => a + num(t.hrs), 0);
  return SVC.tasks.map(t => `<div class="srow swr"><span class="tx"><b>${esc(t.name)}</b><small>${esc((DIFF[t.diff] || DIFF.m).label)}</small></span><input class="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(unitVal(t))}" data-change="svctaskhrs" data-t="${esc(t.id)}" aria-label="${unitOf(t) === 'h' ? 'Hours' : 'Minutes'} for ${esc(t.name)}">${unitBtn('svctaskunit', unitOf(t), ` data-t="${esc(t.id)}"`)}<button type="button" class="x" data-act="svcdeltask" data-t="${esc(t.id)}" aria-label="Remove ${esc(t.name)}">×</button></div>`).join('') + `<p class="hint">About ${durTxt(hrs)} in all.</p>`;
}
function svcMatsHTML() {
  if (!SVC.mats.length) return '<p class="hint">No materials yet.</p>';
  const total = svcMatCost(SVC), price = num(($('#svprice') || {}).value || SVC.price);
  return SVC.mats.map(m => { const c = num(m.qty) * priceOf(m.name, m.size); return `<div class="srow swr"><span class="tx"><b>${esc(m.name)}</b><small>${esc([szTxt(m.size), c ? 'about ' + usd(c) : 'no price yet'].filter(Boolean).join(' · '))}</small></span><input class="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(m.qty)}" data-change="svcmatqty" data-m="${esc(m.id)}" aria-label="Quantity of ${esc(m.name)}"><span class="u">${esc(m.unit || 'ea')}</span><button type="button" class="x" data-act="svcdelmat" data-m="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">×</button></div>`; }).join('')
    + (total ? `<p class="hint">Materials about ${usd(total)}${price ? `, ${price - total >= 0 ? `leaving about ${usd(price - total)} for labor and profit at ${usd(price)}` : `more than the ${usd(price)} price`}` : ''}.</p>` : '');
}

/* ================= sheets ================= */
const STACK = [];
/* Search opens at the top of the screen, so its box is in view above the keyboard the moment it opens. Every other card rises from the bottom. */
/* Full-page sheets: the shopping cart fills the screen, the same height on every view, with Back at the top left. */
const PAGE_TAGS = new Set(['cart']);
const onPage = () => !!STACK.length && PAGE_TAGS.has(STACK[STACK.length - 1].tag);
const scrimMode = () => {
  const on = !!STACK.length && STACK[STACK.length - 1].tag === 'find';
  $('#scrim').classList.toggle('find', on); $('#scrim').classList.toggle('page', onPage());
  ['header.top', '#view', 'nav.tabs'].forEach(q => { const x = $(q); if (x) x.inert = on; });
};
function openSheet(renderFn, opts = {}) {
  const el = $('#sheet');
  if (opts.tag !== 'find' && STACK.length && STACK[STACK.length - 1].tag === 'find') STACK.pop();   // leaving Search for a record
  if (STACK.length) STACK[STACK.length - 1].y = el.scrollTop;
  STACK.push({ render: renderFn, live: !!opts.live, form: !!opts.form, tag: opts.tag || '' }); REV++;
  scrimMode();
  el.innerHTML = renderFn(); tidySheet(el); el.scrollTop = 0;
  $('#scrim').classList.add('open'); document.body.classList.add('locked');
  el.focus({ preventScroll: true });
  // iPhone Safari can land a newly opened sheet partway down. Always start at the top unless the person has already scrolled.
  const depth = STACK.length; SHEET_TOUCHED = false;
  const top = () => { if (STACK.length === depth && !SHEET_TOUCHED) el.scrollTop = 0; };
  requestAnimationFrame(top); setTimeout(top, 120); setTimeout(top, 400);
}
let SHEET_TOUCHED = false;
/* Every record and form ends the same way: content, then Delete (red, on its own row), then one Save and Close bar
   that stays pinned to the bottom of the screen. The X at the top right always closes. */
function tidySheet(el) {
  setTimeout(cartFilter, 0);   // keep the cart search applied after any repaint
  const sb = el && el.querySelector(':scope > .sb'); if (!sb) return;
  const sc = sb.querySelector(':scope > [data-act=saveclose], :scope > [data-act=catsave]');
  if (sc) { const bar = document.createElement('div'); bar.className = 'recbar'; sb.appendChild(bar); bar.appendChild(sc); return; }
  const pin = sb.querySelector(':scope > .acts.pin'); if (pin) { pin.className = 'recbar'; sb.appendChild(pin); return; }
  /* Look-only pages (reports, lists, info) end with a Close bar in the same spot as Save and Close. */
  if (sb.classList.contains('endbar')) { const bar = document.createElement('div'); bar.className = 'recbar'; bar.innerHTML = '<button type="button" class="btn big wide" data-act="closebar">Close</button>'; sb.appendChild(bar); return; }
  if (sb.tagName !== 'FORM') return;
  const bar = [...sb.children].reverse().find(c => c.matches('.acts') && c.querySelector('button[type=submit], button:not([type])'));
  if (!bar) return; const sub = bar.querySelector('button[type=submit], button:not([type])');
  if (!sub || sub.classList.contains('d')) return;
  const del = bar.querySelector('.btn.d'); if (del) { const row = document.createElement('div'); row.className = 'acts end'; del.style.marginRight = ''; row.appendChild(del); bar.before(row); }
  bar.querySelectorAll('[data-act=back]').forEach(x => x.remove()); bar.querySelectorAll('.grow').forEach(x => x.remove());
  /* Save and Close always closes. A new customer, job, estimate or invoice opens right after it's made, so its button just says Save. */
  const opens = ['custform', 'jobform', 'invform'].includes(sb.id) && (sb.dataset.new === '1' || sb.dataset.id === '');
  if (/^save\b/i.test(sub.textContent.trim())) sub.textContent = opens ? 'Save' : 'Save and Close';
  sub.classList.add('big', 'wide'); bar.className = 'recbar'; sb.appendChild(bar);
}
['touchstart', 'wheel', 'keydown'].forEach(t => document.addEventListener(t, e => { if (e.target && e.target.closest && e.target.closest('#sheet')) SHEET_TOUCHED = true; }, { passive: true, capture: true }));
/* Repaint a live sheet after data changes, keeping what the person is typing. */
function repaintTop() { const top = STACK[STACK.length - 1], el = $('#sheet'); REV++; if (top && el) { const y = el.scrollTop; el.innerHTML = top.render(); tidySheet(el); el.scrollTop = y; } }
/* A <select> whose picker is open would be thrown away by a repaint, losing the choice. Hold repaints until it closes.
   The hold starts at the first touch, before the field being left saves itself and repaints, so one tap always opens the picker.
   A tap anywhere else means the picker has closed, so nothing stays held after it. */
let SEL_OPEN = null, SEL_PEND = false, SEL_T = 0;
const selBusy = root => { if (!SEL_OPEN || !SEL_OPEN.isConnected || !root || !root.contains(SEL_OPEN)) return false; SEL_PEND = true; return true; };
const selFlush = () => { if (SEL_OPEN && SEL_OPEN.isConnected) return; SEL_OPEN = null; if (SEL_PEND) { SEL_PEND = false; render(); refreshSheet(); } };
const selFree = ms => { SEL_OPEN = null; clearTimeout(SEL_T); SEL_T = setTimeout(selFlush, ms || 0); };
document.addEventListener('pointerdown', e => {
  const sel = e.target && e.target.closest ? e.target.closest('select') : null;
  if (sel && !sel.disabled) { SEL_OPEN = sel; clearTimeout(SEL_T); SEL_T = setTimeout(() => { if (SEL_OPEN === sel && document.activeElement !== sel) selFree(); }, 900); }
  else if (SEL_OPEN) selFree(450);
}, true);
document.addEventListener('pointercancel', e => { if (SEL_OPEN && e.target === SEL_OPEN && document.activeElement !== SEL_OPEN) selFree(); }, true);
document.addEventListener('focusin', e => { if (e.target && e.target.tagName === 'SELECT') { SEL_OPEN = e.target; clearTimeout(SEL_T); } }, true);
const selDone = e => { if (!SEL_OPEN || e.target !== SEL_OPEN) return; selFree(); };
document.addEventListener('change', selDone, true); document.addEventListener('focusout', selDone, true);
function refreshSheet() {
  const top = STACK[STACK.length - 1];
  if (!top || !top.live) return;
  if (selBusy($('#sheet'))) return;
  REV++;
  const el = $('#sheet'), y = el.scrollTop, focus = keepFocus(el), kept = {};
  $$('[data-keep]', el).forEach(i => { kept[i.id] = i.value; });
  el.innerHTML = top.render(); tidySheet(el);
  Object.entries(kept).forEach(([id, v]) => { const i = document.getElementById(id); if (i) i.value = v; });
  el.scrollTop = y; restoreFocus(focus);
}
/* Work started inside a job stays inside it: saving a form there goes back one step, not out to another tab. */
const inJob = () => STACK.length > 1 && STACK.slice(0, -1).some(x => x.tag === 'job');
/* Inside a job you stay in the job: the × (or a tap outside) on any page opened from the job, like On My Way,
   Share, the Customer Portal or a report, comes back to the job. Only the job's own × or Save and Close leaves it. */
function closeTop() {
  const i = STACK.slice(0, -1).map(x => x.tag).lastIndexOf('job');
  if (i >= 0) { STACK.length = i + 2; return back(); }
  closeSheet();
}
function back() {
  STACK.pop(); REV++;
  const top = STACK[STACK.length - 1];
  if (!top) return closeSheet();
  scrimMode();
  const el = $('#sheet'); el.innerHTML = top.render(); tidySheet(el); el.scrollTop = top.y || 0;
}
function closeSheet() {
  STACK.length = 0;
  $('#scrim').classList.remove('open'); scrimMode(); document.body.classList.remove('locked');
  render();
  /* Empty the closed card once it has slid away, so the next form never reads an old field by its id. */
  setTimeout(() => { if (!STACK.length) $('#sheet').innerHTML = ''; }, 400);
}
const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'vs', 'via', 'with']);
function titleCase(str) {
  const parts = String(str).split(/(\s+)/), words = parts.filter(w => /\S/.test(w));
  let i = -1;
  return parts.map(w => {
    if (!/\S/.test(w)) return w;
    i++;
    const m = /^([^A-Za-z]*)([a-z])([a-z’'-]*)(.*)$/.exec(w);
    if (!m || /\d/.test(m[3]) || /^[A-Z]/.test(m[4])) return w; /* keep iPhone, eBay */
    const bare = (m[2] + m[3]).toLowerCase(), prev = i ? words[i - 1] : '';
    if (i && i < words.length - 1 && SMALL_WORDS.has(bare) && !/[:.!?]$/.test(prev) && !m[1]) return w;
    if (/[$@#]/.test(m[1])) return w;
    return m[1] + m[2].toUpperCase() + m[3].replace(/-([a-z])/g, (x, c) => '-' + c.toUpperCase()) + m[4];
  }).join('');
}
const TC_SEL = 'h1,h2,h3,label,summary,th,.lab,.btn,.chip,.link,.k,.kpi span,.tabs button,.legend span,.calg>.k,.sh h2,.viewsw button';
const TC_SKIP = 'summary>span,[data-act=job],[data-act=svc],[data-act=inv],[data-act=cust],[data-act=item],[data-act=equip],.paper td,.t,.s,.hint,.pill,input,textarea,select,option,.calj,.ct,.tn,[data-no-tc]';
function tcNode(el) {
  if (el.closest(TC_SKIP)) return;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const host = n.parentElement; if (!host || host.closest(TC_SKIP)) continue;
    const v = titleCase(n.data); if (v !== n.data) n.data = v;
  }
}
function tcAll(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches(TC_SEL)) tcNode(root);
  root.querySelectorAll(TC_SEL).forEach(tcNode);
  if (!root.matches(TC_SEL) && root.closest(TC_SEL)) tcNode(root.closest(TC_SEL));
}
new MutationObserver(list => list.forEach(m => {
  if (m.target.nodeType === 1 && m.target.closest && m.target.closest(TC_SEL)) tcNode(m.target.closest(TC_SEL));
  m.addedNodes.forEach(tcAll);
})).observe(document.documentElement, { childList: true, subtree: true });
/* Copy buttons: phone numbers, emails, account handles and state or federal ID numbers get a one-tap Copy button inside the field. */
const COPY_IDS = ['cph', 'cem', 'cwe', 'cli', 'cfein', 'cfldoc', 'cficname', 'cficreg', 'crtid', 'acphone', 'czl', 'cvm', 'cca', 'cck', 'vnum', 'cphone', 'cemail', 'tmphone', 'tmemail'];
const COPY_SEL = COPY_IDS.map(i => 'input#' + i).join(',');
function addCopy(root) {
  if (!root || root.nodeType !== 1) return;
  (root.matches(COPY_SEL) ? [root] : [...root.querySelectorAll(COPY_SEL)]).forEach(inp => {
    if (inp.parentElement.classList.contains('cpw')) return;
    if (!inp.placeholder) inp.placeholder = ' ';   // lets the copy button hide while the field is empty
    const w = document.createElement('span'); w.className = 'cpw'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    w.insertAdjacentHTML('beforeend', `<button type="button" class="cpb" data-act="copyfield" aria-label="Copy ${esc((document.querySelector('label[for="' + inp.id + '"]') || {}).textContent || 'this')}">${ICON.copy}</button>`);
  });
}
new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(addCopy))).observe(document.documentElement, { childList: true, subtree: true });
const copyBtn = (text, label) => text ? `<button type="button" class="cpb inl" data-act="copytext" data-v="${esc(text)}" aria-label="Copy ${esc(label || text)}">${ICON.copy}</button>` : '';
const sheetHead = (title, backAlways) => { const pg = onPage(); return `<div class="shd">${STACK.length > 1 || backAlways || pg ? `<button class="ib" data-act="back" aria-label="Back">${ICON.back}</button>` : ''}<h2>${title}</h2>${pg && STACK.length === 1 ? '' : `<button class="ib" data-act="close" aria-label="Close">${ICON.close}</button>`}</div>`; };
const gone = what => sheetHead(what) + `<div class="sb"><p class="empty">This ${what.toLowerCase()} was deleted.</p></div>`;
const options = (pairs, selected) => pairs.map(([v, label]) => `<option value="${esc(v)}"${String(v) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`).join('');
const locOptions = selected => options(sortedLocs().map(l => [l.id, l.name]), selected);
/* Before a bigger delete (a job, an invoice, a customer) or a step that can't be taken back: a small box over the screen
   asks first, with Cancel on the left and the action on the right. Tapping the action runs the same button again. */
function sure(el, title, ok, note) {
  if (el.dataset.sure) return true;
  confirmBox(title, note, ok || 'Delete', () => {
    el.dataset.sure = '1';
    try { if (el.isConnected) el.click(); else if (A[el.dataset.act]) A[el.dataset.act](el); } finally { delete el.dataset.sure; }
  });
  return false;
}
function confirmBox(title, note, ok, onOk, extra = '', read = null, calm = false) {
  let m = $('#cfm'); if (!m) { m = document.createElement('div'); m.id = 'cfm'; document.body.appendChild(m); }
  const prev = document.activeElement;
  m.innerHTML = `<div class="cfmbox" role="alertdialog" aria-modal="true" aria-labelledby="cfmt"${note ? ' aria-describedby="cfmn"' : ''}><h3 id="cfmt">${esc(title)}</h3>${note ? `<p id="cfmn">${esc(note)}</p>` : ''}${extra}
    <div class="cfmacts"><button type="button" class="btn" data-cfm="no">Cancel</button><button type="button" class="btn ${calm ? 'p' : 'red'}" data-cfm="ok">${esc(ok)}</button></div></div>`;
  m.classList.add('on');
  const close = () => { m.classList.remove('on'); m.innerHTML = ''; document.removeEventListener('keydown', key, true); try { if (prev && prev.isConnected) prev.focus({ preventScroll: true }); } catch (e) { /* fine */ } };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true);
  m.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-cfm]'); if (!b && e.target !== m) return; e.preventDefault();
    if (b && b.dataset.cfm === 'ok') { const v = read ? read(m) : null; if (v === false) return; close(); onOk(v); } else close(); };
  setTimeout(() => { const b = m.querySelector('[data-cfm=no]'); if (b) b.focus({ preventScroll: true }); }, 30);
}

/* Swipe to delete. Small rows (a task, a material, a payment, a type, a time entry...) have no × on a phone.
   Start on the right side of the row and slide it all the way to the left in one go: a red Delete fills in behind it,
   and letting go past halfway deletes it, with Undo in the message at the top. A slide that starts on the left,
   stops short, or runs up and down puts the row back, so a scroll or a stray touch can't delete. On a computer the × stays. */
const SW = { row: null, on: false, x0: 0, y0: 0, dx: 0, w: 0, pid: null, block: 0 };
const swAct = r => r.querySelector('button.x[data-act]');
const swFar = () => Math.max(140, SW.w * 0.5);   // how far counts as all the way
function swPaint(r, dx, anim) {
  let b = r.querySelector(':scope > .swdel');
  if (!b) { b = document.createElement('div'); b.className = 'swdel'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = `<span>${esc(r.dataset.sw || 'Delete')}</span>`; r.appendChild(b); r.classList.add('swing'); }
  r.classList.toggle('swanim', !!anim); b.classList.toggle('arm', -dx >= swFar());
  /* Clip to the row's own spot, so the text slides under the edge instead of out over the box. */
  r.style.transform = dx ? `translateX(${dx}px)` : ''; b.style.width = `${-dx}px`;
  r.style.clipPath = dx ? `polygon(${-dx}px -4px, calc(100% + ${-dx}px) -4px, calc(100% + ${-dx}px) calc(100% + 4px), ${-dx}px calc(100% + 4px))` : '';
}
function swReset(r) { r.classList.remove('swing', 'swanim'); r.style.transform = ''; r.style.clipPath = ''; const b = r.querySelector(':scope > .swdel'); if (b) b.remove(); }
document.addEventListener('pointerdown', e => {
  const r = e.target.closest('.swr'); if (!r || e.button > 0 || !swAct(r)) return;
  const f = e.target.closest('input,textarea,select'); if (f && (e.pointerType === 'mouse' || f === document.activeElement)) return;
  const b = r.getBoundingClientRect(); if (e.clientX < b.left + b.width * 0.6) return;   // has to start on the right side
  Object.assign(SW, { row: r, on: false, x0: e.clientX, y0: e.clientY, dx: 0, w: b.width, pid: e.pointerId });
}, true);
document.addEventListener('pointermove', e => {
  const r = SW.row; if (!r || e.pointerId !== SW.pid) return;
  const dx = e.clientX - SW.x0, dy = e.clientY - SW.y0;
  if (!SW.on) {
    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { SW.row = null; return; }
    if (dx > -12) return;
    SW.on = true; if (document.activeElement && r.contains(document.activeElement)) document.activeElement.blur();
  }
  SW.dx = Math.min(0, dx); swPaint(r, SW.dx);
}, { passive: true });
const swEnd = e => {
  const r = SW.row; if (!r || (e && e.pointerId !== SW.pid)) return; SW.row = null;
  if (!SW.on) return; SW.block = Date.now();
  if (e && e.type === 'pointerup' && -SW.dx >= swFar()) {   // all the way across: it slides off and is deleted
    swPaint(r, -SW.w, true);
    setTimeout(() => { const x = swAct(r); swReset(r); if (x) x.click(); }, 190);
  } else { swPaint(r, 0, true); setTimeout(() => swReset(r), 220); }
};
document.addEventListener('pointerup', swEnd, true);
document.addEventListener('pointercancel', swEnd, true);
document.addEventListener('click', e => { if (Date.now() - SW.block < 450 && e.isTrusted && e.target.closest('.swr')) { e.preventDefault(); e.stopPropagation(); } }, true);   // the slide itself isn't a tap on the row
/* Every swipe or × delete ends here: the message with Undo. */
const gone2 = (msg, undo) => toastUndo(msg, undo);

/* ================= material picker ================= */
/* Search the price book or drill down: category, type, item, size. Used on jobs, invoices and inventory. */
const PK = {}, PKCB = {};
function pkInit(id, opts = {}) { PK[id] = { c: '', s: '', i: '', z: '', q: 1, custom: '', unit: 'ea', query: '', inline: false, onPick: null, kind: 'material', ...opts }; }
const catKind = c => (c && c[3]) || 'material';
const pkItem = p => p.i !== '' && p.i !== 'x' ? FLAT[p.i] : null;
function pkResults(id) {
  const words = PK[id].query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.join('').length < 2) return '';
  const hits = FLAT.filter(it => it.kind === (PK[id].kind || 'material') && words.every(w => it.hay.includes(w))).slice(0, 8);
  return `<div class="res">${hits.map(it => `<button type="button" data-act="pkpick" data-pid="${esc(id)}" data-i="${it.fi}">${esc(it.n)}<small>${esc(it.cat)} › ${esc(it.sub)}</small></button>`).join('') || '<div class="empty">No match. Pick a category and type below, then choose “Other”.</div>'}</div>`;
}
function pkHTML(id) {
  const p = PK[id], e = esc(id), cat = CATALOG[p.c], type = cat && cat[2][p.s], it = pkItem(p);
  const items = type ? type[1].map(s => catalogItem(s.split('|')[0])) : [];
  const stock = it ? onHand(it.n, p.z) : null;
  return `<div class="pk" id="pk-${e}">
    <div class="search">${ICON.search}<input id="${e}-query" data-pkq="${e}" type="search" placeholder="${p.kind && p.kind !== 'material' ? 'Search ' + esc(KINDS[p.kind].toLowerCase()) + ', like ' + ({ tool: 'pipe wrench', equipment: 'ladder', safety: 'gloves' }[p.kind] || '') : 'Search, like 3/4 elbow'}" value="${esc(p.query)}" autocomplete="off" aria-label="Search the price book"></div>
    <div id="pkr-${e}">${pkResults(id)}</div>
    <div class="two">
      <div class="f"><label for="${e}-c">Category</label><select id="${e}-c" data-pk="${e}" data-k="c"><option value="">Choose…</option>${options(CATALOG.map((c, i) => [i, c[1], catKind(c)]).filter(x => x[2] === (p.kind || 'material')).map(x => [x[0], titleCase(x[1])]), p.c)}</select></div>
      <div class="f"><label for="${e}-s">Type</label><select id="${e}-s" data-pk="${e}" data-k="s"${cat ? '' : ' disabled'}><option value="">Choose…</option>${cat ? options(cat[2].map((s, i) => [i, titleCase(s[0])]), p.s) : ''}</select></div>
    </div>
    <div class="f"><label for="${e}-i">Item</label><select id="${e}-i" data-pk="${e}" data-k="i"${type ? '' : ' disabled'}><option value="">Choose…</option>${options(items.map(x => [x.fi, x.n]), p.i)}${type ? `<option value="x"${p.i === 'x' ? ' selected' : ''}>Other, type it in…</option>` : ''}</select></div>
    ${p.i === 'x' ? `<div class="f"><label for="${e}-custom">Item name</label><input id="${e}-custom" data-pkv="${e}" data-k="custom" value="${esc(p.custom)}" placeholder="What is it?"></div>
    <div class="three"><div class="f"><label for="${e}-z">Size</label><input id="${e}-z" data-pkv="${e}" data-k="z" value="${esc(p.z)}" placeholder="3/4"></div><div class="f"><label for="${e}-unit">Unit</label><select id="${e}-unit" data-pkv="${e}" data-k="unit">${options(UNITS.map(u => [u, u]), p.unit)}</select></div><div class="f"><label for="${e}-q">Quantity</label><input id="${e}-q" data-pkv="${e}" data-k="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.q)}"></div></div>` : ''}
    ${it ? `<div class="three"><div class="f span2"><label for="${e}-z">Size</label><select id="${e}-z" data-pk="${e}" data-k="z">${options(it.sizes.map(s => [s.z, `${s.z || 'One size'} · about ${usd(s.p)}`]), p.z)}</select></div><div class="f"><label for="${e}-q">Quantity (${esc(it.u)})</label><input id="${e}-q" data-pkv="${e}" data-k="q" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.q)}"></div></div>
    <p class="hint">${stock.qty >= num(p.q) && stock.qty ? `<span class="pill paid">In stock</span> ${stock.level ? 'on the shelf' : `${stock.qty} ${esc(it.u)} on hand`}` : p.inline ? (stock.qty ? `On hand now: ${stock.qty} ${esc(it.u)}` : 'None on hand in any inventory.') : `<span class="pill overdue">${stock.qty ? 'Short' : 'Out of stock'}</span> ${stock.qty ? `only ${stock.qty} on hand. ` : ''}It goes on the shopping cart when you add it.`}</p>` : ''}
    ${p.inline ? '' : `<div class="acts"><button type="button" class="btn cu" data-act="pkadd" data-pid="${e}"${it || p.i === 'x' ? '' : ' disabled'}>${ICON.plus}Add material</button></div>`}
  </div>`;
}
function pkPaint(id) { const el = document.getElementById('pk-' + id); if (el) el.outerHTML = pkHTML(id); }
function pkValue(id) {
  const p = PK[id], cat = CATALOG[p.c];
  if (p.i === 'x') {
    if (!p.custom.trim()) return null;
    return { name: p.custom.trim(), size: String(p.z || '').trim(), unit: p.unit, qty: num(p.q), price: 0, cat: cat ? cat[1] : p.kind && p.kind !== 'material' ? KINDS[p.kind] : 'Other', sub: cat && cat[2][p.s] ? cat[2][p.s][0] : '' };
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
  // No refocus here: on iPhone, focusing a dropdown right after a pick reopens it, so a choice took two taps.
  if ((k === 'i' || k === 'z') && p.onPick) p.onPick();
}

/* ================= job: detail and form ================= */
function matRow(j, m) {
  const h = onHand(m.name, m.size), short = round(num(m.qty) - h.qty);
  const have = haveText(h);
  const state = !m.used && j.status === 'done' ? `<span class="pill">Not used</span>` : m.used ? `<span class="pill used">Used</span><button class="link" data-act="undouse" data-id="${esc(j.id)}" data-m="${esc(m.id)}">Undo</button>`
    : short <= 0 ? '<span class="pill paid">In stock</span>'
    : `<button class="pill overdue pillbtn" data-act="cart" title="Open the shopping cart">${h.qty && !h.level ? `Short ${short}` : 'Out of stock'}</button>`;
  return `<div class="mline swr"><div class="tx"><div class="t">${esc(m.name)}</div><div class="s">${esc([szTxt(m.size), m.used ? `${m.qty} ${m.unit || ''}`.trim() : have].filter(Boolean).join(' · '))}</div></div>
    <div class="mact">${m.used ? '' : `<span class="step sm"><button data-act="matqty" data-id="${esc(j.id)}" data-m="${esc(m.id)}" data-d="-1" aria-label="One less">−</button><span>${esc(m.qty)}<small>${esc(m.unit || 'ea')}</small></span><button data-act="matqty" data-id="${esc(j.id)}" data-m="${esc(m.id)}" data-d="1" aria-label="One more">+</button></span>`}${state}<button class="x" data-act="delmat" data-id="${esc(j.id)}" data-m="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">×</button></div></div>`;
}
/* One tap at the end of a job: mark it done, confirm materials, build the invoice and open Send. */
let AFTER_VERIFY = null;
function autoInvoice(j) {
  const invs = invoicesOf(j.id), have = invs.find(v => !isQuote(v) && v.status !== 'void');
  if (have) return have;
  const est = invs.find(v => isQuote(v) && v.status !== 'void');
  if (est && !(est.options || []).length) { approveQuote(est); return est; }
  if (est) return est;
  const f = j.svcId && S.flat.find(x => x.id === j.svcId), one = !(f && num(f.price)) && j.once && num(j.once.price) ? j.once : null;
  const v = { id: uid(), ts: Date.now(), num: nextNum(false), jobId: j.id, date: today(), due: addDays(15), status: 'unpaid', hours: '', rate: S.cfg.rate, notes: '', lines: [], fees: [], options: [], discount: '', discType: 'amt', detail: 'items', payments: [], sentOn: today() };
  if (f && num(f.price)) v.fees.push({ id: uid(), name: f.name, amount: r2(f.price) });
  else if (one) v.fees.push({ id: uid(), name: one.name, amount: r2(one.price) });
  else {
    const clocked = Math.round(clockedHrs(j) * 4) / 4; v.hours = clocked || progress(j).hrs || '';
    v.lines = (j.mats || []).filter(m => m.used).map(m => ({ id: uid(), name: m.name, size: m.size || '', qty: num(m.qty), unit: m.unit || 'ea', price: priceOf(m.name, m.size) }));
  }
  setDeal(v, planDeal(j, v.id));
  settle(v); logInv(v, `Invoice ${numTxt(v.num)} created with Complete and Invoice`); put('invoices', v);
  return v;
}
function invoiceJob(j) {
  const v = autoInvoice(j); render(); refreshSheet();
  if (isQuote(v)) { openInv(v.id); toast('Job complete. Pick the option the customer chose to make the invoice.'); return; }
  openInv(v.id); shareInvoice(v.id); toast(`Job complete. Invoice ${numTxt(v.num)} is ready to send.`);
}
function completeAndInvoice(id) {
  const j = jobById(id); if (!j) return;
  if (j.status !== 'done') { j.status = 'done'; j.doneOn = j.doneOn || today(); put('jobs', j); }
  if (!isStaff()) { refreshSheet(); render(); if ((j.mats || []).some(m => !m.used && !m.skip)) { openSheet(() => verifyMatsSheet(j.id), { tag: 'verify' }); return; } toast('Job complete. The invoice goes out from the office.'); return; }
  if ((j.mats || []).some(m => !m.used && !m.skip)) { AFTER_VERIFY = j.id; openSheet(() => verifyMatsSheet(j.id), { tag: 'verify' }); return; }
  invoiceJob(j);
}
/* The finish buttons at the bottom of a job: Complete on its own, or Complete and Invoice. Once the invoice is paid there is nothing to bill.
   Either way the job stays open until Save and Close. */
function jobDoneBtn(j, invs, billed) {
  const id = esc(j.id), live = j.status !== 'done' && j.status !== 'cancelled', paid = invs.some(v => !isQuote(v) && v.status === 'paid');
  if (!isStaff()) return live ? `<button class="btn ok big wide" data-act="completeinv" data-id="${id}">Mark Job Complete</button>` : '';
  if (live && paid) return `<button class="btn ok big wide" data-act="completeonly" data-id="${id}">Complete Job</button>`;
  if (live) return `<div class="two fin"><button class="btn big" data-act="completeonly" data-id="${id}">Complete</button><button class="btn ok big" data-act="completeinv" data-id="${id}">Complete and Invoice</button></div>`;
  if (invs.some(v => !isQuote(v) && v.status === 'unpaid')) return '';
  return j.status === 'done' && !billed ? `<button class="btn p big wide" data-act="completeinv" data-id="${id}">Create and Share Invoice</button>` : '';
}
/* ----- service requests from the website form ----- */
const reqWhen = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
function reqBox(j, cid) {
  const first = (j.customer || '').trim().split(/\s+/)[0] || 'there', subj = encodeURIComponent(`Your service request with ${S.cfg.company || 'Rowland Plumbing'}`);
  const body = encodeURIComponent(`Hi ${first},\n\nThanks for reaching out to ${S.cfg.company || 'Rowland Plumbing'}. `);
  return `<div class="box reqbox"><h3>${j.via === 'wix' ? 'Free Quote Request' : 'Service Request'} ${j.urgent ? '<span class="pill urgent">Urgent</span>' : '<span class="pill">Standard</span>'}</h3>
    ${j.desc ? `<p class="reqmsg">${esc(j.desc)}</p>` : ''}
    <div class="tot">${j.want ? `<div><span>Would like it</span><span>${esc(fmtDay(j.want))}</span></div>` : ''}${j.zip ? `<div><span>ZIP code</span><span>${esc(j.zip)}</span></div>` : ''}${j.city ? `<div><span>City</span><span>${esc(j.city)}</span></div>` : ''}${j.email ? `<div><span>Email</span><span>${esc(j.email)}</span></div>` : ''}${j.reqAt ? `<div><span>Sent</span><span>${esc(reqWhen(j.reqAt))}</span></div>` : ''}</div>
    <div class="acts">${j.email ? `<a class="btn sm" href="mailto:${esc(j.email)}?subject=${subj}&body=${body}">Email</a>` : ''}${!cid || String(cid).startsWith('v:') ? `<button class="btn sm" data-act="reqcust" data-id="${esc(j.id)}">Save to Customers</button>` : ''}</div>
    ${j.status === 'request' ? '<p class="hint">Add a date with Edit to schedule it.</p>' : ''}</div>`;
}
function reqSec(row) {
  const reqs = S.jobs.filter(j => j.status === 'request').sort((a, b) => num(b.ts) - num(a.ts));
  if (!reqs.length) return '';
  return `<section class="sec"><div class="sh"><h2>New Requests</h2><button class="link" data-act="jobfilter" data-k="request">All Requests</button></div><div class="list">${reqs.slice(0, 5).map(row).join('')}</div></section>`;
}
/* ----- day-before reminders: tomorrow's customers, each with a ready-made confirming text ----- */
function tomMsg(j) {
  const first = (j.customer || '').trim().split(/\s+/)[0], t = fmtTime(j.start);
  return `Hi${first ? ' ' + first : ''}, this is ${S.cfg.company} confirming your appointment tomorrow, ${fmtLong(dayOf(j.start))}${t ? ', around ' + t : ''}${j.title ? ', for ' + j.title : ''}. Reply here or call ${S.cfg.phone} if anything changes. Thank you!`;
}
function tomSec() {
  if (!isStaff()) return '';
  const tom = addDays(1), list = S.jobs.filter(j => j.status === 'scheduled' && dayOf(j.start) === tom && telHref(j.phone)).sort(byStart);
  if (!list.length) return '';
  return `<section class="sec"><div class="sh"><h2>Remind Tomorrow’s Customers</h2></div><div class="list">${list.map(j => { const sent = j.tomSent === today();
    return `<div class="row" style="padding:0 8px 0 0"><button class="row" style="border:0" data-act="job" data-id="${esc(j.id)}"><span class="grow"><span class="t">${esc(j.customer || j.title)}</span><span class="s">${esc([fmtTime(j.start), j.title].filter(Boolean).join(' · '))}</span></span></button>${sent ? '<span class="pill paid">Reminded</span>' : `<button class="btn sm p" data-act="tomtext" data-id="${esc(j.id)}">Remind</button>`}</div>`; }).join('')}</div></section>`;
}
/* ----- 30-day check-in: a month after a job is completed, a task with a ready-made text to ask how it's holding up ----- */
function checkinMsg(j) {
  const first = (j.customer || '').trim().split(/\s+/)[0], who = (S.cfg.owner || '').split(/\s+/)[0];
  return `Hi${first ? ' ' + first : ''}, this is ${who ? who + ' with ' : ''}${S.cfg.company}. It’s been about a month since we finished your job${j.title ? ' (' + j.title + ')' : ''}, and I wanted to make sure everything is still working well. If anything isn’t right, reply here or call ${S.cfg.phone}.`;
}
function checkinTasks() {
  if (!isStaff() || readOnly) return;
  const from = addDays(-45), to = addDays(-30);
  S.jobs.filter(j => j.status === 'done' && j.doneOn && j.doneOn >= from && j.doneOn <= to && !j.checkin && telHref(j.phone)).forEach(j => {
    const id = 'checkin-' + j.id; j.checkin = today(); put('jobs', j);
    if (todos().some(t => t.id === id)) return;
    put('todos', { id, ts: Date.now(), by: 'owner', byName: 'RP Manager', ...backupWho(), who: 'owner', whoName: nameFor('owner') || 'Owner', done: false, kind: 'task', title: `Check in with ${j.customer || 'the customer'}`,
      due: today(), remind: '', place: '', cart: false, jobId: j.id,
      note: `${j.title || 'Their job'} was completed ${fmtLong(j.doneOn)}. Tap Text Check-In to send a quick note asking if everything is still working well, then mark this done.` });
  });
}
/* ----- miles from home: each address is looked up once (OpenStreetMap) and remembered on this phone ----- */
const HOME_DEF = '234 Cambridge Dr, Longwood, FL';
const homeAddr = () => (S.cfg.homeAddr || HOME_DEF).trim();
let GEO = (() => { try { return JSON.parse(localStorage.getItem('rp-geo') || '{}'); } catch (e) { return {}; } })();
const geoQ = []; let geoBusy = false;
const jobPlace = j => (j.address || '').trim() || (j.zip ? String(j.zip).trim() : '');
function geoLook(q) {
  const k = String(q || '').trim().toLowerCase(); if (!k) return null;
  if (k in GEO) { const v = GEO[k]; return typeof v === 'string' ? geoLook(v) : v; }
  if (!geoQ.includes(k)) { geoQ.push(k); setTimeout(geoRun, 0); }
  return undefined;
}
async function geoRun() {
  if (geoBusy || !geoQ.length || window.RP_NO_GEO || !navigator.onLine) return; geoBusy = true;
  const k = geoQ.shift(), zip = /^\d{5}$/.test(k) ? k : '';
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&' + (zip ? 'postalcode=' + zip : 'q=' + encodeURIComponent(k)), { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const d = await res.json(), z = /\b(\d{5})(?:-\d{4})?\s*$/.exec(k);
      GEO[k] = d && d[0] ? [+d[0].lat, +d[0].lon] : (!zip && z ? z[1] : 0);
      try { localStorage.setItem('rp-geo', JSON.stringify(GEO)); } catch (e) { /* full */ }
      $$('.mi[data-place]').forEach(el => { el.outerHTML = milesTag({ address: el.dataset.place }); });
    } else geoQ.push(k);
  } catch (e) { /* offline: try again later */ }
  setTimeout(() => { geoBusy = false; geoRun(); }, 1100);   // OpenStreetMap asks for one lookup a second
}
function milesTo(place) {
  const h = geoLook(homeAddr()), p = geoLook(place); if (!Array.isArray(h) || !Array.isArray(p)) return null;
  const R = 3958.8, r = x => x * Math.PI / 180, dLa = r(p[0] - h[0]), dLo = r(p[1] - h[1]);
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(r(h[0])) * Math.cos(r(p[0])) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function milesTag(j) {
  const place = jobPlace(j); if (!place) return '';
  const m = milesTo(place);
  return m == null ? `<span class="mi" data-place="${esc(place)}"></span>` : `<span class="mi" title="Miles from home, in a straight line">${m < 10 ? m.toFixed(1) : Math.round(m)} mi</span>`;
}
/* The service on a job's details card: the saved service's name, the one-time job, or the job title. */
const svcLine = j => { const f = j.svcId && S.flat.find(x => x.id === j.svcId); return (f && f.name) || (j.once && j.once.name) || j.title || 'No service yet'; };
function jobSheet(id) {
  const j = jobById(id); if (!j) return gone('Job');
  const p = progress(j), invs = invoicesOf(id), tel = telHref(j.phone), pid = 'jm_' + id, mats = j.mats || [], cid = custIdOf(j), billed = invs.some(v => !isQuote(v) && v.status !== 'void');
  const ready = mats.filter(m => !m.used && onHand(m.name, m.size).qty >= num(m.qty)).length;
  const shortCount = mats.filter(m => !m.used).length - ready;
  return sheetHead('<span data-no-tc>' + esc(j.title) + '</span>') + `<div class="sb">
    <div class="box jdcard"><h3>Job Details <button class="link" data-act="editjob" data-id="${esc(id)}">Edit</button></h3>
      <div class="jdtop">${(f => f && isStaff() && !isClerk() ? `<button class="link jdsvc" data-act="svc" data-id="${esc(f.id)}" data-no-tc>${esc(f.name)} ›</button>` : `<b class="jdsvc" data-no-tc>${esc(svcLine(j))}</b>`)(j.svcId && S.flat.find(x => x.id === j.svcId))}<select id="jobstatus" data-change="jobstatus" data-id="${esc(id)}" aria-label="Job status">${options(Object.entries(JOB_STATUS), j.status)}</select></div>
      <div class="jdrow"><span class="lab">Job Address</span><span>${j.address ? esc(j.address) + milesTag(j) : j.zip ? 'ZIP ' + esc(j.zip) + milesTag(j) : '<span class="hint">No address yet</span>'}</span></div>
      <div class="jdrow"><span class="lab">Job Date</span><span>${esc(jobSpan(j))}</span>${j.arrivedAt ? `<span class="hint">Arrived ${esc(whenTxt(j.arrivedAt))}, when the job was set to In Progress</span>` : ''}${j.status === 'done' && j.doneOn ? `<span class="hint">Completed ${esc(fmtDay(j.doneOn))}</span>` : ''}</div>
      <div class="acts" data-adv>${(j.crew || []).map(c => `<span class="pill cu">${esc(c)}</span>`).join('') || '<span class="hint">No crew assigned</span>'}</div>
      ${j.desc && j.source !== 'web' ? `<p>${esc(j.desc)}</p>` : ''}
      ${planJobLine(j)}
      <label class="btn wide jdadd" data-owner>${ICON.plus}Add Another Service<select id="jobtpl" data-change="jobtemplate" data-id="${esc(id)}" aria-label="Add another service"><option value="">Choose a service…</option>${options(svcOptions(), '')}</select></label>
    </div>
    <div class="box sharebox custcard"><h3>Customer</h3>
      <div>${cid && isStaff() ? `<button class="link" style="padding:0;font-size:17px;font-weight:700" data-act="cust" data-id="${esc(cid)}">${esc(j.customer)} ›</button>` : `<b style="font-size:17px">${esc(j.customer || 'No customer yet')}</b>`}${j.phone ? `<div class="hint">${esc(fmtPhone(j.phone) || j.phone)}</div>` : ''}</div>
      ${tel || j.address ? `<div class="acts grid4">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a><a class="btn sm" href="sms:${esc(tel)}">Text</a><button class="btn sm" data-act="omw" data-id="${esc(id)}">On My Way</button>` : ''}${j.address ? `<a class="btn sm" ${dirAttr(j.address)} data-act="jobdir" data-id="${esc(id)}">Directions</a>` : ''}</div>` : ''}
      ${j.status === 'cancelled' ? '' : `<button type="button" class="btn p wide jsharebtn" data-act="jobshare" data-id="${esc(id)}">${ICON.share}Share with Customer</button>`}
      ${paidSaid(j)}
    </div>
    ${j.source === 'web' ? reqBox(j, cid) : ''}
    ${isStaff() ? billBox(j, invs) : (v => v ? `<div class="box"><h3>Invoice <span class="num">${esc(numTxt(v.num))}</span></h3></div>` : '')(invs.find(x => !isQuote(x) && x.status !== 'void' && x.num))}
    <div class="box">
      <h3><span data-adv>Progress</span><span data-simple>Tasks</span> <span class="big num" data-adv>${p.pct}%</span><span class="hint" data-simple>${p.doneCount} of ${p.count} done</span></h3>
      <div data-adv>${pipe(p.pct, true)}
      <p class="hint">${p.doneCount} of ${plural(p.count, 'task')} done, ${p.doneHrs} of ${p.hrs} estimated hours. Each task counts by its hours, so one hard task moves the bar more than several quick ones.</p></div>
      <div>${(j.tasks || []).map(t => `<div class="task swr${t.done ? ' dn' : ''}"><label><input type="checkbox" data-change="tasktoggle" data-id="${esc(id)}" data-t="${esc(t.id)}"${t.done ? ' checked' : ''}><span class="tn">${esc(t.name)}</span></label><span class="diff ${esc(t.diff)}" data-adv>${(DIFF[t.diff] || DIFF.m).label}</span><span class="hint num" data-adv>${esc(durTxt(taskWeight(t)))}</span><button class="x" data-act="deltask" data-id="${esc(id)}" data-t="${esc(t.id)}" aria-label="Delete task ${esc(t.name)}">×</button></div>`).join('') || '<p class="hint">No tasks yet.</p>'}</div>
      <div class="f"><label for="taskname">Add a task</label><input id="taskname" data-keep placeholder="Like: connect upstairs fixtures" autocomplete="off"></div>
      <div class="three"><div class="f" data-adv><label for="taskdiff">Difficulty</label><select id="taskdiff" data-keep>${options(Object.entries(DIFF).map(([k, d]) => [k, d.label]), 'm')}</select></div><div class="f" data-adv><label for="taskhrs">Est. time</label><span class="tuin"><input id="taskhrs" data-keep type="number" inputmode="decimal" step="any" min="0" placeholder="Auto">${unitBtn('tuflip', 'min', ' id="tasktu"')}</span></div><button class="btn p" data-act="addtask" data-id="${esc(id)}">${ICON.plus}Add</button></div>
    </div>
    <div class="box">
      <h3>Materials <span class="hint">${mats.length ? `${ready} in stock, ${shortCount} out of stock` : ''}</span></h3>
      <div>${mats.map(m => matRow(j, m)).join('') || '<p class="hint">No materials yet.</p>'}</div>
      ${ready ? `<div class="acts"><button class="btn p" data-act="usemats" data-id="${esc(id)}">Mark ${ready} used</button></div>` : ''}
      <details class="more" data-k="addmat:${esc(id)}"${isOpen('addmat:' + id, false) ? ' open' : ''}><summary>Add material</summary><div>${pkHTML(pid)}</div></details>
    </div>
    <div data-adv>${timeBox(j)}</div>
    ${photosBox(j)}
    <div data-adv>${costsBox(j)}
    ${equipBox(j)}</div>
    ${jobDoneBtn(j, invs, billed)}
    ${isStaff() && !readOnly ? `<div class="acts end"><button class="btn d" data-act="deljob" data-id="${esc(id)}">Delete Job</button></div>` : ''}
    <button class="btn p big wide" data-act="saveclose">Save and Close</button>
  </div>`;
}
/* Estimate on the left, invoice on the right. Each has a small status on top and its one next step under it.
   An empty side is a dashed button that starts it. The estimate is optional. */
function billBox(j, invs) {
  const id = esc(j.id), live = v => v.status !== 'void', firstLive = (a, b) => live(b) - live(a);
  const ests = invs.filter(isQuote).sort(firstLive), bills = invs.filter(v => !isQuote(v)).sort(firstLive);
  const est = ests.find(live), conv = bills.filter(v => live(v) && v.quoteNum);
  const due = bills.find(v => live(v) && v.status !== 'paid' && invTotals(v).balance > 0.005);
  const pill = (cls, txt) => `<span class="ist ${cls}">${txt}</span>`;
  const estPill = v => !live(v) ? pill('none', 'Voided') : v.approved === true ? pill('ok', 'Approved') : v.approved === false ? pill('due', 'Not approved') : v.qSent ? pill('est', 'Sent') : pill('none', 'Not sent');
  const invPill = v => { if (!live(v)) return pill('none', 'Voided'); if (v.status === 'paid') return pill('ok', 'Paid'); if (isOverdue(v)) return pill('due', 'Past due');
    if (invTotals(v).paid > 0.005) return pill('due', 'Partly paid'); return v.status === 'draft' ? pill('none', 'Not sent') : pill('due', 'Unpaid'); };
  const tile = (v, kind, note = '') => `<button type="button" class="btile" data-act="inv" data-id="${esc(v.id)}"><span class="bk">${kind}</span><span class="num">${usd(invTotals(v).total)}</span>${v.num ? `<small>${esc(numTxt(v.num))}</small>` : ''}${note ? `<small>${note}</small>` : ''}</button>`;
  const add = (act, attr, txt, main) => `<button type="button" class="btile add${main ? ' p' : ''}" data-act="${act}" ${attr}>${ICON.plus}${txt}</button>`;
  // Estimate side
  let left = ests.map(v => estPill(v) + tile(v, 'Estimate')).join('');
  if (!est) left = (conv.length ? conv.map(v => pill('ok', 'Converted') + `<button type="button" class="btile" data-act="inv" data-id="${esc(v.id)}"><span class="bk">Estimate</span>${v.quoteNum ? `<small>${esc(numTxt(v.quoteNum))}</small>` : ''}<small>Became the invoice</small></button>`).join('')
    : bills.length ? pill('none', 'Skipped') + '<div class="btile off"><small>Billed without one</small></div>'
    : pill('none', 'Not started') + add('newquote', `data-job="${id}"`, 'Estimate', true)) + left;
  // Invoice side
  let right = bills.map(v => invPill(v) + tile(v, 'Invoice', v.status === 'paid' && v.paidOn ? 'Paid ' + esc(fmtDay(v.paidOn)) : v.status !== 'paid' && live(v) && invTotals(v).paid > 0.005 ? usd(invTotals(v).balance) + ' left' : '')).join('');
  if (!bills.some(live)) right += pill('none', 'Not started') + (est ? `<button type="button" class="btile add${j.status === 'done' || est.approved === true ? ' p' : ''}" data-act="convertquote" data-id="${esc(est.id)}">Convert Estimate</button>`
    : add('newinv', `data-job="${id}"`, 'Invoice', !ests.length && j.status === 'done'));
  if (due) right += `<select id="paymethod" data-keep aria-label="Paid by">${options(PAY_METHODS.map(x => [x, 'By ' + x]), 'Check')}</select><button class="btn ok" data-act="payfull" data-id="${esc(due.id)}">Mark Paid</button>`;
  return `<div class="box billbox"><h3>Estimate and invoice</h3>
    <div class="bcols"><div class="bcol" aria-label="Estimate">${left}</div><div class="bcol" aria-label="Invoice">${right}</div></div>
    ${invs.length ? `<p class="hint bmore">Extra work? <button class="link" data-act="newquote" data-job="${id}">New Estimate</button> · <button class="link" data-act="newinv" data-job="${id}">New Invoice</button></p>` : ''}</div>`;
}
/* Turn the job's estimate into its invoice, then open it ready to send. */
function convertQuote(v) {
  if ((v.options || []).length) { openInv(v.id); toast('Pick the option the customer chose. That makes it the invoice.'); return; }
  approveQuote(v); render(); refreshSheet(); openInv(v.id); toast(`Converted. Invoice ${numTxt(v.num)} is ready to send.`);
}
function openJob(id) {
  const pid = 'jm_' + id, j0 = jobById(id);
  if (j0 && j0.unread) { delete j0.unread; j0.seenOn = new Date().toISOString(); put('jobs', j0); }
  pkInit(pid);
  PKCB[pid] = val => { const j = jobById(id); if (!j) return; addJobMat(j, val); put('jobs', j); toast(`Added ${val.name}.`); refreshSheet(); };
  openSheet(() => jobSheet(id), { live: true, tag: 'job' });
  loadPhotos(id);
}
function addJobMat(j, it) {
  j.mats = j.mats || [];
  const k = keyOf(it.name, it.size), m = j.mats.find(x => !x.used && keyOf(x.name, x.size) === k);
  if (m) m.qty = round(num(m.qty) + num(it.qty));
  else j.mats.push({ id: uid(), name: it.name, size: it.size || '', qty: num(it.qty), unit: it.unit || 'ea', used: false });
}
const newTasks = tpl => tpl.tasks.map(([name, diff, hrs]) => ({ id: uid(), name, diff, hrs, done: false }));
function applyTemplate(j, id) {
  const f = S.flat.find(x => x.id === id) || S.flat.find(x => String(x.name).toLowerCase() === String(id).toLowerCase()); if (!f) return;
  if (!j.svcId) j.svcId = f.id;
  const tasks = (f.tasks || []).length ? f.tasks : num(f.hrs) ? [{ name: f.name, diff: 'm', hrs: num(f.hrs) }] : [];
  j.tasks = (j.tasks || []).concat(tasks.map(t => ({ id: uid(), name: t.name, diff: t.diff || 'm', hrs: num(t.hrs), u: t.u, done: false })));
  (f.mats || []).forEach(m => addJobMat(j, { name: m.name, size: m.size, qty: m.qty, unit: m.unit || (catalogItem(m.name) || {}).u }));
  return f;
}
/* A job title the app wrote itself (from a service, a website request or a plain service call), so picking a service may replace it. */
const jobTitleAuto = j => { const t = String(j.title || '').trim(), f = j.svcId && S.flat.find(x => x.id === j.svcId); return !t || /^(free quote request|service call\b)/i.test(t) || !!(f && f.name === t) || !!(j.once && j.once.name === t); };
/* Change a saved job's service: drop the open tasks and unused materials, then load the new service's. */
function swapService(j, id) {
  if (!id || id === j.svcId) return;
  j.tasks = (j.tasks || []).filter(t => t.done); j.mats = (j.mats || []).filter(m => m.used);
  j.svcId = id; applyTemplate(j, id);
}
const svcOptions = () => sortedFlat().map(f => [f.id, f.name]);
/* Quick job: customer, service, when. Everything else is under More details. */
const plusHrs = (start, hrs) => { const d = new Date(start); if (isNaN(d)) return ''; d.setMinutes(d.getMinutes() + Math.round(num(hrs) * 60)); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
function jobForm(id, custId, day, o) {
  o = o || {};
  const ex = id && jobById(id), pre = (!ex && custId && custById(custId)) || null;
  const member = ex && isStaff() && (isYm(ex.plan) || planOf(ex.customerId && realCust(ex.customerId)));
  const j = ex || { id: uid(), ts: Date.now(), title: o.plan ? (planSvc() || {}).name || 'Plumbing Maintenance Visit' : '', customer: pre ? pre.name : '', phone: pre ? pre.phone : '', address: pre ? pre.address : '', desc: '', status: day ? 'scheduled' : 'request', start: day ? day + 'T' + JOB_START : '', end: '', crew: [], loc: (sortedLocs()[0] || {}).id || '', tasks: [], mats: [] };
  const crew = crewNames().concat((j.crew || []).filter(c => !crewNames().includes(c)));
  openSheet(() => sheetHead(ex ? 'Edit Job' : 'New Job') + `<form class="sb" id="jobform" data-id="${esc(j.id)}" data-new="${ex ? '' : '1'}">
    ${!ex && isYm(o.plan) ? `<input type="hidden" id="jplan" value="${esc(o.plan)}"><p class="hint"><span class="pill scheduled">Program Visit</span> Maintenance Program visit for ${esc(ymName(o.plan))}. Pick the date and save. The member rate goes on its invoice by itself.</p>` : ''}
    ${!isStaff() ? '' : jobSvcHTML(j, ex, o)}
    ${jobCustHTML(j, ex, pre)}
    <div class="box" id="jdbox"><h3>Job Details</h3>
      <div class="f"><label for="jaddr">Job Address</label><input id="jaddr" value="${esc(j.address)}" placeholder="Street, city, state, ZIP" autocomplete="off"><span class="hint">Change it if the job is somewhere else.</span></div>
      <div class="f"><label for="jstart">Job Date</label><input id="jstart" type="datetime-local" value="${esc(j.start)}"><span class="hint">Leave blank if it’s not scheduled yet.</span></div>
    <label class="pon"><input type="checkbox" id="jurgent"${j.urgent ? ' checked' : ''}> Urgent</label>
    ${member ? `<label class="pon"><input type="checkbox" id="jplanon"${isYm(j.plan) ? ' checked' : ''}> Maintenance Program visit</label><span class="hint">Counts as this member’s program visit, so the member rate goes on its invoice.</span>` : ''}
    </div>
    <div class="box" id="jmorebox"><details class="more" data-k="jobmore"${ex ? ' open' : ''}><summary>More details</summary><div>
      <div class="f"><label for="jtitle">Job title</label><input id="jtitle" maxlength="80" value="${esc(j.title)}" placeholder="Filled from the service"${(ex && jobTitleAuto(j)) || (!ex && o.plan) ? ' data-auto="1"' : ''}></div>
      <div class="f"><label for="jdesc">What’s going on</label><textarea id="jdesc" placeholder="What’s wrong and what are we doing about it?">${esc(j.desc)}</textarea></div>
      <div class="two"><div class="f"><label for="jstat">Status</label><select id="jstat">${options(Object.entries(JOB_STATUS), jobAuto({ ...j }).status)}</select></div><div class="f"><label for="jend">Ends</label><input id="jend" type="datetime-local" value="${esc(j.end)}"></div></div>
      <input type="hidden" id="jloc" value="${esc(j.loc || (sortedLocs()[0] || {}).id || '')}">
      ${crew.length ? `<div class="f" data-adv><span class="lab">Who’s working it</span><div class="acts">${crew.map(c => `<button type="button" class="chip" data-act="toggle" data-crew="${esc(c)}" aria-pressed="${(j.crew || []).includes(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
    </div></details></div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save Job</button></div>
  </form>`, { form: true });
}
/* Service on a job, the same way as Customer: pick a saved service, add a new one (saved for next time),
   or describe a one-time job that is not saved as a service. */
function jobSvcHTML(j, ex, o) {
  const sid = ex ? j.svcId || '' : o.svc || '', f = sid && S.flat.find(x => x.id === sid), one = ex && j.once;
  const mode = one && !f ? 'once' : 'old';
  return `<div class="box custpick svcpick" id="jsbox" data-mode="${mode}"><h3>Service</h3>
    <div class="authseg viewseg seg3" role="group" aria-label="Service"><button type="button" data-act="jsmode" data-v="old" aria-pressed="${mode === 'old'}">Existing</button><button type="button" data-act="jsmode" data-v="new" aria-pressed="false">New Service</button><button type="button" data-act="jsmode" data-v="once" aria-pressed="${mode === 'once'}">One-Time</button></div>
    <div class="f cp-old${f ? ' picked' : ''}" id="jsold"><label for="jsq">Find a service</label><input id="jsq" type="search" enterkeyhint="search" placeholder="Search, like water heater" autocomplete="off">
      <div class="jcres jsres" id="jsres"></div>
      <div class="cpcard" id="jscard">${f ? jsCard(f) : ''}</div><button type="button" class="link jcchg" data-act="jschange">Change Service</button>
      ${ex ? `<span class="hint">${(j.tasks || []).length ? 'Changing it swaps in the new service’s tasks and materials. Checked-off tasks and used materials stay.' : 'Pick one to load its tasks and materials onto this job.'}</span>` : '<span class="hint jsnone">Leave it empty if you don’t know yet.</span>'}</div>
    <div class="cp-new">
      <div class="f"><label for="jsname">Service name <b>*</b></label><input id="jsname" placeholder="Water Heater Replacement, 50 Gal Gas" autocomplete="off"></div>
      <div class="two"><div class="f"><label for="jsprice">Typical price, $</label><input id="jsprice" type="number" inputmode="decimal" min="0" step="any"></div><div class="f"><label for="jshrs">Typical time, hours</label><input id="jshrs" type="number" inputmode="decimal" min="0" step="any"></div></div>
      <div class="f"><label for="jsnote">What’s included</label><textarea id="jsnote" rows="2" placeholder="Remove and haul away the old unit, install new, test and clean up"></textarea></div>
      <p class="hint">Saved to your Services, so you can pick it next time. Add its tasks and materials any time under Directory, Services.</p></div>
    <div class="cp-once">
      <div class="f"><label for="jsonce">What’s the job <b>*</b></label><input id="jsonce" maxlength="120" value="${esc(one ? one.name || '' : '')}" placeholder="Like: Clean the filter behind a showerhead" autocomplete="off"></div>
      <div class="two"><div class="f"><label for="jsoprice">Price, $</label><input id="jsoprice" type="number" inputmode="decimal" min="0" step="any" value="${esc(one ? one.price || '' : '')}" placeholder="Optional"></div><div class="f"><label for="jsohrs">Time, hours</label><input id="jsohrs" type="number" inputmode="decimal" min="0" step="any" value="${esc(one ? one.hrs || '' : '')}" placeholder="Optional"></div></div>
      <p class="hint">For this job only. It is not saved as a service. A price here goes on the invoice.</p></div>
    <input type="hidden" id="jt" value="${esc(f ? f.id : '')}" data-was="${esc(ex ? j.svcId || '' : '')}"></div>`;
}
const jsCard = f => `<b>${esc(f.name)}</b><span>${[num(f.price) ? usd(f.price) : 'No price set', num(f.hrs) ? num(f.hrs) + ' h' : '', (f.tasks || []).length ? plural(f.tasks.length, 'task') : ''].filter(Boolean).join(' · ')}</span>${f.note ? `<span>${esc(f.note)}</span>` : ''}`;
/* The saved services, best name matches first. An empty box lists them all. */
function jsResults(q) {
  const t = String(q || '').trim().toLowerCase(), words = t.split(/\s+/).filter(Boolean);
  const list = sortedFlat().filter(f => words.every(w => [f.name, f.note].join(' ').toLowerCase().includes(w)))
    .sort((a, b) => (t && String(a.name).toLowerCase().startsWith(t) ? 0 : 1) - (t && String(b.name).toLowerCase().startsWith(t) ? 0 : 1));
  return list.length ? list.map(f => `<button type="button" data-act="jsres" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><small>${esc([num(f.price) ? usd(f.price) : '', num(f.hrs) ? num(f.hrs) + ' h' : ''].filter(Boolean).join(' · ') || 'No price set')}</small></button>`).join('')
    : `<p class="hint">No service matches. <button type="button" class="link" data-act="jsmode" data-v="new">Add a New Service</button> or <button type="button" class="link" data-act="jsmode" data-v="once">make it One-Time</button></p>`;
}
/* Customer on a job: pick an existing customer from the list, or add a new one right here. */
function jobCustHTML(j, ex, pre) {
  const list = allCustomers().slice().sort((a, b) => a.name.localeCompare(b.name)), cid = ex ? custIdOf(ex) || '' : pre ? pre.id : '';
  const mode = cid || (!ex && list.length) ? 'old' : 'new', c = cid && custById(cid);
  return `<div class="box custpick" id="jcbox" data-mode="${mode}"><h3>Customer</h3>
    <div class="authseg viewseg" role="group" aria-label="Customer"><button type="button" data-act="jcmode" data-v="old" aria-pressed="${mode === 'old'}">Existing</button><button type="button" data-act="jcmode" data-v="new" aria-pressed="${mode === 'new'}">New Customer</button></div>
    <div class="f cp-old${c ? ' picked' : ''}" id="jcold"><label for="jcq">Find a customer</label><input id="jcq" type="search" enterkeyhint="search" placeholder="Search name, phone or address" autocomplete="off"><input type="hidden" id="jcsel" value="${esc(cid)}">
      <div class="jcres" id="jcres"></div>
      <div class="cpcard" id="jccard">${c ? jcCard(c) : ''}</div><button type="button" class="link jcchg" data-act="jcchange">Change Customer</button></div>
    <div class="cp-new">
      <div class="f"><label for="jcust">Name</label><input id="jcust" value="${esc(j.customer)}" placeholder="First and last name, or company" autocomplete="off"></div>
      <div class="two stack"><div class="f"><label for="jphone">Phone</label><input id="jphone" type="tel" inputmode="tel" placeholder="(000) 000-0000" value="${esc(fmtPhone(j.phone) || j.phone || '')}" autocomplete="off"></div><div class="f"><label for="jemail">Email</label><input id="jemail" type="email" inputmode="email" value="${esc(c ? c.email || '' : '')}" placeholder="name@example.com" autocomplete="off"></div></div>
    </div>
    <input type="hidden" id="jcid" value="${esc(cid)}"></div>`;
}
/* Customer search on a job: matches name, phone, email or address, best name matches first. */
function jcResults(q) {
  const t = q.trim().toLowerCase(), d = t.replace(/\D/g, ''); if (!t) return '';
  const hits = allCustomers().filter(c => (c.name || '').toLowerCase().includes(t) || (c.address || '').toLowerCase().includes(t) || (c.email || '').toLowerCase().includes(t) || (d.length >= 3 && String(c.phone || '').replace(/\D/g, '').includes(d)))
    .sort((a, b) => ((a.name || '').toLowerCase().startsWith(t) ? 0 : 1) - ((b.name || '').toLowerCase().startsWith(t) ? 0 : 1) || (a.name || '').localeCompare(b.name || '')).slice(0, 8);
  return hits.length ? hits.map(c => `<button type="button" data-act="jcres" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${esc([fmtPhone(c.phone) || c.phone, (c.address || '').split(',')[0]].filter(Boolean).join(' · '))}</small></button>`).join('')
    : `<p class="hint">No customer found. <button type="button" class="link" data-act="jcmode" data-v="new">Add a New Customer</button></p>`;
}
const jcCard = c => `<b>${esc(c.name)}</b>${c.phone ? `<span>${esc(fmtPhone(c.phone) || c.phone)}</span>` : ''}${c.email ? `<span>${esc(c.email)}</span>` : ''}${c.address ? `<span>${esc(c.address)}</span>` : '<span>No address on file yet.</span>'}`;
/* Typing a past customer's name fills in their phone and address. */
function jobCustTyped(el) {
  const c = allCustomers().find(x => x.name.trim().toLowerCase() === el.value.trim().toLowerCase());
  $('#jcid').value = c ? c.id : '';
  if (c) { if (!$('#jphone').value.trim()) $('#jphone').value = c.phone || ''; if (!$('#jaddr').value.trim()) $('#jaddr').value = c.address || ''; }
  if ($('#jcusthint')) $('#jcusthint').textContent = c ? 'Returning customer. Phone and address filled in.' : el.value.trim() ? 'New customer. Add their phone and address under More details.' : 'Past customers fill in their phone and address.';
}

/* ================= invoice: detail, form, sharing ================= */
function lineRow(v, j, l) {
  const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size));
  const h = onHand(l.name, l.size), short = round(num(l.qty) - h.qty);
  const state = isQuote(v) || v.status === 'void' ? '' : m && m.used ? '<span class="pill used">Used on job</span>' : short <= 0 ? '<span class="pill paid">In stock</span>'
    : `<button class="btn sm cu" data-act="buyline" data-id="${esc(v.id)}" data-l="${esc(l.id)}">Bought ${short}</button>`;
  return `<div class="mline"><div class="tx"><div class="t">${esc(l.name)}</div><div class="s">${l.size ? esc(szTxt(l.size)) + ' · ' : ''}${esc(l.qty)} ${esc(l.unit || '')} at ${usd(l.price)} = <b class="num">${usd(num(l.qty) * num(l.price))}</b>${m && m.used ? '' : ` · ${haveText(h)}`}</div></div><div class="mact">${state}</div></div>`;
}
function totRows(v, t) {
  const r = (a, b, cls) => `<div${cls ? ` class="${cls}"` : ''}><span>${a}</span><span class="num">${b}</span></div>`;
  return r(`Labor, ${esc(v.hours || 0)} h at ${usd(v.rate)}`, usd(t.labor)) + r(`Materials, ${plural((v.lines || []).length, 'line')}${t.adjusted ? ', total adjusted' : ''}`, usd(t.mats))
    + (v.fees || []).map(f => r(esc(f.name || 'Other charge'), usd(f.amount))).join('')
    + (t.discount ? r(`${discLabel(v)}${v.discType === 'pct' ? `, ${esc(num(v.discount))}%` : ''}`, '−' + usd(t.discount)) : '')
    + r(`Tax on materials, ${esc(S.cfg.tax)}%`, usd(t.tax)) + r('Total', usd(t.total), 'g');
}
function reminderText(v, url) {
  const j = jobById(v.jobId) || {}, t = invTotals(v), first = (j.customer || '').trim().split(/\s+/)[0];
  url = url || docPortalUrl(j);
  return `Hello${first ? ' ' + first : ''},\n\nA friendly reminder that invoice ${numTxt(v.num)} has a balance of ${usd(t.balance)}${isOverdue(v) ? `, which was due ${fmtLong(v.due)}` : `, due ${fmtLong(v.due)}`}.\n\n${url ? `You can see the invoice and the ways to pay here:\n${url}` : 'Ways to pay are at the bottom of your invoice. Reply here if you’d like it sent again.'}\n\nThank you!`;
}
function invSheet(id) {
  const v = invById(id); if (!v) return gone('Invoice');
  const j = jobById(v.jobId), t = invTotals(v), s = invState(v), lines = v.lines || [], q = isQuote(v), isVoid = v.status === 'void', pays = v.payments || [], e = esc(id);
  const anyShort = !q && !isVoid && lines.some(l => { const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); return !(m && m.used) && onHand(l.name, l.size).qty < num(l.qty); });
  const payBox = q || isVoid ? '' : `<div class="box"><h3>Payments <span class="hint">${v.status === 'paid' ? 'Paid in full' : `${usd(t.balance)} still due`}</span></h3>${sqStatus(v)}
      <div>${pays.map(p => `<div class="mline swr"><div class="tx"><div class="t">${esc(p.method || 'Payment')}</div><div class="s">${esc(fmtDay(p.date))}${p.note ? ' · ' + esc(p.note) : ''}</div></div><div class="mact"><b class="num">${usd(p.amount)}</b><button class="x" data-act="delpay" data-id="${e}" data-p="${esc(p.id)}" aria-label="Remove payment">×</button></div></div>`).join('')
        || (v.status === 'paid' ? `<p class="hint">Marked paid ${esc(fmtDay(v.paidOn || v.date))}. <button class="link" data-act="invstatus" data-id="${e}" data-s="unpaid">Undo</button></p>` : '<p class="hint">No payments yet.</p>')}</div>
      ${v.status !== 'paid' && t.balance > 0.005 ? `<div class="three"><div class="f"><label for="payamt">Amount, $</label><input id="payamt" data-keep type="number" inputmode="decimal" min="0" step="any" value="${t.balance.toFixed(2)}"></div><div class="f"><label for="paymethod">How</label><select id="paymethod" data-keep>${options(PAY_METHODS.map(x => [x, x]), 'Check')}</select></div><div class="f"><label for="paydate">Date</label><input id="paydate" data-keep type="date" value="${today()}"></div></div>
      <div class="f"><label for="paynote">Note</label><input id="paynote" data-keep placeholder="Check number, deposit, final payment" autocomplete="off"></div>
      ${S.cfg.sqAppId ? `<div class="acts"><button class="btn p wide" data-act="sqtake" data-id="${e}">Take Card Payment in Square</button></div>` : ''}
      <div class="acts"><span class="grow"></span><button class="btn" data-act="addpay" data-id="${e}">Record part payment</button><button class="btn ok" data-act="payfull" data-id="${e}">Paid in full</button></div>
` : ''}
    </div>`;
  if (sqWanted(v) && !sqLinkFor(v) && !SQ.busy.has(id) && !SQ.err.has(id)) setTimeout(() => makeSqLink(id), 0);
  return sheetHead(`${q ? 'Estimate' : 'Invoice'} ${esc(v.num ? numTxt(v.num) : '(no number yet)')}${v.num ? copyBtn(numTxt(v.num), (q ? 'estimate' : 'invoice') + ' number') : ''}`) + `<div class="sb">
    ${!q && !isVoid && v.status !== 'paid' && t.balance > 0.005 && j && telHref(j.phone) ? `<div class="banner${isOverdue(v) ? '' : ' q'}"><span class="grow">${isOverdue(v) ? `<b>Past due</b> since ${esc(fmtLong(v.due))}.` : `${usd(t.balance)} due ${esc(fmtLong(v.due))}.`}</span><a class="btn sm${isOverdue(v) ? ' p' : ''}" data-act="remind" data-id="${e}" href="sms:${esc(telHref(j.phone))}?&body=${encodeURIComponent(reminderText(v))}">Send Reminder</a></div>` : ''}
    ${!q && v.status === 'paid' ? `<div class="banner ok"><span class="grow"><b>Paid in full</b> on ${esc(fmtLong(v.paidOn || v.date))}${paidHow(v) ? ' by ' + esc(paidHow(v).toLowerCase()) : ''}.</span></div>` : ''}
    ${q ? `<div class="banner q"><span class="grow">Did the customer approve it?</span><span class="qapp" role="group" aria-label="Customer decision"><button class="btn sm${v.approved === true ? ' ok on' : ''}" data-act="qapprove" data-id="${e}" data-v="yes" aria-pressed="${v.approved === true}">Approved</button><button class="btn sm${v.approved === false ? ' d on' : ''}" data-act="qapprove" data-id="${e}" data-v="no" aria-pressed="${v.approved === false}">Not Approved</button></span>${(v.options || []).length ? v.options.map(o => `<button class="btn sm p" data-act="approvequote" data-id="${e}" data-o="${esc(o.id)}">Convert: ${esc(o.name)}</button>`).join('') : `<button class="btn sm p" data-act="approvequote" data-id="${e}">Convert to Invoice</button>`}</div>` : ''}
    <div class="box jdcard ivcard"><h3>${q ? 'Estimate' : 'Invoice'} Details ${isVoid ? '' : `<button class="link" data-act="editinv" data-id="${e}">Edit</button>`}</h3>
      <div class="jdtop">${j ? `<button class="link jdsvc" data-act="job" data-id="${esc(j.id)}" data-no-tc>${esc(j.title)} ›</button>` : '<b class="jdsvc hint">Job removed</b>'}<span class="pill big ${s}">${s === 'unpaid' && t.paid > 0.005 && t.balance > 0.005 ? 'Partly paid' : INV_STATUS[s]}</span></div>
      <div class="two"><div class="jdrow"><span class="lab">${q ? 'Estimate Date' : 'Invoice Date'}</span><span>${esc(fmtDay(v.date))}</span></div><div class="jdrow"><span class="lab">${q ? 'Valid Until' : 'Due Date'}</span><span>${esc(fmtDay(v.due))}</span></div></div>
      <div class="tot">${totRows(v, t)}</div>
      ${q && (v.options || []).length ? `<div class="box"><h3>Options</h3>${v.options.map(o => `<div class="mline"><div class="tx"><div class="t">${esc(o.name)}</div></div><b class="num">${usd(t.total + num(o.amount))}</b></div>`).join('')}</div>` : ''}
      ${!q && !isVoid && t.balance > 0 ? `<p class="hint">${(ws => ws.length > 1 ? `Ways to pay on this invoice: ${esc(ws.map(w => w.k).join(', '))}.` : 'Add Zelle, Venmo or Cash App in Settings and they print on every invoice.')(payWays({ ...S.cfg, payLink: sqLinkFor(v) || (SB.client ? 'https://square.link' : '') }))}</p>` : ''}
      ${v.notes ? `<p class="hint">${esc(v.notes)}</p>` : ''}
    </div>
    ${j ? invCustCard(j, isVoid) : ''}
    ${payBox}
    <div class="box">
      <h3>${q ? 'Materials quoted' : 'Materials and shopping'}</h3>
      ${v.status === 'paid' || isVoid ? '' : (t => `<div class="matedit"><label for="mattot"><b>Materials total</b></label>
      <div class="mrow"><span class="cur">$</span><input id="mattot" type="number" inputmode="decimal" min="0" step="any" value="${esc(t.mats.toFixed(2))}" aria-describedby="mathint"><button class="btn p" data-act="matsave" data-id="${esc(id)}">Update</button>${t.adjusted ? `<button class="btn" data-act="matreset" data-id="${esc(id)}">Reset</button>` : ''}</div>
      <p class="hint" id="mathint">${t.adjusted ? `Set by hand. The parts add up to ${usd(t.matsAuto)}. Materials show as one line on the ${q ? 'estimate' : 'invoice'}.` : `Change the materials amount if needed.`}</p></div>`)(invTotals(v))}
      <div>${lines.map(l => lineRow(v, j, l)).join('') || `<p class="hint">No materials on this ${q ? 'estimate' : 'invoice'}.</p>`}</div>
      ${anyShort ? `<div class="two" style="align-items:end"><div class="f" hidden><label for="buyloc">Put purchases in</label><select id="buyloc" data-keep>${locOptions(j ? j.loc : '')}</select></div><button class="btn cu" data-act="buyall" data-id="${e}">Bought everything</button></div>` : ''}
    </div>
    ${isVoid ? '' : `<details class="more" data-k="prev:${e}"${isOpen('prev:' + id, false) ? ' open' : ''}><summary>Preview what the customer sees</summary>${invoicePaper(v)}</details>`}
    ${(v.log || []).length ? `<details class="more" data-k="log:${e}"${isOpen('log:' + id, false) ? ' open' : ''}><summary>History</summary><div>${[...v.log].reverse().map(l => `<div class="hint">${esc(fmtLong(ymd(new Date(l.at))))} · ${esc(l.what)}</div>`).join('')}</div></details>` : ''}
    <div class="acts end">${q ? `<button class="btn d" data-act="delinv" data-id="${e}">Delete Estimate</button>` : isVoid ? `<span class="hint grow">Voided. The number stays used so it can’t repeat.</span><button class="btn d" data-act="delinv" data-id="${e}">Delete Invoice</button>` : `${(v.payments || []).length ? '' : `<button class="btn d" data-act="delinv" data-id="${e}">Delete Invoice</button>`}<button class="btn d" data-act="voidinv" data-id="${e}">Void Invoice</button>`}</div>
    
    <button class="btn p big wide" data-act="saveclose" data-inv="${e}">Save and Close</button>
  </div>`;
}
const openInv = id => openSheet(() => invSheet(id), { live: true });

let DRAFT = null;
/* Payment terms on an invoice: the due date counted from the invoice date. The picked one stays lit, and moves the due date with the invoice date. */
const TERMS = [['On Receipt', 0], ['Net 15', 15], ['Net 30', 30]];
const termsOf = (date, due) => { const d = Math.round((parseDate(due) - parseDate(date)) / 864e5); return TERMS.some(t => t[1] === d) ? d : -1; };
function paintTerms() { const n = $('#vdate') && $('#vdue') && termsOf($('#vdate').value, $('#vdue').value); $$('#vterms [data-act=terms]').forEach(b => b.setAttribute('aria-pressed', String(num(b.dataset.n) === n))); }
function invForm(id, jobId, kind) {
  if (!S.jobs.length) { toast('Create a job first. Every estimate and invoice belongs to a job.'); return; }
  const ex = id && invById(id), q = ex ? isQuote(ex) : kind === 'quote';
  DRAFT = ex ? clone(ex) : { id: uid(), ts: Date.now(), num: '', jobId: jobId || '', date: today(), due: addDays(q ? Math.max(1, num(S.cfg.quoteDays)) || 30 : 15), status: q ? 'quote' : 'unpaid', hours: '', rate: S.cfg.rate, notes: '', lines: [] };
  Object.assign(DRAFT, { fees: DRAFT.fees || [], options: DRAFT.options || [], discount: DRAFT.discount || '', discType: DRAFT.discType || 'amt', detail: DRAFT.detail || 'items', payments: DRAFT.payments || [] });
  if (!ex) setDeal(DRAFT, planDeal(jobById(DRAFT.jobId), DRAFT.id));
  /* A new estimate or invoice starts with the job's price: its service's, or the One-Time price. Same as Complete and Invoice. */
  if (!ex && !DRAFT.fees.length) { const j = jobById(DRAFT.jobId), f = j && j.svcId && S.flat.find(x => x.id === j.svcId), one = j && !(f && num(f.price)) && j.once && num(j.once.price) ? j.once : null;
    if (f && num(f.price)) DRAFT.fees.push({ id: uid(), name: f.name, amount: r2(f.price) }); else if (one) DRAFT.fees.push({ id: uid(), name: one.name, amount: r2(one.price) }); }
  pkInit('inv');
  PKCB.inv = val => {
    const k = keyOf(val.name, val.size), l = DRAFT.lines.find(x => keyOf(x.name, x.size) === k);
    if (l) l.qty = round(num(l.qty) + val.qty); else DRAFT.lines.push({ id: uid(), name: val.name, size: val.size, qty: val.qty, unit: val.unit, price: val.price });
    paintLines(); toast(`Added ${val.name}.`);
  };
  const jobs = [...S.jobs].sort((a, b) => !isLive(a) - !isLive(b) || byStart(a, b));
  openSheet(() => sheetHead((ex ? 'Edit ' : 'New ') + (q ? 'Estimate' : 'Invoice')) + `<form class="sb" id="invform" data-new="${ex ? '' : '1'}">
    <div class="box"><h3>${q ? 'Estimate' : 'Invoice'} Details</h3>
    <div class="f"><label for="vjob">Job <b>*</b></label><select id="vjob" required data-change="invjob"><option value="">Choose a job…</option>${options(jobs.map(j => [j.id, j.customer ? `${j.customer}: ${j.title}` : j.title]), DRAFT.jobId)}</select></div>
    ${q ? `<div class="f"><label for="vnum">Estimate #</label><input id="vnum" value="${esc(DRAFT.num)}" placeholder="${esc(nextNum(true))}" autocomplete="off"><input type="hidden" id="vstat" value="quote"></div>`
      : `<div class="two"><div class="f"><label for="vnum">Invoice #</label><input id="vnum" value="${esc(DRAFT.num)}" placeholder="${ex ? 'None yet' : esc(nextNum(false))}" autocomplete="off"></div><div class="f"><label for="vstat">Status</label><select id="vstat">${options([['unpaid', 'Unpaid'], ['paid', 'Paid']], DRAFT.status === 'draft' ? 'unpaid' : DRAFT.status)}</select></div></div>`}
    <div class="two"><div class="f"><label for="vdate">${q ? 'Estimate date' : 'Invoice date'}</label><input id="vdate" type="date" data-change="invdate" value="${esc(DRAFT.date)}"></div><div class="f"><label for="vdue">${q ? 'Valid until' : 'Due date'}</label><input id="vdue" type="date" data-change="invdue" value="${esc(DRAFT.due)}"></div></div>
    ${q ? '' : `<div class="f"><span class="lab">Payment terms</span><div class="authseg" id="vterms" role="group" aria-label="Payment terms">${TERMS.map(([l, n]) => `<button type="button" data-act="terms" data-n="${n}" aria-pressed="${termsOf(DRAFT.date, DRAFT.due) === n}">${l}</button>`).join('')}</div></div>`}
    </div>
    <div class="box"><h3>Labor</h3>
      <div class="two"><div class="f"><label for="vhours">Hours to complete</label><input id="vhours" type="number" inputmode="decimal" min="0" step="any" value="${esc(DRAFT.hours)}" placeholder="6"></div><div class="f"><label for="vrate">Rate, $ per hour</label><input id="vrate" type="number" inputmode="decimal" min="0" step="any" value="${esc(DRAFT.rate)}"></div></div>
      <p class="hint" id="vjobhint"></p></div>
    <div class="box"><h3>Materials needed <button type="button" class="btn sm" data-act="copymats">Copy from job</button></h3>
      <div id="vlines"></div>
      <details class="more" data-k="invadd"${isOpen('invadd', true) ? ' open' : ''}><summary>Add from the price book</summary><div>${pkHTML('inv')}</div></details>
      <div class="f"><span class="lab">Show materials to the customer as</span><div class="authseg"><button type="button" data-act="vdetail" data-k="items" aria-pressed="${DRAFT.detail !== 'lump'}">Separate Line Items</button><button type="button" data-act="vdetail" data-k="lump" aria-pressed="${DRAFT.detail === 'lump'}">Single Line Item</button></div><input type="hidden" id="vdetail" value="${DRAFT.detail === 'lump' ? 'lump' : 'items'}"><span class="hint">Single Line Item shows one Materials total instead of every part.</span></div></div>
    ${q ? `<div class="box"><h3>Options for the customer <button type="button" class="btn sm" data-act="addopt">${ICON.plus}Add Option</button></h3><div id="vopts"></div>
      <p class="hint">Good, better, best. Each option is an amount added on top of everything else on this estimate. The customer picks one and it goes on the invoice.</p></div>` : ''}
    <div class="box"><h3>Other charges <button type="button" class="btn sm" data-act="addfee">${ICON.plus}Add Charge</button></h3>
      <div id="vfees"></div>
      ${S.flat.length ? `<div class="f"><label for="vflat">Add a service</label><select id="vflat" data-change="pickflat"><option value="">Choose…</option>${options(sortedFlat().map(f => [f.id, `${f.name} · ${usd(f.price)}`]), '')}</select></div>` : ''}<datalist id="feelist">${['Service call', 'Trip charge', 'Permit', 'Haul-away and disposal', 'Camera inspection', 'After-hours service', 'Emergency service'].map(x => `<option value="${x}">`).join('')}</datalist>
      <p class="hint">Flat amounts that aren’t hours or parts. They aren’t taxed.</p></div>
    <div class="box"><h3>Discount</h3>
      <div class="two"><div class="f"><label for="vdisc">Amount</label><input id="vdisc" type="number" inputmode="decimal" min="0" step="any" value="${esc(DRAFT.discount)}" placeholder="0"></div><div class="f"><label for="vdtype">Kind</label><select id="vdtype" data-change="invtot">${options([['amt', 'Dollars off'], ['pct', 'Percent off']], DRAFT.discType)}</select></div></div><div id="vdeal"></div></div>
    <div class="box"><h3>Notes</h3><div class="f"><label for="vnotes" class="vh">Notes</label><textarea id="vnotes" placeholder="Anything the customer should know. This prints on the ${q ? 'estimate' : 'invoice'}.">${esc(DRAFT.notes)}</textarea></div></div>
    <div class="box"><h3>Totals</h3><div class="tot" id="vtotals"></div></div>
    ${!q && ex ? '' : ''}
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${q ? 'Save estimate' : 'Save invoice'}</button></div>
  </form>`, { form: true });
  DRAFT.fees = DRAFT.fees || []; DRAFT.options = DRAFT.options || [];
  paintFees(); paintOpts();
  if (!ex && DRAFT.jobId) copyFromJob(true); else { paintLines(); paintJobHint(); }
}
function readDraft() {
  if (!$('#invform')) return;
  Object.assign(DRAFT, { num: $('#vnum').value.trim(), status: $('#vstat').value, jobId: $('#vjob').value, date: $('#vdate').value, due: $('#vdue').value, hours: num($('#vhours').value), rate: num($('#vrate').value), notes: $('#vnotes').value.trim(), discount: num($('#vdisc').value) || '', discType: $('#vdtype').value, detail: $('#vdetail').value });
  if (!DRAFT.discount) { delete DRAFT.discWhy; delete DRAFT.refFrom; }
}
function paintLines() {
  const el = $('#vlines'); if (!el) return;
  el.innerHTML = DRAFT.lines.map(l => `<div class="ln swr"><div><b>${esc(l.name)}</b><div class="hint">${l.size ? esc(szTxt(l.size)) + ' · ' : ''}per ${esc(l.unit || 'ea')}</div></div><b class="num" data-linetotal>${usd(num(l.qty) * num(l.price))}</b>
    <div class="ctl"><label>Qty <input type="number" inputmode="decimal" min="0" step="any" value="${esc(l.qty)}" data-line="${esc(l.id)}" data-k="qty" aria-label="Quantity of ${esc(l.name)}"></label><label>$ each <input type="number" inputmode="decimal" min="0" step="any" value="${esc(l.price)}" data-line="${esc(l.id)}" data-k="price" aria-label="Price each for ${esc(l.name)}"></label><button type="button" class="x" data-act="delline" data-l="${esc(l.id)}" aria-label="Remove ${esc(l.name)}">×</button></div></div>`).join('')
    || '<p class="hint">No materials yet.</p>';
  paintTotals();
}
function paintFees() {
  const el = $('#vfees'); if (!el) return;
  el.innerHTML = (DRAFT.fees || []).map(f => `<div class="ln fee swr"><div class="ctl"><label class="grow">What <input value="${esc(f.name)}" list="feelist" data-fee="${esc(f.id)}" data-k="name" placeholder="Service call" aria-label="Charge name"></label><label>$ <input type="number" inputmode="decimal" min="0" step="any" value="${esc(f.amount)}" data-fee="${esc(f.id)}" data-k="amount" aria-label="Charge amount"></label><button type="button" class="x" data-act="delfee" data-f="${esc(f.id)}" aria-label="Remove charge">×</button></div></div>`).join('');
}
function paintOpts() {
  const el = $('#vopts'); if (!el) return;
  el.innerHTML = (DRAFT.options || []).map((o, i) => `<div class="ln fee swr"><div class="ctl"><label class="grow">${['Good', 'Better', 'Best'][i] || 'Option'} <input value="${esc(o.name)}" data-opt="${esc(o.id)}" data-k="name" placeholder="${['40 gal, 6-year warranty', '50 gal, 9-year warranty', 'Tankless'][i] || 'What they get'}" aria-label="Option name"></label><label>+$ <input type="number" inputmode="decimal" min="0" step="any" value="${esc(o.amount)}" data-opt="${esc(o.id)}" data-k="amount" aria-label="Option amount"></label><button type="button" class="x" data-act="delopt" data-o="${esc(o.id)}" aria-label="Remove option">×</button></div></div>`).join('');
}
function paintTotals() {
  const el = $('#vtotals'); if (!el) return;
  readDraft();
  const ls = invTotals({ ...DRAFT, matsTotal: '' }).mats; if (DRAFT._ls === undefined) DRAFT._ls = ls; else if (DRAFT._ls !== ls) delete DRAFT.matsTotal;
  el.innerHTML = totRows(DRAFT, invTotals({ ...DRAFT, payments: [] }));
  paintDeal();
}
/* Under the discount: what a plan or referral discount is, and one-tap buttons for a member's rate or a waiting thank-you. */
function paintDeal() {
  const el = $('#vdeal'); if (!el) return;
  const j = jobById(DRAFT.jobId), c = j && j.customerId && realCust(j.customerId), p = planOf(c), pct = p ? pctOf(p.pct, planPct()) : 0;
  const why = num(DRAFT.discount) ? DRAFT.discWhy || '' : '', r = c ? refReady(c, DRAFT.id)[0] : null, from = why === 'ref' && realCust(DRAFT.refFrom);
  const say = why === 'plan' ? 'Maintenance Program member rate. It prints as Maintenance Program Discount. Clear the amount to take it off.'
    : why === 'ref' ? `Referral thank-you${from ? ' for sending us ' + esc(from.name) : ''}. It prints as Referral Thank-You and is used up once this is saved. Clear the amount to keep it for later.` : '';
  const btns = (p && pct > 0 && why !== 'plan' ? `<button type="button" class="btn sm" data-act="vdeal" data-k="plan">Use Member Rate, ${pct}%</button>` : '')
    + (r && why !== 'ref' ? `<button type="button" class="btn sm" data-act="vdeal" data-k="ref">Use Referral Thank-You, ${refPct()}%</button>` : '');
  const h = (say ? `<p class="hint">${say}</p>` : '') + (btns ? `<div class="acts">${btns}</div>` : '');
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}
/* The job on a new invoice changed: a plan visit brings its discount, and one the app added for the last job comes off. */
function dealForJob() {
  if (!$('#invform') || !$('#invform').dataset.new) return;
  readDraft(); if (num(DRAFT.discount) && !DRAFT.discWhy) return;   // a discount typed by hand stays
  const d = planDeal(jobById(DRAFT.jobId), DRAFT.id);
  setDeal(DRAFT, d); DRAFT.discount = d ? d.discount : ''; if (d) DRAFT.discType = 'pct';
  $('#vdisc').value = DRAFT.discount; $('#vdtype').value = DRAFT.discType;
}
function paintJobHint() {
  const el = $('#vjobhint'); if (!el) return;
  const j = jobById($('#vjob').value), p = j && progress(j);
  const ch = j ? clockedHrs(j) : 0;
  el.textContent = [ch ? `${h1(ch)} hours clocked on this job.` : '', p && p.hrs ? `Its tasks were estimated at ${Math.round(p.hrs * 100) / 100} hours.` : ''].filter(Boolean).join(' ');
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
  const p = progress(j), clocked = Math.round(clockedHrs(j) * 4) / 4, hrs = clocked || Math.round(p.hrs * 100) / 100;   // 2 decimals at most, like 0.92
  if (!num(DRAFT.hours) && hrs) { DRAFT.hours = hrs; $('#vhours').value = hrs; }
  paintLines(); paintJobHint();
  if (added) toast(`Pulled ${plural(added, 'material')} from the job.`); else if (!quiet) toast('No new materials on that job.');
}

/* ================= invoice documents: one model feeds the on-screen sheet, the PDF and the text ================= */
function paidHow(v) {
  const ms = [...new Set((v.payments || []).map(p => p.method).filter(Boolean))];
  const last = [...(v.payments || [])].sort((a, b) => (a.date || '').localeCompare(b.date || '')).pop();
  const ref = ms.length === 1 && ms[0] === 'Check' && last && /^\s*(check\s*)?(#|no\.?\s*)?\d+\s*$/i.test(last.note || '') ? ' #' + last.note.replace(/\D/g, '') : '';
  return ms.length > 1 ? 'Multiple payments' : (ms[0] || '') + ref;
}
/* A mailing address as two lines: street on top, then city, state and ZIP. */
function checkAddr(a) {
  a = String(a || '').trim(); if (!a) return [];
  if (/\n/.test(a)) return a.split(/\n+/).map(x => x.trim().replace(/,$/, '')).filter(Boolean);
  const i = a.indexOf(','); return i < 0 ? [a] : [a.slice(0, i).trim(), a.slice(i + 1).trim()];
}
function payWays(c, num, tiles) {
  const off = c.payOff || {}, out = [], memo = num && !tiles ? ` Put invoice #${num} in the memo.` : '';
  if (!off.card) { const has = /^https:\/\//.test(c.payLink || ''); out.push(has ? { k: 'Card', label: 'Pay by Card', v: (tiles ? 'Secure Square checkout' : 'Pay securely with Square.') + ((c.cardFee || '').trim() ? (tiles ? '. ' + c.cardFee.trim().replace(/\.$/, '') : ' ' + c.cardFee.trim()) : '') + (tiles ? '' : ' Link:'), link: c.payLink }
    : { k: 'Card', v: (tiles ? `Secure Square checkout. Call or text ${c.phone || 'us'} for your card link` : `Call or text ${c.phone || 'us'} and we’ll send a secure Square card link.`) + ((c.cardFee || '').trim() ? (tiles ? '. ' + c.cardFee.trim().replace(/\.$/, '') : ' ' + c.cardFee.trim()) : '') }); }
  if (!off.zelle && (c.zelle || '').trim()) out.push({ k: 'Zelle', v: `Send to ${c.zelle.trim()}${(c.zelleName || '').trim() ? `, shows as ${c.zelleName.trim()}` : ''}.${memo}`, link: 'https://www.zelle.com/' });
  const vh = (c.venmo || '').trim().replace(/^@/, ''); if (vh && !off.venmo) out.push({ k: 'Venmo', v: `@${vh}.${memo}`, link: 'https://venmo.com/u/' + encodeURIComponent(vh) });
  const ct = (c.cashapp || '').trim().replace(/^\$/, ''); if (ct && !off.cashapp) out.push({ k: 'Cash App', v: `$${ct}.${memo}`, link: 'https://cash.app/$' + encodeURIComponent(ct) });
  const to = (c.checkTo || c.company || '').trim(); if (to && !off.check) out.push({ k: 'Check', v: tiles ? [`Make payable to ${to}`, ...checkAddr(c.checkMail)].join('\n') : `Payable to ${to}.${(c.checkMail || '').trim() ? ' Mail to ' + c.checkMail.trim() + '.' : ''}${num && !tiles ? ` Write invoice #${num} on the check.` : ''}` });
  if (c.cash !== false && !off.cash) out.push({ k: 'Cash', v: tiles ? 'In person, with a receipt' : 'In person. We give you a receipt.' });
  const order = ['Zelle', 'Venmo', 'Cash App', 'Check', 'Card', 'Cash'];   // row 1: Zelle, Venmo, Cash App. Row 2: Check, Card, Cash.
  out.sort((x, y) => order.indexOf(x.k) - order.indexOf(y.k));
  return tiles ? out.map(w => ({ ...w, v: w.v.replace(/\.$/, '') })) : out;
}
/* Square: each unpaid invoice can get its own card link for the exact balance. Square tells the app when it is paid. */
const SQ = { busy: new Set(), err: new Map(), check: '' };
async function sqErrText(data, error) {
  let msg = data && data.error;
  if (error) { msg = error.message; try { const b = await error.context.json(); msg = (b && (b.error || b.message || b.msg)) || msg; } catch (e) {} }
  if (/Failed to send|fetch|network|Load failed/i.test(msg || '')) msg = 'Couldn’t reach the Square function on Supabase. Check that square-link is deployed with that exact name.';
  return msg;
}
async function sqCheck() {
  const say = t => { SQ.check = t; const el = $('#sqcheck'); if (el) el.textContent = t; };
  if (!SB.client) return say('Open the website version and sign in to check Square.');
  say('Checking Square…');
  try {
    const { data, error } = await SB.client.functions.invoke('square-link', { body: { check: true } });
    const msg = error || (data && data.error) ? await sqErrText(data, error) : '';
    say(msg ? 'Not working yet: ' + msg : `Connected to Square${data.location ? ': ' + data.location : ''}. Card links will be made on each invoice.`);
  } catch (e) { say('Not working yet: ' + e.message); }
}
/* The permanent card link printed on every invoice. It always opens Square checkout for the current balance. */
const payUrl = v => `${SUPA.url}/functions/v1/square-link?i=${encodeURIComponent(v.id)}`;
const cardLinkFor = v => SB.client && !isQuote(v) ? payUrl(v) : sqLinkFor(v);
function sqLinkFor(v) { const b = invTotals(v).balance; return v.sq && /^https:\/\//.test(v.sq.url || '') && Math.abs(num(v.sq.amount) - b) < 0.005 ? v.sq.url : ''; }
const sqWanted = v => !!(SB.client && !isQuote(v) && v.status !== 'void' && v.status !== 'paid' && invTotals(v).balance >= 1);
async function makeSqLink(id) {
  const v0 = invById(id); if (!v0 || SQ.busy.has(id) || !sqWanted(v0) || sqLinkFor(v0)) return;
  SQ.busy.add(id); SQ.err.delete(id); repaintTop();
  try {
    const j = jobById(v0.jobId) || {};
    const { data, error } = await SB.client.functions.invoke('square-link', { body: { invoiceId: id, amount: invTotals(v0).balance, num: v0.num || '', customer: (j.customer || '').trim() } });
    const msg = error || (data && data.error) ? await sqErrText(data, error) : '';
    if (msg || !data || !data.url) throw new Error(msg || 'Square did not send a link back.');
    const v = invById(id); if (!v) return;
    v.sq = { url: data.url, id: data.id, orderId: data.orderId, amount: data.amount, made: data.made }; logInv(v, `Square card link made for ${usd(data.amount)}`); put('invoices', v);
  } catch (e) { SQ.err.set(id, e.message || 'Square didn’t answer.'); }
  finally { SQ.busy.delete(id); repaintTop(); }
}
function sqStatus(v) {
  if (isQuote(v) || v.status === 'void' || v.status === 'paid') return '';
  const e = esc(v.id), link = sqLinkFor(v);
  const say = !SB.client ? 'Square card links are made on the website version after you sign in. This preview leaves the Card tile off.'
    : link ? `<span class="pill paid">Square</span> Card link ready for ${usd(v.sq.amount)}. The Pay by card button on the invoice opens it, and the invoice marks itself paid when the customer pays.`
    : SQ.busy.has(v.id) ? 'Making the Square card link for this balance…'
    : SQ.err.has(v.id) ? `<b>Square link didn’t work:</b> ${esc(SQ.err.get(v.id))} <button class="link" data-act="sqretry" data-id="${e}">Try Again</button>`
    : invTotals(v).balance < 1 ? `No Square card link yet: the balance is ${usd(invTotals(v).balance)}, and Square needs at least $1.00 due. Add the work or parts to this invoice first.`
    : `<button class="link" data-act="sqretry" data-id="${e}">Make Square Card Link</button>`;
  return say ? `<p class="hint sqline" id="sqmsg">${say}</p>` : '';
}
function docModel(v) {
  const j = jobById(v.jobId) || {}, t = invTotals(v), q = isQuote(v), c = { ...S.cfg, payLink: cardLinkFor(v) }, rows = [], cust = (j.customerId && realCust(j.customerId)) || {};
  if (num(v.hours)) rows.push(['Labor', `${v.hours} h`, usd(v.rate), usd(t.labor)]);
  if (v.detail === 'lump' || t.adjusted) { if (t.mats) rows.push(['Materials and parts', '', '', usd(t.mats)]); }
  else (v.lines || []).forEach(l => rows.push([l.name + (l.size ? ', ' + l.size : ''), `${l.qty} ${l.unit || ''}`.trim(), usd(l.price), usd(num(l.qty) * num(l.price))]));
  (v.fees || []).forEach(f => rows.push([f.name || 'Other charge', '', '', usd(f.amount)]));
  const sums = [['Subtotal', usd(t.sub)]];
  if (t.discount) sums.push([`${discLabel(v)}${v.discType === 'pct' ? ` (${num(v.discount)}%)` : ''}`, '-' + usd(t.discount)]);
  if (t.tax) sums.push([`Sales tax on materials, ${c.tax}%`, usd(t.tax)]);
  if (!q) sums.push(['Total', usd(t.total)]);
  const pays = q ? [] : (v.payments || []).map(p => [`Payment received ${fmtLong(p.date)}${p.method ? ', ' + p.method.toLowerCase() : ''}`, '-' + usd(p.amount)]);
  const isVoid = v.status === 'void', paidFull = !q && v.status === 'paid';
  const stamp = paidFull ? { date: fmtLong(v.paidOn || v.date), how: paidHow(v), amount: usd(t.total) } : null;
  return { j, t, q, c, rows, sums, pays, isVoid, paidFull, stamp, title: q ? 'Estimate' : paidFull ? 'Paid receipt' : 'Invoice',
    meta: [v.num ? numTxt(v.num) : '', `Date: ${fmtLong(v.date)}`, q ? `Valid until: ${fmtLong(v.due)}` : isVoid ? 'VOID' : paidFull ? `Paid: ${fmtLong(v.paidOn || v.date)}` : `Due: ${fmtLong(v.due)}`].filter(Boolean),
    party: [j.customer || '', cust.address || j.address || '', cust.email || ''].filter(Boolean),
    balLabel: q ? 'Estimate total' : isVoid ? 'Voided' : paidFull ? 'Paid in full' : 'Balance due', balValue: q || paidFull ? usd(t.total) : isVoid ? usd(0) : usd(t.balance),
    terms: (c.quoteTerms || '').trim(), privacy: (c.privacy == null ? PRIVACY : c.privacy).trim(), payNote: (c.payNote || '').trim(), tiles: payWays(c, v.num, true),
    opts: q ? (v.options || []).map(o => [o.name, usd(t.total + num(o.amount))]) : [], payLink: !q && !isVoid && !paidFull && /^https:\/\//.test(c.payLink || '') ? c.payLink : '', ways: !q && !isVoid && !paidFull ? payWays(c, v.num) : [],
    foot: [c.legal && c.legal !== c.company ? `${c.legal} dba ${c.company}` : c.company, c.phone, c.license ? 'License ' + c.license : 'Fully licensed and insured'].filter(Boolean) };
}
/* Invoice and estimate header. Three layouts the owner picks in Settings > Invoices:
   letter (logo with business info beside it), split (business info left, logo right, title band) and classic (wide logo, one info line). */
const INV_HEADS = { letter: 'Letterhead', split: 'Split with title band', classic: 'Classic' };
const invHeadStyle = () => INV_HEADS[S.cfg.invHead] ? S.cfg.invHead : 'letter';
function headModel(m, v) {
  const { j, c, q } = m, cust = (j.customerId && realCust(j.customerId)) || {};
  const name = (c.legal || c.company || '').trim(), dba = c.legal && c.company && c.legal !== c.company ? 'dba ' + c.company : '';
  const custAddr = cust.address || j.address || '', jobAddr = j.address || '', svc = j.svcId && S.flat.find(x => x.id === j.svcId), svcName = svc ? svc.name || '' : '';
  return {
    biz: [name, dba, fmtPhone(c.phone) || c.phone, (c.email || '').trim(), ...checkAddr(c.bizAddress || c.checkMail)].filter(Boolean),
    cust: [j.customer || cust.name || '', fmtPhone(cust.phone || j.phone) || cust.phone || j.phone || '', cust.email || j.email || '', ...checkAddr(custAddr)].filter(Boolean),
    job: [j.title || '', ...(svcName && nameKey(svcName) !== nameKey(j.title || '') ? ['Service: ' + svcName] : []),
      ...(jobAddr && nameKey(jobAddr) !== nameKey(custAddr) ? checkAddr(jobAddr) : jobAddr ? ['Same as customer address'] : []),
      ...(dayOf(j.start) ? ['Scheduled: ' + fmtLong(dayOf(j.start))] : []), ...(j.status === 'done' && j.doneOn ? ['Completed: ' + fmtLong(j.doneOn)] : [])].filter(Boolean),
    custLabel: m.custLabel || (q ? 'Prepared for' : 'Bill to'), meta: m.meta, title: m.title };
}
function pdfInvHead(k, m, v) {
  const { doc, M, R, W } = k, h = headModel(m, v), st = invHeadStyle(), mid = W / 2 + 6;
  const block = (lines, x, y, size = 10, align) => lines.forEach((s, i) => { k.font(i ? 'normal' : 'bold', i ? size - 0.5 : size + 1.5, i ? INK : NAVY); k.text(s, x, y + i * 12, align ? { align } : undefined); });
  const metaRight = (y) => { k.font('bold', h.title.length > 12 ? 16 : 20, NAVY); k.text(h.title.toUpperCase(), R, y + 16, { align: 'right' }); k.font('normal', 10); h.meta.forEach((s, i) => k.text(s, R, y + 32 + i * 13, { align: 'right' })); return 32 + h.meta.length * 13; };
  k.y = 36; const top = k.y;
  if (st === 'classic') {
    doc.addImage(LOGO, 'PNG', M, top, 190, 48.7); const mh = metaRight(top);
    k.y = top + Math.max(66, mh + 6); const dba = h.biz[1] && h.biz[1].startsWith('dba ') ? 2 : 1;
    k.font('bold', 10, NAVY); k.text(h.biz.slice(0, dba).join(' '), M, k.y); k.font('normal', 9, GREY); k.text(h.biz.slice(dba).join('  |  '), M, k.y + 12);
    k.y += 22; k.rule(k.y); k.y += 20;
  } else if (st === 'split') {
    block(h.biz, M, top + 10); const lh = 66, lw = lh * 420 / 277; doc.addImage(LOCKUP, 'PNG', R - lw, top, lw, lh);
    k.y = top + Math.max(lh, 10 + h.biz.length * 12) + 6;
    doc.setFillColor(238, 242, 248); doc.rect(M, k.y, R - M, 26, 'F'); doc.setFillColor(...NAVY); doc.rect(M, k.y, 4, 26, 'F');
    k.font('bold', 15, NAVY); k.text(h.title.toUpperCase() + (h.meta[0] ? '  ' + h.meta[0] : ''), M + 14, k.y + 18);
    k.font('normal', 9.5); k.text(h.meta.slice(1).join('     '), R - 10, k.y + 17, { align: 'right' }); k.y += 26 + 18;
  } else {
    const lh = 74, lw = lh * 420 / 277; doc.addImage(LOCKUP, 'PNG', M, top, lw, lh); block(h.biz, M + lw + 16, top + 10);
    const mh = metaRight(top); k.y = top + Math.max(lh, 10 + h.biz.length * 12, mh) + 10; k.rule(k.y); k.y += 20;
  }
  k.label(h.custLabel, M, k.y); k.label('Job', mid, k.y); k.y += 14;
  h.cust.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10); k.wrap(s, mid - M - 16).slice(0, 1).forEach(t => k.text(t, M, k.y + i * 12)); });
  h.job.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10, s === 'Same as customer address' ? GREY : INK); k.wrap(s, R - mid).slice(0, 1).forEach(t => k.text(t, mid, k.y + i * 12)); });
  k.y += Math.max(h.cust.length, h.job.length, 1) * 12 + 8;
}
function paperInvHead(m, v) {
  const h = headModel(m, v), st = invHeadStyle(), L = (a, cls) => a.map((s, i) => i ? `<div${s === 'Same as customer address' ? ' class="mut"' : ''}>${esc(s)}</div>` : `<b${cls ? ` class="${cls}"` : ''}>${esc(s)}</b>`).join('');
  const meta = `<div class="r"><div class="big">${h.title}</div>${h.meta.map(s => `<div>${esc(s)}</div>`).join('')}</div>`;
  const head = st === 'classic' ? `<div class="ph"><div><img src="${LOGO}" alt="Rowland Plumbing"><div><b>${esc(h.biz.filter((x, i) => !i || x.startsWith('dba ')).join(' '))}</b></div><div>${esc(h.biz.filter((x, i) => i && !x.startsWith('dba ')).join(' · '))}</div></div>${meta}</div>`
    : st === 'split' ? `<div class="ph split"><div class="bizb">${L(h.biz, 'bn')}</div><img class="lock" src="${LOCKUP}" alt="Rowland Plumbing"></div><div class="tband"><b>${h.title.toUpperCase()}${h.meta[0] ? ' ' + esc(h.meta[0]) : ''}</b><span>${esc(h.meta.slice(1).join(' · '))}</span></div>`
    : `<div class="ph letter"><img class="lock" src="${LOCKUP}" alt="Rowland Plumbing"><div class="bizb">${L(h.biz, 'bn')}</div>${meta}</div>`;
  return head + `<div class="cols"><div><div class="k">${h.custLabel}</div>${L(h.cust)}</div><div><div class="k">Job</div>${L(h.job)}</div></div>`;
}
function invoicePaper(v) {
  const m = docModel(v), { j, q, c } = m, tr = ([a, b], cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${esc(a)}</td><td class="r">${esc(b)}</td></tr>`;
  return `<div class="paper">
    ${paperInvHead(m, v)}
    ${j.desc ? `<div><div class="k">${q ? 'Scope of work' : 'Work performed'}</div>${esc(j.desc)}</div>` : ''}
    ${q && (j.tasks || []).length ? `<div><div class="k">What’s included</div>${j.tasks.map(x => `<div>• ${esc(x.name)}</div>`).join('')}</div>` : ''}
    <table><tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr>
      ${m.rows.map(r => `<tr><td>${esc(r[0])}</td><td class="r">${esc(r[1])}</td><td class="r">${esc(r[2])}</td><td class="r">${esc(r[3])}</td></tr>`).join('') || '<tr><td colspan="4">Nothing listed yet</td></tr>'}</table>
    <table>${m.sums.map(s => tr(s, s[0] === 'Total' ? 'b' : '')).join('')}${m.pays.map(s => tr(s)).join('')}</table>
    ${m.stamp ? `<div class="stampw"><div class="stamp" aria-label="Paid"><b>PAID</b><span>${esc(m.stamp.date)}</span>${m.stamp.how ? `<span>${esc(m.stamp.how)}</span>` : ''}</div></div>` : ''}
    ${m.opts.length ? `<div><div class="k">Options</div><table>${m.opts.map(o => `<tr><td>${esc(o[0])}</td><td class="r"><b>${esc(o[1])}</b></td></tr>`).join('')}</table></div>` : `<div class="bal${m.paidFull ? ' ok' : ''}"><span>${m.balLabel}</span><b>${m.balValue}</b></div>`}
    ${m.ways.length ? `<div class="paycard"><div class="pch"><b>Ways to Pay</b><span>Pay whichever way is easiest for you.${v.num ? ` Please include invoice ${esc(numTxt(v.num))} in the memo or description of your payment.` : ''}</span></div><div class="ptiles">${m.tiles.map(w => w.link ? `<a class="ptile tap" href="${esc(w.link)}" target="_blank" rel="noopener"><b>${esc(w.k)}</b><span>${esc(w.v)}</span><span class="${w.label ? 'paybtn' : 'plink'}">${esc(w.label || w.link.replace(/^https:\/\//, ''))}</span></a>` : `<div class="ptile"><b>${esc(w.k)}</b><span>${esc(w.v)}</span></div>`).join('')}</div></div>` : ''}
    ${(() => { const pt = !q && !m.paidFull && m.payNote && m.payNote !== 'Thank you for your business.' ? m.payNote : ''; const rows = [['Notes', v.notes], ['Terms', q ? m.terms : ''], ['Payment Terms', pt], ['Receipt', m.paidFull ? `Paid in full on ${m.stamp.date}. Please keep this receipt for your records.` : ''], ['Privacy', m.privacy]].filter(r => r[1]);
      return rows.length ? `<div class="defs">${rows.map(([l, t]) => `<div class="def"><b>${l}</b><span>${esc(t)}</span></div>`).join('')}</div>` : ''; })()}
    ${q ? `<div class="thanks">Thank you for considering ${esc(c.company || 'Rowland Plumbing')}.</div>`
      : `<div class="thanks">Thank you for choosing ${esc(c.company || 'Rowland Plumbing')}.</div>`}
    <div class="note">${esc(m.foot.join(' · '))}</div>
  </div>`;
}
function invoiceText(v) {
  const m = docModel(v), { j, q, c } = m;
  return [`${c.company} ${q ? 'estimate' : 'invoice'}${v.num ? ' ' + numTxt(v.num) : ''}`, ...m.meta.slice(v.num ? 1 : 0),
    `${q ? 'Prepared for' : 'Bill to'}: ${m.party.join(', ')}`, `Job: ${[j.title, j.address].filter(Boolean).join(', ')}`,
    ...(j.desc ? ['', (q ? 'Scope of work: ' : 'Work performed: ') + j.desc] : []), '',
    ...m.rows.map(r => `  ${r[0]}${r[1] ? `, ${r[1]}` : ''}${r[2] ? ` at ${r[2]}` : ''}: ${r[3]}`), '',
    ...m.sums.map(s => `${s[0]}: ${s[1]}`), ...m.pays.map(s => `${s[0]}: ${s[1]}`), `${m.balLabel.toUpperCase()}: ${m.balValue}`,
    ...(v.notes ? ['', 'Notes: ' + v.notes] : []), ...(q && m.terms ? ['', 'Terms: ' + m.terms] : []), ...(m.ways.length ? ['', 'Ways to pay:', ...m.ways.map(w => `${w.k}: ${w.v}${w.link ? ' ' + w.link : ''}`)] : []), ...(!q && m.payNote && !m.paidFull ? ['', m.payNote] : []), '', m.foot.join(' | ')].join('\n');
}
/* The short note that goes in the text or email beside the PDF. */
/* Google review link (Settings, Business Info): asked for on completion reports and paid receipts only. */
const reviewUrl = () => /^https:\/\/\S+$/.test((S.cfg.review || '').trim()) ? S.cfg.review.trim() : '';
const reviewAsk = () => reviewUrl() ? `\n\nWe’d really appreciate a quick Google review. It helps a small, family business like ours:\n${reviewUrl()}` : '';
function pdfReview(k) {
  const url = reviewUrl(); if (!url) return;
  const { doc, M, R } = k, left = (k.lim || 740) - k.y;
  /* Full tile when there's room. A one-line tile when the page is nearly full. Never a page of its own:
     the message that goes with the PDF asks for the review too. */
  const tall = left >= 62, h = tall ? 50 : 30;
  if (!tall && 752 - k.y < 40) return;
  k.y += tall ? 10 : 8;
  doc.setFillColor(244, 246, 250); doc.setDrawColor(222, 227, 236); doc.setLineWidth(0.8); doc.roundedRect(M, k.y, R - M, h, 8, 8, 'FD');
  if (tall) {
    k.font('bold', 11.5, [29, 65, 125]); k.text('How did we do?', M + 14, k.y + 20);
    k.font('normal', 9.5, [60, 70, 85]); k.text('We’d appreciate a quick Google review. Tap here to leave one.', M + 14, k.y + 36);
    k.font('bold', 9.5, [29, 65, 125]); k.text('Leave a Review', R - 14, k.y + 28, { align: 'right' });
  } else {
    k.font('bold', 10.5, [29, 65, 125]); k.text('How did we do?', M + 14, k.y + 19);
    k.font('normal', 9.5, [60, 70, 85]); k.text('Tap here to leave a quick Google review.', M + 104, k.y + 19);
    k.font('bold', 9.5, [29, 65, 125]); k.text('Leave a Review', R - 14, k.y + 19, { align: 'right' });
  }
  doc.link(M, k.y, R - M, h, { url }); k.y += h + 12;
}
function invMessage(v, link) {
  const m = docModel(v), { j, t, c } = m, first = (j.customer || '').trim().split(/\s+/)[0], hi = `Hello${first ? ' ' + first : ''},`, n = v.num ? ' ' + numTxt(v.num) : '';
  const work = j.title ? ` for ${j.title}` : '', end = '\n\nThank you!';
  if (link) {   // emailed with a link to the PDF instead of an attachment
    if (m.q) return `${hi}\n\nHere is your estimate${n}${work}:\n${link}\n\nTotal: ${usd(t.total)}, good until ${fmtLong(v.due)}. All the details are on the estimate.${end}`;
    if (m.paidFull) return `${hi}\n\nThank you for your payment. Invoice${n}${work} is paid in full. Your receipt stamped PAID is here:\n${link}${reviewAsk()}${end}`;
    const due0 = `${t.paid > 0 ? 'Balance due' : 'Amount due'}: ${usd(t.balance)}${isOverdue(v) ? `, past due since ${fmtLong(v.due)}` : `, due ${fmtLong(v.due)}`}.`;
    return `${hi}\n\nHere is invoice${n}${work}:\n${link}\n\n${due0}${m.ways.length ? '\n\nTo pay, use the Ways to Pay section at the bottom of the invoice.' : ''}${end}`;
  }
  if (m.q) return `${hi}\n\nPlease find your estimate${n}${work} attached.\n\nTotal: ${usd(t.total)}, good until ${fmtLong(v.due)}. All the details are on the estimate.${end}`;
  if (m.paidFull) return `${hi}\n\nThank you for your payment. Invoice${n}${work} is paid in full, and your receipt stamped PAID is attached.${reviewAsk()}${end}`;
  const due = `${t.paid > 0 ? 'Balance due' : 'Amount due'}: ${usd(t.balance)}${isOverdue(v) ? `, past due since ${fmtLong(v.due)}` : `, due ${fmtLong(v.due)}`}.`;
  const pay = m.ways.length ? '\n\nTo pay, use the Ways to Pay section at the bottom of the invoice.' : '';
  return `${hi}\n\nPlease find invoice${n}${work} attached.\n\n${due}${pay}${end}`;
}
/* Email without the Shortcut: Mail can't take a PDF from a web page, so the invoice itself goes in the email. */
function invEmailBody(v) {
  const m = invMessage(v).replace(/\n\nThank you!$/, '')
    .replace(' is paid in full, and your receipt stamped PAID is attached.', ' is paid in full. Your receipt is below.').replace(reviewAsk(), '')
    .replace(/ attached\./, ' below.').replace('use the Ways to Pay section at the bottom of the invoice', 'use the Ways to Pay below')
    .replace('All the details are on the estimate.', 'All the details are below.');
  return `${m}\n\n--------------------\n${invoiceText(v)}\n--------------------${docModel(v).paidFull ? reviewAsk() : ''}\n\nThank you!`;
}
/* Text: a text can't carry the PDF, so it carries a short note and a link to the job's Customer Portal page,
   where the customer sees the invoice or estimate itself and the ways to pay. The ways to pay are never listed
   in the text: too much for a text, and they belong with the invoice. No link (the portal is turned off): just the amount. */
function invTextBody(v, url) {
  const m = docModel(v), { j, t } = m, first = (j.customer || '').trim().split(/\s+/)[0], n = v.num ? ' ' + numTxt(v.num) : '', work = j.title ? ` for ${j.title}` : '';
  const hi = `Hi${first ? ' ' + first : ''}, this is ${S.cfg.company || 'Rowland Plumbing'}.`;
  if (m.q) return url ? `${hi} Here is your estimate${n}${work}:\n${url}\n\nTotal: ${usd(t.total)}, good until ${fmtLong(v.due)}. Reply here with any questions.\n\nThank you!`
    : `${hi} Your estimate${n}${work} is ${usd(t.total)}, good until ${fmtLong(v.due)}. Reply here with any questions. Thank you!`;
  if (m.paidFull) return `${hi} Invoice${n}${work} is paid in full (${usd(t.total)}). Thank you for your payment!${reviewUrl() ? `\n\nIf you have a minute, we’d appreciate a Google review: ${reviewUrl()}` : ''}`;
  const due = `${t.paid > 0 ? 'Balance due' : 'Amount due'}: ${usd(t.balance)}${isOverdue(v) ? `, past due since ${fmtLong(v.due)}` : `, due ${fmtLong(v.due)}`}.`;
  if (url) return `${hi} Here is invoice${n}${work}:\n${url}\n\n${due} Tap the link to see the invoice and the ways to pay.\n\nThank you!`;
  return `${hi} Invoice${n}${work} is ready.\n${due} Reply here and we’ll send you the invoice with the ways to pay.\n\nThank you!`;
}
const NATIVE_DL = !window.claude;   // outside Claude (the hosted app), the browser saves files itself
const canDL = () => !!DL || NATIVE_DL;
const canSend = () => NATIVE_DL && typeof navigator.canShare === 'function';
const NO_PDF = 'PDF download isn’t available in this view. Copy it as text, or screenshot the sheet above.';
/* Share: one tap opens the phone's share menu with the PDF attached and the message filled in.
   If that can't happen right away (no share menu here, PDF tools still loading, or a card pay link still being made),
   a short Send sheet opens instead. Editing stays on the invoice itself. */
const invSubject = v => `${S.cfg.company} ${isQuote(v) ? 'estimate' : !isQuote(v) && v.status === 'paid' ? 'paid receipt, invoice' : 'invoice'}${v.num ? ' ' + numTxt(v.num) : ''}`;
/* Invoice links: the PDF is saved online (Supabase storage, bucket "invoices") under a long random name,
   so an email can carry a link with To and Subject filled in. Re-sending saves the newest PDF under the same link. */
const PDFL = { url: new Map(), busy: new Set(), err: new Map(), step: '' };
/* PDF names: Estimate_EST-100234.pdf, Invoice_INV-100356.pdf, Paid_Receipt_INV-100356.pdf, Completion_Report_Dana_Whitfield.pdf. No spaces, so they also work as link addresses. */
const pdfName = (...parts) => parts.filter(Boolean).join('_').replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') + '.pdf';
const invFileName = v => pdfName(isQuote(v) ? 'Estimate' : v.status === 'paid' ? 'Paid Receipt' : 'Invoice', numTxt(v.num) || 'Draft');
const canLink = () => !!(SB.client && SB.session && isStaff() && mode === 'cloud');
/* ===== Sharing any PDF: invoice, estimate, paid receipt, completion report =====
   A doc describes one PDF: how to build it, its file name, subject, a short note to go with the PDF, and longer
   text for when the PDF can't go along. Email, Text, Download and More on the Share page all work from it. */
const custOfJob = j => { const c = (j.customerId && realCust(j.customerId)) || {}; return { email: c.email || j.email || '', phone: j.phone || c.phone || '', first: (j.customer || '').trim().split(/\s+/)[0] }; };
function invDoc(id) {
  const v = invById(id); if (!v) return null;
  const j = jobById(v.jobId) || {}, q = isQuote(v), kind = q ? 'Estimate' : v.status === 'paid' ? 'Receipt' : 'Invoice';
  return { key: 'inv:' + id, obj: v, col: 'invoices', kind, title: 'Share ' + kind, what: q ? 'estimate' : v.status === 'paid' ? 'paid receipt' : 'invoice',
    line: `${invSubject(v)}${j.customer ? ' for ' + j.customer : ''}, ${usd(invTotals(v).total)}.`, extra: sqStatus(v),
    build: () => invoicePDF(invById(id) || v), file: invFileName(v), subject: invSubject(v), msg: invMessage(v), emailFull: invEmailBody(v), ...custOfJob(j),
    ...(u => ({ textFull: invTextBody(v, u), linked: !!u }))(v.status === 'paid' ? '' : docPortalUrl(j)),
    prep: async () => { if (sqWanted(v) && !sqLinkFor(v) && !SQ.err.has(id)) await Promise.race([makeSqLink(id).catch(() => {}), new Promise(r => setTimeout(r, 8000))]); },
    sent: how => { const x = invById(id) || v; if (q && !x.qSent) x.qSent = today(); logInv(x, `${q ? 'Estimate' : 'Invoice'} ${how}`); put('invoices', x); },
    copy: () => copyText(invoiceText(v), q ? 'Estimate copied.' : 'Invoice summary copied.') };
}
function repDoc(id, prog) {
  const j = jobById(id); if (!j) return null;
  const c = custOfJob(j), co = S.cfg.company || 'Rowland Plumbing', hi = `Hello${c.first ? ' ' + c.first : ''},`, pr = progress(j);
  const n = jobPics(id).length, name = prog ? 'progress report' : 'completion report', what = `the ${name} for ${j.title || 'your job'}${j.address ? ' at ' + j.address : ''}`;
  const sofar = `${pr.doneCount} of ${plural(pr.count, 'task')} done so far (${pr.pct}%)`;
  return { key: (prog ? 'prog:' : 'rep:') + id, obj: j, col: 'jobs', kind: 'Report', title: prog ? 'Share Progress Report' : 'Share Completion Report', what: name,
    line: `${prog ? 'Progress' : 'Completion'} report: ${[j.title, j.customer].filter(Boolean).join(', ')}.`, extra: '',
    build: () => reportPDF(jobById(id) || j, prog), file: pdfName(prog ? 'Progress Report' : 'Completion Report', j.customer || j.title || 'Job'),
    subject: `${co} ${name}${j.title ? ', ' + j.title : ''}`,
    msg: prog ? `${hi}\n\nPlease find ${what} attached. ${sofar[0].toUpperCase() + sofar.slice(1)}. We’ll be back to finish the rest.\n\nThank you!`
      : `${hi}\n\nPlease find ${what} attached${n ? ', with photos of the finished work' : ''}.${reviewAsk()}\n\nThank you!`,
    emailFull: `${hi}\n\nHere is ${what}.\n\n--------------------\n${reportText(j, prog)}\n--------------------${prog ? '' : reviewAsk()}\n\nThank you!`,
    textFull: prog ? `Hi${c.first ? ' ' + c.first : ''}, this is ${co}. Progress update${j.title ? ' on ' + j.title : ''}: ${sofar}. We’ll be back to finish the rest. Thank you!`
      : `Hi${c.first ? ' ' + c.first : ''}, this is ${co}. Your job${j.title ? ' (' + j.title + ')' : ''} is complete. Thank you!${reviewUrl() ? `\n\nIf you have a minute, we’d appreciate a Google review: ${reviewUrl()}` : ''}`, ...c,
    prep: async () => { if (!PHOTOS[id]) await loadPhotos(id); },
    /* Only the completion report starts the photo clean-up clock. A progress report leaves the photos for the final one. */
    sent: () => { const x = jobById(id), k = prog ? 'progSent' : 'repSent'; if (x && x[k] !== today()) { x[k] = today(); put('jobs', x); } }, copy: () => copyText(reportText(j, prog), 'Report copied.') };
}
/* When the job has a Customer Portal, every invoice, estimate and report message also carries its link. */
const docOf = key => { const [k, id] = String(key || '').split(':'), d = k === 'inv' ? invDoc(id) : k === 'rep' ? repDoc(id) : k === 'prog' ? repDoc(id, true) : null;
  const line = d ? portalLine(k === 'inv' ? jobById(d.obj.jobId) : d.obj) : '';
  if (line) { d.msg += line; d.emailFull += line; if (!d.linked) d.textFull += line; }
  return d; };
/* Save the PDF online (Supabase storage, bucket "invoices") under a long random name, so a Shortcut can attach it. */
async function docLink(d) {
  const id = d.key; if (PDFL.busy.has(id) || !canLink()) return;
  PDFL.busy.add(id); PDFL.err.delete(id); PDFL.url.delete(id);
  /* Each step has a time limit, so it never waits forever; the message names the step that failed. */
  const step = (name, pr, ms) => { PDFL.step = name; return Promise.race([pr, new Promise((_, no) => setTimeout(() => no(new Error(`${name} took too long`)), ms))]); };
  try {
    await d.prep();
    await step('Loading the PDF maker', loadJsPDF(), 15000);
    const o = d.obj; if (!o.pdfKey) { o.pdfKey = (crypto.randomUUID ? crypto.randomUUID() + crypto.randomUUID() : uid() + uid() + uid()).replace(/-/g, ''); put(d.col, o); }
    const path = `${o.pdfKey}/${d.file}`, blob = await step('Making the PDF', d.build(), 30000);
    const st = SB.client.storage.from('invoices'), up = await step('Saving the PDF online', st.upload(path, blob, { upsert: true, contentType: 'application/pdf', cacheControl: '60' }), 30000);
    if (up.error) throw new Error('Saving the PDF online: ' + (up.error.message || up.error.error || 'refused'));
    PDFL.url.set(id, st.getPublicUrl(path).data.publicUrl + '?v=' + Date.now().toString(36));
  } catch (e) { PDFL.err.set(id, (e && e.message) || 'upload failed'); console.log('pdf link:', e); }
  PDFL.busy.delete(id);
}
/* The online PDF copies are only for sending. Once a day, a staff phone deletes any older than 24 hours.
   The invoice or report itself stays in the app, and its PDF can be made again anytime. */
async function cleanPdfs() {
  try {
    if (localStorage.getItem('rp-pdfclean') === today()) return;
    localStorage.setItem('rp-pdfclean', today());
    const st = SB.client.storage.from('invoices'), cut = Date.now() - 24 * 3600 * 1000, old = [];
    const { data: dirs } = await st.list('', { limit: 1000 });
    for (const d of dirs || []) {
      if (d.id) { if (Date.parse(d.updated_at || d.created_at || 0) < cut) old.push(d.name); continue; }   // a file at the top level
      const { data: files } = await st.list(d.name, { limit: 100 });
      (files || []).forEach(f => { if (f.id && Date.parse(f.updated_at || f.created_at || 0) < cut) old.push(`${d.name}/${f.name}`); });
    }
    for (let i = 0; i < old.length; i += 100) await st.remove(old.slice(i, i + 100));
    if (old.length) console.log('pdf cleanup: removed', old.length);
  } catch (e) { console.log('pdf cleanup:', e); }
}
const scOn = text => isIOS() && canLink() && (text ? useTextSc() : useSendSc());
function shareInvoice(id) { shareDoc('inv:' + id); }
function shareDoc(key) {
  if (!docOf(key)) return;
  if (canDL()) loadJsPDF().catch(() => {});
  openSheet(() => {
    const d = docOf(key); if (!d) return gone('Record');
    const k = esc(key), tel = telHref(d.phone), phone = isPhone() && canSend(), em = d.email ? esc(d.email) : 'the customer';
    if (d.key.startsWith('inv:')) { const v = d.obj, id = v.id; if (sqWanted(v) && !sqLinkFor(v) && !SQ.busy.has(id) && !SQ.err.has(id)) setTimeout(() => makeSqLink(id), 0); }
    const setup = isIOS() && isStaff() ? ' <button class="link" data-act="sendscset">Attach the PDF too</button>' : '';
    const emailHint = scOn(false) ? `opens Mail to ${em} with a short note and the PDF attached.`
      : isPhone() ? `opens Mail to ${em} with the ${esc(d.what)} written into the email.${setup}`
      : canDL() ? `saves the PDF and opens an email to ${em}. Drag the PDF in from Downloads.` : 'not available in this view.';
    const textHint = !tel ? (phone ? 'no phone number saved, so it opens the share menu with the PDF.' : 'add a phone number to the customer to text them.')
      : scOn(true) ? `opens Messages to ${esc(fmtPhone(d.phone) || tel)} with a short note and the PDF attached.`
      : d.key.startsWith('inv:') && d.kind !== 'Receipt' && portalReady(jobById(d.obj.jobId)) ? `opens Messages to ${esc(fmtPhone(d.phone) || tel)} with a short note and a link where they can see the ${esc(d.what)}${d.kind === 'Invoice' ? ' and the ways to pay' : ''}.`
      : `opens Messages to ${esc(fmtPhone(d.phone) || tel)} with a short note. Texts can’t carry the PDF here; use More for that.${setup}`;
    const tile = (act, icon, label, on = true) => `<button class="qa" data-act="${act}" data-doc="${k}"${on ? '' : ' disabled'}><span class="qi">${icon}</span>${label}</button>`;
    return sheetHead(d.title) + `<div class="sb">
      <p class="hint">${esc(d.line)}</p>${d.extra || ''}
      <div class="qacts shareacts${!isPhone() && canDL() ? ' four' : ''}">
        ${tile('docemail', ICON.mail, 'Email')}
        ${tel && !scOn(true) ? `<a class="qa" data-act="doctext" data-doc="${k}" href="sms:${esc(tel)}${isIOS() ? '&' : '?'}body=${encodeURIComponent(d.textFull)}"><span class="qi">${ICON.chat}</span>Text</a>` : tile(tel ? 'doctext' : phone ? 'docmore' : 'doctext', ICON.chat, 'Text', !!(tel || phone))}
        ${!isPhone() && canDL() ? tile('docdl', ICON.download, 'Download') : ''}
        ${tile('docmore', ICON.more, 'More')}
      </div>
      <ul class="sharehints">
        <li><b>Email:</b> ${emailHint}</li>
        <li><b>Text:</b> ${textHint}</li>
        ${!isPhone() && canDL() ? '<li><b>Download:</b> saves the PDF to this computer.</li>' : ''}
        <li><b>More:</b> ${canSend() ? 'your share menu with the PDF attached.' : `copies the ${esc(d.what)} as text.`}</li>
      </ul>
      <p class="hint" id="dlmsg">${!canDL() ? NO_PDF : ''}</p>
    </div>`;
  }, { live: true, tag: 'send' });
}
/* Run the Shortcut with the PDF's web address, the customer's email or phone, the subject and the short note. */
async function docViaShortcut(d, btn, text) {
  if (btn) btn.disabled = true; toast('Getting the PDF ready…');
  await docLink(d);
  if (btn && btn.isConnected) btn.disabled = false;
  const url = PDFL.url.get(d.key);
  if (!url) return toast('Couldn’t get the PDF ready' + (PDFL.err.get(d.key) ? ` (${PDFL.err.get(d.key)})` : '') + '. Try again.');
  d.sent(text ? 'texted' : 'sent by email');
  const ph = phoneDigits(d.phone), data = text ? { to: ph ? (ph.length === 10 ? '+1' + ph : ph) : '', body: d.msg, pdf: url } : { to: d.email, subject: d.subject, body: d.msg, pdf: url };
  location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(text ? TEXT_SC : SEND_SC) + '&input=text&text=' + encodeURIComponent(JSON.stringify(data));
}

/* ================= inventory: locations, items, lists ================= */
function locForm(id) {
  const ex = id && locById(id), l = ex || { id: uid(), ts: Date.now(), name: '', type: 'truck', note: '' };
  const count = S.items.filter(i => i.loc === l.id).length;
  openSheet(() => sheetHead(ex ? 'Edit Inventory' : 'New Inventory') + `<form class="sb" id="locform" data-id="${esc(l.id)}">
    <div class="box"><h3>Inventory Details</h3>
    <div class="f"><label for="lname">Where does this inventory live? <b>*</b></label><input id="lname" required maxlength="40" value="${esc(l.name)}" placeholder="Main Truck, John’s Truck, Home Garage"></div>
    <div class="f"><span class="lab">Kind of place</span><div class="acts">${Object.entries(LOC_TYPES).map(([k, t]) => `<button type="button" class="chip" data-act="loctype" data-k="${k}" aria-pressed="${l.type === k}">${t}</button>`).join('')}</div><input type="hidden" id="ltype" value="${esc(l.type)}"></div>
    <div class="f"><label for="lnote">Note</label><input id="lnote" value="${esc(l.note)}" placeholder="Who drives it or where it’s kept"></div>
    </div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delloc" data-id="${esc(l.id)}" style="margin-right:auto">Delete Inventory</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
    ${ex && count ? `<p class="hint">Deleting this inventory also deletes the ${plural(count, 'item')} in it. Move anything you want to keep first.</p>` : ''}
  </form>`, { form: true });
}
function itemForm(id) {
  if (!S.locs.length) put('locs', { id: 'loc-main', name: 'Inventory', type: 'storage', note: '', ts: 1 });
  const ex = id && itemById(id), known = ex && catalogItem(ex.name), locs = sortedLocs(), kind = ex && KINDS[ex.kind] ? ex.kind : 'material';
  pkInit('item', { inline: true, kind });
  if (known) Object.assign(PK.item, { c: known.ci, s: known.si, i: known.fi, z: ex.size, q: ex.qty });
  else if (ex) { const byKind = CATALOG.findIndex(c => catKind(c) === kind && c[1] === ex.cat), ci = byKind >= 0 ? byKind : Math.max(0, CATALOG.findIndex(c => catKind(c) === kind)), si = Math.max(0, CATALOG[ci][2].findIndex(t => t[0] === ex.sub)); Object.assign(PK.item, { c: ci, s: si, i: 'x', custom: ex.name, z: ex.size, unit: ex.unit || 'ea', q: ex.qty }); }
  if (!ex) PK.item.onPick = () => { /* prefill cost and stick or coil length from the price book */
    const it = pkItem(PK.item); if (!it) return;
    const cost = $('#icost'), len = $('#ilen'), feet = /(\d+) ft/.exec(it.n);
    if (cost) cost.value = priceOf(it.n, PK.item.z);
    if (len) len.value = feet && /stick|coil/.test(it.u) ? feet[1] : '';
  };
  const startLoc = ex ? ex.loc : (UI.loc !== 'all' && locById(UI.loc) ? UI.loc : locs[0].id);
  openSheet(() => sheetHead(ex ? 'Edit Item' : 'New Item') + `<form class="sb" id="itemform" data-id="${esc(id || '')}">
    <div class="f" hidden><label for="iloc">Location <b>*</b></label><select id="iloc">${locOptions(startLoc)}</select></div>
    <div class="box"><h3>Item Details</h3>
    <div class="two"><div class="f"><label for="ikind">Kind</label><select id="ikind" data-change="itemkind">${options(Object.entries(KINDS), kind)}</select></div>
    <div class="f"><label for="itrack">Keep track by</label><select id="itrack">${options([['', 'Automatic'], ['count', 'Counting each one'], ['level', 'Just Full, Low or Out']], ex && (ex.track === 'count' || ex.track === 'level') ? ex.track : '')}</select></div></div>
    <p class="hint">Automatic counts pipe, valves, fixtures, heaters and tools, and uses Full, Low or Out for fittings, glue, tape, straps and other small stuff.</p>
    ${pkHTML('item')}
    <div class="f" id="iserialf"${kind === 'material' ? ' hidden' : ''}><label for="iserial">Serial number</label><input id="iserial" value="${esc(ex ? ex.serial || '' : '')}" autocomplete="off"></div>
    </div>
    <div class="box"><h3>Cost and Storage</h3>
    <div class="three"><div class="f"><label for="imin">Low alert at</label><input id="imin" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex ? ex.min || '' : '')}" placeholder="5"></div><div class="f" id="ilenf"${kind === 'material' ? '' : ' hidden'}><label for="ilen">Length, ft each</label><input id="ilen" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex && num(ex.len) ? ex.len : '')}" placeholder="Pipe"></div><div class="f"><label for="icost">Cost each, $</label><input id="icost" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex ? ex.cost : '')}"></div></div>
    <div class="f"><label for="ibin">Bin or shelf</label><input id="ibin" value="${esc(ex ? ex.bin : '')}" placeholder="Drawer 2, Bin A1, roof rack" autocomplete="off"></div>
    </div>
    ${ex && locs.length > 1 ? `<div class="box"><h3>Move to another inventory</h3><div class="three"><div class="f span2"><label for="moveto">To</label><select id="moveto">${options(locs.filter(l => l.id !== ex.loc).map(l => [l.id, l.name]), '')}</select></div><div class="f"><label for="moveqty">Quantity</label><input id="moveqty" type="number" inputmode="decimal" min="0" step="any" value="${esc(ex.qty)}"></div></div><div class="acts"><button type="button" class="btn" data-act="move" data-id="${esc(id)}">Move</button></div></div>` : ''}
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delitem" data-id="${esc(id)}" style="margin-right:auto">Delete Item</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save Item</button></div>
  </form>`, { form: true });
}
/* ================= editing the inventory lists: categories and types =================
   Owner can rename, add or hide categories and types. Built-in ones are hidden, not deleted, so old items keep working.
   Edits live in settings (cfg.catalog). Renames also update the stock items and price book items that use the old name. */
const catEdits = () => { const e = (S.cfg && S.cfg.catalog) || {}; return { ren: e.ren || {}, renT: e.renT || {}, hide: e.hide || [], add: e.add || [], addT: e.addT || [] }; };
const origCatOf = name => { const r = catEdits().ren, o = Object.keys(r).find(k => r[k] === name); return o || name; };
function catCounts(cat, type) {
  const items = S.items.filter(i => i.cat === cat && (type == null || i.sub === type)).length;
  const book = FLAT.filter(it => it.cat === cat && (type == null || it.sub === type)).length;
  return { items, book };
}
function saveCatEdits(e, msg) {
  S.cfg.catalog = e; putCfg(); CAT_SIG = null; applyCatalogEdits(); PB_SIG = ''; applyPriceBook(); render(); refreshSheet(); if (msg) toast(msg);
}
/* Move stock items and your own price book items from an old name to a new one. */
function moveCatRefs(oldCat, newCat, oldType, newType) {
  S.items.forEach(i => { if (i.cat !== oldCat || (oldType != null && i.sub !== oldType)) return; if (oldType == null) i.cat = newCat; else i.sub = newType; put('items', i); });
  (S.cfg.myItems || []).forEach(m => { if (m.cat !== oldCat || (oldType != null && m.sub !== oldType)) return; if (oldType == null) m.cat = newCat; else m.sub = newType; });
}
let CATQ = '';
/* The category list, or only the categories whose name or one of whose types matches the search. */
function catListHTML(q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const hit = c => !words.length || words.every(w => [c[1], ...c[2].map(t => t[0])].join(' ').toLowerCase().includes(w));
  const out = Object.entries(KINDS).map(([k, label]) => { const list = CATALOG.filter(c => catKind(c) === k && hit(c)); return list.length ? `<h3 class="subh">${esc(KIND_HEADS[k] || label)}</h3><div>${list.map(c => { const n = catCounts(c[1]), types = words.length ? c[2].map(t => t[0]).filter(t => words.some(w => t.toLowerCase().includes(w))) : [];
    return `<button class="pbcard" data-act="catedit" data-c="${esc(c[1])}"><span class="grow"><span class="t">${esc(c[1])}</span>${types.length ? `<span class="s">Types: ${esc(types.slice(0, 4).join(', '))}</span>` : ''}</span><span class="n">${plural(c[2].length, 'type')}<br>${plural(n.book, 'item')}</span></button>`; }).join('')}</div>` : ''; }).join('');
  return out || `<div class="empty">No category or type matches “${esc(q)}”.</div>`;
}
function catListSheet() {
  if (!isOwner()) return;
  CATQ = '';
  openSheet(() => {
    const e = catEdits(), hidden = CATALOG0.filter(c => e.hide.includes('c:' + c[1]));
    return sheetHead('Categories') + `<div class="sb endbar">
      <div class="listtop"><div class="search">${ICON.search}<input id="catq" data-keep type="search" placeholder="Search, like valves" autocomplete="off" aria-label="Search categories and types" value="${esc(CATQ)}"></div>
      <button class="btn p" data-act="catnew">${ICON.plus}New Category</button></div>
      <p class="hint">${CATALOG.length} ${CATALOG.length === 1 ? 'category' : 'categories'}. These are the Category and Type menus used for stock and the price book. Tap one to rename it, add types, or hide it. Changes show up for everyone.</p>
      <div id="catres">${catListHTML(CATQ)}</div>
      ${hidden.length ? `<details class="more"><summary>Hidden (${hidden.length})</summary><div class="list">${hidden.map(c => `<div class="row"><span class="grow"><span class="t">${esc(e.ren[c[1]] || c[1])}</span></span><button class="btn sm" data-act="catunhide" data-o="${esc(c[1])}">Show Again</button></div>`).join('')}</div></details>` : ''}
    </div>`;
  }, { live: true, tag: 'cats' });
}
function catNewForm() {
  if (!isOwner()) return;
  openSheet(() => sheetHead('New Category') + `<form class="sb" id="catform">
    <div class="f"><label for="ncname">Name <b>*</b></label><input id="ncname" required placeholder="Like: Gas piping" autocomplete="off"></div>
    <div class="two"><div class="f"><label for="nckind">Kind</label><select id="nckind">${options(Object.entries(KINDS), 'material')}</select></div><div class="f"><label for="nctype">First type</label><input id="nctype" placeholder="Like: Black iron" autocomplete="off"></div></div>
    <p class="hint">Add more types after it is saved. Tap the category in the list.</p>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Add Category</button></div>
  </form>`, { form: true });
}
function catEditSheet(name) {
  if (!isOwner()) return;
  CATED.cur = name;
  openSheet(() => {
    const c = CATALOG.find(x => x[1] === CATED.cur); if (!c) return gone('Category');
    const e = catEdits(), orig = origCatOf(c[1]), builtIn = CATALOG0.some(x => x[1] === orig), n = catCounts(c[1]);
    const hiddenT = builtIn ? (CATALOG0.find(x => x[1] === orig) || [, , []])[2].filter(t => e.hide.includes('t:' + orig + '|' + t[0])) : [];
    return sheetHead('Edit Category') + `<div class="sb">
      <div class="box"><h3>Name</h3>
        <input id="cename" data-keep value="${esc(c[1])}" autocomplete="off" aria-label="Category name">
        <p class="hint">${esc(KINDS[catKind(c)])}. ${plural(n.book, 'price book item')}${n.items ? `, ${n.items} in stock` : ''}. Renaming updates them all.</p></div>
      <div class="box"><h3>Types <span class="hint">${c[2].length}</span></h3>
        <div class="addrow" style="grid-template-columns:1fr auto"><input id="ntname" data-keep placeholder="Add a type, like: Black iron" autocomplete="off" aria-label="New type"><button class="btn" data-act="typeadd">${ICON.plus}Add</button></div>
        ${c[2].map(t => { const tn = catCounts(c[1], t[0]); return `<div class="tyrow swr"><input class="tname" data-keep value="${esc(t[0])}" data-t="${esc(t[0])}" aria-label="Type name"><button type="button" class="x" data-act="typehide" data-t="${esc(t[0])}" aria-label="Delete ${esc(t[0])}">×</button></div>`; }).join('')}
        ${hiddenT.length ? `<p class="hint">Deleted: ${hiddenT.map(t => `${esc(e.renT[orig + '|' + t[0]] || t[0])} <button class="link" data-act="typeunhide" data-t="${esc(t[0])}">Bring Back</button>`).join(', ')}</p>` : ''}
        <p class="hint">Edit any name right in its box. To delete a type, slide it all the way to the left. Items already in stock keep it.</p></div>
      <button class="btn p big wide" data-act="catsave">Save and Close</button>
      <div class="acts end"><button class="btn d" data-act="cathide">${builtIn ? 'Hide This Category' : 'Delete This Category'}</button></div>
    </div>`;
  }, { live: true, tag: 'catedit' });
}
const CATED = { cur: '' };
const CAT_ACTS = ({
  catlist: () => catListSheet(),
  catnew: () => catNewForm(),
  catedit: el => catEditSheet(el.dataset.c),
  catadd: () => {
    const name = $('#ncname').value.trim(), kind = $('#nckind').value, type = $('#nctype').value.trim() || 'General';
    if (!name) { $('#ncname').focus(); return; }
    if (CATALOG.some(c => c[1].toLowerCase() === name.toLowerCase())) { toast('There is already a category with that name.'); return; }
    const e = catEdits(); e.add = [...e.add, { name, kind }]; e.addT = [...e.addT, { cat: name, name: type }];
    if ($('#catform')) back();
    saveCatEdits(e, `${name} added.`);
  },
  catrename: () => {
    const c = CATALOG.find(x => x[1] === CATED.cur), to = $('#cename').value.trim(); if (!c || !to || to === c[1]) return;
    if (CATALOG.some(x => x !== c && x[1].toLowerCase() === to.toLowerCase())) { toast('There is already a category with that name.'); return; }
    const e = catEdits(), from = c[1], orig = origCatOf(from);
    if (CATALOG0.some(x => x[1] === orig)) e.ren = { ...e.ren, [orig]: to }; else e.add = e.add.map(a => a.name === from ? { ...a, name: to } : a);
    e.addT = e.addT.map(t => t.cat === from ? { ...t, cat: to } : t);
    moveCatRefs(from, to); CATED.cur = to; saveCatEdits(e, 'Category renamed.');
  },
  catsave: () => {
    const c = CATALOG.find(x => x[1] === CATED.cur); if (!c) return back();
    const e = catEdits(), orig = origCatOf(c[1]), from = c[1], to = ($('#cename').value || '').trim() || from;
    if (to !== from && CATALOG.some(x => x !== c && x[1].toLowerCase() === to.toLowerCase())) { toast('There is already a category with that name.'); $('#cename').focus(); return; }
    const ren = [...$$('#sheet input.tname')].map(i => [i.dataset.t, i.value.trim()]).filter(([a, b]) => b && b !== a);
    const finals = c[2].map(t => (ren.find(r => r[0] === t[0]) || [, t[0]])[1].toLowerCase());
    if (new Set(finals).size !== finals.length) { toast('Two types have the same name. Change one.'); return; }
    if (to !== from) {
      if (CATALOG0.some(x => x[1] === orig)) e.ren = { ...e.ren, [orig]: to }; else e.add = e.add.map(a => a.name === from ? { ...a, name: to } : a);
      e.addT = e.addT.map(t => t.cat === from ? { ...t, cat: to } : t);
      moveCatRefs(from, to); CATED.cur = to;
    }
    ren.forEach(([a, b]) => {
      const added = e.addT.find(t => t.cat === to && t.name === a);
      if (added) e.addT = e.addT.map(t => t === added ? { ...t, name: b } : t);
      else { const ot = Object.keys(e.renT).find(k => k.startsWith(orig + '|') && e.renT[k] === a), key = ot || orig + '|' + a; e.renT = { ...e.renT, [key]: b }; }
      moveCatRefs(to, to, a, b);
    });
    const nt = ($('#ntname').value || '').trim();
    if (nt && !finals.includes(nt.toLowerCase())) e.addT = [...e.addT, { cat: to, name: nt }];
    back(); saveCatEdits(e, 'Saved.');
  },
  typerename: el => {
    const c = CATALOG.find(x => x[1] === CATED.cur); if (!c) return;
    const from = el.dataset.t, inp = [...$$('#sheet input.tname')].find(x => x.dataset.t === from), to = inp ? inp.value.trim() : '';
    if (!to || to === from) return;
    if (c[2].some(t => t[0].toLowerCase() === to.toLowerCase())) { toast('That type is already in this category.'); return; }
    const e = catEdits(), orig = origCatOf(c[1]);
    const added = e.addT.find(t => t.cat === c[1] && t.name === from);
    if (added) e.addT = e.addT.map(t => t === added ? { ...t, name: to } : t);
    else { const ot = Object.keys(e.renT).find(k => k.startsWith(orig + '|') && e.renT[k] === from), key = ot || orig + '|' + from; e.renT = { ...e.renT, [key]: to }; }
    moveCatRefs(c[1], c[1], from, to); saveCatEdits(e, 'Type renamed.');
  },
  typeadd: () => {
    const c = CATALOG.find(x => x[1] === CATED.cur), name = $('#ntname').value.trim(); if (!c || !name) { $('#ntname').focus(); return; }
    if (c[2].some(t => t[0].toLowerCase() === name.toLowerCase())) { toast('That type is already in this category.'); return; }
    const keep = [...$$('#sheet input.tname')].map(i => [i.dataset.t, i.value]);   // names being edited stay as typed until Save and Close
    const e = catEdits(); e.addT = [...e.addT, { cat: c[1], name }]; $('#ntname').value = ''; saveCatEdits(e, `${name} added.`);
    keep.forEach(([t, v]) => { const i = [...$$('#sheet input.tname')].find(x => x.dataset.t === t); if (i) i.value = v; });
  },
  typehide: el => {
    const c = CATALOG.find(x => x[1] === CATED.cur); if (!c) return;
    if (c[2].length < 2) { toast('A category needs at least one type. Hide the category instead.'); return; }
    const e = catEdits(), t = el.dataset.t, orig = origCatOf(c[1]), added = e.addT.find(x => x.cat === c[1] && x.name === t);
    if (added) e.addT = e.addT.filter(x => x !== added);
    else { const ot = Object.keys(e.renT).find(k => k.startsWith(orig + '|') && e.renT[k] === t); e.hide = [...e.hide, 't:' + (ot || orig + '|' + t)]; }
    const before = JSON.parse(JSON.stringify(catEdits())); saveCatEdits(e); gone2(`${t} deleted.`, () => saveCatEdits(before));
  },
  typeunhide: el => { const c = CATALOG.find(x => x[1] === CATED.cur); if (!c) return; const e = catEdits(), orig = origCatOf(c[1]); e.hide = e.hide.filter(h => h !== 't:' + orig + '|' + el.dataset.t); saveCatEdits(e, 'Type brought back.'); },
  cathide: el => {
    const c = CATALOG.find(x => x[1] === CATED.cur), b0 = c && CATALOG0.some(x => x[1] === origCatOf(c[1])); if (!c || !sure(el, `${b0 ? 'Hide' : 'Delete'} ${c[1]}?`, b0 ? 'Hide' : 'Delete', b0 ? 'It comes off the menus. You can show it again from Categories anytime.' : '')) return;
    const e = catEdits(), orig = origCatOf(c[1]);
    if (CATALOG0.some(x => x[1] === orig)) e.hide = [...e.hide, 'c:' + orig];
    else { if (catCounts(c[1]).items) { toast('Items in stock still use this category. Move them first.'); return; } e.add = e.add.filter(a => a.name !== c[1]); e.addT = e.addT.filter(t => t.cat !== c[1]); }
    back(); saveCatEdits(e, `${c[1]} ${CATALOG0.some(x => x[1] === orig) ? 'hidden' : 'deleted'}.`);
  },
  catunhide: el => { const e = catEdits(); e.hide = e.hide.filter(h => h !== 'c:' + el.dataset.o); saveCatEdits(e, 'Category shown again.'); }
});

function priceBookList(query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(w => new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  applyPriceBook();
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  const row = it => {
    const yours = it.mine || it.sizes.some(z => z.p !== z.base), ps = it.sizes.map(z => num(z.p)), lo = Math.min(...ps), hi = Math.max(...ps);
    const sizes = it.sizes.filter(z => z.z).map(z => z.z);
    const sub = sizes.length > 1 ? `${sizes.length} sizes: ${sizes.join(', ')}` : sizes.length ? 'Size ' + sizes[0] : 'One size';
    return `<button class="row pbrow" data-act="pbitem" data-n="${esc(it.n)}"><span class="grow"><span class="t">${esc(cap(it.n))}</span><span class="s">${esc(sub)}${it.mine ? ' · <b class="pbtag">Added</b>' : yours ? ' · <b class="pbtag">Your price</b>' : ''}</span></span>
      <span class="rt num"><b>${lo !== hi ? '<small>from </small>' : ''}${usd(lo)}</b><span class="s">per ${esc(it.u)}</span></span></button>`;
  };
  return CATALOG.map(([, cat, types]) => {
    let n = 0;
    const body = types.map(([type, items]) => {
      const rows = items.map(s => catalogItem(s.split('|')[0])).filter(it => words.every(w => w.test(it.hay)));
      n += rows.length;
      return rows.length ? `<div class="pbtype">${esc(cap(type))}<span>${rows.length}</span></div><div class="list">${rows.map(row).join('')}</div>` : '';
    }).join('');
    return body ? `<details class="grp pbgrp"${words.length ? ' open' : ''}><summary>${esc(cat)}<span>${plural(n, 'item')}</span></summary>${body}</details>` : '';
  }).join('') || '<div class="empty">Nothing in the price book matches that.</div>';
}
/* The pay-option fields, shared by Settings and the Ways to Pay sheet on the Invoices tab. */
/* The pay options as numbered slots, in the same order as the tiles on invoices. */
const slot = (n, title, key, on, body) => `<div class="payslot${on ? ' on' : ''}" data-key="${key}"><div class="psh"><span class="psn">${n}</span><b>${title}</b><label class="pon"><input type="checkbox" id="pon-${key}"${on ? ' checked' : ''}> On invoices</label></div>${body}</div>`;
const payOn = (c, key) => !(c.payOff || {})[key] && (key !== 'cash' || c.cash !== false);
const payFieldsHTML = c => `<div class="payslots">
      ${slot(1, 'Card, through Square', 'card', payOn(c, 'card'), `
        <p class="hint">Every unpaid invoice gets its own secure Square checkout for the exact balance. When the customer pays, the payment is recorded and the invoice marks itself paid.</p>
        <p class="hint sqline" id="sqcheck">${esc(SQ.check || '')}</p><div class="acts"><button type="button" class="btn sm" data-act="sqcheck">Check Square Connection</button></div>
        <div class="f"><label for="csqapp">Square Application ID (for Take Card Payment)</label><input id="csqapp" value="${esc(c.sqAppId || '')}" placeholder="sq0idp-…" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hint">Lets the app open Square Point of Sale on the iPhone with the amount filled in.</span></div>
        <div class="f"><label for="cfee">Card fee note</label><input id="cfee" value="${esc(c.cardFee == null ? CARD_FEE : c.cardFee)}" autocomplete="off"><span class="hint">Printed on the Card tile. Square’s online rate is 3.3% + $0.30. Leave blank to hide it.</span></div>`)}
      ${slot(2, 'Check', 'check', payOn(c, 'check'), `<div class="f"><label for="cck">Made payable to</label><input id="cck" value="${esc(c.checkTo)}" placeholder="${esc(c.company)}" autocomplete="off"></div><div class="f"><label for="ccm">Mail to (optional)</label><input id="ccm" value="${esc(c.checkMail)}" placeholder="PO Box or street address" autocomplete="off"></div>`)}
      ${slot(3, 'Cash', 'cash', payOn(c, 'cash'), `<p class="hint">Paid in person. You give a receipt.</p>`)}
      ${slot(4, 'Cash App', 'cashapp', payOn(c, 'cashapp'), `<div class="f"><label for="cca">$Cashtag</label><input id="cca" value="${esc(c.cashapp)}" placeholder="$RowlandPlumbing" autocomplete="off"></div>`)}
      ${slot(5, 'Venmo', 'venmo', payOn(c, 'venmo'), `<div class="f"><label for="cvm">Username</label><input id="cvm" value="${esc(c.venmo)}" placeholder="@Rowland-Plumbing" autocomplete="off"></div>`)}
      ${slot(6, 'Zelle', 'zelle', payOn(c, 'zelle'), `<div class="f"><label for="czl">Phone or email</label><input id="czl" value="${esc(c.zelle)}" placeholder="(407) 555-0100 or pay@yourbusiness.com" autocomplete="off"></div><div class="f"><label for="czn">Name customers see (optional)</label><input id="czn" value="${esc(c.zelleName || '')}" placeholder="Michael Rowland" autocomplete="off"></div>`)}
    </div>`;
/* Keep a slot's On invoices / Hidden tag current while typing. */
function paintSlot(el) {
  const sl = el.closest && el.closest('.payslot'), cb = sl && sl.querySelector('.pon input'); if (!cb) return;
  sl.classList.toggle('on', cb.checked);
}
document.addEventListener('input', e => paintSlot(e.target)); document.addEventListener('change', e => paintSlot(e.target));
const readPayFields = () => ({ sqAppId: ($('#csqapp') || {}).value != null ? $('#csqapp').value.trim() : (S.cfg.sqAppId || ''), cardFee: ($('#cfee') || {}).value != null ? $('#cfee').value.trim() : S.cfg.cardFee, zelle: $('#czl').value.trim(), zelleName: ($('#czn') || {}).value ? $('#czn').value.trim() : '', venmo: $('#cvm').value.trim(), cashapp: $('#cca').value.trim(), checkTo: $('#cck').value.trim(), checkMail: $('#ccm').value.trim(), cash: true, payOff: Object.fromEntries(['card', 'check', 'cash', 'cashapp', 'venmo', 'zelle'].map(k => [k, !!$('#pon-' + k) && !$('#pon-' + k).checked]).filter(x => x[1])) });
/* Erasing everything needs the owner's password (or typing ERASE where there are no accounts). */
function doWipe() { if (WIPE.k === 'services') { const n = S.flat.length; [...S.flat].forEach(f => drop('flat', f.id)); S.cfg.tplSeeded = true; putCfg(); closeSheet(); render(); toast(`${plural(n, 'service')} deleted. Add your own under Directory, Services.`); return; }
  replaceAll(freshData(S.flat, { ...S.cfg })); UI.loc = 'all'; closeSheet(); toast('Jobs, invoices, customers, stock and time cards cleared. Services and settings kept.'); }
const WIPE = { k: 'all' };
function wipeSheet(k) {
  const acct = !!(SB.client && SB.session); WIPE.k = k === 'services' ? 'services' : 'all';
  const svc = WIPE.k === 'services';
  openSheet(() => sheetHead(svc ? 'Delete All Services' : 'Clear All Data') + `<form class="sb" id="wipeform">
    ${svc ? `<p class="hint">This permanently deletes all ${plural(S.flat.length, 'service')} in Directory, Services, so you can add your own from scratch. Jobs and invoices you already made keep their line items. It can’t be undone.</p>` : ''}<p class="hint"${svc ? ' hidden' : ''}>This permanently erases every job, invoice, estimate, customer, inventory item, photo and time card, for everyone on the team. Your settings, services, crew records and tax records (expenses, mileage and paychecks) stay. It can’t be undone, so download a backup first if you might need anything.</p>
    ${acct ? `<div class="f"><label for="wipepass">Your password <b>*</b></label><input id="wipepass" type="password" autocomplete="current-password"><span class="hint">The password you sign in with as ${esc(SB.session.user.email || '')}.</span></div>`
      : `<div class="f"><label for="wipepass">Type ERASE to confirm <b>*</b></label><input id="wipepass" autocomplete="off" autocapitalize="characters"></div>`}
    <p class="hint err" id="wipemsg"></p>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn d" type="submit">${svc ? 'Delete All Services' : 'Erase Everything'}</button></div></form>`, { form: true });
}
function waysSheet() {
  openSheet(() => sheetHead('Ways to Pay') + `<form class="sb" id="waysform"><p class="hint">These print in the Ways to Pay card on every unpaid invoice and in the text or email message. Uncheck On invoices to hide one.</p>
    ${payFieldsHTML(S.cfg)}
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div></form>`, { form: true });
}
let PBQ = '', PBE = null;
/* Edit one price book item: your own price per size, or a whole item you added. */
function pbForm(name) {
  applyPriceBook();
  const it = name && catalogItem(name);
  if (name && !it) return;
  const mine = it && it.mine ? (S.cfg.myItems || []).find(m => m.id === it.mine) : null;
  const custom = !it || !!mine;
  const firstCat = Math.max(0, CATALOG.findIndex(c => catKind(c) === 'material'));
  PBE = custom ? clone(mine || { id: uid(), n: '', u: 'ea', cat: CATALOG[firstCat][1], sub: CATALOG[firstCat][2][0][0], sizes: [{ z: '', p: '' }] })
    : { builtin: it.n, sizes: it.sizes.map(z => ({ z: z.z, p: z.p !== z.base ? z.p : '', base: z.base })) };
  openSheet(() => {
    const ci = custom ? Math.max(0, CATALOG.findIndex(c => c[1] === PBE.cat)) : -1;
    return sheetHead(custom ? (mine ? 'Edit Item' : 'New Item') : 'Edit Price') + `<form class="sb" id="pbform">
    ${custom ? `<div class="box"><h3>Item Details</h3><div class="f"><label for="pbn">Item name <b>*</b></label><input id="pbn" data-keep required value="${esc(PBE.n)}" placeholder="Like: Toilet Fill Valve" autocomplete="off"></div>
      <div class="two"><div class="f"><label for="pbcat">Category</label><select id="pbcat" data-change="pbcat">${options(CATALOG.map(c => [c[1], c[1] + (catKind(c) !== 'material' ? ' (' + KINDS[catKind(c)] + ')' : '')]), PBE.cat)}</select></div>
      <div class="f"><label for="pbsub">Type</label><select id="pbsub">${options(CATALOG[ci][2].map(t => [t[0], t[0]]), PBE.sub)}</select></div></div>
      <div class="f"><label for="pbu">Sold by</label><select id="pbu">${options(UNITS.map(u => [u, u]), PBE.u)}</select></div></div>`
      : `<div class="card" style="padding:12px 14px"><div class="t"><b>${esc(it.n)}</b></div><div class="hint">${esc(it.cat)} › ${esc(it.sub)} · per ${esc(it.u)}</div></div>
      <p class="hint">Type your price for any size. Leave it blank to use the standard price shown.</p>`}
    <div class="box"><h3>${custom ? 'Sizes and Prices' : 'Your Prices'}</h3>
      ${PBE.sizes.map((z, i) => `<div class="two" style="align-items:end">${custom ? `<div class="f"><label for="pbz${i}">Size</label><input id="pbz${i}" data-keep value="${esc(z.z)}" placeholder="${i ? '3/4' : 'Blank if one size'}"></div>` : `<div class="f"><span class="lab">Size</span><div style="padding:12px 0"><b>${esc(z.z || 'One size')}</b></div></div>`}
        <div class="f"><label for="pbp${i}">Price, $</label><input id="pbp${i}" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(z.p)}" placeholder="${custom ? '0.00' : 'Standard ' + usd(z.base)}"></div></div>`).join('')}
      ${custom ? '<div class="acts"><button type="button" class="btn" data-act="pbsize">' + ICON.plus + 'Add Size</button></div>' : ''}</div>
    <div class="acts end">${mine ? `<button type="button" class="btn d" data-act="pbdel" style="margin-right:auto">Delete Item</button>` : !custom && it.sizes.some(z => z.p !== z.base) ? `<button type="button" class="btn" data-act="pbreset" style="margin-right:auto">Use Standard Prices</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`; }, { form: true, live: true });
}
function pbRead() {
  PBE.sizes.forEach((z, i) => { const zi = $('#pbz' + i), pi = $('#pbp' + i); if (zi) z.z = zi.value.trim(); if (pi) z.p = pi.value; });
  if ($('#pbn')) { PBE.n = $('#pbn').value.trim(); PBE.cat = $('#pbcat').value; PBE.sub = $('#pbsub').value; PBE.u = $('#pbu').value; }
}
function pbDone(msg) { PB_SIG = ''; putCfg(); applyPriceBook(); back(); refreshSheet(); toast(msg); }
function priceBook() {
  openSheet(() => sheetHead('Price Book') + `<div class="sb endbar">
    <div class="listtop"><div class="search">${ICON.search}<input id="pbq" data-keep type="search" placeholder="Search, like sanitary tee" autocomplete="off" aria-label="Search the price book" value="${esc(PBQ)}"></div>
    <button class="btn p" data-act="pbnew" data-onlyowner>${ICON.plus}New Item</button></div><p class="hint pbhint">${FLAT.length} items. These prices fill in when you add an item to a job, invoice or service. Tap one to set your own price.</p><div id="pblist">${priceBookList(PBQ)}</div></div>`, { live: true });
}
function shoppingSheet() {
  openSheet(() => { const need = toBuy(); return sheetHead('Shopping list') + `<div class="sb">
    <p class="hint">What open jobs need that isn’t in stock.</p>
    ${need.length ? `<div class="two" style="align-items:end"><div class="f" hidden><label for="buyloc">Put purchases in</label><select id="buyloc" data-keep>${locOptions(need[0].loc)}</select></div><button class="btn" data-act="copyshop">Copy list</button></div>` : ''}
    <div class="list">${need.map(n => `<div class="row"><span class="grow"><span class="t">${esc(n.name)}</span><span class="s">${n.size ? esc(szTxt(n.size)) + ' · ' : ''}${esc(n.jobs.join(', '))} · have ${n.have} of ${n.qty}</span></span><button class="btn sm cu" data-act="buyneed" data-k="${esc(n.key)}">Bought ${n.short}</button></div>`).join('') || '<div class="empty">Nothing to buy. Stock covers every open job.</div>'}</div></div>`; }, { live: true });
}
/* ================= shopping cart ================= */
/* What open jobs need plus what's running low. Check an item off as it's picked up and it goes into inventory. */
const CART = { view: 'need' };
/* What was bought, kept online so everyone sees the last 10 days on the Bought side of the cart. */
const BOUGHT_DAYS = 10;
const buysRecent = () => (Array.isArray(S.buys) ? S.buys : []).filter(b => !b.want && b.on >= addDays(-BOUGHT_DAYS)).sort((a, b) => num(b.ts) - num(a.ts));
const logBuy = (g, why, jobs) => put('buys', { id: uid(), ts: Date.now(), on: today(), name: g.name, size: g.size || '', unit: g.unit || 'ea', qty: g.qty, loc: g.loc, why, jobs: jobs || [], by: meId(), byName: me().name });
function cartLists() {
  const need = toBuy(), keys = new Set(need.map(n => n.key));
  const low = lowStock().filter(i => !keys.has(keyOf(i.name, i.size)));
  return { need, low, added: cartAdded() };
}
/* Items added to the cart by hand. Kept with the purchases (want: true) so every phone sees them; checked off, they become a purchase. */
const cartAdded = () => (Array.isArray(S.buys) ? S.buys : []).filter(b => b.want).sort((a, b) => num(a.ts) - num(b.ts));
const cartCount = () => { const { need, low, added } = cartLists(); return need.length + low.length + added.length; };
/* Search at the top of the cart: hides rows that don't match, without a repaint. */
function cartFilter() {
  const q = (CART.q || '').trim().toLowerCase(), sb = $('#sheet'); if (!sb || !$('#cartq', sb)) return;
  $$('.crow, .mline', sb).forEach(r => { r.hidden = !!q && !r.textContent.toLowerCase().includes(q); });
  $$('.box', sb).forEach(b => { const rows = $$('.crow, .mline', b); if (rows.length) b.hidden = rows.every(r => r.hidden); });
  const none = $('#cartnone'); if (none) none.hidden = !q || $$('.crow:not([hidden]), .mline:not([hidden])', sb).length > 0;
}
function cartAddForm() {
  openSheet(() => sheetHead('Add to Cart') + `<form class="sb" id="cartaddform">
    <div class="box"><h3>Cart Item</h3>
    <div class="f"><label for="caname">Item <b>*</b></label><input id="caname" data-keep required list="cafl" placeholder="Like: 3/4 copper elbow" autocomplete="off"><datalist id="cafl">${FLAT.map(it => `<option value="${esc(it.n)}">`).join('')}</datalist></div>
    <div class="three"><div class="f"><label for="caqty">Quantity</label><input id="caqty" data-keep type="number" inputmode="decimal" min="0" step="any" value="1"></div><div class="f"><label for="caunit">Unit</label><select id="caunit" data-keep>${options(UNITS.map(u => [u, u]), 'ea')}</select></div><div class="f"><label for="casize">Size</label><input id="casize" data-keep placeholder="3/4" autocomplete="off"></div></div>
    <div class="f"><label for="canote">Note</label><input id="canote" data-keep placeholder="What it’s for, or where to get it" autocomplete="off"></div>
    </div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Add to Cart</button></div></form>`, { form: true });
}
const cartId = k => 'cq-' + k.replace(/[^a-z0-9]/gi, '_');
function cartSheet() {
  CART.view = 'need';
  openSheet(() => {
    const { need, low, added } = cartLists(), any = need.length || low.length || added.length;
    const row = (k, name, sub, qty, unit, cost) => `<div class="crow"><label><input type="checkbox" data-change="cartcheck" data-k="${esc(k)}"><span class="grow"><span class="t">${esc(name)}</span><span class="s">${sub}</span></span></label>
      <span class="cq"><input id="${cartId(k)}" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(qty)}" aria-label="How many of ${esc(name)}"><small>${esc(unit || 'ea')}</small></span>
      <details class="cmore"><summary>Cost, length, notes</summary><div class="three"><div class="f"><label for="${cartId(k)}-c">Cost each, $</label><input id="${cartId(k)}-c" data-keep type="number" inputmode="decimal" min="0" step="any" placeholder="${esc(cost || '')}"></div><div class="f"><label for="${cartId(k)}-l">Length, ft each</label><input id="${cartId(k)}-l" data-keep type="number" inputmode="decimal" min="0" step="any"></div><div class="f"><label for="${cartId(k)}-b">Bin or shelf</label><input id="${cartId(k)}-b" data-keep autocomplete="off"></div></div></details></div>`;
    const got = buysRecent();
    const search = `<div class="search" style="margin:0 0 10px">${ICON.search}<input id="cartq" data-keep type="search" placeholder="Search the cart" autocomplete="off" aria-label="Search the cart" value="${esc(CART.q || '')}"></div>`;
    const seg = search + `<div class="authseg viewseg cartseg" role="group" aria-label="Shopping cart view"><button type="button" data-act="cartview" data-v="need" aria-pressed="${CART.view === 'need'}">Cart</button><button type="button" data-act="cartview" data-v="got" aria-pressed="${CART.view === 'got'}">Bought</button><button type="button" data-act="cartview" data-v="stores" aria-pressed="${CART.view === 'stores'}">Stores</button></div>`;
    if (CART.view === 'stores') return sheetHead('Shopping cart') + `<div class="sb">${seg}${storesHTML()}</div>`;
    if (CART.view === 'got') {
      const days = new Map(); got.forEach(g => { if (!days.has(g.on)) days.set(g.on, []); days.get(g.on).push(g); });
      return sheetHead('Shopping cart') + `<div class="sb">${seg}
      <p class="hint">Bought in the last ${BOUGHT_DAYS} days.</p>
      ${[...days.entries()].map(([d, list]) => `<div class="box"><h3>${esc(nearDay(d) || fmtDay(d))} <span class="hint">${list.length}</span></h3>${list.map(g => `<div class="mline"><div class="tx"><div class="t">✓ ${esc(g.name)}${g.size ? ', ' + esc(szTxt(g.size)) : ''}</div><div class="s">${esc(g.qty)} ${esc(g.unit || 'ea')} into ${esc(locName(g.loc))}${g.jobs && g.jobs.length ? ' · for ' + esc(g.jobs.join(', ')) : ''}${g.byName ? ' · ' + esc(firstName(g.byName)) : ''}</div></div><div class="mact"><button class="btn sm" data-act="cartundo" data-id="${esc(g.id)}">Undo</button></div></div>`).join('')}</div>`).join('') || `<div class="empty">Nothing bought in the last ${BOUGHT_DAYS} days.</div>`}
    </div>`;
    }
    return sheetHead('Shopping cart') + `<div class="sb">${seg}
    <div class="acts"><span class="hint grow" style="margin:0">Check items off as you buy them.</span><button class="btn p sm" data-act="cartadd">${ICON.plus}Add Item</button></div>
    ${added.length ? `<div class="box"><h3>Added by hand</h3>
      <div class="clist">${added.map(a => row('add:' + a.id, a.name, esc([szTxt(a.size), a.note, a.byName ? 'added by ' + firstName(a.byName) : ''].filter(Boolean).join(' · ')) + ` <button type="button" class="link" data-act="cartdel" data-id="${esc(a.id)}">Remove</button>`, a.qty, a.unit, priceOf(a.name, a.size))).join('')}</div></div>` : ''}
    ${need.length ? `<div class="box"><h3>Needed for jobs <span class="hint">${need.length}</span></h3>
      <div class="f" hidden><label for="buyloc">Put these in</label><select id="buyloc" data-keep>${locOptions(need[0].loc)}</select></div>
      <div class="clist">${need.map(n => row('job:' + n.key, n.name, `${n.size ? esc(szTxt(n.size)) + ' · ' : ''}${esc(n.jobs.join(', '))} · have ${n.have} of ${n.qty}`, n.short, n.unit, priceOf(n.name, n.size))).join('')}</div></div>` : ''}
    ${low.length ? `<div class="box"><h3>Running low <span class="hint">${low.length}</span></h3>
      <div class="clist">${low.map(i => row('low:' + i.id, i.name, esc([szTxt(i.size), whereOf(i), stockText(i)].filter(Boolean).join(' · ')), restockQty(i), i.unit, i.cost)).join('')}</div></div>` : ''}
    ${!any ? '<div class="empty">Nothing to buy. Stock covers every open job and nothing is running low.</div>' : ''}
    ${any ? `<div class="acts"><button class="btn" data-act="copyshop">Copy List</button><button class="btn p" data-act="ordernew">Send to a Store</button></div>` : ''}
    <div class="empty" id="cartnone" hidden>Nothing in the cart matches that search.</div>
  </div>`;
  }, { live: true, tag: 'cart' });
  cartFilter();
}
/* Supply houses and stores the crew shops at: name, address, phone, website. Kept in the shared settings so every phone sees them. */
const stores = () => (Array.isArray(S.cfg.stores) ? S.cfg.stores : []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
/* Directions open the phone's own maps app with the address filled in: Apple Maps on iPhone, Google Maps elsewhere. */
/* Directions open the phone's own Maps app. On iPhone maps.apple.com now loads Apple's web map inside the app, which asks
   for location, so iPhone uses the maps:// link that hands straight to the Maps app. Other phones and computers get Google Maps. */
const dirHref = a => isIOS() ? 'maps://?daddr=' + encodeURIComponent(a || '') + '&dirflg=d' : 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(a || '');
const dirAttr = a => isIOS() ? `href="${esc(dirHref(a))}"` : `href="${esc(dirHref(a))}" target="_blank" rel="noopener"`;
const webHref = w => { w = String(w || '').trim(); return !w ? '' : /^https?:\/\//i.test(w) ? w : 'https://' + w; };
function storesHTML() {
  const L = stores();
  return `<p class="hint">Supply houses and stores you buy from. Tap to call, get directions or open their website.</p>
    ${isOwner() ? `<div class="acts"><button class="btn p" data-act="newstore">${ICON.plus}New Store</button></div>` : ''}
    <div class="list">${L.map(x => { const tel = telHref(x.phone); return `<div class="box store"><div class="tx"><b>${esc(x.name)}</b>${x.address ? `<div class="hint">${esc(x.address)}</div>` : ''}${x.phone ? `<div class="hint">${esc(fmtPhone(x.phone) || x.phone)}</div>` : ''}${x.email ? `<div class="hint">${esc(x.email)}</div>` : ''}${x.acct ? `<div class="hint">Account ${esc(x.acct)}</div>` : ''}${x.web ? `<div class="hint">${esc(webShort(webHref(x.web)))}</div>` : ''}${x.notes ? `<div class="hint">${esc(x.notes)}</div>` : ''}</div>
      <div class="acts">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a>` : ''}${x.address ? `<a class="btn sm" ${dirAttr(x.address)}>Directions</a>` : ''}${x.web ? `<a class="btn sm" href="${esc(webHref(x.web))}" target="_blank" rel="noopener">Website</a>` : ''}${cartCount() ? `<button class="btn sm" data-act="ordernew" data-id="${esc(x.id)}">Send Order</button>` : ''}${isOwner() ? `<button class="btn sm" data-act="editstore" data-id="${esc(x.id)}">Edit</button>` : ''}</div></div>`; }).join('') || `<div class="empty">No stores yet.${isOwner() ? ' Add Ferguson, Home Depot and the other places you shop.' : ''}</div>`}</div>`;
}
function storeForm(id) {
  if (!isOwner()) return;
  const x = stores().find(s => s.id === id) || { id: '', name: '', address: '', phone: '', web: '', notes: '', email: '', acct: '' };
  openSheet(() => sheetHead(id ? 'Edit Store' : 'New Store') + `<form class="sb" id="storeform" data-id="${esc(x.id)}">
    <div class="box"><h3>Store Details</h3>
    <div class="f"><label for="stname">Name <b>*</b></label><input id="stname" data-keep required value="${esc(x.name)}" placeholder="Like: Ferguson, Sanford" autocomplete="off"></div>
    <div class="f"><label for="staddr">Address</label><input id="staddr" data-keep value="${esc(x.address)}" placeholder="Street, city, state ZIP" autocomplete="off"></div>
    <div class="two"><div class="f"><label for="stphone">Phone</label><input id="stphone" data-keep type="tel" inputmode="tel" value="${esc(x.phone)}" autocomplete="off"></div><div class="f"><label for="stweb">Website</label><input id="stweb" data-keep inputmode="url" autocapitalize="none" value="${esc(x.web)}" placeholder="ferguson.com" autocomplete="off"></div></div>
    </div>
    <div class="box"><h3>Ordering</h3>
    <div class="two"><div class="f"><label for="stemail">Email for orders</label><input id="stemail" data-keep type="email" inputmode="email" autocapitalize="none" value="${esc(x.email || '')}" placeholder="counter@store.com" autocomplete="off"></div><div class="f"><label for="stacct">Account number</label><input id="stacct" data-keep value="${esc(x.acct || '')}" autocomplete="off"></div></div>
    <div class="f"><label for="stnotes">Notes</label><textarea id="stnotes" data-keep rows="2" placeholder="Like: account number, counter hours">${esc(x.notes || '')}</textarea></div>
    </div>
    <div class="acts end">${id ? `<button type="button" class="btn d" data-act="delstore" data-id="${esc(x.id)}">Delete Store</button><span class="grow"></span>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
function paintCartBadge() {
  const b = $('#cartn'); if (!b) return;
  const n = mode === 'loading' ? 0 : cartCount(); b.textContent = n > 99 ? '99+' : n; b.hidden = !n;
  const b2 = $('#cartn2'); if (b2) { b2.textContent = b.textContent; b2.hidden = !n; }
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
  const doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true });   // compress: an invoice is about 0.2 MB instead of 7 MB
  const W = 612, M = 48, R = W - M;
  const k = { doc, W, M, R, y: M,
    font(style, size, color = INK) { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); },
    text(s, x, y, opts) { doc.text(pdfSafe(s), x, y, opts); },
    wrap(s, width) { return doc.splitTextToSize(pdfSafe(s), width); },
    label(s, x, y) { k.font('bold', 9, k.labelColor || GREY); k.text(titleCase(s), x, y); k.font('normal', 10); },
    room(h) { if (k.y + h > (k.lim || 740)) { doc.addPage(); k.y = M; } },
    rule(y, weight = 2, color = NAVY) { doc.setDrawColor(...color); doc.setLineWidth(weight); doc.line(M, y, R, y); } };
  return k;
}
function pdfStamp(doc, cx, cy, st) {
  const G = [27, 122, 74], deg = 12, a = -deg * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  const pt = (x, y) => [cx + x * cos - y * sin, cy + x * sin + y * cos];
  const box = (w, h, lw) => { const c = [pt(-w, -h), pt(w, -h), pt(w, h), pt(-w, h)]; doc.setLineWidth(lw); doc.lines(c.slice(1).map((p, i) => [p[0] - c[i][0], p[1] - c[i][1]]), c[0][0], c[0][1], [1, 1], 'S', true); };
  let gs = false; try { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.88, 'stroke-opacity': 0.88 })); gs = true; } catch (e) { /* draw it solid */ }
  doc.setDrawColor(...G); doc.setTextColor(...G);
  const h = st.how ? 44 : 36; box(92, h, 3); box(86, h - 6, 1);
  const line = (txt, size, dy, bold) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); const w = doc.getTextWidth(txt); const [x, y] = pt(-w / 2, dy); doc.text(txt, x, y, { angle: deg }); };
  line('PAID', 34, st.how ? -2 : 4, true); line(pdfSafe(st.date).toUpperCase(), 11, st.how ? 19 : 25, true); if (st.how) line(pdfSafe(st.how).toUpperCase(), 9.5, 33, false);
  if (gs) doc.restoreGraphicsState();
}
async function invoicePDF(v) {
  const k = await newPdf(), { doc, M, R, W } = k, m = docModel(v), { j, q, c } = m, mid = W / 2 + 6;
  k.lim = 752; k.pad = 4;   // keep a normal invoice on one page
  pdfInvHead(k, m, v);
  k.font('normal', 10);
  if (j.desc) pdfPara(k, q ? 'Scope of work' : 'Work performed', j.desc);
  if (q && (j.tasks || []).length) pdfList(k, 'What’s included', j.tasks.map(x => x.name));
  pdfTable(k, [{ t: 'Description' }, { t: 'Qty', w: 70, r: true }, { t: 'Rate', w: 76, r: true }, { t: 'Amount', w: 86, r: true }], m.rows.length ? m.rows : [['Nothing listed yet', '', '', '']]);

  const sums = [...m.sums, ...m.pays], tx = R - 280;
  const payTerms = !q && !m.paidFull && m.payNote && m.payNote !== 'Thank you for your business.' ? m.payNote : '';
  const defs = [['Notes', v.notes], ['Terms', q ? m.terms : ''], ['Payment Terms', payTerms], ['Receipt', m.paidFull ? `Paid in full on ${m.stamp.date}. Please keep this receipt for your records.` : ''], ['Privacy', m.privacy]].filter(r => r[1]);
  /* On an invoice the notes sit in the empty space left of the totals, so the page stays short. A paid stamp needs that space, so it keeps them below. */
  const sideW = tx - M - 24, side = !q && !m.opts.length && !m.stamp ? defs.map(([a, b]) => { k.font('normal', 8.5); return [a, k.wrap(b, sideW)]; }) : null;
  const sideH = side ? side.reduce((h, [, ls]) => h + 11 + ls.length * 10.5 + 6, 0) + 16 : 0;
  k.room(Math.max(sums.length * 15 + 50, m.stamp ? 132 : 0, sideH)); const sumTop = k.y, sumPage = doc.getNumberOfPages();
  if (side) { let y = sumTop; side.forEach(([a, ls]) => { k.font('bold', 8.5, GREY); k.text(a, M, y); y += 11; k.font('normal', 8.5, INK); ls.forEach(ln => { k.doc.text(ln, M, y); y += 10.5; }); y += 6; }); k.font('bold', 9.5, NAVY); k.text(`Thank you for choosing ${c.company || 'Rowland Plumbing'}.`, M, y + 4); }
  sums.forEach(([a, b]) => { k.font(a === 'Total' ? 'bold' : 'normal', 10); k.text(a, tx, k.y); k.text(b, R, k.y, { align: 'right' }); k.y += 15; });
  if (m.opts.length) {
    k.y += 8; k.room(40 + m.opts.length * 22); k.label('Options', M, k.y); k.y += 8;
    m.opts.forEach(([name, price]) => { k.font('normal', 10.5); k.text(k.wrap(name, R - M - 130)[0], M, k.y + 12.5); k.font('bold', 11, NAVY); k.text(price, R, k.y + 12.5, { align: 'right' }); k.y += 22; k.rule(k.y - 2, 0.5, [222, 227, 235]); });
    k.y += 16;
  } else {
    k.y += 2; doc.setFillColor(...(m.paidFull ? [27, 122, 74] : m.isVoid ? GREY : NAVY)); doc.roundedRect(tx - 10, k.y - 4, R - tx + 10, 30, 5, 5, 'F');
    k.font('bold', 13, [255, 255, 255]); k.text(m.balLabel, tx, k.y + 15.5); k.text(m.balValue, R - 10, k.y + 15.5, { align: 'right' }); k.y += 42;
  }
  if (side) k.y = Math.max(k.y, sumTop + sideH + 4);
  if (m.stamp && doc.getNumberOfPages() === sumPage) k.y = Math.max(k.y, sumTop + 132);
  if (m.ways.length) {
    const pad = 12, gap = 8, cols = 3, tw = (R - M - pad * 2 - gap * (cols - 1)) / cols;
    const tiles = m.tiles.map(w => { k.font('normal', 8.5); const lines = k.wrap(w.v, tw - 16); const link = w.link ? k.wrap(pdfSafe(w.label || w.link.replace(/^https:\/\//, '')), tw - 16) : []; return { w, lines, link, h: 26 + lines.length * 11 + link.length * 11 }; });
    const rowsH = []; for (let i = 0; i < tiles.length; i += cols) rowsH.push(Math.max(...tiles.slice(i, i + cols).map(t => t.h)));
    const cardH = pad + 34 + rowsH.reduce((a, h) => a + h + gap, 0) - gap + pad;
    k.room(cardH); const top = k.y;
    doc.setFillColor(244, 246, 250); doc.setDrawColor(222, 227, 236); doc.setLineWidth(0.8); doc.roundedRect(M, top, R - M, cardH, 8, 8, 'FD');
    k.font('bold', 12, NAVY); k.text('Ways to Pay', M + pad, top + pad + 12);
    k.font('normal', 9, GREY); k.text(`Pay whichever way is easiest for you.${v.num ? ` Please include invoice ${numTxt(v.num)} in the memo or description of your payment.` : ''}`, M + pad, top + pad + 26);
    let y = top + pad + 34;
    tiles.forEach((t, i) => {
      const col = i % cols, row = Math.floor(i / cols), x = M + pad + col * (tw + gap);
      if (col === 0 && row > 0) y += rowsH[row - 1] + gap;
      doc.setFillColor(255, 255, 255); doc.setDrawColor(222, 227, 236); doc.roundedRect(x, y, tw, rowsH[row], 6, 6, 'FD');
      k.font('bold', 10, INK); k.text(t.w.k, x + 8, y + 15);
      k.font('normal', 8.5, GREY); t.lines.forEach((ln, j) => k.text(ln, x + 8, y + 28 + j * 11));
      if (t.link.length) { k.font('normal', 8.5, NAVY); t.link.forEach((ln, j) => k.text(ln, x + 8, y + 28 + (t.lines.length + j) * 11)); doc.link(x, y, tw, rowsH[row], { url: t.w.link }); }   // the whole tile is the tap target
    });
    k.y = top + cardH + 16;
  }
  if (!side) pdfDefs(k, defs);
  if (q) { k.room(30); k.y += 6; k.font('bold', 11, NAVY); k.text(`Thank you for considering ${c.company || 'Rowland Plumbing'}.`, (M + R) / 2, k.y, { align: 'center' });
  } else if (!side) { k.room(30); k.y += 6; k.font('bold', 11, NAVY); k.text(`Thank you for choosing ${c.company || 'Rowland Plumbing'}.`, (M + R) / 2, k.y, { align: 'center' }); }
  if (m.paidFull) pdfReview(k);
  pdfFooter(k, m.foot.join('  |  '));
  if (m.stamp) { doc.setPage(sumPage); pdfStamp(doc, (M + tx - 10) / 2, sumTop + 64, m.stamp); }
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
  const msg = $('#dlmsg'), say = s => { if (msg && msg.isConnected) msg.textContent = s; else if (!msg && !/^Building/.test(s)) toast(s); };
  btn.disabled = true; say('Building the file…');
  try {
    const blob = await build(), name = filename.replace(/[^\w.-]+/g, '-');
    if (DL) await DL.save({ filename: name, data: blob });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    say(/\.pdf$/.test(name) ? 'PDF saved.' : 'File saved.');
    if (btn.isConnected) btn.disabled = false;
    return true;
  }
  catch (e) {
    const code = e && e.code;
    say(code === 'declined' ? 'Download cancelled.' : code === 'host_unavailable' ? 'This app can’t save files here. Open RP Manager in a browser to download, or use Copy instead.' : 'Couldn’t make the PDF here. Use Copy instead.');
  }
  if (btn.isConnected) btn.disabled = false;
}
/* Hand a PDF to the phone's own share menu (Messages, Mail), falling back to a plain download. */
async function sendFile(btn, build, filename, text, title) {
  const msg = $('#dlmsg'), say = s => { if (msg && msg.isConnected) msg.textContent = s; }, name = filename.replace(/[^\w.-]+/g, '-');
  btn.disabled = true;
  try {
    const blob = await build(), file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      /* iPhone Mail takes its subject from the page title, so the page title is the subject while the share menu is open. */
      const was = document.title; if (title) document.title = title;
      try { await navigator.share({ files: [file], title: title || name, text }); } finally { document.title = was; }
      say('Handed to your share menu.');
    }
    else { btn.disabled = false; return download(btn, async () => blob, name); }
  } catch (e) {
    if (e && e.name === 'AbortError') say('Cancelled.');
    else if (e && e.name === 'NotAllowedError') toast('The PDF is ready. Tap Send again.');
    else if (msg && msg.isConnected) say('Couldn’t open the share menu here. Use Download PDF instead.');
    else toast('Couldn’t open the share menu. Try again.');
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
const realCust = id => idx().cust.get(id);
/* Customer number: a short readable number (C-1001) on each customer, oldest first. Shown on the record and in exports,
   so two customers with the same name are never mixed up. The hidden id still links jobs and invoices. */
const custNoOf = id => ((id && realCust(id)) || {}).no || '';
const jobCustNo = j => custNoOf(j && j.customerId);
function custNoSweep() {
  if (!isStaff() || readOnly || mode === 'loading' || (mode === 'cloud' && !cloudFresh)) return;
  const need = S.customers.filter(c => !c.no); if (!need.length) return;
  let n = Math.max(1000, ...S.customers.map(c => +(/^C-(\d+)$/.exec(c.no || '') || [])[1] || 0));
  need.sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach(c => { c.no = 'C-' + (++n); put('customers', c); });
}
/* QuickBooks matches customers by name: when two customers share a name, add the number so they stay separate. */
function qbCustName(name, no) {
  const k = nameKey(name), dup = k && S.customers.filter(c => nameKey(c.name) === k).length > 1;
  return qbName(dup && no ? `${name} (${no})` : name);
}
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
  const k = nameKey(c.name), x = idx();
  if (!x.jobsOf) { const by = x.jobsOf = new Map(); S.jobs.forEach(j => { const key = linked(j) ? 'id:' + j.customerId : 'n:' + nameKey(j.customer), a = by.get(key); if (a) a.push(j); else by.set(key, [j]); }); }
  return [...(c.virtual ? [] : x.jobsOf.get('id:' + c.id) || []), ...(x.jobsOf.get('n:' + k) || [])].sort((a, b) => byStart(b, a));
}
function custStats(c) {
  const jobs = custJobs(c), invs = jobs.flatMap(j => invoicesOf(j.id)).filter(v => !isQuote(v) && v.status !== 'void');
  return { jobs, billed: sumTotals(invs), unpaid: sumDue(invs.filter(v => v.status === 'unpaid')) };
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
  if (!c) { c = { id: uid(), ts: Date.now(), name: j.customer, phone: j.phone || '', email: j.email || '', address: j.address || '', notes: '' }; put('customers', c); }
  else if ((!c.phone && j.phone) || (!c.address && j.address)) { c.phone = c.phone || j.phone; c.address = c.address || j.address; put('customers', c); }
  j.customerId = c.id;
}
let custQuery = '';
function custList() {
  const q = custQuery.trim().toLowerCase();
  const list = allCustomers().filter(c => !q || [c.name, c.phone, c.email, c.address, ...custJobs(c).map(j => j.address)].join(' ').toLowerCase().includes(q));
  return pageList('cust', list, custRow, q)
    || `<div class="empty">${q ? 'No customers match that search.' : 'No customers yet. They’re added as you create jobs, or tap New Customer.'}</div>`;
}
function custRow(c) {
  const s = custStats(c), ph = fmtPhone(c.phone) || c.phone;
  return `<button class="row crow" data-act="cust" data-id="${esc(c.id)}"><span class="grow"><span class="t">${esc(c.name)}${planOf(c) ? ' <span class="pill scheduled">Member</span>' : ''}</span>${ph ? `<span class="s">${esc(ph)}</span>` : ''}${c.address ? `<span class="s">${esc(c.address)}</span>` : ''}${!ph && !c.address ? '<span class="s">No contact details yet</span>' : ''}</span>
    <span class="rt num"><b>${plural(s.jobs.length, 'job')}</b><span class="s${s.unpaid ? ' lowdot' : ''}">Owed: ${usd(s.unpaid)}</span></span></button>`;
}
function customersSheet() {
  custQuery = '';
  openSheet(() => sheetHead('Customers') + `<div class="sb">
    <div class="acts"><span class="hint grow">${plural(allCustomers().length, 'customer')}. Everyone you’ve done a job for is here.</span><button class="btn" data-act="importcust">Import</button><button class="btn p" data-act="newcust">${ICON.plus}New customer</button></div>
    <div class="search" style="margin:0">${ICON.search}<input id="custq" data-keep type="search" placeholder="Search names, phones, addresses" autocomplete="off" aria-label="Search customers"></div>
    <div class="list" id="custlist">${custList()}</div></div>`, { live: true });
}
/* A customer's record, in three cards: the profile (who they are and how to reach them), what's open right now (jobs not finished,
   money owed and estimates waiting), and the history (finished jobs and paid invoices). Equipment on file has its own card. */
function custSheet(id) {
  const c = custById(id); if (!c) return gone('Customer');
  const s = custStats(c), tel = telHref(c.phone), home = nameKey(c.address);
  const isOpenJob = j => !['done', 'cancelled'].includes(j.status);
  const jobRow = j => {
    const all = invoicesOf(j.id), v = all.find(x => !isQuote(x) && x.status !== 'void') || all.find(x => x.status !== 'void'), used = (j.mats || []).filter(m => m.used).map(m => m.name + (m.size ? ' ' + m.size : ''));
    const away = j.address && nameKey(j.address) !== home ? j.address : '';
    return `<button class="row" data-act="job" data-id="${esc(j.id)}"><span class="grow"><span class="t">${esc(j.title)} <span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span></span>
      <span class="s">${esc(j.start ? fmtDay(j.start) : 'No date')}${(j.crew || []).length ? ' · ' + esc(j.crew.join(', ')) : ''}</span>
      ${away ? `<span class="s">At ${esc(away)}</span>` : ''}
      ${used.length ? `<span class="s">Installed: ${esc(used.slice(0, 4).join(', '))}${used.length > 4 ? ` and ${used.length - 4} more` : ''}</span>` : ''}</span>
      ${v ? `<span class="rt num"><b>${usd0(invTotals(v).total)}</b><span class="s">${invWord(v)}</span></span>` : ''}</button>`;
  };
  const invLine = v => {
    const j = jobById(v.jobId), st = invState(v), tt = invTotals(v), owed = !isQuote(v) && st !== 'paid' && tt.balance > 0.005, part = owed && tt.paid > 0.005, late = owed && isOverdue(v);
    const word = isQuote(v) ? (v.approved === true ? 'Approved' : v.qSent ? 'Estimate sent' : 'Estimate, not sent') : late ? 'Past due' : part ? 'Partly paid' : invWord(v) || INV_STATUS[st];
    const when = st === 'paid' && v.paidOn ? 'Paid ' + fmtDay(v.paidOn) : v.due && owed ? 'Due ' + fmtDay(v.due) : v.date ? fmtDay(v.date) : '';
    return `<button class="row" data-act="inv" data-id="${esc(v.id)}"><span class="grow"><span class="ist ${isQuote(v) ? 'est' : st === 'paid' ? 'ok' : 'due'}">${esc(v.num ? numTxt(v.num) : isQuote(v) ? 'Estimate' : 'Invoice')} • ${esc(word)}</span>
      <span class="t">${esc(j ? j.title : 'Job removed')}</span>${when ? `<span class="s">${esc(when)}</span>` : ''}</span>
      <span class="amt num">${usd(owed ? tt.balance : tt.total)}${part ? `<small class="of">left of ${usd(tt.total)}</small>` : ''}</span></button>`;
  };
  const invs = s.jobs.flatMap(j => invoicesOf(j.id)).filter(v => v.status !== 'void');
  const owedInv = invs.filter(v => !isQuote(v) && v.status !== 'paid' && invTotals(v).balance > 0.005).sort((a, b) => (a.due || a.date || '').localeCompare(b.due || b.date || ''));
  const waitEst = invs.filter(v => isQuote(v) && v.approved !== false && isOpenJob(jobById(v.jobId) || {}));
  const paidInv = invs.filter(v => !isQuote(v) && v.status === 'paid').sort((a, b) => (b.paidOn || b.date || '').localeCompare(a.paidOn || a.date || ''));
  const openJobs = s.jobs.filter(isOpenJob).sort((a, b) => (a.status === 'request' ? 0 : 1) - (b.status === 'request' ? 0 : 1) || (a.start || '9').localeCompare(b.start || '9'));
  const pastJobs = s.jobs.filter(j => !isOpenJob(j)).sort((a, b) => (b.doneOn || b.start || '').localeCompare(a.doneOn || a.start || ''));
  const owedAmt = sumDue(owedInv);
  const addrs = [...new Set([c.address, ...s.jobs.map(j => j.address)].filter(Boolean).map(a => a.trim()))];
  const equip = addrs.flatMap(a => equipAt(c.name, a)).filter((e, k, l) => l.indexOf(e) === k);
  const sect = (label, rows) => rows.length ? `<div class="lab cpart">${label}</div><div class="list">${rows.join('')}</div>` : '';
  const row = (k, v) => `<div class="jdrow"><span class="lab">${k}</span><span>${v}</span></div>`;
  return sheetHead('<span data-no-tc>' + esc(c.name) + '</span>') + `<div class="sb">
    <div class="box ctile cprof"><h3>Customer Profile <button class="link" data-act="editcust" data-id="${esc(c.id)}">Edit</button></h3>
      <div class="jdtop"><b class="jdsvc" data-no-tc>${esc(c.name)}</b><span class="pill ${owedAmt ? 'unpaid' : 'paid'}">${owedAmt ? 'Owes ' + usd0(owedAmt) : s.billed ? 'All Paid' : 'New Customer'}</span></div>
      ${c.no ? `<span class="hint">Customer No. <b>${esc(c.no)}</b></span>` : ''}
      ${c.phone ? row('Phone', esc(fmtPhone(c.phone) || c.phone)) : ''}${c.email ? row('Email', esc(c.email)) : ''}${!c.phone && !c.email ? row('Phone and email', '<span class="hint">None yet</span>') : ''}
      ${row('Address', c.address ? esc(c.address) : '<span class="hint">No address on file</span>')}
      ${c.notes ? row('Notes', esc(c.notes)) : ''}
      ${tel || c.email || c.address ? `<div class="acts grid4">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a><a class="btn sm" href="sms:${esc(tel)}">Text</a>` : ''}${c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">Email</a>` : ''}${c.address ? `<a class="btn sm" ${dirAttr(c.address)}>Directions</a>` : ''}</div>` : ''}
      <div class="sum" style="margin:0"><div><b>${s.jobs.length}</b><span>${s.jobs.length === 1 ? 'Job' : 'Jobs'}</span></div><div><b>${usd0(s.billed)}</b><span>Billed</span></div><div><b${owedAmt ? ' class="lowdot"' : ''}>${usd0(owedAmt)}</b><span>Owed</span></div></div>
      <div class="acts">${isIOS() && (useShortcut() || SB.client) ? `<a class="btn" href="${esc(useShortcut() ? scUrl(c) : vcUrl(c))}"${useShortcut() ? '' : ' target="_blank" rel="noopener"'}>Save to iPhone Contacts</a>` : `<button class="btn" data-act="savecontact" data-id="${esc(c.id)}">Save to iPhone Contacts</button>`}${isIOS() ? '<button type="button" class="btn ibtn" data-no-tc data-act="schelp" aria-label="How saving works">i</button>' : ''}</div>
      ${isIOS() ? `<div class="pickhelp hint" id="schelp" hidden><b>Save this customer to your iPhone Contacts.</b> Without the shortcut, the card opens in Safari. Scroll down and tap Create New Contact.<br><b>One tap instead:</b> set up the free <b>${SC_NAME}</b> shortcut once, then tick the box. Name, phone and email save straight to Contacts.
        <ol class="scsteps"><li>Open the <b>Shortcuts</b> app, tap <b>+</b>, and name it <b>${SC_NAME}</b>.</li><li>Add the action <b>Get Dictionary from Input</b>.</li><li>Add the action <b>Add New Contact</b> and turn off <b>Show Compose Sheet</b>.</li><li>Fill First Name, Last Name, Phone Number and Email from <b>Dictionary</b> with the keys <b>first</b>, <b>last</b>, <b>phone</b> and <b>email</b>.</li><li>Tap Done.</li></ol>
        <label class="pon scok"><input type="checkbox" data-change="scuse"${useShortcut() ? ' checked' : ''}> <span>I added the ${SC_NAME} shortcut on this phone</span></label></div>` : ''}
    </div>
    <div class="box copen"><h3>Open Jobs and Owed <span class="hint">${owedAmt ? 'Owes ' + usd0(owedAmt) : 'Nothing owed'}</span></h3>
      ${sect('Jobs in progress or coming up', openJobs.map(jobRow))}
      ${sect('Invoices owed', owedInv.map(invLine))}
      ${sect('Estimates waiting', waitEst.map(invLine))}
      ${!openJobs.length && !owedInv.length && !waitEst.length ? '<p class="hint">Nothing open right now.</p>' : ''}
      <button class="btn cu wide" data-act="newjob" data-cust="${esc(c.id)}">${ICON.plus}New Job for This Customer</button>
    </div>
    <div class="box cpast"><h3>Past Jobs and Payments <span class="hint">${paidInv.length ? usd0(sumTotals(paidInv)) + ' paid' : ''}</span></h3>
      ${sect('Finished jobs', pastJobs.map(jobRow))}
      ${sect('Paid invoices', paidInv.map(invLine))}
      ${!pastJobs.length && !paidInv.length ? '<p class="hint">No finished jobs or payments yet.</p>' : ''}
    </div>
    ${planBox(c)}
    ${equip.length ? `<div class="box"><h3>Equipment on File <span class="hint">${plural(equip.length, 'item')}</span></h3><div class="list">${equip.map(equipLine).join('')}</div></div>` : ''}
    ${isStaff() ? `<div class="acts end"><button class="btn d" data-act="delcust" data-id="${esc(c.id)}">Delete Customer</button></div>` : ''}
    <button class="btn p big wide" data-act="saveclose">Save and Close</button>
  </div>`;
}
const openCust = id => openSheet(() => custSheet(id), { live: true, tag: 'cust' });

/* ================= Maintenance plan and referral thank-you =================
   A customer on the plan gets a visit once or twice a year. Nothing is collected up front: the visit is a normal job,
   invoiced after the work, and the member rate goes on that invoice by itself.
   A customer who sends us a new customer earns one maintenance visit at the thank-you rate, once the new customer has
   paid an invoice. Thank-yous are worked out from the records each time, so one can never be counted twice. */
const PLAN_SVC = 'svc-std-plumbing-maintenance-visit';
const isYm = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '');
const ymName = m => isYm(m) ? bkMonthName(m) : '';
const ymAdd = (ym, n) => { const [y, m] = String(ym).split('-').map(Number); return ymd(new Date(y, m - 1 + n, 1)).slice(0, 7); };
const ymNow = () => today().slice(0, 7);
const pctOf = (v, def) => { const n = Number(v); return v === '' || v == null || !(n >= 0) ? def : Math.min(100, Math.round(n * 100) / 100); };
const planPct = () => pctOf(S.cfg.planPct, 10), refPct = () => pctOf(S.cfg.refPct, 50);
const planSvc = () => S.flat.find(f => f.id === S.cfg.planSvc) || S.flat.find(f => f.id === PLAN_SVC) || S.flat.find(f => /maintenance/i.test(f.name)) || null;
const planOf = c => c && !c.virtual && c.plan && c.plan.on && isYm(c.plan.next) ? c.plan : null;
const planEvery = p => num(p.every) === 6 ? 6 : 12;
const planEveryTxt = p => planEvery(p) === 6 ? 'Twice a year' : 'Once a year';
const planRate = p => pctOf(p.pct, planPct());
const planMembers = () => S.customers.filter(planOf);
/* This cycle's visit: a job tagged for the month the plan is waiting on, and not counted yet. */
const planVisit = c => { const p = planOf(c); return (p && custJobs(c).find(j => j.plan === p.next && j.status !== 'cancelled' && j.id !== p.lastJob)) || null; };
const planDue = c => { const p = planOf(c); return !!p && !planVisit(c) && p.next <= ymNow(); };
/* A visit on the job list that still needs a date: Schedule Visit asks for one. */
const noDate = v => !!v && !v.start && v.status !== 'progress' && v.status !== 'done';
const visitTxt = v => v.status === 'done' ? 'Visit completed' : v.start ? 'Scheduled ' + fmtDay(v.start) : 'On the job list, no date yet';

/* Everyone a customer sent our way, and where each thank-you stands: waiting (the new customer hasn't paid an invoice yet),
   ready, or used (it's on one of the referring customer's invoices or estimates). */
function refMap() {
  const x = idx();
  if (!x.refs) { x.refs = new Map(); S.customers.forEach(c => { if (!c.refBy || c.refBy === c.id) return; const a = x.refs.get(c.refBy); if (a) a.push(c); else x.refs.set(c.refBy, [c]); }); }
  return x.refs;
}
const custPaid = c => custJobs(c).some(j => invoicesOf(j.id).some(v => !isQuote(v) && v.status === 'paid'));
function refsOf(c, skipDoc) {
  if (!c || c.virtual) return [];
  const sent = refMap().get(c.id) || []; if (!sent.length) return [];
  const used = new Map();
  custJobs(c).forEach(j => invoicesOf(j.id).forEach(v => { if (v.discWhy === 'ref' && v.refFrom && v.status !== 'void' && v.id !== skipDoc) used.set(v.refFrom, v); }));
  return sent.map(x => ({ c: x, inv: used.get(x.id), state: used.has(x.id) ? 'used' : custPaid(x) ? 'ready' : 'waiting' }));
}
const refReady = (c, skipDoc) => refsOf(c, skipDoc).filter(r => r.state === 'ready');
/* What a plan visit's invoice starts with: a waiting thank-you when it is worth more, otherwise the member rate. */
function planDeal(j, skipDoc) {
  const c = j && j.plan && j.customerId && realCust(j.customerId), p = planOf(c); if (!p) return null;
  const r = refReady(c, skipDoc)[0], pct = planRate(p);
  if (r && refPct() > pct) return { discount: refPct(), discType: 'pct', discWhy: 'ref', refFrom: r.c.id };
  return pct > 0 ? { discount: pct, discType: 'pct', discWhy: 'plan' } : null;
}
const discLabel = v => v.discWhy === 'plan' ? 'Maintenance Program Discount' : v.discWhy === 'ref' ? 'Referral Thank-You' : 'Discount';
function setDeal(v, d) { delete v.discWhy; delete v.refFrom; if (d) Object.assign(v, d); return v; }

function planMsg(c) {
  const p = planOf(c), first = firstWord(c.name), who = firstWord(S.cfg.owner), mon = p && p.next > ymNow() ? new Date(p.next + '-15T12:00:00').toLocaleDateString('en-US', { month: 'long' }) : '';
  return `Hi${first ? ' ' + first : ''}, this is ${who ? who + ' with ' : ''}${S.cfg.company}. ${mon ? `Your plumbing maintenance visit is coming up in ${mon}.` : 'It’s time for your plumbing maintenance visit.'} What day works best for you? Reply here or call ${S.cfg.phone}.`;
}
function refMsg(c, x) {
  const first = firstWord(c.name), who = firstWord(S.cfg.owner), sent = firstWord(x.name);
  return `Hi${first ? ' ' + first : ''}, this is ${who ? who + ' with ' : ''}${S.cfg.company}. Thank you for sending ${sent || 'a new customer'} our way! As a thank-you, ${planOf(c) ? `your next maintenance visit is ${refPct()}% off.` : `you get ${refPct()}% off your first visit when you join our Maintenance Program. Want me to sign you up?`}`;
}
/* On a job: says it's a plan visit, and what will come off the invoice. */
function planJobLine(j) {
  if (!isYm(j.plan)) return '';
  const d = isStaff() && !invoicesOf(j.id).some(v => v.status !== 'void') ? planDeal(j) : null;
  return `<p class="hint"><span class="pill scheduled">Program Visit</span> Maintenance Program visit for ${esc(ymName(j.plan))}.${d ? ` ${d.discWhy === 'ref' ? 'A referral thank-you' : 'The member rate'}, ${esc(d.discount)}% off, goes on the invoice by itself.` : ''}</p>`;
}
/* On the customer's record: the plan, and the referrals in both directions. Office only. */
function planBox(c) {
  if (!isStaff() || c.virtual) return '';
  const e = esc(c.id), p = planOf(c), refs = refsOf(c), by = c.refBy && c.refBy !== c.id && realCust(c.refBy), ready = refs.filter(r => r.state === 'ready').length;
  let h;
  if (!p) h = `<div class="box"><h3>Maintenance Program</h3><p class="hint">Not enrolled. Members get a scheduled visit once or twice a year at the member rate, invoiced after each visit.</p>
      <div class="acts"><button class="btn" data-act="planedit" data-id="${e}">Enroll in Maintenance Program</button></div></div>`;
  else {
    const v = planVisit(c), tel = telHref(c.phone), rate = planRate(p);
    const rows = [['How often', planEveryTxt(p)], ['Member rate', rate ? `${esc(rate)}% off each visit` : 'No discount set'],
      ['Next visit', esc(ymName(p.next)) + (v ? `<div class="hint">${esc(visitTxt(v))}</div>` : planDue(c) ? ' <span class="pill unpaid">Due</span>' : '')],
      ['Last visit', p.last ? esc(fmtDay(p.last)) : ''], ['Member since', p.since ? esc(fmtDay(p.since)) : '']].filter(r => r[1]);
    h = `<div class="box"><h3>Maintenance Program <span class="pill scheduled">Member</span></h3><dl class="rec">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
      <div class="acts">${v && !noDate(v) ? '' : `<button class="btn p" data-act="planvisit" data-id="${e}">Schedule Visit</button>${tel ? `<button class="btn" data-act="plantext" data-id="${e}">Text Customer</button>` : ''}`}${v ? `<button class="btn${noDate(v) ? '' : ' p'}" data-act="job" data-id="${esc(v.id)}">Open Visit</button>` : ''}<button class="btn" data-act="planedit" data-id="${e}">Edit Enrollment</button></div></div>`;
  }
  if (by || refs.length) {
    const word = { ready: 'Ready', used: 'Used', waiting: 'Waiting' }, cls = { ready: 'paid', used: 'used', waiting: '' };
    const line = r => `<button class="row" data-act="cust" data-id="${esc(r.c.id)}"><span class="grow"><span class="t">${esc(r.c.name)}</span><span class="s">${r.state === 'used' ? 'Thank-you used' + (r.inv && r.inv.num ? ' on ' + esc(numTxt(r.inv.num)) : '') : r.state === 'ready' ? 'Paid their first invoice' : 'No paid invoice yet'}</span></span><span class="pill ${cls[r.state]}">${word[r.state]}</span></button>`;
    h += `<div class="box"><h3>Referrals</h3>${by ? `<div>Referred by <button class="link" style="padding:0;font-weight:700" data-act="cust" data-id="${esc(by.id)}">${esc(by.name)} ›</button></div>` : ''}
      ${refs.length ? `<p class="hint">${ready ? `${ready === 1 ? 'One thank-you is' : ready + ' thank-yous are'} ready: ${esc(refPct())}% off a maintenance visit. ${p ? 'It goes on the next program visit’s invoice by itself.' : 'It is waiting for them when they join the Maintenance Program.'}` : refs.some(r => r.state === 'waiting') ? 'Customers they sent our way. A thank-you is earned once the new customer pays an invoice.' : 'Customers they sent our way.'}</p><div class="list">${refs.map(line).join('')}</div>` : ''}</div>`;
  }
  return h;
}
function planForm(id) {
  const c = realCust(id); if (!c || !isStaff()) return;
  const p = planOf(c), now = ymNow(), lastDone = custJobs(c).filter(j => j.status === 'done' && j.doneOn).map(j => j.doneOn).sort().pop();
  const next = p ? p.next : lastDone && lastDone >= addDays(-60) ? ymAdd(lastDone.slice(0, 7), 12) : ymAdd(now, 1);
  const months = Array.from({ length: 25 }, (_, i) => ymAdd(now, i)); if (!months.includes(next)) months[next < now ? 'unshift' : 'push'](next);
  openSheet(() => sheetHead('Maintenance Program') + `<form class="sb" id="planform" data-id="${esc(c.id)}">
    <p class="hint"><b data-no-tc>${esc(c.name)}</b> gets a scheduled maintenance visit, and the member rate comes off that visit’s invoice. Nothing is collected up front. Each visit is invoiced after the work, like any other job.</p>
    <div class="two stack"><div class="f"><label for="pevery">How often</label><select id="pevery">${options([['12', 'Once a year'], ['6', 'Twice a year']], p ? planEvery(p) : 12)}</select></div>
      <div class="f"><label for="pnext">Next visit</label><select id="pnext">${options(months.map(m => [m, bkMonthName(m)]), next)}</select></div></div>
    <div class="f"><label for="ppct">Member rate, % off each visit</label><input id="ppct" type="number" inputmode="decimal" min="0" max="100" step="any" value="${esc(p ? planRate(p) : planPct())}"><span class="hint">About three weeks before the visit month, a task reminds the office to schedule it.</span></div>
    <div class="acts end">${p ? `<button type="button" class="btn d" data-act="planend" data-id="${esc(c.id)}" style="margin-right:auto">End Enrollment</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${p ? 'Save' : 'Enroll'}</button></div>
  </form>`, { form: true });
}
/* Everyone on the plan, the soonest visit first, and the thank-yous waiting to be used. */
function planSheet() {
  openSheet(() => {
    const now = ymNow(), list = planMembers().map(c => ({ c, p: c.plan, v: planVisit(c) })).sort((a, b) => a.p.next.localeCompare(b.p.next) || a.c.name.localeCompare(b.c.name));
    const due = list.filter(x => !x.v && x.p.next <= now).length;
    const row = ({ c, p, v }) => `<button class="row" data-act="cust" data-id="${esc(c.id)}"><span class="grow"><span class="t">${esc(c.name)}</span><span class="s">${planEveryTxt(p)}${planRate(p) ? ' · ' + esc(planRate(p)) + '% off' : ''}</span></span>
      <span class="rt"><b>${esc(ymName(p.next))}</b><span class="s${!v && p.next <= now ? ' lowdot' : ''}">${v ? esc(visitTxt(v)) : p.next <= now ? 'Due, not scheduled' : 'Not scheduled yet'}</span></span></button>`;
    const thanks = [...refMap().keys()].map(id => realCust(id)).filter(Boolean).map(c => ({ c, n: refReady(c).length })).filter(x => x.n).sort((a, b) => a.c.name.localeCompare(b.c.name));
    return sheetHead('Maintenance Program') + `<div class="sb">
      <p class="hint">${list.length ? `${plural(list.length, 'member')}${due ? `, ${due} due for a visit` : ''}. The soonest visit is first.` : 'No one is enrolled yet.'} To enroll someone, open the customer and tap Enroll in Maintenance Program.</p>
      ${list.length ? `<div class="list">${list.map(row).join('')}</div>` : ''}
      ${thanks.length ? `<div class="box"><h3>Referral thank-yous ready</h3><div class="list">${thanks.map(({ c, n }) => `<button class="row" data-act="cust" data-id="${esc(c.id)}"><span class="grow"><span class="t">${esc(c.name)}</span><span class="s">${n === 1 ? 'One thank-you' : n + ' thank-yous'}, ${esc(refPct())}% off a maintenance visit</span></span>${planOf(c) ? '' : '<span class="pill">Not a member</span>'}</button>`).join('')}</div></div>` : ''}
      <button class="btn p big wide" data-act="saveclose">Save and Close</button>
    </div>`;
  }, { live: true, tag: 'plans' });
}
function setPlan() {
  const svc = planSvc();
  openSheet(() => sheetHead('Maintenance Program and Referrals') + `<form class="sb" id="plancfgform">
    <div class="box"><h3>Maintenance Program</h3>
      <div class="f"><label for="cps">Service used for a program visit</label><select id="cps">${svc ? '' : '<option value="">Choose…</option>'}${options(svcOptions(), svc ? svc.id : '')}</select><span class="hint">Schedule Visit starts a job with this service’s checklist and price. Change either one under Directory, Services.</span></div>
      <div class="f"><label for="cpp">Member rate for new members, % off each visit</label><input id="cpp" type="number" inputmode="decimal" min="0" max="100" step="any" value="${esc(planPct())}"><span class="hint">Each member keeps the rate they joined with. To change one member’s rate, open the customer and tap Edit Enrollment.</span></div>
      <p class="hint">${plural(planMembers().length, 'member')} now. To enroll someone, open the customer and tap Enroll in Maintenance Program.</p></div>
    <div class="box"><h3>Referral thank-you</h3>
      <div class="f"><label for="crp">Thank-you, % off one maintenance visit</label><input id="crp" type="number" inputmode="decimal" min="0" max="100" step="any" value="${esc(refPct())}"><span class="hint">Set who referred a customer on that customer’s record. Once the new customer pays an invoice, the one who sent them gets this much off one maintenance visit. It is a discount only, never cash.</span></div></div>
    <p class="hint">Visits are billed after the work. Charging a fee up front, or promising free repairs, can fall under Florida’s service warranty rules, so check with your accountant or insurance agent before changing how the program is paid for.</p>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
/* Website requests save the person to Customers by themselves, once. They are linked to the customer with the same name, with any
   missing phone, email or address filled in, or added as a new customer. A new one's id comes from the request's, so two phones
   doing this at the same moment write the same record. A request with no name, or one that was cancelled, waits for Save to Customers. */
function reqCustomers() {
  let changed = false;
  S.jobs.forEach(j => {
    if (j.source !== 'web' || j.custAuto || j.status === 'cancelled' || (j.customerId && realCust(j.customerId))) return;
    const k = nameKey(j.customer); if (!k || k === 'website visitor') return;
    let c = S.customers.find(x => nameKey(x.name) === k);
    if (!c) { c = { id: 'c' + j.id, ts: Date.now(), name: j.customer, phone: j.phone || '', email: j.email || '', address: j.address || '', notes: '', from: 'web' }; put('customers', c); }
    else if ((!c.phone && j.phone) || (!c.email && j.email) || (!c.address && j.address)) { c.phone = c.phone || j.phone || ''; c.email = c.email || j.email || ''; c.address = c.address || j.address || ''; put('customers', c); }
    j.customerId = c.id; j.custAuto = 1; put('jobs', j); changed = true;
  });
  return changed;
}
/* The office's reminders: a month before a member's visit month the visit goes on the job list and a task asks for a date,
   checked off once the visit has one; a finished visit moves the plan on to the next one; and a task to thank whoever sent a new paying customer. */
let PLAN_T = null;
function planQueue() { if (!isStaff() || readOnly) return; clearTimeout(PLAN_T); PLAN_T = setTimeout(planTasks, 900); }
function planTasks() {
  if (!isStaff() || readOnly || mode === 'loading' || (mode === 'cloud' && !cloudFresh)) return;
  const t0 = today(), open = new Map(); let changed = reqCustomers();
  todos().forEach(t => { if (t.done || !t.custId || !/^plan-/.test(t.id)) return; const a = open.get(t.custId); if (a) a.push(t); else open.set(t.custId, [t]); });
  const base = () => ({ ts: Date.now(), by: 'owner', byName: 'RP Manager', ...backupWho(), done: false, kind: 'task', remind: '', place: '', cart: false });
  const gone = t => { drop('todos', t.id); changed = true; };
  open.forEach((list, id) => { if (!realCust(id)) list.forEach(gone); });   // the customer was deleted
  S.customers.slice().forEach(c => {
    const mine = open.get(c.id) || [], p = planOf(c);
    if (!p) { mine.forEach(gone); return; }
    let moved = false;
    for (let n = 0; n < 6; n++) {
      const dj = custJobs(c).find(j => j.plan === p.next && j.status === 'done' && j.id !== p.lastJob); if (!dj) break;
      p.last = dj.doneOn || t0; p.lastJob = dj.id; p.next = ymAdd(p.last.slice(0, 7), planEvery(p)); moved = true;
    }
    if (moved) { put('customers', c); changed = true; }
    const id = `plan-${c.id}-${p.next}`, had = todos().find(t => t.id === id), soon = t0 >= ymAdd(p.next, -1) + '-01';
    let v = planVisit(c);
    /* A month before the visit month the visit goes on the job list by itself, as a New Request with the visit service's
       tasks and materials, ready for a date. It is made once per visit, with the same id on every phone. If someone
       deletes or cancels it, the reminder opens again and Schedule Visit makes a new one. */
    if (!v && soon && p.made !== p.next) {
      const jid = `pv-${c.id}-${p.next}`, svc = planSvc();
      if (!jobById(jid)) {
        const j = { id: jid, ts: Date.now(), title: svc ? svc.name : 'Maintenance Visit', customer: c.name, customerId: c.id, phone: c.phone || '', address: c.address || '',
          desc: `Maintenance Program visit for ${ymName(p.next)}.`, status: 'request', urgent: false, start: '', end: '', crew: [], tasks: [], mats: [], plan: p.next, auto: 'plan' };
        if (svc) applyTemplate(j, svc.id);
        put('jobs', j); v = j;
      }
      p.made = p.next; put('customers', c); changed = true;
    }
    /* The task checks itself off once the visit has a date. If the date comes off, or the visit is cancelled or deleted, it opens again.
       A task someone checked off by hand stays done. */
    const dated = !!v && (!!v.start || v.status === 'progress' || v.status === 'done');
    mine.forEach(t => { if (t.id !== id) gone(t); else if (dated) { Object.assign(t, { done: true, doneOn: t0, doneBy: meId(), doneByName: me().name, auto: true }); put('todos', t); changed = true; } });
    if (!dated && had && had.done && had.auto) { ['doneOn', 'doneBy', 'doneByName', 'auto'].forEach(k => delete had[k]); had.done = false; put('todos', had); changed = true; }
    if (!dated && !had && soon && (changed = true))
      put('todos', { ...base(), id, custId: c.id, title: `Schedule ${c.name}’s maintenance visit`, due: [addDaysFrom(p.next + '-01', -7), t0].sort().pop(),
        note: `${c.name} is in the Maintenance Program, ${planEveryTxt(p).toLowerCase()}, and is due for a visit in ${ymName(p.next)}. ${v ? 'The visit is already on the job list as a New Request with the maintenance checklist. ' : ''}Tap Text Customer to ask what day works, then Schedule Visit to pick the date. This checks itself off once the visit has a date.` });
  });
  S.customers.slice().forEach(x => {
    if (!x.refBy || x.refOn || x.refBy === x.id) return;
    const r = realCust(x.refBy); if (!r || !custPaid(x)) return;
    x.refOn = t0; put('customers', x); changed = true;
    const id = 'ref-' + x.id; if (todos().some(t => t.id === id)) return;
    put('todos', { ...base(), id, custId: r.id, refId: x.id, title: `Thank ${r.name} for the referral`, due: t0,
      note: `${x.name} paid their first invoice, so ${r.name} earned a thank-you: ${refPct()}% off one maintenance visit. ${planOf(r) ? 'It goes on their next program visit’s invoice by itself.' : 'They are not in the Maintenance Program yet, so it waits for them until they join.'} Tap Text Thank-You to let them know, then mark this done.` });
  });
  if (changed) { render(); refreshSheet(); }
}

/* ================= Search: one box for the whole app =================
   Type a name, phone, street, invoice number or part. Every matching customer, job, invoice, service and stock item
   shows in one list, and a tap opens it. Crew see jobs and inventory only, the same as their tabs. */
let FINDQ = '', FIND_ALL = {};
const FIND_MAX = 5;
function findHit(words, fields, phones) {
  const hay = fields.filter(Boolean).join(' ').toLowerCase(), ph = (phones || []).map(phoneDigits).filter(Boolean).join(' ');
  return words.every(w => { if (hay.includes(w)) return true; const d = w.replace(/\D/g, ''); return !!ph && d.length >= 3 && /^[\d().+-]+$/.test(w) && ph.includes(d); });
}
const findJobRow = j => `<button class="row" data-act="job" data-id="${esc(j.id)}"><span class="grow"><span class="t">${esc(j.title)} <span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span></span>
  <span class="s">${esc([j.customer || 'No customer', j.start ? fmtDay(j.start) : 'Not scheduled'].join(' · '))}</span>${j.address ? `<span class="s">${esc(j.address)}</span>` : ''}</span></button>`;
const findSvcRow = f => `<button class="row" data-act="svc" data-id="${esc(f.id)}"><span class="grow"><span class="t">${esc(f.name)}</span>${f.note ? `<span class="s">${esc(f.note)}</span>` : ''}</span><span class="rt num"><b>${usd(f.price)}</b></span></button>`;
const findItemRow = i => `<button class="row" data-act="item" data-id="${esc(i.id)}"><span class="grow"><span class="t">${esc(i.name)}</span><span class="s">${esc([i.size ? szTxt(i.size) : '', i.bin || ''].filter(Boolean).join(' · ') || 'No bin set')}</span></span>
  <span class="rt num"><b${isLow(i) ? ' class="lowdot"' : ''}>${trackOf(i) === 'level' ? LEVELS[levelOf(i)] : esc(i.qty) + ' ' + esc(i.unit || 'ea')}</b></span></button>`;
function findGroups() {
  const words = FINDQ.toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  /* A name that starts with what was typed comes first; otherwise the list keeps its own order. */
  const lead = (list, label) => list.map((x, i) => [x, i, String(label(x) || '').toLowerCase().startsWith(words[0]) ? 0 : 1]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(x => x[0]);
  const staff = isStaff(), out = [];
  if (staff) {
    const addrs = new Map(), add = (k, a) => { if (a) addrs.set(k, (addrs.get(k) || '') + ' ' + a); };
    S.jobs.forEach(j => add(linked(j) ? 'id:' + j.customerId : 'n:' + nameKey(j.customer), j.address));
    out.push(['customers', 'Customers', lead(allCustomers().filter(c => findHit(words, [c.name, c.email, c.address, c.no, addrs.get('id:' + c.id), addrs.get('n:' + nameKey(c.name))], [c.phone])), c => c.name), custRow]);
  }
  out.push(['jobs', 'Jobs', lead(S.jobs.filter(j => findHit(words, [j.title, j.customer, j.address, j.desc, (j.crew || []).join(' '), JOB_STATUS[j.status]], staff ? [j.phone] : [])).sort((a, b) => num(b.ts) - num(a.ts)), j => j.title), findJobRow]);
  if (staff) {
    out.push(['invoices', 'Invoices and Estimates', S.invoices.filter(v => { const j = jobById(v.jobId) || {}; return findHit(words, [v.num, j.customer, j.title, j.address, isQuote(v) ? 'estimate' : 'invoice'], []); }).sort((a, b) => num(b.ts) - num(a.ts)), v => invRow(v, false)]);
    out.push(['services', 'Services', lead(sortedFlat().filter(f => findHit(words, [f.name, f.note], [])), f => f.name), findSvcRow]);
  }
  out.push(['inventory', 'Inventory', lead(S.items.filter(i => findHit(words, [i.name, i.size, i.bin, i.cat, i.sub], [])), i => i.name), findItemRow]);
  return out.filter(g => g[2].length);
}
function findResults() {
  const q = FINDQ.trim();
  if (!q) return `<p class="empty">${isStaff() ? 'Type a name, phone number, street, invoice number or part.' : 'Type a job, street or part.'} Everything that matches shows here.</p>`;
  const groups = findGroups();
  if (!groups.length) return `<p class="empty">Nothing matches “${esc(q)}”. Check the spelling or try fewer words.</p><div class="acts">${isStaff() ? `<button class="btn" data-act="newcust">${ICON.plus}New Customer</button>` : ''}<button class="btn" data-act="newjob">${ICON.plus}New Job</button></div>`;
  return groups.map(([k, label, list, row]) => {
    const all = FIND_ALL[k] || list.length <= FIND_MAX + 1;
    return `<div class="box findg"><h3>${label} <span class="hint">${list.length}</span></h3><div class="list">${(all ? list : list.slice(0, FIND_MAX)).map(row).join('')}</div>${all ? '' : `<p class="hint"><button class="link" data-act="findall" data-k="${k}">Show All ${list.length}</button></p>`}</div>`;
  }).join('');
}
const findSheet = () => `<div class="sb findpage"><h2 class="vh">Search</h2>
  <div id="findres" class="findres">${findResults()}</div>
  <div class="findbar"><div class="search">${ICON.search}<input id="findq" data-keep type="search" enterkeyhint="search" placeholder="${isStaff() ? 'Name, phone, street, invoice' : 'Job, street or part'}" value="${esc(FINDQ)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Search the whole app"></div>
  <button type="button" class="findx" data-act="close" aria-label="Close search">${ICON.close}</button></div></div>`;
/* Focus in the same tap that opened the sheet, so the iPhone keyboard comes up without a second tap. */
function openFind() { FINDQ = ''; FIND_ALL = {}; openSheet(findSheet, { live: true, tag: 'find' }); const i = $('#findq'); if (i) i.focus({ preventScroll: true }); }

/* ================= iPhone Contacts: vCard files both ways =================
   Customer to iPhone: a .vcf card the phone opens with Create New Contact.
   iPhone to customers: share or export contacts as a .vcf, then Import Contacts picks it up (one or many). */
const vEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const vUn = s => String(s || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
function custVcf(c) {
  const words = String(c.name || '').trim().split(/\s+/), last = words.length > 1 ? words.pop() : '', first = words.join(' '), [street, city, state, zip] = splitAddr(c.address), d = phoneDigits(c.phone);
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc(c.name)}`,
    d ? `TEL;TYPE=CELL:${d.length === 10 ? '+1' + d : c.phone}` : '', c.email ? `EMAIL;TYPE=INTERNET:${vEsc(c.email)}` : '',
    c.address ? `ADR;TYPE=HOME:;;${vEsc(street)};${vEsc(city)};${vEsc(state)};${vEsc(zip)};USA` : '',
    `NOTE:${vEsc('Rowland Plumbing customer' + (c.notes ? '. ' + c.notes : ''))}`, 'END:VCARD'].filter(Boolean).join('\r\n') + '\r\n';
}
function parseVcf(text) {
  const lines = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/), out = []; let c = null;
  for (const ln of lines) {
    const i = ln.indexOf(':'); if (i < 0) continue;
    const key = ln.slice(0, i).toUpperCase(), val = ln.slice(i + 1), base = key.split(';')[0].replace(/^ITEM\d+\./, '');
    if (base === 'BEGIN') c = { name: '', first: '', last: '', org: '', phones: [], emails: [], addr: '', note: '' };
    else if (base === 'END' && c) { out.push(c); c = null; }
    else if (!c) continue;
    else if (base === 'FN') c.name = vUn(val);
    else if (base === 'N') { const [l, f] = val.split(';'); c.last = vUn(l); c.first = vUn(f); }
    else if (base === 'ORG') c.org = vUn(val.split(';')[0]);
    else if (base === 'TEL') c.phones.push({ v: val.replace(/^tel:/i, '').trim(), cell: /CELL|IPHONE|MOBILE/.test(key), pref: /PREF/.test(key) });
    else if (base === 'EMAIL') c.emails.push(vUn(val));
    else if (base === 'ADR' && !c.addr) { const [, , st, city, reg, zip] = val.split(';').map(vUn); c.addr = [st, city, [reg, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ').replace(/\n/g, ', '); }
    else if (base === 'NOTE') c.note = vUn(val);
  }
  return out.map(c => {
    const name = c.name || [c.first, c.last].filter(Boolean).join(' ') || c.org, ph = c.phones.find(p => p.pref) || c.phones.find(p => p.cell) || c.phones[0];
    return { name: name.trim(), phone: ph ? fmtPhone(ph.v) || ph.v : '', email: c.emails[0] || '', address: c.addr, notes: [c.org && c.org !== name ? c.org : '', c.note].filter(Boolean).join('\n') };
  }).filter(c => c.name);
}
/* A spreadsheet of customers: columns named like Name, Phone, Email, Address, Notes (any order).
   A raw QuickBooks Desktop customer list works too: jobs under a customer (Name:Job) are skipped. */
function csvContacts(text) {
  const rows = csvParse(String(text || '').replace(/^﻿/, '')); if (rows.length < 2) return [];
  const H = rows[0].map(h => h.toLowerCase().replace(/[^a-z0-9]/g, '')), col = (...names) => names.map(n => H.indexOf(n)).find(i => i >= 0) ?? -1;
  const qb = H.includes('customer') && H.includes('billto1');
  const iN = col('name', 'fullname', 'customer', 'displayname', 'customername'), iF = col('firstname'), iL = col('lastname'), iC = col('company', 'companyname');
  const iP = col('phone', 'mainphone', 'mobile', 'mobilephone', 'cell', 'phonenumber'), iE = col('email', 'mainemail', 'emailaddress'), iA = col('address', 'homeaddress', 'billingaddress'), iO = col('notes', 'note');
  const bill = qb ? [1, 2, 3, 4, 5].map(n => H.indexOf('billto' + n)) : [];
  return rows.slice(1).map(r => {
    const g = i => (i >= 0 ? r[i] || '' : '').trim();
    let name = g(iN);
    if (qb) { if (name.includes(':') || name === '.') return null; const m = name.match(/^([^,]+),\s*([^,(]+)(\(.*\))?$/); if (m && !/\b(inc|llc|co|corp|company)\b/i.test(name)) name = `${m[2].trim()} ${m[1].trim()}${m[3] ? ' ' + m[3] : ''}`; }
    if (!name) name = [g(iF), g(iL)].filter(Boolean).join(' ') || g(iC);
    let address = g(iA);
    if (qb && !address) { const lines = bill.map(g).filter(x => x && nameKey(x) !== nameKey(name) && nameKey(x) !== nameKey(g(iN)) && nameKey(x) !== nameKey(g(iC))); address = lines.filter(x => /^\d|^p\.?o\.?\s*box/i.test(x) || /\b[A-Z]{2}\.?\s+\d{5}/.test(x)).join(', '); }
    const phone = g(iP), email = (g(iE).split(/[;,\s]+/).find(x => x.includes('@')) || '').toLowerCase();
    return name ? { name, phone: fmtPhone(phone) || phone, email, address, notes: g(iO) } : null;
  }).filter(c => c && (c.phone || c.email || c.address));
}
const IMP = { list: [], pick: new Set() };
const custDupe = c => S.customers.find(x => nameKey(x.name) === nameKey(c.name) || (c.phone && phoneDigits(x.phone) && phoneDigits(x.phone) === phoneDigits(c.phone)) || (c.email && x.email && x.email.toLowerCase() === c.email.toLowerCase()));
function importSheet() {
  openSheet(() => {
    const L = IMP.list;
    return sheetHead('Import Contacts') + `<div class="sb">
      ${L.length ? `<p class="hint">${plural(L.length, 'contact')} in the file, ${IMP.pick.size} checked. Check the ones that are customers. Ones already in the app are unchecked.</p>
        <div class="acts"><button class="btn sm" data-act="impall">Check All</button><button class="btn sm" data-act="impnone">Uncheck All</button></div>
        <div class="nplist">${L.map((c, i) => { const d = custDupe(c); return `<label class="nprow"><input type="checkbox" data-change="imppick" data-i="${i}"${IMP.pick.has(i) ? ' checked' : ''}><span class="grow"><span class="t">${esc(c.name)}${d ? ' <span class="pill">Already a customer</span>' : ''}</span><span class="s">${esc([c.phone, c.email, c.address].filter(Boolean).join(' · ') || 'No phone, email or address')}</span></span></label>`; }).join('')}</div>
        <div class="acts end"><button class="btn p" data-act="impgo"${IMP.pick.size ? '' : ' disabled'}>Add ${plural(IMP.pick.size, 'Customer')}</button></div>`
      : `<div class="box"><h3>One contact</h3><ol class="steps"><li>In Contacts, open the person.</li><li>Tap <b>Share Contact</b>, then <b>Save to Files</b>.</li><li>Come back here and tap <b>Choose Contact File</b>.</li></ol></div>
        <div class="box"><h3>A spreadsheet</h3><p class="hint">A .csv file with columns like Name, Phone, Email, Address and Notes, or a QuickBooks customer list.</p></div>
        <div class="box"><h3>Many contacts</h3><ol class="steps"><li>In Contacts, tap <b>Lists</b>.</li><li>Press and hold <b>All Contacts</b>, tap <b>Export</b>, then <b>Save to Files</b>.</li><li>Choose that file here. You pick which ones become customers.</li></ol></div>`}
      <div class="acts">${'contacts' in navigator && navigator.contacts.select ? '<button class="btn p" data-act="imppicker">Pick from Contacts</button>' : ''}<label class="btn${L.length ? '' : ' p'}">Choose Contact File<input type="file" accept=".vcf,.csv,text/vcard,text/x-vcard,text/directory,text/csv" multiple hidden data-vcffile="1"></label></div>
    </div>`;
  }, { live: true, tag: 'import' });
}
function impLoad(list) {
  IMP.list = list; IMP.pick = new Set(list.map((c, i) => custDupe(c) ? -1 : i).filter(i => i >= 0));
  if (!list.length) toast('No contacts found in that file.'); refreshSheet();
}
document.addEventListener('change', async e => {
  const inp = e.target; if (!inp.matches || !inp.matches('input[data-vcffile]') || !inp.files.length) return;
  let all = []; for (const f of inp.files) { const t = await f.text(); all = all.concat(/BEGIN:VCARD/i.test(t) ? parseVcf(t) : csvContacts(t)); } inp.value = ''; impLoad(all);
});
/* iPhone one-tap save: the "RP Save Contact" Shortcut reads this JSON and adds the contact. Turned on per phone. */
/* iPhone one-tap invoice email: the "RP Send Invoice" Shortcut gets the customer's email, subject, message and the PDF's
   web address, downloads the PDF and opens Mail with all of it filled in and the PDF attached. Turned on per phone. */
const SEND_SC = 'RP Email Attachment', useSendSc = () => { try { return localStorage.getItem('rp-sendsc') === '1'; } catch (e) { return false; } };
const TEXT_SC = 'RP Text Attachment', useTextSc = () => { try { return localStorage.getItem('rp-textsc') === '1'; } catch (e) { return false; } };
function sendScSheet() {
  openSheet(() => sheetHead('One-Tap PDF') + `<div class="sb">
    <p class="hint">iPhone only lets an app attach a PDF through a Shortcut. Set these up once on each iPhone, about 2 minutes each. After that, Email and Text on every Share page (invoices, estimates, receipts and completion reports) open Mail or Messages to the customer with a short note and the PDF attached.</p>
    <div class="box"><h3>Email: ${SEND_SC}</h3><ol class="scsteps">
      <li>Open the <b>Shortcuts</b> app, tap <b>+</b>, and name the shortcut <b>${SEND_SC}</b> (exactly).</li>
      <li>Add the action <b>Get Dictionary from Input</b>. Leave it on Shortcut Input.</li>
      <li>Add <b>Get Dictionary Value</b>: Get <b>Value</b> for key <b>pdf</b>.</li>
      <li>Add <b>Get Contents of URL</b>. It fills in the Dictionary Value from step 3.</li>
      <li>Add <b>Get Dictionary Value</b> three more times, from the <b>Dictionary</b> of step 2, for the keys <b>to</b>, <b>subject</b> and <b>body</b>.</li>
      <li>Add <b>Send Email</b>. Set <b>Recipients</b> to the <b>to</b> value, <b>Subject</b> to the <b>subject</b> value, and <b>Message</b> to the <b>body</b> value plus <b>Contents of URL</b> (that attaches the PDF). Keep <b>Show Compose Sheet</b> on.</li>
      <li>Tap <b>Done</b>, then check the box.</li>
    </ol>
    <label class="pon scok"><input type="checkbox" data-change="sendscuse"${useSendSc() ? ' checked' : ''}> <span>I added ${SEND_SC}</span></label></div>
    <div class="box"><h3>Text: ${TEXT_SC}</h3><ol class="scsteps">
      <li>In <b>Shortcuts</b>, tap <b>+</b> and name it <b>${TEXT_SC}</b> (exactly).</li>
      <li>Add <b>Get Dictionary from Input</b>.</li>
      <li>Add <b>Get Dictionary Value</b> for key <b>pdf</b>, then <b>Get Contents of URL</b>.</li>
      <li>Add <b>Get Dictionary Value</b> two more times, from the <b>Dictionary</b> of step 2, for the keys <b>to</b> and <b>body</b>.</li>
      <li>Add <b>Send Message</b>. Set <b>Recipients</b> to the <b>to</b> value, and <b>Message</b> to the <b>body</b> value plus <b>Contents of URL</b>. Keep <b>Show When Run</b> on.</li>
      <li>Tap <b>Done</b>, then check the box.</li>
    </ol>
    <label class="pon scok"><input type="checkbox" data-change="textscuse"${useTextSc() ? ' checked' : ''}> <span>I added ${TEXT_SC}</span></label></div>
    <p class="hint">Unchecked, Email writes the invoice into the email and Text sends the amount due and ways to pay, without the PDF.</p>
    <button class="btn p big wide" data-act="saveclose">Save and Close</button>
  </div>`, { live: true, tag: 'sendsc' });
}
const SC_NAME = 'RP Save Contact', useShortcut = () => { try { return localStorage.getItem('rp-shortcut') === '1'; } catch (e) { return false; } };
function scUrl(c) {
  const words = String(c.name || '').trim().split(/\s+/), last = words.length > 1 ? words.pop() : '', d = phoneDigits(c.phone);
  const j = { first: words.join(' '), last, phone: d.length === 10 ? fmtPhone(d) : (c.phone || ''), email: c.email || '', address: c.address || '' };
  return 'shortcuts://run-shortcut?name=' + encodeURIComponent(SC_NAME) + '&input=text&text=' + encodeURIComponent(JSON.stringify(j));
}
/* iPhone: link straight to the card in Safari (scroll down, Create New Contact). */
function vcUrl(c) {
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(custVcf(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return (navigator.standalone ? 'x-safari-' : '') + SUPA.url + '/functions/v1/notify?vc=' + b64;
}
function saveContact(c) {
  const name = (c.name || 'Contact').replace(/[^\w]+/g, '-') + '.vcf', blob = new Blob([custVcf(c)], { type: 'text/vcard' });
  if (isIOS() && navigator.canShare) { const f = new File([blob], name, { type: 'text/vcard' }); if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast('Contact file saved. Open it to add the contact.');
}

function custForm(id) {
  const ex = id && custById(id), c = ex || { id: '', name: '', phone: '', email: '', address: '', notes: '' }, saved = ex && !ex.virtual;
  openSheet(() => sheetHead(ex ? 'Edit customer' : 'New customer') + `<form class="sb" id="custform" data-id="${esc(c.id)}">
    <div class="box"><h3>Customer Profile</h3>
    ${!ex ? `<div class="pickrow"><button type="button" class="btn grow" data-act="custpick">Use iPhone Contact</button><button type="button" class="btn ibtn" data-no-tc data-act="pickhelp" aria-label="How this works">i</button></div>
    <div class="pickhelp hint" id="pickhelp" hidden><b>Pull a contact straight from your iPhone.</b> Tap Use iPhone Contact, pick the person, and their name, phone, email and address fill in. Then tap Save customer.<br><b>One-time setup:</b> open iPhone <b>Settings &gt; Apps &gt; Safari &gt; Advanced &gt; Feature Flags</b> and turn on <b>Contact Picker API</b>. Then close RP Manager fully (swipe it away) and open it again.<br>If a customer texts you their contact card, tap it in Messages and tap Create New Contact first, then pick them here.</div>` : ''}
    <div class="f"><label for="cname">Name <b>*</b></label><input id="cname" required maxlength="80" value="${esc(c.name)}" autocomplete="off"></div>
    <div class="two stack"><div class="f"><label for="cphone">Phone</label><input id="cphone" type="tel" inputmode="tel" placeholder="(000) 000-0000" value="${esc(fmtPhone(c.phone) || c.phone || "")}" autocomplete="off"></div><div class="f"><label for="cemail">Email</label><input id="cemail" type="email" value="${esc(c.email)}" autocomplete="off"></div></div>
    <div class="f"><label for="caddr">Main address</label><input id="caddr" value="${esc(c.address)}" placeholder="Street, city, state, ZIP" autocomplete="off"></div>
    </div>
    <div class="box"><h3>${isStaff() ? 'Notes and Referral' : 'Notes'}</h3>
    <div class="f"><label for="cnotes"${isStaff() ? '' : ' class="vh"'}>Notes</label><textarea id="cnotes" placeholder="Gate code, pets, where the shutoff is, how they like to be reached">${esc(c.notes)}</textarea></div>
    ${isStaff() ? `<div class="f"><label for="cref">Referred by</label><input id="cref" list="creflist" value="${esc(((c.refBy && realCust(c.refBy)) || {}).name || '')}" placeholder="The customer who sent them, if any" autocomplete="off"><datalist id="creflist">${S.customers.filter(x => x.id !== c.id).sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist><span class="hint">Pick an existing customer. Once this customer pays an invoice, the one who sent them gets ${esc(refPct())}% off a maintenance visit.</span></div>` : ''}
    </div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delcust" data-id="${esc(c.id)}" style="margin-right:auto">Delete Customer</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save customer</button></div>
    
  </form>`, { form: true });
}

/* ================= photos ================= */
/* Job photos are saved beside the job (jobs/<id>/photos) and load when the job is opened, so the main lists stay light. */
const PHOTOS = {}, PHOTO_BUSY = {}, RC = {};
const photoKey = jobId => 'rp-mgmt-photos-' + jobId;
const photoPath = (jobId, id) => `jobs/${jobId}/photos/${id}`;
const safeImg = d => /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d || '') ? d : '';
/* A job's photos. There is one kind now; Before photos taken earlier still count, oldest first. New photos are saved as 'after'
   because that is the kind the Customer Portal reads. */
const jobPics = jobId => (PHOTOS[jobId] || []).filter(p => (p.kind === 'after' || p.kind === 'before') && safeImg(p.data)).sort((a, b) => num(a.ts) - num(b.ts));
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
  if (kind === 'after') afterCount(jobId);
  if (!savePhotosLocal(jobId)) toast('This browser is out of room for photos, so this one won’t be kept after you close the app.');
  return p;
}
function dropPhoto(jobId, id) {
  PHOTOS[jobId] = (PHOTOS[jobId] || []).filter(p => p.id !== id);
  write(photoPath(jobId, id), null); savePhotosLocal(jobId); afterCount(jobId);
}
/* The job remembers how many After photos it has, so its Customer Portal knows when to show them. */
function afterCount(jobId) {
  const j = jobById(jobId), n = photosOf(jobId, 'after').length; if (!j || (num(j.afterN) === n && !(n && j.photosGone))) return;
  j.afterN = n; if (n) delete j.photosGone; put('jobs', j);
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
    try { const img = kind === 'receipt' ? await shrinkPhoto(f) : await shrinkPhoto(f, 960, 95000); if (kind === 'receipt') RC[jobId] = img; else addPhoto(jobId, kind, img); good++; } catch (e) { bad++; }
  }
  refreshSheet();
  toast(bad ? `Couldn’t read ${plural(bad, 'photo')}. Try a JPG or PNG.` : kind === 'receipt' ? 'Receipt photo attached. Enter the total and tap Add receipt.' : `Added ${plural(good, 'photo')}.`);
}
const photoBtn = (jobId, kind, label, multi, cls = 'btn sm') => `<label class="${cls}">${ICON.plus}${label}<input type="file" accept="image/*"${multi ? ' multiple' : ''} hidden data-photo="${kind}" data-id="${esc(jobId)}"></label>`;
const thumbs = (jobId, list) => `<div class="thumbs">${list.map(p => `<button data-act="photo" data-id="${esc(jobId)}" data-p="${esc(p.id)}" aria-label="Open photo"><img src="${esc(p.data)}" alt=""></button>`).join('')}</div>`;
function photosBox(j) {
  const id = j.id, pics = jobPics(id);
  return `<div class="box"><h3>Photos <span class="hint">${PHOTOS[id] ? plural(pics.length, 'photo') : 'Loading…'}</span></h3>
    <p class="hint">📷 <b>Turn the phone sideways</b> for photos. They print wide on the completion report, 3 to a page. Photos are deleted after midnight on the day the report is sent.${j.photosGone && !pics.length ? ` This job’s photos were removed ${esc(fmtLong(j.photosGone))}.` : ''}</p>
    ${pics.length ? thumbs(id, pics) : ''}
    ${photoBtn(id, 'after', 'Add Photos', true, 'btn wide')}</div>`;
}
function photoSheet(jobId, pid) {
  openSheet(() => {
    const p = (PHOTOS[jobId] || []).find(x => x.id === pid); if (!p) return gone('Photo');
    return sheetHead(p.kind === 'receipt' ? 'Receipt photo' : 'Photo') + `<div class="sb"><img class="full" src="${esc(safeImg(p.data))}" alt="">
      <div class="acts end"><button class="btn d" data-act="delphoto" data-id="${esc(jobId)}" data-p="${esc(pid)}">Delete photo</button></div></div>`;
  });
}

/* ================= receipts and what the job made ================= */
function jobMoney(j) {
  const invs = invoicesOf(j.id).filter(v => v.status !== 'void'), bills = invs.filter(v => !isQuote(v)), quotes = invs.filter(isQuote);
  const beforeTax = list => list.reduce((a, v) => { const t = invTotals(v); return a + t.total - t.tax; }, 0);
  const quoted = !bills.length && quotes.length > 0, billed = beforeTax(quoted ? quotes : bills);
  const receipts = (j.receipts || []).reduce((a, r) => a + num(r.amount), 0);
  const est = (j.mats || []).reduce((a, m) => a + num(m.qty) * priceOf(m.name, m.size), 0);
  const labor = clockedHrs(j) * num(S.cfg.wage);
  return { billed, quoted, receipts, labor, left: billed - receipts - labor, est, has: invs.length > 0 };
}
function costsBox(j) {
  const id = j.id, m = jobMoney(j), rc = j.receipts || [], pend = RC[id];
  return `<div class="box"><h3>Costs and receipts</h3>
    <div class="sum" data-owner style="margin:0"><div><b>${usd0(m.billed)}</b><span>${m.quoted ? 'Estimated' : 'Billed'}, before tax</span></div><div><b>${usd0(m.receipts)}</b><span>${plural(rc.length, 'receipt')}</span></div><div><b${m.left < 0 ? ' class="lowdot"' : ''}>${m.has ? usd0(m.left) : '–'}</b><span>Left after materials${m.labor ? ' and labor' : ''}</span></div></div>
    <p class="hint">${m.labor ? `Clocked labor is costed at ${usd(m.labor)}. ` : ''}${m.has ? 'Left after materials is what the job brings in once the receipts are paid, before ' + (m.labor ? '' : 'wages and ') + 'overhead.' : 'Create an estimate or invoice to see what’s left after materials.'}${m.est ? ` The price book puts this job’s materials at about ${usd0(m.est)}.` : ''}</p>
    <div>${rc.map(r => { const p = r.photo && (PHOTOS[id] || []).find(x => x.id === r.photo && safeImg(x.data)); return `<div class="mline swr">${p ? `<button class="thumb1" data-act="photo" data-id="${esc(id)}" data-p="${esc(p.id)}" aria-label="Open receipt photo"><img src="${esc(p.data)}" alt=""></button>` : ''}<div class="tx"><div class="t">${esc(r.vendor || 'Receipt')}</div><div class="s">${esc(fmtDay(r.date))}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
      <div class="mact"><b class="num">${usd(r.amount)}</b><button class="x" data-act="delreceipt" data-id="${esc(id)}" data-r="${esc(r.id)}" aria-label="Remove receipt">×</button></div></div>`; }).join('') || '<p class="hint">No receipts yet.</p>'}</div>
    <details class="more" data-k="addrc:${esc(id)}"${isOpen('addrc:' + id, false) ? ' open' : ''}><summary>Add a receipt</summary><div class="rcform">
      <div class="two"><div class="f"><label for="rcvendor">Store</label><input id="rcvendor" data-keep placeholder="Supply house" autocomplete="off"></div><div class="f"><label for="rcamt">Total paid, $</label><input id="rcamt" data-keep type="number" inputmode="decimal" min="0" step="any"></div></div>
      <div class="two"><div class="f"><label for="rcdate">Date</label><input id="rcdate" data-keep type="date" value="${today()}"></div><div class="f"><label for="rcnote">Note</label><input id="rcnote" data-keep placeholder="What it was for" autocomplete="off"></div></div>
      <div class="acts">${pend ? `<span class="thumb1"><img src="${esc(safeImg(pend.data))}" alt="Receipt photo"></span><button class="link" data-act="clearrc" data-id="${esc(id)}">Remove photo</button>` : photoBtn(id, 'receipt', 'Photo of receipt', false)}<span class="grow"></span><button class="btn p" data-act="addreceipt" data-id="${esc(id)}">${ICON.plus}Add Receipt</button></div>
    </div></details></div>`;
}

/* ================= job completion report ================= */
/* The invoice (or, before there is one, the estimate) the report checks materials against. */
const repBill = j => { const L = invoicesOf(j.id).filter(v => v.status !== 'void'); return L.filter(v => !isQuote(v)).sort((a, b) => num(b.ts) - num(a.ts))[0] || L.filter(isQuote).sort((a, b) => num(b.ts) - num(a.ts))[0] || null; };
function reportData(j, prog) {
  const tasks = j.tasks || [], bill = repBill(j), t = bill ? invTotals(bill) : null, pr = progress(j);
  /* Materials print only when the customer's invoice lists them line by line, and then exactly as billed, so nothing surprises them.
     A progress report leaves them off: not everything is installed yet. */
  const mats = !prog && bill && bill.detail !== 'lump' && !t.adjusted ? (bill.lines || []).filter(l => num(l.qty) > 0).map(l => ({ name: l.name, size: l.size || '', qty: l.qty, unit: l.unit || '' })) : [];
  const svc = j.svcId && S.flat.find(x => x.id === j.svcId);
  return { prog: !!prog, done: j.status === 'done', title: prog ? 'Progress Report' : 'Completion Report', when: prog ? today() : j.doneOn || dayOf(j.end || j.start) || today(), bill,
    asked: (j.desc || '').trim() || (svc && svc.name) || j.title || '', pct: pr.pct, count: pr.count, doneCount: pr.doneCount,
    finished: tasks.filter(t => t.done), open: tasks.filter(t => !t.done), mats,
    after: jobPics(j.id), warranty: prog ? '' : (S.cfg.warranty || '').trim() };
}
const repModel = (j, prog) => { const d = reportData(j, prog); return { j, c: S.cfg, q: false, custLabel: 'Customer', title: d.title,
  meta: [d.bill && d.bill.num ? (isQuote(d.bill) ? 'Estimate ' : 'Invoice ') + numTxt(d.bill.num) : '', `${prog ? 'As of' : 'Completed'}: ${fmtLong(d.when)}`].filter(Boolean) }; };
const progLine = d => `${d.pct}% complete, ${d.doneCount} of ${plural(d.count, 'task')} done`;
function reportPaper(j, prog) {
  const d = reportData(j, prog), c = S.cfg;
  return `<div class="paper">
    ${paperInvHead(repModel(j, prog), d.bill || {})}
    ${d.asked ? `<div><div class="k">Requested service</div>${esc(d.asked)}</div>` : ''}
    ${prog ? `<div><div class="k">Progress</div><b>${esc(progLine(d))}</b><div class="usebar" role="img" aria-label="${d.pct} percent complete" style="margin-top:6px"><i style="width:${d.pct}%"></i></div></div>` : ''}
    <div><div class="k">${prog ? 'Completed so far' : 'Completed tasks'}</div>${d.finished.map(t => `<div class="rtask">✓ <s>${esc(t.name)}</s></div>`).join('') || `<div>${prog ? 'Nothing checked off yet.' : 'No tasks listed on this job.'}</div>`}</div>
    ${prog && d.open.length ? `<div><div class="k">Still to do</div>${d.open.map(t => `<div>○ ${esc(t.name)}</div>`).join('')}</div>` : ''}
    ${d.mats.length ? `<div><div class="k">Parts and materials installed</div><table>${d.mats.map(m => `<tr><td>${esc(m.name)}${m.size ? ', ' + esc(szTxt(m.size)) : ''}</td><td class="r">${esc(m.qty)} ${esc(m.unit)}</td></tr>`).join('')}</table></div>` : ''}
    ${d.warranty ? `<div><div class="k">Warranty</div>${esc(d.warranty)}</div>` : ''}
    <div class="note">${prog ? 'We’ll be back to finish the remaining work.' : `Thank you for choosing ${esc(c.company)}.`} Questions about this work? Call or text ${esc(c.phone)}.</div>
    ${d.after.length ? `<div><div class="k">Photos, next page</div><div class="pics">${d.after.map(p => `<img src="${esc(p.data)}" alt="Job photo">`).join('')}</div></div>` : ''}
  </div>`;
}
function reportText(j, prog) {
  const d = reportData(j, prog), c = S.cfg;
  return [`${c.company}: ${prog ? 'progress' : 'completion'} report`, prog ? `${j.title}, as of ${fmtDay(d.when)}: ${progLine(d)}` : `${j.title}, completed ${fmtDay(d.when)}`, [j.customer, j.address].filter(Boolean).join(', '), '',
    ...(d.asked ? ['Requested service: ' + d.asked, ''] : []),
    prog ? 'Completed so far:' : 'Completed tasks:', ...(d.finished.length ? d.finished.map(t => '  ✓ ' + t.name) : ['  (none yet)']),
    ...(prog && d.open.length ? ['', 'Still to do:', ...d.open.map(t => '  ○ ' + t.name)] : []),
    ...(d.mats.length ? ['', 'Parts and materials installed:', ...d.mats.map(m => `  - ${m.qty} ${m.unit} ${m.name}${m.size ? ', ' + m.size : ''}`)] : []),
    ...(d.warranty ? ['', 'Warranty: ' + d.warranty] : []), '', `${prog ? 'We’ll be back to finish the remaining work. ' : ''}Questions about this work? Call or text ${c.phone}.`].join('\n');
}
/* A completion report is only made when every task is checked off. If some aren't, ask first: check them off, or send a progress report. */
function reportGate(id) {
  const j = jobById(id); if (!j) return;
  const open = (j.tasks || []).filter(t => !t.done);
  if (!open.length) return reportSheet(id);
  openSheet(() => sheetHead(open.length === 1 ? 'A Task Isn’t Checked Off' : 'Some Tasks Aren’t Checked Off') + `<div class="sb">
    <p>The completion report lists every task as done. ${open.length === 1 ? 'This one isn’t' : 'These ' + plural(open.length, 'task') + ' aren’t'} checked off yet:</p>
    <div class="box">${open.map(t => `<div class="task"><span class="tn">○ ${esc(t.name)}</span></div>`).join('')}</div>
    <p class="hint"><b>All finished?</b> Confirm and the app checks them off and makes the completion report.<br><b>Coming back to finish?</b> Send a progress report: it shows what’s done and what’s left.</p>
    <div class="acts end"><button type="button" class="btn" data-act="progreport" data-id="${esc(id)}" data-swap="1">Progress Report</button><button type="button" class="btn p" data-act="repconfirm" data-id="${esc(id)}">They’re Done, Make Report</button></div></div>`);
}
function reportSheet(id, prog) {
  if (!PHOTOS[id]) loadPhotos(id);
  openSheet(() => {
    const j = jobById(id); if (!j) return gone('Job');
    const n = jobPics(id).length, p = prog ? ' data-prog="1"' : '';
    return sheetHead(prog ? 'Progress Report' : 'Completion Report') + `<div class="sb endbar">${reportPaper(j, prog)}
    <div class="acts"><button class="btn p" data-act="sharereport" data-id="${esc(id)}"${p}>${ICON.share}Share</button><button class="btn" data-act="copyreport" data-id="${esc(id)}"${p}>Copy as Text</button></div>
    ${!portalOf(id) ? '' : j[prog ? 'progSent' : 'repSent'] ? `<p class="hint"><span class="pill paid">In the Customer Portal</span> The customer can open and download this report there. Nothing more to send.</p>`
      : `<div class="notice"><div><b>This customer has the Customer Portal.</b> Save the report there and they can open it themselves. No need to send it.</div><div class="acts"><button class="btn p" data-act="reportsave" data-id="${esc(id)}"${p}>Save to Customer Portal</button></div></div>`}
    <p class="hint" id="dlmsg">${canDL() ? (n ? `The PDF includes ${plural(n, 'photo')}, 3 to a page.` : 'Add photos on the job and they print on their own page, 3 to a page.') + (prog ? ' Photos stay on the job until the completion report goes out.' : ' Photos are deleted from the app after midnight on the day the report is sent.') : NO_PDF}</p></div>`;
  }, { live: true });
}
/* Crop a photo to a wide 16:9 frame so every photo on the report lines up. */
function cropWide(p) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const W0 = img.naturalWidth, H0 = img.naturalHeight, r = 16 / 9;
      let sw = W0, sh = W0 / r; if (sh > H0) { sh = H0; sw = H0 * r; }
      const cw = Math.min(1100, Math.round(sw)), ch = Math.round(cw / r), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(img, (W0 - sw) / 2, (H0 - sh) / 2, sw, sh, 0, 0, cw, ch);
      res(cv.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => res('');
    img.src = p.data;
  });
}
function pdfTasks(k, label, items, open) {
  const { doc, M, R } = k;
  k.room(44); k.label(label, M, k.y); k.y += 16;
  items.forEach(s => {
    k.font('normal', 10.5); const lines = k.wrap(s, R - M - 22); k.room(lines.length * 14 + 4);
    if (open) { doc.setDrawColor(...GREY); doc.setLineWidth(1.2); doc.circle(M + 6, k.y - 3.8, 5.4, 'S'); }
    else { doc.setFillColor(27, 122, 74); doc.circle(M + 6, k.y - 3.8, 6, 'F');
      doc.setDrawColor(255, 255, 255); doc.setLineWidth(1.5); doc.line(M + 3.2, k.y - 4, M + 5.4, k.y - 1.6); doc.line(M + 5.4, k.y - 1.6, M + 9.2, k.y - 6.6); }
    k.font('normal', 10.5, INK); lines.forEach((ln, i) => { const y = k.y + i * 14; doc.text(ln, M + 20, y); if (open) return; const w = doc.getTextWidth(ln); doc.setDrawColor(...GREY); doc.setLineWidth(0.7); doc.line(M + 20, y - 3.4, M + 20 + w, y - 3.4); });
    k.y += lines.length * 14 + 5;
  });
  k.y += 8;
}
async function reportPDF(j, prog) {
  const k = await newPdf(), { doc, M, R } = k, d = reportData(j, prog), c = S.cfg;
  k.labelColor = NAVY; k.navyHead = true;   // the report carries a little more of the logo's navy than an invoice
  pdfInvHead(k, repModel(j, prog), d.bill || {});
  k.y += 6;
  if (d.asked) pdfPara(k, 'Requested service', d.asked);
  if (prog) {   // how far along the job is: a navy bar and the count
    k.room(46); k.label('Progress', M, k.y);
    k.font('bold', 13, NAVY); k.text(`${d.pct}% complete`, M, k.y + 19);
    k.font('normal', 9.5, GREY); k.text(`${d.doneCount} of ${plural(d.count, 'task')} done`, R, k.y + 19, { align: 'right' });
    doc.setFillColor(228, 233, 243); doc.roundedRect(M, k.y + 26, R - M, 9, 4.5, 4.5, 'F');
    if (d.pct > 0) { doc.setFillColor(...NAVY); doc.roundedRect(M, k.y + 26, Math.max(9, (R - M) * d.pct / 100), 9, 4.5, 4.5, 'F'); }
    k.y += 54;
  }
  if (d.finished.length) pdfTasks(k, prog ? 'Completed so far' : 'Completed tasks', d.finished.map(t => t.name));
  if (prog && d.open.length) pdfTasks(k, 'Still to do', d.open.map(t => t.name), true);
  if (d.mats.length) pdfTable(k, [{ t: 'Parts and materials installed' }, { t: 'Size', w: 90 }, { t: 'Qty', w: 70, r: true }], d.mats.map(m => [m.name, szTxt(m.size) || '', `${m.qty} ${m.unit}`.trim()]));
  if (d.warranty) pdfPara(k, 'Warranty', d.warranty);
  k.room(34); doc.setFillColor(...NAVY); doc.roundedRect(M, k.y - 4, R - M, 28, 6, 6, 'F');
  k.font('bold', 10.5, [255, 255, 255]); k.text(prog ? 'We’ll be back to finish the remaining work.' : `Thank you for choosing ${c.company}.`, M + 14, k.y + 14);
  k.font('normal', 9, [214, 224, 240]); k.text(`Questions? Call or text ${c.phone}`, R - 14, k.y + 14, { align: 'right' }); k.y += 26;
  if (!prog) pdfReview(k);
  /* Photos: their own pages, 3 wide photos to a page, numbered. */
  const pics = []; for (const p of d.after) { const w = await cropWide(p); if (w) pics.push({ p, w }); }
  const ph = 200, pw = ph * 16 / 9, gap = 22;
  pics.forEach((x, i) => {
    if (i % 3 === 0) {
      doc.addPage(); k.y = M;
      doc.setFillColor(...NAVY); doc.roundedRect(M, k.y, R - M, 40, 6, 6, 'F');
      k.font('bold', 15, [255, 255, 255]); k.text('Job Photos', M + 14, k.y + 25);
      k.font('normal', 9, [214, 224, 240]); k.text([j.title, j.customer, `${prog ? 'As of' : 'Completed'} ${fmtLong(d.when)}`].filter(Boolean).join('  |  '), R - 14, k.y + 24.5, { align: 'right' });
      k.y += 58;
    }
    const x0 = R - pw;
    /* A navy tab with the photo's number, and a thin navy frame around the photo. */
    doc.setFillColor(...NAVY); doc.roundedRect(M, k.y, 76, 24, 5, 5, 'F');
    k.font('bold', 11, [255, 255, 255]); k.text(`Photo ${i + 1}`, M + 38, k.y + 16, { align: 'center' });
    try { doc.addImage(x.w, 'JPEG', x0, k.y, pw, ph); } catch (e) { /* skip a photo the PDF can't read */ }
    doc.setDrawColor(...NAVY); doc.setLineWidth(1.4); doc.rect(x0, k.y, pw, ph, 'S');
    k.y += ph + gap;
  });
  pdfFooter(k, `${c.company}  |  ${c.owner}, owner  |  ${c.phone}  |  Fully licensed and insured`);
  return doc.output('blob');
}

/* ================= photo clean-up =================
   Job photos are only kept long enough to go out on the completion report:
   after midnight on the day the report is shared, or 14 days after the job is completed if it never is. Receipt photos stay. */
const PHOTO_KEEP_DAYS = 1, PHOTO_DONE_DAYS = 14;   // 1: gone the first time the app opens after midnight
async function prunePhotos() {
  if (!(SB.client && mode === 'cloud') || readOnly || !isStaff()) return;
  try {
    const rows = []; let from = 0;
    for (;;) {
      const { data, error } = await SB.client.from('docs').select('path,kind:data->>kind').like('col', 'jobs/%/photos').order('path').range(from, from + 999);
      if (error) throw error; rows.push(...data); if (data.length < 1000) break; from += 1000;
    }
    const sentCut = addDays(-PHOTO_KEEP_DAYS), doneCut = addDays(-PHOTO_DONE_DAYS), gone = new Set();
    rows.filter(r => r.kind !== 'receipt').forEach(r => {
      const jobId = r.path.split('/')[1], j = jobById(jobId);
      /* A job with an open customer page keeps its photos until the page closes, so the report there still has them. Never past 14 days after completion. */
      const held = j && portalOf(jobId) && !(j.status === 'done' && j.doneOn && j.doneOn <= doneCut);
      const old = !j || (!held && j.repSent && j.repSent <= sentCut) || (j.status === 'done' && j.doneOn && j.doneOn <= doneCut) || j.status === 'cancelled' && dayOf(j.end || j.start || '') <= doneCut;
      if (!old) return;
      write(r.path, null); gone.add(jobId);
      if (PHOTOS[jobId]) PHOTOS[jobId] = PHOTOS[jobId].filter(p => p.id !== r.path.split('/').pop());
    });
    gone.forEach(id => { const j = jobById(id); if (j && !j.photosGone) { j.photosGone = today(); j.afterN = 0; put('jobs', j); } });
    if (gone.size) console.log('RP removed photos on', gone.size, 'jobs');
  } catch (e) { console.log('RP photo clean-up:', e); }
}

/* ================= restock list ================= */
const restockQty = i => trackOf(i) === 'level' ? 1 : Math.max(1, Math.ceil(num(i.min) * 2 - num(i.qty)));
const restockAll = () => UI.restockLoc === 'all' || !locById(UI.restockLoc);
const restockRows = () => lowStock().filter(i => restockAll() || i.loc === UI.restockLoc)
  .sort((a, b) => locName(a.loc).localeCompare(locName(b.loc)) || String(a.bin || '').localeCompare(String(b.bin || ''), 'en', { numeric: true }) || a.name.localeCompare(b.name));
function restockSheet(loc) {
  UI.restockLoc = loc && locById(loc) ? loc : 'all';
  openSheet(() => {
    const all = restockAll(), rows = restockRows(), low = lowStock(), count = id => low.filter(i => i.loc === id).length;
    return sheetHead('Restock list') + `<div class="sb endbar">
    <p class="hint">At or under the alert level.</p>
    <div class="f" hidden><label for="restockloc">Inventory</label><select id="restockloc" data-change="restockloc">${options([['all', `All inventory (${low.length} low)`], ...sortedLocs().map(l => [l.id, `${l.name} (${count(l.id)} low)`])], all ? 'all' : UI.restockLoc)}</select></div>
    <div class="list">${rows.map(i => `<div class="row"><span class="grow"><span class="t">${esc(i.name)}</span><span class="s">${i.size ? esc(szTxt(i.size)) + ' · ' : ''}${all ? esc(locName(i.loc)) + ' · ' : ''}${i.bin ? esc(i.bin) + ' · ' : ''}${esc(stockText(i))}</span></span><button class="btn sm cu" data-act="restock" data-id="${esc(i.id)}" data-n="${restockQty(i)}">Bought ${restockQty(i)}</button></div>`).join('') || `<div class="empty">Nothing is running low${all ? '' : ' in ' + esc(locName(UI.restockLoc))}.</div>`}</div>
    ${rows.length ? `<div class="acts">${canDL() ? '<button class="btn p" data-act="pdfrestock">Download PDF</button>' : ''}<button class="btn" data-act="copyrestock">Copy list</button></div><p class="hint" id="dlmsg">${canDL() ? 'The PDF is a checklist with tick boxes, sorted by bin, to print or pull up at the supply house.' : NO_PDF}</p>` : ''}
  </div>`; }, { live: true });
}
const restockName = () => restockAll() ? 'All inventory' : locName(UI.restockLoc);
const restockText = () => `${S.cfg.company} restock list, ${restockName()}\n` + restockRows().map(i => `- ${restockQty(i)} ${i.unit || ''} ${i.name}${i.size ? ', ' + i.size : ''}${restockAll() ? ` (${locName(i.loc)})` : ''}`).join('\n');

/* ================= PDF pieces shared by the estimate, report and restock list ================= */
function pdfHeader(k, title, lines) {
  const { doc, M, R } = k, c = S.cfg;
  doc.addImage(LOGO, 'PNG', M, k.y, 190, 48.7);
  k.font('bold', 20, NAVY); k.text(title, R, k.y + 16, { align: 'right' });
  k.font('normal', 10); lines.forEach((s, i) => k.text(s, R, k.y + 32 + i * 13, { align: 'right' }));
  k.y += Math.max(72, 32 + (lines.length - 1) * 13 + 28); k.font('normal', 9.5, GREY); k.text(`${[c.phone, (c.email || '').trim(), webShort(c.web)].filter(Boolean).join('  |  ')}${c.license ? '  |  License ' + c.license : ''}`, M, k.y);
  k.y += 10; k.rule(k.y); k.y += 30;
}
function pdfParties(k, la, left, lb, right) {
  const mid = k.W / 2 + 6; left = left.filter(Boolean); right = right.filter(Boolean);
  k.label(la, k.M, k.y); k.label(lb, mid, k.y); k.y += 14;
  left.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10); k.text(s, k.M, k.y + i * 13); });
  right.forEach((s, i) => { k.font(i ? 'normal' : 'bold', 10); k.text(s, mid, k.y + i * 13); });
  k.y += Math.max(left.length, right.length, 1) * 13 + 12;
}
/* Label on the left, text on the right, same size for every row. */
function pdfDefs(k, rows) {
  rows = rows.filter(r => r[1]); if (!rows.length) return;
  const { doc, M, R } = k, lw = 96, tw = R - M - lw;
  k.room(40); doc.setDrawColor(222, 227, 236); doc.setLineWidth(0.8); doc.line(M, k.y, R, k.y); k.y += 18;
  rows.forEach(([label, text]) => {
    k.font('normal', 9.5); const lines = k.wrap(text, tw);
    k.room(Math.min(lines.length, 4) * 13 + 6);
    k.font('bold', 9.5, GREY); k.text(label, M, k.y);
    k.font('normal', 9.5, INK); lines.forEach((ln, i) => { if (i) k.room(13); k.doc.text(ln, M + lw, k.y); k.y += 13; });
    k.y += 7;
  });
  k.y += 4;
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

function approveQuote(v, optId) {
  const j = jobById(v.jobId), was = v.num, o = (v.options || []).find(x => x.id === optId);
  if (o) { v.fees = (v.fees || []).concat({ id: uid(), name: o.name, amount: num(o.amount) }); v.chosen = o.name; }
  delete v.options;
  Object.assign(v, { status: 'unpaid', approvedOn: today(), quoteNum: was || '', date: today(), due: addDays(15), num: nextNum(false) });
  logInv(v, `Estimate${was ? ' #' + was : ''} approved, became invoice ${numTxt(v.num)}`); put('invoices', v);
  if (j) { syncJobMats(j, v); put('jobs', j); }
}

/* ================= tax and income report ================= */
const PERIODS = { month: 'This month', lastmonth: 'Last month', quarter: 'This quarter', lastquarter: 'Last quarter', year: 'This year', lastyear: 'Last year', all: 'All time', custom: 'Custom dates' };
function periodRange(k) {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), q = Math.floor(m / 3) * 3, r = (a, b) => [ymd(a), ymd(b)];
  if (k === 'month') return r(new Date(y, m, 1), new Date(y, m + 1, 0));
  if (k === 'lastmonth') return r(new Date(y, m - 1, 1), new Date(y, m, 0));
  if (k === 'quarter') return r(new Date(y, q, 1), new Date(y, q + 3, 0));
  if (k === 'lastquarter') return r(new Date(y, q - 3, 1), new Date(y, q, 0));
  if (k === 'year') return r(new Date(y, 0, 1), new Date(y, 11, 31));
  if (k === 'lastyear') return r(new Date(y - 1, 0, 1), new Date(y - 1, 11, 31));
  return ['0000-01-01', '9999-12-31'];
}
const REP = { period: 'year', from: '', to: '' };
function repRange() { if (REP.period !== 'custom') [REP.from, REP.to] = periodRange(REP.period); return [REP.from || '0000-01-01', REP.to || '9999-12-31']; }
const repLabel = () => REP.period === 'all' ? 'All time' : `${fmtLong(repRange()[0])} to ${fmtLong(repRange()[1])}`;
const r2 = n => Math.round(num(n) * 100) / 100;
function taxData() {
  const [a, b] = repRange(), inR = s => !!s && dayOf(s) >= a && dayOf(s) <= b, cName = v => (jobById(v.jobId) || {}).customer || 'No customer', cNo = v => jobCustNo(jobById(v.jobId));
  const real = S.invoices.filter(v => !isQuote(v));
  const invs = real.filter(v => inR(v.date)).sort((x, y) => (x.date || '').localeCompare(y.date || '') || String(x.num).localeCompare(String(y.num), 'en', { numeric: true }));
  const live = invs.filter(v => v.status !== 'void');
  const payments = [];
  real.filter(v => v.status !== 'void').forEach(v => {
    (v.payments || []).forEach(p => { if (inR(p.date)) payments.push({ date: p.date, num: numTxt(v.num || ''), customer: cName(v), custNo: cNo(v), method: p.method || 'Other', note: p.note || '', amount: num(p.amount) }); });
    if (v.status === 'paid' && !(v.payments || []).length && inR(v.paidOn || v.date)) payments.push({ date: v.paidOn || v.date, num: numTxt(v.num || ''), customer: cName(v), custNo: cNo(v), method: 'Not recorded', note: '', amount: invTotals(v).total });
  });
  payments.sort((x, y) => x.date.localeCompare(y.date));
  const expenses = [];
  S.jobs.forEach(j => (j.receipts || []).forEach(r => { if (inR(r.date)) expenses.push({ date: r.date, vendor: r.vendor || '', job: j.title, customer: j.customer || '', note: r.note || '', amount: num(r.amount) }); }));
  expenses.sort((x, y) => x.date.localeCompare(y.date));
  const tot = { invoiced: 0, labor: 0, mats: 0, fees: 0, discount: 0, tax: 0, outstanding: 0 };
  const months = new Map(), custs = new Map(), methods = new Map();
  const mo = k => { if (!months.has(k)) months.set(k, { ym: k, invoiced: 0, tax: 0, collected: 0, expenses: 0 }); return months.get(k); };
  live.forEach(v => {
    const t = invTotals(v); tot.invoiced += t.total; tot.labor += t.labor; tot.mats += t.mats; tot.fees += t.fees; tot.discount += t.discount; tot.tax += t.tax; tot.outstanding += t.balance;
    const m = mo((v.date || '').slice(0, 7)); m.invoiced += t.total; m.tax += t.tax;
    const n = cName(v), c = custs.get(n) || { name: n, count: 0, invoiced: 0, balance: 0 }; c.count++; c.invoiced += t.total; c.balance += t.balance; custs.set(n, c);
  });
  payments.forEach(p => { mo(p.date.slice(0, 7)).collected += p.amount; methods.set(p.method, (methods.get(p.method) || 0) + p.amount); });
  expenses.forEach(e => { mo(e.date.slice(0, 7)).expenses += e.amount; });
  tot.collected = payments.reduce((s, p) => s + p.amount, 0); tot.expenses = expenses.reduce((s, e) => s + e.amount, 0);
  return { invs, live, voided: invs.length - live.length, payments, expenses, tot, months: [...months.values()].sort((x, y) => x.ym.localeCompare(y.ym)),
    custs: [...custs.values()].sort((x, y) => y.invoiced - x.invoiced), methods: [...methods.entries()].sort((x, y) => y[1] - x[1]) };
}
const monthName = ym => { const d = parseDate(ym + '-01'); return d ? d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : ym; };
/* Owner only: expenses, mileage and payroll for the same period, and a rough profit before income tax. */
function bookRows(d) {
  const [a, b] = repRange(), k = bookTotals(a, b); if (!k) return null;
  const t = d.tot, matRc = t.expenses, empTax = r2(k.match), out = r2(matRc + k.expTotal + k.wages + empTax + k.contract + k.mded);
  return { k, rows: [['Job material receipts', matRc], ...k.cats.map(([n, v]) => [n, v]), ['Wages paid (gross)', k.wages], ['Your match, Social Security and Medicare', empTax], ['Contractors (1099)', k.contract], [`Mileage, ${k.mi.toLocaleString('en-US')} miles`, k.mded]],
    out, profit: r2(t.collected - t.tax - out) };
}
function taxSheet() {
  openSheet(() => {
    const d = taxData(), t = d.tot;
    return sheetHead('QuickBooks Export') + `<div class="sb endbar">
    <p class="hint">Download your customers, invoices and payments to bring into QuickBooks. Pick the dates first.</p>
    <div class="f"><label for="repperiod">Dates</label><select id="repperiod" data-change="repperiod">${options(Object.entries(PERIODS), REP.period)}</select></div>
    ${REP.period === 'custom' ? `<div class="two"><div class="f"><label for="repfrom">From</label><input id="repfrom" type="date" data-change="repdates" value="${esc(REP.from)}"></div><div class="f"><label for="repto">To</label><input id="repto" type="date" data-change="repdates" value="${esc(REP.to)}"></div></div>` : `<p class="hint">${esc(repLabel())}</p>`}
    <div class="sum" style="margin:0"><div><b>${usd0(t.invoiced)}</b><span>Invoiced</span></div><div><b>${usd0(t.collected)}</b><span>Collected</span></div><div><b${t.outstanding > 0 ? ' class="lowdot"' : ''}>${usd0(t.outstanding)}</b><span>Still owed</span></div></div>
    <p class="hint">${plural(d.live.length, 'invoice')} and ${plural(d.payments.length, 'payment')} in these dates. Estimates and voided invoices are left out.</p>
    ${qbBox() || `<p class="hint">${NO_PDF}</p>`}
    </div>`;
  }, { live: true });
}
/* Income: money that came in, week by week or month by month. */
const INC = { by: 'week' };
function payList() {
  const pays = [];
  S.invoices.filter(v => !isQuote(v) && v.status !== 'void').forEach(v => {
    (v.payments || []).forEach(p => p.date && pays.push({ date: dayOf(p.date), amount: num(p.amount) }));
    if (v.status === 'paid' && !(v.payments || []).length && (v.paidOn || v.date)) pays.push({ date: dayOf(v.paidOn || v.date), amount: invTotals(v).total });
  });
  return pays;
}
function incomeRows(by) {
  const pays = payList();
  const now = new Date(); now.setHours(0, 0, 0, 0); const rows = [];
  for (let i = 0; i < 12; i++) {
    let a, b, label;
    let tag;
    if (by === 'week') { a = new Date(now); a.setDate(a.getDate() - ((a.getDay() + 6) % 7) - 7 * i); b = new Date(a); b.setDate(b.getDate() + 6);
      label = 'Week of ' + a.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); tag = i === 0 ? 'This week' : i === 1 ? 'Last week' : ''; }
    else { a = new Date(now.getFullYear(), now.getMonth() - i, 1); b = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      label = a.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); tag = i === 0 ? 'This month' : i === 1 ? 'Last month' : ''; }
    const A0 = ymd(a), B0 = ymd(b), hit = pays.filter(p => p.date >= A0 && p.date <= B0);
    rows.push({ label, tag, range: by === 'week' ? `${a.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${b.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '', amt: hit.reduce((s, p) => s + p.amount, 0), n: hit.length });
  }
  return rows;
}
/* Year to date: money received since January 1, and a projection for the full year at the same pace. */
function incomeYtd() {
  const now = new Date(), y = now.getFullYear(), A0 = `${y}-01-01`, B0 = today(), hit = payList().filter(p => p.date >= A0 && p.date <= B0);
  const amt = hit.reduce((s, p) => s + p.amount, 0), days = Math.floor((new Date(B0 + 'T12:00:00') - new Date(A0 + 'T12:00:00')) / 864e5) + 1, inYear = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
  return { y, amt, n: hit.length, days, proj: days ? amt / days * inYear : 0, perMonth: days ? amt / days * (inYear / 12) : 0, range: `January 1 to ${new Date(B0 + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` };
}
function incomeSheet() {
  openSheet(() => {
    const by = INC.by === 'ytd' || INC.by === 'month' ? INC.by : 'week', seg = `<div class="authseg viewseg" role="group" aria-label="Show income by">${[['week', 'Weekly'], ['month', 'Monthly'], ['ytd', 'Year to Date']].map(([v, l]) => `<button type="button" data-act="incby" data-v="${v}" aria-pressed="${by === v}">${l}</button>`).join('')}</div>`;
    if (by === 'ytd') {
      const t = incomeYtd();
      return sheetHead('Income') + `<div class="sb endbar">${seg}
      <div class="sum" style="margin:0"><div><b>${usd0(t.amt)}</b><span>Year to date, ${t.y}</span></div><div><b>${usd0(t.proj)}</b><span>Projected for ${t.y}</span></div></div>
      <p class="hint">${esc(t.range)} · ${plural(t.n, 'payment')} · about ${usd0(t.perMonth)} a month.</p>
      <p class="hint">Projected keeps this year’s pace so far through December 31.</p>
      </div>`;
    }
    const rows = incomeRows(by), [cur, prev] = rows, tot = rows.reduce((s, r) => s + r.amt, 0), unit = by === 'week' ? 'week' : 'month';
    return sheetHead('Income') + `<div class="sb endbar">${seg}
    <div class="sum" style="margin:0"><div><b>${usd0(cur.amt)}</b><span>${cur.tag}</span></div><div><b>${usd0(prev.amt)}</b><span>${prev.tag}</span></div><div><b>${usd0(tot / 12)}</b><span>${by === 'week' ? 'Weekly' : 'Monthly'} average</span></div></div>
    <div class="list">${rows.map(r => `<div class="row"><span class="grow"><span class="t">${esc(r.label)}</span><span class="s">${[r.tag, r.range, plural(r.n, 'payment')].filter(Boolean).map(esc).join(' · ')}</span></span><span class="rt num"><b>${usd(r.amt)}</b></span></div>`).join('')}</div>
    <p class="hint">Money received, by the date it came in. Last 12 ${unit}s: ${usd(tot)}.</p>
    </div>`;
  }, { live: true });
}
function bookSheets() {
  const [a, b] = repRange(), k = bookTotals(a, b); if (!k) return [];
  const B = v => ({ v, b: true }), yr = +String(b).slice(0, 4) <= 9000 ? +String(b).slice(0, 4) : new Date().getFullYear(), job = id => { const j = jobById(id); return j ? (j.customer ? j.customer + ': ' : '') + j.title : ''; };
  const asc = L => L.slice().sort((x, y) => (x.date || '').localeCompare(y.date || ''));
  return [
    { name: 'Expenses', widths: [12, 30, 24, 16, 28, 30, 9, 12], rows: [['Date', 'Category', 'Paid to', 'Paid with', 'Job', 'Note', 'Photo', 'Amount'].map(B), ...asc(k.exp).map(e => [e.date, EXP_CAT[e.cat] || 'Other', e.vendor || '', e.paidWith || '', job(e.jobId), e.note || '', e.photo ? 'Yes' : '', r2(e.amount)]), [B('Total'), '', '', '', '', '', '', { v: k.expTotal, b: true }]] },
    { name: 'Mileage', widths: [12, 10, 40, 10, 12], rows: [['Date', 'Miles', 'Where and why', 'Rate', 'Deduction'].map(B), ...asc(k.miles).map(m => { const r = mileRate(+String(m.date).slice(0, 4)); return [m.date, num(m.miles), m.purpose || '', r, r2(num(m.miles) * r)]; }), [B('Total'), { v: k.mi, b: true }, '', '', { v: k.mded, b: true }]] },
    { name: 'Paychecks', widths: [12, 22, 12, 12, 9, 9, 12, 12, 12, 12, 12, 18], rows: [['Paid', 'Name', 'From', 'To', 'Hours', 'OT', 'Gross', 'Fed. tax', 'Soc. Sec.', 'Medicare', 'Net', 'Check or method'].map(B), ...asc(k.pays).map(p => [p.date, p.name + (p.contractor ? ' (1099)' : ''), p.from, p.to, r2(p.hrs), r2(p.ot), r2(p.gross), r2(p.fit), r2(p.ss), r2(p.med), r2(p.net), p.ref || ''])] },
    { name: 'W-2 and 1099 totals', widths: [24, 14, 14, 14, 14], rows: [[B(`Totals for ${yr}`)], [], ['Employee', 'Wages (1, 3, 5)', 'Fed. tax (2)', 'Soc. Sec. (4)', 'Medicare (6)'].map(B), ...payYear(yr).filter(r => !r.contractor).map(r => [r.name, r.gross, r.fit, r.ss, r.med]), [],
      ['Contractor or subcontractor', '1099-NEC amount', 'Needs a 1099'].map(B), ...necList(yr).map(n => [n.name, n.amt, n.needs ? 'Yes' : 'No']), [],
      ['Quarter', 'Wages', 'Fed. tax', 'SS and Medicare (both halves)', 'FL RT-6 tax'].map(B), ...payQuarters(yr).map(x => ['Q' + x.q, x.wages, x.fit, x.ssmed, x.rt]), [],
      ['Totals come from paychecks and expenses recorded in RP Manager. Check with your accountant before filing.']] }
  ];
}
function taxSheets() {
  const d = taxData(), t = d.tot, c = S.cfg, B = v => ({ v, b: true }), stat = v => INV_STATUS[invState(v)] || v.status;
  return [
    { name: 'Summary', widths: [34, 16], rows: [[B(`${c.company} income and tax report`)], [`Period: ${repLabel()}`], [`Prepared ${fmtLong(today())}`], [],
      [B('Income'), B('Amount')], ['Labor billed', r2(t.labor)], ['Materials billed (taxable sales)', r2(t.mats)], ['Other charges', r2(t.fees)], ['Discounts given', -r2(t.discount)], ['Sales tax charged', r2(t.tax)], [B('Total invoiced'), { v: r2(t.invoiced), b: true }], [],
      [B('Cash'), B('Amount')], ['Payments collected', r2(t.collected)], ['Still owed on these invoices', r2(t.outstanding)], [],
      ...(br => br ? [[B('Expenses and payroll'), B('Amount')], ...br.rows.filter(r => r[1]).map(([n, v]) => [n, r2(v)]), [B('Total costs'), { v: br.out, b: true }], ['Collected, less sales tax', r2(t.collected - t.tax)], [B('Rough profit before income tax'), { v: br.profit, b: true }], []]
        : [[B('Expenses'), B('Amount')], ['Material receipts', r2(t.expenses)], []])(bookRows(d)),
      [B('Payments by method'), B('Amount')], ...d.methods.map(([m, a]) => [m, r2(a)]), [],
      [`Invoices: ${d.live.length}. Voided: ${d.voided}. Estimates are not included.`], ['Invoiced counts by invoice date. Collected counts by the date the payment was recorded.']] },
    { name: 'Invoices', widths: [10, 12, 12, 24, 28, 10, 11, 11, 11, 11, 11, 11, 11, 11], rows: [['Number', 'Date', 'Due', 'Customer', 'Job', 'Status', 'Labor', 'Materials', 'Other', 'Discount', 'Sales tax', 'Total', 'Paid', 'Balance'].map(B),
      ...d.invs.map(v => { const x = invTotals(v), j = jobById(v.jobId) || {}, z = v.status === 'void'; return [numTxt(v.num || ''), v.date || '', v.due || '', j.customer || '', j.title || '', stat(v), ...(z ? [0, 0, 0, 0, 0, 0, 0, 0] : [x.labor, x.mats, x.fees, x.discount, x.tax, x.total, x.paid, x.balance].map(r2))]; }),
      [B('Total'), '', '', '', '', '', ...[t.labor, t.mats, t.fees, t.discount, t.tax, t.invoiced, t.invoiced - t.outstanding, t.outstanding].map(n => ({ v: r2(n), b: true }))]] },
    { name: 'Payments', widths: [12, 10, 24, 14, 26, 12], rows: [['Date', 'Invoice', 'Customer', 'Method', 'Note', 'Amount'].map(B), ...d.payments.map(p => [p.date, String(p.num), p.customer, p.method, p.note, r2(p.amount)]), [B('Total'), '', '', '', '', { v: r2(t.collected), b: true }]] },
    { name: 'Receipts', widths: [12, 20, 28, 24, 30, 12], rows: [['Date', 'Store', 'Job', 'Customer', 'Note', 'Amount'].map(B), ...d.expenses.map(e => [e.date, e.vendor, e.job, e.customer, e.note, r2(e.amount)]), [B('Total'), '', '', '', '', { v: r2(t.expenses), b: true }]] },
    { name: 'By month', widths: [14, 13, 13, 13, 13], rows: [['Month', 'Invoiced', 'Collected', 'Sales tax', 'Receipts'].map(B), ...d.months.map(m => [monthName(m.ym), r2(m.invoiced), r2(m.collected), r2(m.tax), r2(m.expenses)])] },
    ...bookSheets()
  ];
}
/* ================= QuickBooks export =================
   One row per invoice line, in the column layout QuickBooks Online's Import invoices tool expects.
   Products and services used: Labor, Materials, Other charges, Discount. */
/* QuickBooks Online's invoice import (US) takes one row per line, no negative lines (so discounts are taken off the lines themselves),
   no more than 100 invoices or 1,000 rows per file, and no sales tax columns. Sales tax charged goes on its own "Sales tax" line so totals match. */
const QB_HEAD = ['InvoiceNo', 'Customer', 'InvoiceDate', 'DueDate', 'Terms', 'Memo', 'Item(Product/Service)', 'ItemDescription', 'ItemQuantity', 'ItemRate', 'ItemAmount', 'ServiceDate'];
const QB = { onlyNew: true };
const usDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${m[2]}/${m[3]}/${m[1]}` : ''; };
const qbTerms = v => { const d = Math.round((parseDate(v.due) - parseDate(v.date)) / 864e5); return !Number.isFinite(d) ? '' : d <= 0 ? 'Due on receipt' : d === 15 ? 'Net 15' : d === 30 ? 'Net 30' : d === 60 ? 'Net 60' : ''; };
const qbName = s => String(s || '').replace(/\s+/g, ' ').replace(/:/g, ' -').trim().slice(0, 100);
function qbInvoices(onlyNew = QB.onlyNew) {
  const [a, b] = repRange();
  return S.invoices.filter(v => !isQuote(v) && v.status !== 'void' && v.status !== 'draft' && v.num && dayOf(v.date) >= a && dayOf(v.date) <= b && (!onlyNew || !v.qbOn) && invTotals(v).total > 0)
    .sort((x, y) => (x.date || '').localeCompare(y.date || '') || String(x.num).localeCompare(String(y.num), 'en', { numeric: true }));
}
/* The lines of one invoice, each with a positive amount, adding up to the invoice total to the cent. */
function qbLines(v) {
  const t = invTotals(v), L = [];
  if (t.labor) L.push({ item: 'Labor', desc: `Labor, ${num(v.hours)} h`, qty: num(v.hours), rate: num(v.rate), amt: t.labor });
  if (t.adjusted) { if (t.mats) L.push({ item: 'Materials', desc: `Materials and parts (${plural((v.lines || []).length, 'item')})`, qty: 1, rate: t.mats, amt: t.mats }); }
  else (v.lines || []).forEach(l => { const amt = r2(num(l.qty) * num(l.price)); if (amt > 0) L.push({ item: 'Materials', desc: l.name + (l.size ? ', ' + szTxt(l.size) : ''), qty: num(l.qty), rate: num(l.price), amt }); });
  (v.fees || []).forEach(f => { const amt = r2(num(f.amount)); if (amt > 0) L.push({ item: 'Other charges', desc: f.name || 'Other charge', qty: 1, rate: amt, amt }); });
  let off = r2(t.discount + (v.fees || []).reduce((s, f) => s + Math.max(0, -num(f.amount)), 0));
  for (const k of ['Labor', 'Other charges', 'Materials']) {
    L.filter(x => x.item === k).forEach(x => { if (off <= 0) return; const cut = r2(Math.min(off, x.amt)); x.amt = r2(x.amt - cut); x.qty = 1; x.rate = x.amt; x.desc += ` (less ${usd(cut)} discount)`; off = r2(off - cut); });
  }
  if (t.tax > 0) L.push({ item: 'Sales tax', desc: `Sales tax on materials, ${num(S.cfg.tax)}%`, qty: 1, rate: t.tax, amt: t.tax });
  const out = L.filter(x => x.amt > 0), gap = r2(t.total - out.reduce((s, x) => s + x.amt, 0));
  if (gap && out.length) { const x = out[out.length - 1]; x.amt = r2(x.amt + gap); x.qty = 1; x.rate = x.amt; }
  return out;
}
function qbInvoiceRows(list = qbInvoices()) {
  const rows = [];
  list.forEach(v => {
    const j = jobById(v.jobId) || {}, cust = (j.customerId && realCust(j.customerId)) || {};
    const head = [numTxt(v.num), qbCustName(j.customer || cust.name || 'Customer', cust.no), usDate(v.date), usDate(v.due || v.date), qbTerms(v), [j.title, v.notes].filter(Boolean).join('. ').replace(/\s+/g, ' ').slice(0, 1000)];
    qbLines(v).forEach(x => rows.push([...head, x.item, x.desc.slice(0, 4000), r2(x.qty), r2(x.rate), r2(x.amt), usDate(j.end || j.start || v.date)]));
  });
  return rows;
}
/* Files of no more than 100 invoices and 1,000 rows each. */
function qbChunks(list = qbInvoices()) {
  const out = []; let cur = [], rows = 0;
  list.forEach(v => { const n = qbLines(v).length; if (cur.length && (cur.length >= 100 || rows + n > 1000)) { out.push(cur); cur = []; rows = 0; } cur.push(v); rows += n; });
  if (cur.length) out.push(cur);
  return out;
}
const csvText = rows => '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
function qbInvoiceFile() {
  const list = qbInvoices(), parts = qbChunks(list);
  if (!list.length) throw new Error(QB.onlyNew ? 'Every invoice in this period was already sent to QuickBooks.' : 'No invoices with a number in this period.');
  const blob = parts.length === 1 ? csvBlob([QB_HEAD, ...qbInvoiceRows(parts[0])])
    : new Blob([zipStore(parts.map((p, i) => [`QuickBooks-invoices-part-${i + 1}-of-${parts.length}.csv`, csvText([QB_HEAD, ...qbInvoiceRows(p)])]))], { type: 'application/zip' });
  const when = today(); list.forEach(v => { if (!v.qbOn) { v.qbOn = when; put('invoices', v); } });
  return { blob, zip: parts.length > 1 };
}
const csvCell = c => { const x = String(c ?? ''); return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
const csvBlob = rows => new Blob([csvText(rows)], { type: 'text/csv' });
function payrollRows(offset) {
  const per = payPeriod(offset);
  return crewP().map(p => { const x = payFor(p, per); return [p.name, usDate(ymd(per.start)), usDate(ymd(per.end)), usDate(ymd(per.payday)), r2(x.reg), r2(x.ot), r2(x.hrs), x.rate ? r2(x.rate) : '', x.rate ? x.gross : '']; });
}
const PAY_HEAD = ['Employee', 'Period start', 'Period end', 'Pay date', 'Regular hours', 'Overtime hours', 'Total hours', 'Rate', 'Gross pay'];
function qbSheets() {
  const d = taxData(), B = v => ({ v, b: true }), inv = qbInvoiceRows(qbInvoices(false));
  return [
    { name: 'Invoices for QuickBooks', widths: [10, 22, 12, 12, 13, 30, 20, 34, 11, 11, 11, 12], rows: [QB_HEAD.map(B), ...inv] },
    { name: 'Payments', widths: [12, 10, 24, 12, 14, 26, 12], rows: [['Date', 'Invoice', 'Customer', 'Customer No', 'Method', 'Note', 'Amount'].map(B), ...d.payments.map(x => [usDate(x.date), String(x.num), x.customer, x.custNo || '', x.method, x.note, r2(x.amount)]), [B('Total'), '', '', '', '', '', { v: r2(d.tot.collected), b: true }]] },
    { name: 'Payroll hours', widths: [22, 12, 12, 12, 13, 14, 12, 10, 12], rows: [PAY_HEAD.map(B), ...(isStaff() ? [...payrollRows(-1), ...payrollRows(0)] : []), [], ['Hours are after breaks. Overtime is time and a half past 40 hours in a Wednesday-to-Tuesday week. The current pay period is still adding up.']] },
    { name: 'Customers', widths: [24, 14, 26, 16, 26, 14, 7, 9, 8, 30, 12], rows: [QB_CUST_HEAD.map(B), ...qbCustomerRows()] },
    { name: 'Material receipts', widths: [12, 20, 28, 24, 30, 12], rows: [['Date', 'Store', 'Job', 'Customer', 'Note', 'Amount'].map(B), ...d.expenses.map(e => [usDate(e.date), e.vendor, e.job, e.customer, e.note, r2(e.amount)]), [B('Total'), '', '', '', '', { v: r2(d.tot.expenses), b: true }]] },
    { name: 'Sales tax', widths: [14, 10, 14, 18, 18, 14], rows: (st => [['Month', 'Invoices', 'Gross sales', 'Exempt (labor, other)', 'Taxable (materials)', 'Tax collected'].map(B), ...st,
      [B('Total'), st.reduce((x, r) => x + r[1], 0), ...[2, 3, 4, 5].map(i => ({ v: r2(st.reduce((x, r) => x + r[i], 0)), b: true }))], [],
      [`Tax rate ${num(S.cfg.tax)}% on materials only, as charged on the invoices. Figures by invoice date, for the Florida sales and use tax return (DR-15). Check with your accountant before filing.`]])(salesTaxRows()) }
  ];
}
/* Customers on this period's invoices, in QuickBooks Online's customer import layout. Import these before the invoices. */
const QB_CUST_HEAD = ['Name', 'Company', 'Email', 'Phone', 'Street', 'City', 'State', 'ZIP', 'Country', 'Notes', 'Customer No'];
function splitAddr(a) {
  const m = /^\s*(.+?),\s*([^,]+?),\s*([A-Za-z]{2})\.?\s*(\d{5}(?:-\d{4})?)?\s*$/.exec(a || '');
  return m ? [m[1], m[2], m[3].toUpperCase(), m[4] || ''] : [String(a || '').trim(), '', '', ''];
}
function qbCustomerRows() {
  const sent = new Set(S.invoices.filter(v => v.qbOn).map(v => nameKey((jobById(v.jobId) || {}).customer))), names = new Set(qbInvoices().map(v => nameKey((jobById(v.jobId) || {}).customer)).filter(k => k && !(QB.onlyNew && sent.has(k)))), out = [];
  allCustomers().filter(c => names.has(nameKey(c.name))).forEach(c => {
    const j = custJobs(c)[0] || {}, addr = c.address || j.address || '';
    out.push([qbCustName(c.name, c.no), '', c.email || '', c.phone || j.phone || '', ...splitAddr(addr), 'USA', (c.notes || '').replace(/\s+/g, ' ').slice(0, 2000), c.no || '']);
  });
  return out;
}
/* Florida sales and use tax return (DR-15) figures by month: gross sales, exempt (labor and other), taxable (materials), tax collected. */
function salesTaxRows() {
  const [a, b] = repRange(), m = new Map();
  S.invoices.filter(v => !isQuote(v) && v.status !== 'void' && v.status !== 'draft' && dayOf(v.date) >= a && dayOf(v.date) <= b).forEach(v => {
    const t = invTotals(v), k = (v.date || '').slice(0, 7), r = m.get(k) || { k, gross: 0, exempt: 0, taxable: 0, tax: 0, n: 0 };
    r.gross += t.total - t.tax; r.taxable += t.mats; r.exempt += t.total - t.tax - t.mats; r.tax += t.tax; r.n++; m.set(k, r);
  });
  return [...m.values()].sort((x, y) => x.k.localeCompare(y.k)).map(r => [monthName(r.k), r.n, r2(r.gross), r2(r.exempt), r2(r.taxable), r2(r.tax)]);
}
const qbMonth = () => repRange()[0].slice(0, 7);
function qbBox() {
  if (!canDL()) return '';
  const list = qbInvoices(), parts = qbChunks(list), rows = list.reduce((a, v) => a + qbLines(v).length, 0), sent = qbInvoices(false).length - list.length;
  return `<div class="box qb"><h3>Files for QuickBooks</h3>
    <label class="pon"><input type="checkbox" data-change="qbnew"${QB.onlyNew ? ' checked' : ''}> Only invoices not sent to QuickBooks yet</label>
    <p class="hint">${plural(list.length, 'invoice')} (${plural(rows, 'line')}) ready for these dates${QB.onlyNew && sent ? `. ${plural(sent, 'invoice')} already sent ${sent === 1 ? 'is' : 'are'} left out` : ''}.${parts.length > 1 ? ` QuickBooks takes 100 invoices per upload, so you’ll get ${parts.length} files in a zip. Import them one at a time.` : ''}</p>
    <div class="acts"><button class="btn" data-act="qbcust">1. Customers (CSV)</button><button class="btn p" data-act="qbcsv"${list.length ? '' : ' disabled'}>2. Invoices (CSV)</button></div>
    <p class="hint">Downloading the invoice file marks those invoices as sent, so next month’s file won’t repeat them. Uncheck the box above to download them again.</p>
    <details class="more" data-k="qbhelp"><summary>How to import, step by step</summary><div class="hint">
      <p><b>One-time setup in QuickBooks</b></p>
      <p>1. Settings (gear), Account and settings, Sales: turn on <b>Custom transaction numbers</b>, so QuickBooks keeps your invoice numbers.</p>
      <p>2. Sales, Products and services: add four items with these exact names: <b>Labor</b> (Service), <b>Materials</b> (Non-inventory), <b>Other charges</b> (Service) and <b>Sales tax</b> (Service). Ask your accountant which account each one posts to. You only need Sales tax if you charge it.</p>
      <p>3. Sales tax must be turned off in QuickBooks for its invoice import to work. Any sales tax you charged comes in as its own Sales tax line, so totals still match. Florida plumbers installing materials usually don’t charge sales tax, so check with your accountant.</p>
      <p><b>Each month</b></p>
      <p>1. Set the period above to Last month and download 1. Customers and 2. Invoices.</p>
      <p>2. In QuickBooks: Settings (gear), Import data, Customers. Upload the customers file and match the columns. Names already in QuickBooks are skipped.</p>
      <p>3. Settings (gear), Import data, Invoices. Upload the invoices file. Choose the date format MM/dd/yyyy, map each column to the field with the same name, and check “Add new customers” and “Add new products and services.”</p>
      <p>4. Check that the invoice count and total match the Invoice Totals file. Then, as each deposit shows up in the bank feed, match it to its invoice and QuickBooks marks it paid. QuickBooks can’t import payments, so Payments Received is your checklist.</p></div></details>
    <div class="acts"><button class="btn" data-act="invsum">Invoice Totals (CSV)</button><button class="btn" data-act="qbpaid">Payments Received (CSV)</button><button class="btn" data-act="qbxlsx">Everything in Excel</button></div>
    <p class="hint">Invoice Totals is one line per invoice: number, customer, labor, materials, tax, total, paid and balance. Use them to check totals, not for importing.</p></div>`;
}

/* A real .xlsx with no library: a handful of small XML files in an uncompressed zip. */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  files.forEach(([name, text]) => {
    const nm = enc.encode(name), data = typeof text === 'string' ? enc.encode(text) : text, crc = crc32(data);
    const head = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)];
    parts.push(new Uint8Array([0x50, 0x4B, 3, 4, ...head]), nm, data);
    central.push(new Uint8Array([0x50, 0x4B, 1, 2, ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
    off += 30 + nm.length + data.length;
  });
  const cSize = central.reduce((a, p) => a + p.length, 0);
  return new Blob([...parts, ...central, new Uint8Array([0x50, 0x4B, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cSize), ...u32(off), ...u16(0)])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xlsxBlob(sheets) {
  const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[^\x09\x0A\x0D\x20-퟿-�]/g, '');
  const col = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', RL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const sheetXml = sh => `${H}<worksheet xmlns="${NS}"><cols>${(sh.widths || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${sh.rows.map((row, r) => `<row r="${r + 1}">${row.map((cell, c) => {
    const o = cell !== null && typeof cell === 'object' ? cell : { v: cell }, ref = col(c) + (r + 1);
    if (o.v === '' || o.v == null) return '';
    return typeof o.v === 'number' ? `<c r="${ref}" s="${o.b ? 3 : 2}"><v>${Number.isFinite(o.v) ? o.v : 0}</v></c>` : `<c r="${ref}" t="inlineStr" s="${o.b ? 1 : 0}"><is><t xml:space="preserve">${x(o.v)}</t></is></c>`;
  }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zipStore([
    ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${PK}"><Relationship Id="rId1" Type="${RL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${NS}" xmlns:r="${RL}"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${PK}">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${RL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${RL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${H}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])
  ]);
}
/* A plain table for PDFs: cols are { t: heading, w: width in points, r: right-aligned }. The first column takes the leftover width. */
function pdfTable(k, cols, rows, lastBold) {
  const { doc, M, R } = k, fixed = cols.slice(1).reduce((a, c) => a + c.w, 0), w0 = R - M - fixed;
  const xs = []; let x = M; cols.forEach((c, i) => { const w = i ? c.w : w0; xs.push(c.r ? x + w - 5 : x + 5); x += w; });
  const head = () => { doc.setFillColor(...(k.navyHead ? NAVY : [236, 240, 247])); doc.rect(M, k.y, R - M, 17, 'F'); k.font('bold', 8.5, k.navyHead ? [255, 255, 255] : GREY); cols.forEach((c, i) => k.text(c.t, xs[i], k.y + 11.5, c.r ? { align: 'right' } : undefined)); k.y += 17; };
  k.room(40); head();
  rows.forEach((row, n) => {
    const bold = lastBold && n === rows.length - 1; k.font(bold ? 'bold' : 'normal', 9);
    const pad = k.pad ?? 6, first = k.wrap(row[0], w0 - 10), h = first.length * 11 + pad;
    if (k.y + h > (k.lim || 740)) { doc.addPage(); k.y = M; head(); k.font(bold ? 'bold' : 'normal', 9); }
    const base = k.y + 11 - (6 - pad) / 2; doc.text(first, xs[0], base);
    row.slice(1).forEach((cell, i) => { const c = cols[i + 1]; k.text(c.r ? cell : k.wrap(cell, c.w - 8)[0] || '', xs[i + 1], base, c.r ? { align: 'right' } : undefined); });
    k.y += h; k.rule(k.y, 0.5, [222, 227, 235]);
  });
  k.y += k.pad != null ? 10 : 16;
}
async function taxPDF() {
  const k = await newPdf(), { M, R } = k, d = taxData(), t = d.tot, c = S.cfg, sec = s => { k.room(60); k.font('bold', 12, NAVY); k.text(s, M, k.y); k.y += 8; };
  pdfHeader(k, 'Income and tax report', [repLabel(), `Prepared ${fmtLong(today())}`]);
  sec('Summary');
  pdfTable(k, [{ t: 'Item' }, { t: 'Amount', w: 110, r: true }], [['Labor billed', usd(t.labor)], ['Materials billed (taxable sales)', usd(t.mats)], ['Other charges', usd(t.fees)], ['Discounts given', (t.discount ? '-' : '') + usd(t.discount)], ['Sales tax charged', usd(t.tax)], ['Total invoiced', usd(t.invoiced)],
    ['Payments collected', usd(t.collected)], ['Still owed on these invoices', usd(t.outstanding)], ['Material receipts (expenses)', usd(t.expenses)]]);
  const br = bookRows(d);
  if (br) { sec('Expenses and payroll'); pdfTable(k, [{ t: 'Item' }, { t: 'Amount', w: 110, r: true }], [...br.rows.filter(r => r[1]).map(([n, v]) => [n, usd(v)]), ['Total costs', usd(br.out)], ['Collected, less sales tax', usd(t.collected - t.tax)], ['Rough profit before income tax', usd(br.profit)]]); }
  if (d.months.length) { sec('By month'); pdfTable(k, [{ t: 'Month' }, { t: 'Invoiced', w: 90, r: true }, { t: 'Collected', w: 90, r: true }, { t: 'Sales tax', w: 80, r: true }, { t: 'Receipts', w: 80, r: true }], d.months.map(m => [monthName(m.ym), usd(m.invoiced), usd(m.collected), usd(m.tax), usd(m.expenses)])); }
  sec('Invoices');
  pdfTable(k, [{ t: 'Customer' }, { t: 'Number', w: 54 }, { t: 'Date', w: 70 }, { t: 'Status', w: 56 }, { t: 'Tax', w: 54, r: true }, { t: 'Total', w: 70, r: true }, { t: 'Balance', w: 66, r: true }],
    [...d.invs.map(v => { const x = invTotals(v), z = v.status === 'void'; return [(jobById(v.jobId) || {}).customer || 'No customer', numTxt(v.num || ''), fmtLong(v.date), INV_STATUS[invState(v)] || '', z ? '' : usd(x.tax), z ? '' : usd(x.total), z ? '' : usd(x.balance)]; }), ['Total', '', '', '', usd(t.tax), usd(t.invoiced), usd(t.outstanding)]], true);
  if (d.payments.length) { sec('Payments received'); pdfTable(k, [{ t: 'Customer' }, { t: 'Invoice', w: 60 }, { t: 'Date', w: 76 }, { t: 'Method', w: 90 }, { t: 'Amount', w: 80, r: true }], [...d.payments.map(p => [p.customer, String(p.num), fmtLong(p.date), p.method, usd(p.amount)]), ['Total', '', '', '', usd(t.collected)]], true); }
  if (d.expenses.length) { sec('Material receipts'); pdfTable(k, [{ t: 'Store and job' }, { t: 'Date', w: 76 }, { t: 'Amount', w: 80, r: true }], [...d.expenses.map(e => [[e.vendor || 'Receipt', e.job].filter(Boolean).join(', '), fmtLong(e.date), usd(e.amount)]), ['Total', '', usd(t.expenses)]], true); }
  pdfFooter(k, `${c.company}  |  Estimates are not included. Invoiced counts by invoice date, collected by payment date.`);
  return k.doc.output('blob');
}

/* ================= taxes and books (owner only) =================
   Business expenses, mileage and paychecks live in their own 'books' records, which only the owner loads.
   Receipt photos for expenses are saved beside each expense (bookpics/<id>) and load when it is opened. */
const EXP_CATS = [
  ['mats', 'Job materials and supplies', 'Parts and materials for customer jobs. Job receipts are counted here too.'],
  ['tools', 'Tools and equipment', 'Drills, press tools, cameras, jetters, ladders.'],
  ['fuel', 'Truck fuel', 'Leave out if you deduct mileage instead.'],
  ['truck', 'Truck repairs and upkeep', 'Tires, oil changes, repairs, registration. Leave out if you deduct mileage instead.'],
  ['ins', 'Insurance', 'General liability, workers’ comp, commercial auto.'],
  ['lic', 'Licenses, permits and fees', 'State license, permits, inspection fees.'],
  ['phone', 'Phone and internet', 'The business share of the phone bill.'],
  ['ads', 'Advertising and website', 'Website, ads, truck lettering, business cards.'],
  ['office', 'Office, software and supplies', 'Software, printer ink, office supplies.'],
  ['fees', 'Bank and card fees', 'Square fees, bank fees.'],
  ['subs', 'Subcontractors (1099)', 'People you pay who are not employees. Put their name in Paid to.'],
  ['gear', 'Uniforms and safety gear', 'Work shirts with the logo, boots, gloves, glasses.'],
  ['rent', 'Rent and storage', 'Shop or storage unit.'],
  ['meals', 'Business meals', 'Usually only half is deductible.'],
  ['train', 'Training and dues', 'Continuing education, trade association dues.'],
  ['wages', 'Wages and payroll service', 'Paychecks, payroll taxes and the payroll company’s fee.'],
  ['other', 'Other', '']
];
const EXP_CAT = Object.fromEntries(EXP_CATS.map(([k, n]) => [k, n]));
const PAID_WITH = ['Business card', 'Business bank', 'Cash', 'Check', 'Personal card'];
const MILE_RATES = { 2024: 0.67, 2025: 0.70, 2026: 0.725 };
const mileRate = y => num(S.cfg.mileRate) || MILE_RATES[y] || MILE_RATES[2026];
const SS_RATE = 0.062, MED_RATE = 0.0145, SS_BASE = 184500, FUTA_RATE = 0.006, FUTA_BASE = 7000, RT_BASE = 7000;
const rtRate = () => (S.cfg.rtRate === '' || S.cfg.rtRate == null ? 2.7 : num(S.cfg.rtRate)) / 100;
const NEC_MIN = 2000;
const books = () => S.books || [];
const bookList = (kind, y) => books().filter(b => b.kind === kind && (!y || String(b.date || '').slice(0, 4) === String(y))).sort((a, b) => (b.date || '').localeCompare(a.date || '') || num(b.ts) - num(a.ts));
const isContractor = p => /1099|contractor/i.test((p && p.empType) || '');
const BK = { tab: 'exp', year: new Date().getFullYear() };
const BKPIC = {}, BKPEND = { img: null };
const bkYears = () => { const y = new Date().getFullYear(), s = new Set([y, y - 1]); books().forEach(b => { const n = +String(b.date || '').slice(0, 4); if (n) s.add(n); }); return [...s].sort((a, b) => b - a); };
const qOf = d => Math.floor((+String(d).slice(5, 7) - 1) / 3) + 1;

function putBook(b) {
  if (!Array.isArray(S.books)) S.books = [];
  const i = S.books.findIndex(x => x.id === b.id);
  if (i < 0) S.books.push(b); else S.books[i] = b;
  write(`books/${b.id}`, b); saveLocal();
}
function dropBook(id) {
  S.books = books().filter(x => x.id !== id);
  write(`books/${id}`, null); saveLocal();
  delete BKPIC[id];
  if (mode === 'cloud') write(`bookpics/${id}/photo`, null); else { try { localStorage.removeItem('rp-mgmt-bookpic-' + id); } catch (e) { /* nothing saved */ } }
}
function saveBookPic(id, img) {
  BKPIC[id] = img;
  if (mode === 'cloud') write(`bookpics/${id}/photo`, { data: img.data, w: img.w, h: img.h });
  else { try { localStorage.setItem('rp-mgmt-bookpic-' + id, JSON.stringify(img)); } catch (e) { toast('This browser is out of room for photos, so the receipt photo won’t be kept.'); } }
}
async function loadBookPic(id) {
  if (id in BKPIC || BKPIC['busy:' + id]) return;
  BKPIC['busy:' + id] = true;
  try {
    if (mode === 'cloud' && DB) { const snap = await DB.collection(`bookpics/${id}`).get(); const d = snap.docs[0]; BKPIC[id] = d ? d.data() : null; }
    else BKPIC[id] = JSON.parse(localStorage.getItem('rp-mgmt-bookpic-' + id) || 'null');
  } catch (e) { BKPIC[id] = null; }
  delete BKPIC['busy:' + id]; paintExpPic();
}

/* ----- tax dates ----- */
function bizDay(y, m, d) { const t = new Date(y, m - 1, d); while (t.getDay() === 0 || t.getDay() === 6) t.setDate(t.getDate() + 1); return ymd(t); }
function taxDates(y) {
  const hasPay = books().some(b => b.kind === 'pay') || crewP().length > 0, salesTax = num(S.cfg.tax) > 0, L = [];
  const add = (m, d, title, note, on = true) => { if (on) L.push({ date: bizDay(y, m, d), title, note }); };
  add(1, 15, `Estimated tax, 4th quarter ${y - 1}`, 'Federal estimated income tax payment (Form 1040-ES).');
  add(1, 31, 'W-2s and 1099s due', 'Give W-2s to employees and file W-2s and W-3 with Social Security. Send 1099-NEC to anyone you paid $600 or more in ' + (y - 1) + ' ($2,000 starting with 2026 payments) and file with the IRS.');
  add(1, 31, `Payroll returns, 4th quarter ${y - 1}`, 'Form 941, Form 940 (yearly federal unemployment) and Florida reemployment tax RT-6.', hasPay);
  add(4, 15, `Income tax return ${y - 1} and estimated tax, 1st quarter`, 'File the business and personal return or an extension, and pay the first estimated tax payment.');
  add(4, 30, 'Payroll returns, 1st quarter', 'Form 941 and Florida RT-6.', hasPay);
  add(6, 15, 'Estimated tax, 2nd quarter', 'Federal estimated income tax payment (Form 1040-ES).');
  add(7, 31, 'Payroll returns, 2nd quarter', 'Form 941 and Florida RT-6.', hasPay);
  add(9, 15, 'Estimated tax, 3rd quarter', 'Federal estimated income tax payment (Form 1040-ES).');
  add(10, 31, 'Payroll returns, 3rd quarter', 'Form 941 and Florida RT-6.', hasPay);
  for (let m = 1; m <= 12; m++) {
    add(m, 15, 'Payroll tax deposit', 'Deposit last month’s withheld income tax, Social Security and Medicare through EFTPS (monthly depositors).', hasPay && books().some(b => b.kind === 'pay'));
    add(m, 20, 'Florida sales tax return', 'File and pay the DR-15 for last month’s sales tax charged.', salesTax);
  }
  return L.sort((a, b) => a.date.localeCompare(b.date));
}
const upcomingTax = days => { const t = today(), end = addDays(days), y = new Date().getFullYear(); return [...taxDates(y), ...taxDates(y + 1)].filter(x => x.date >= t && x.date <= end); };
function taxDatesCard() {
  return '';   // tax tools are turned off: RP Manager is not used for taxes
  if (!isStaff() || mode === 'loading' || S.cfg.taxDatesOff) return '';
  const list = upcomingTax(21);
  if (!list.length) return '';
  return `<section class="sec"><div class="sh"><h2>Tax dates coming up</h2><button class="link" data-act="books" data-k="dates">See All</button></div>
    <div class="list">${list.slice(0, 3).map(x => `<button class="row" data-act="books" data-k="dates"><span class="when">${esc(shortLong(x.date))}<small>${esc(parseDate(x.date).toLocaleDateString('en-US', { weekday: 'long' }))}</small></span><span class="grow"><span class="t">${esc(x.title)}</span><span class="s">${esc(x.note)}</span></span></button>`).join('')}</div></section>`;
}

/* ----- payroll math ----- */
function ytdWages(who, y, beforeId) { return bookList('pay', y).filter(p => p.who === who && p.id !== beforeId).reduce((a, p) => a + num(p.gross), 0); }
function payTaxes(p, gross, fit, y, id) {
  if (isContractor(p)) return { fit: 0, ss: 0, med: 0, net: r2(gross) };
  const prior = ytdWages(p.id, y, id), ssWage = Math.max(0, Math.min(gross, SS_BASE - prior));
  const ss = r2(ssWage * SS_RATE), med = r2(gross * MED_RATE);
  return { fit: r2(fit), ss, med, net: r2(gross - fit - ss - med) };
}
/* Year totals per person: W-2 boxes for employees, 1099-NEC totals for contractors. */
function payYear(y) {
  const by = new Map();
  bookList('pay', y).forEach(p => {
    const r = by.get(p.who) || { who: p.who, name: p.name, contractor: !!p.contractor, gross: 0, fit: 0, ss: 0, med: 0, net: 0, n: 0, futaW: 0, rtW: 0 };
    r.name = p.name; r.n++; ['gross', 'fit', 'ss', 'med', 'net'].forEach(k => { r[k] = r2(r[k] + num(p[k])); }); by.set(p.who, r);
  });
  const rows = [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  rows.forEach(r => { if (!r.contractor) { r.futaW = Math.min(r.gross, FUTA_BASE); r.rtW = Math.min(r.gross, RT_BASE); } });
  return rows;
}
function payQuarters(y) {
  const Q = [1, 2, 3, 4].map(q => ({ q, wages: 0, fit: 0, ssmed: 0, rtW: 0, futaW: 0, n: 0 })), seen = new Map();
  bookList('pay', y).slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach(p => {
    if (p.contractor) return;
    const x = Q[qOf(p.date) - 1], before = seen.get(p.who) || 0, g = num(p.gross);
    x.n++; x.wages += g; x.fit += num(p.fit); x.ssmed += 2 * (num(p.ss) + num(p.med));
    x.rtW += Math.max(0, Math.min(g, RT_BASE - before)); x.futaW += Math.max(0, Math.min(g, FUTA_BASE - before));
    seen.set(p.who, before + g);
  });
  return Q.map(x => ({ ...x, wages: r2(x.wages), fit: r2(x.fit), ssmed: r2(x.ssmed), rt: r2(x.rtW * rtRate()), futa: r2(x.futaW * FUTA_RATE) }));
}
/* Everyone who needs a 1099-NEC: contractor paychecks plus subcontractor expenses, by name. */
function necList(y) {
  const m = new Map(), add = (name, amt) => { const k = String(name || 'No name').trim(); m.set(k, r2((m.get(k) || 0) + num(amt))); };
  bookList('pay', y).filter(p => p.contractor).forEach(p => add(p.name, p.gross));
  bookList('exp', y).filter(e => e.cat === 'subs').forEach(e => add(e.vendor, e.amount));
  return [...m.entries()].map(([name, amt]) => ({ name, amt, needs: amt >= (y >= 2026 ? NEC_MIN : 600) })).sort((a, b) => b.amt - a.amt);
}

/* ----- the Taxes and Books sheet ----- */
function booksSheet(tab) {
  if (!isStaff()) return toast('Only the owner and admin can see the books.');
  if (tab) BK.tab = tab;
  setTimeout(bankTasks, 800);
  openSheet(() => {
    const y = BK.year, tabs = [['exp', 'Expenses'], ['month', 'Monthly Report'], ['mile', 'Mileage'], ['pay', 'Payroll'], ['dates', 'Tax Dates']];
    return sheetHead('Taxes and Books') + `<div class="sb endbar">
      <div class="seg bkseg">${tabs.map(([k, l]) => `<button class="chip" data-act="bktab" data-k="${k}" aria-pressed="${BK.tab === k}">${l}</button>`).join('')}</div>
      ${BK.tab === 'dates' || BK.tab === 'month' ? '' : `<div class="f"><label for="bkyear">Year</label><select id="bkyear" data-change="bkyear">${options(bkYears().map(n => [String(n), String(n)]), String(y))}</select></div>`}
      ${BK.tab === 'exp' ? bkExpenses(y) : BK.tab === 'month' ? bkMonth() : BK.tab === 'mile' ? bkMiles(y) : BK.tab === 'pay' ? bkPayroll(y) : bkDates()}
      <p class="hint">Only you can see these records. They are a record for your accountant, not tax advice. Download everything for the year from Invoices, then QuickBooks Export, then Everything in Excel.</p>
    </div>`;
  }, { live: true });
}
function bkExpenses(y) {
  const list = bookList('exp', y), job = jobRcpts(y), total = list.reduce((a, e) => a + num(e.amount), 0) + job.total;
  const byCat = new Map(); list.forEach(e => byCat.set(e.cat, (byCat.get(e.cat) || 0) + num(e.amount)));
  if (job.total) byCat.set('mats', (byCat.get('mats') || 0) + job.total);
  return `<div class="sum" style="margin:0"><div><b>${usd0(total)}</b><span>Expenses in ${y}</span></div><div><b>${plural(list.length + job.n, 'receipt')}</b><span>Recorded</span></div></div>
    <div class="acts">${BANK_BTN}<button class="btn p" data-act="expform">${ICON.plus}New Expense</button></div>
    ${byCat.size ? `<div class="box"><h3>By category</h3><div class="tot">${EXP_CATS.filter(([k]) => byCat.has(k)).map(([k, n]) => `<div><span>${esc(n)}</span><span class="num">${usd(byCat.get(k))}</span></div>`).join('')}<div class="g"><span>Total</span><span class="num">${usd(total)}</span></div></div>
      ${job.total ? `<p class="hint">Job materials include ${usd(job.total)} from ${plural(job.n, 'receipt')} added on jobs.</p>` : ''}</div>` : ''}
    <div class="list">${list.map(e => `<button class="row" data-act="expform" data-id="${esc(e.id)}"><span class="grow"><span class="t">${esc(e.vendor || EXP_CAT[e.cat] || 'Expense')}</span><span class="s">${esc(EXP_CAT[e.cat] || 'Other')}</span><span class="s">${esc(fmtDay(e.date))}${e.paidWith ? ', ' + esc(e.paidWith.toLowerCase()) : ''}${e.photo ? ', receipt photo saved' : ''}</span></span><span class="rt num"><b>${usd(e.amount)}</b></span></button>`).join('')
      || `<div class="empty">${job.n ? 'No other expenses yet. Add' : 'No expenses yet. Add'} each business purchase that isn’t for one job: tools, fuel, insurance, phone, license fees. Add materials for a job on that job.</div>`}</div>`;
}
function jobRcpts(y) { let total = 0, n = 0; S.jobs.forEach(j => (j.receipts || []).forEach(r => { if (String(r.date || '').slice(0, 4) === String(y)) { total += num(r.amount); n++; } })); return { total: r2(total), n }; }
function expForm(id) {
  const ex = id && books().find(b => b.id === id);
  const e = ex || { id: uid(), kind: 'exp', date: today(), amount: '', cat: 'tools', vendor: '', note: '', paidWith: 'Business card', jobId: '' };
  BKPEND.img = null; if (ex && ex.photo) loadBookPic(ex.id);
  openSheet(() => {
    const hint = (EXP_CATS.find(c => c[0] === (($('#excat') || {}).value || e.cat)) || [])[2] || '';
    return sheetHead(ex ? 'Edit Expense' : 'New Expense') + `<form class="sb" id="expform" data-id="${esc(e.id)}" data-new="${ex ? '' : '1'}">
    <div class="box"><h3>Expense Details</h3>
    <div class="two"><div class="f"><label for="examt">Amount, $ <b>*</b></label><input id="examt" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(e.amount)}" required></div>
      <div class="f"><label for="exdate">Date</label><input id="exdate" data-keep type="date" value="${esc(e.date)}"></div></div>
    <div class="f"><label for="excat">Category</label><select id="excat" data-keep data-change="excat">${options(EXP_CATS.map(([k, n]) => [k, n]), e.cat)}</select><span class="hint" id="excathint">${esc(hint)}</span></div>
    <div class="f"><label for="exvendor">Paid to</label><input id="exvendor" data-keep value="${esc(e.vendor)}" placeholder="Store, company or person" autocomplete="off"></div>
    <div class="two"><div class="f"><label for="expaid">Paid with</label><select id="expaid" data-keep>${options(PAID_WITH.map(p => [p, p]), e.paidWith || 'Business card')}</select></div>
      <div class="f"><label for="exjob">Job, if any</label><select id="exjob" data-keep><option value="">Not for one job</option>${options(S.jobs.slice().sort(byStart).reverse().slice(0, 60).map(j => [j.id, j.customer ? `${j.customer}: ${j.title}` : j.title]), e.jobId || '')}</select></div></div>
    <div class="f"><label for="exnote">Note</label><input id="exnote" data-keep value="${esc(e.note)}" placeholder="What it was for" autocomplete="off"></div>
    </div>
    <div class="box" id="expic">${expPicHTML(ex)}</div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="bkdel" data-id="${esc(ex.id)}" style="margin-right:auto">Delete Expense</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`;
  }, { form: true });
}
function expPicHTML(ex) {
  const pic = BKPEND.img || (ex && ex.photo ? BKPIC[ex.id] : null);
  return `<h3>Receipt photo</h3>${pic && safeImg(pic.data) ? `<div class="rcpic"><img src="${esc(pic.data)}" alt="Receipt photo"></div><div class="acts"><label class="btn sm">Replace Photo<input type="file" accept="image/*" hidden data-bkpic="1"></label></div>`
    : ex && ex.photo && BKPIC[ex.id] === undefined ? '<p class="hint">Loading the photo…</p>' : `<label class="btn">${ICON.plus}Take or Pick a Photo<input type="file" accept="image/*" hidden data-bkpic="1"></label><p class="hint">The IRS can ask for receipts. A photo here is enough for most of them.</p>`}`;
}
const paintExpPic = () => { const box = $('#expic'), f = $('#expform'); if (box && f) box.innerHTML = expPicHTML(books().find(b => b.id === f.dataset.id)); };
async function onBookPic(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  try { BKPEND.img = await shrinkPhoto(f); paintExpPic(); toast('Receipt photo added. Tap Save.'); } catch (e) { toast('Couldn’t read that photo. Try a JPG or PNG.'); }
}
function bkMiles(y) {
  const list = bookList('mile', y), miles = list.reduce((a, m) => a + num(m.miles), 0), rate = mileRate(y);
  return `<div class="sum" style="margin:0"><div><b>${Math.round(miles).toLocaleString('en-US')}</b><span>Business miles</span></div><div><b>${usd0(miles * rate)}</b><span>At ${Math.round(rate * 1000) / 10}¢ a mile</span></div></div>
    <form class="box" id="mileform"><h3>Add a Trip</h3>
      <div class="two"><div class="f"><label for="mimiles">Miles <b>*</b></label><input id="mimiles" data-keep type="number" inputmode="decimal" min="0" step="any" required></div><div class="f"><label for="midate">Date</label><input id="midate" data-keep type="date" value="${today()}"></div></div>
      <div class="f"><label for="mipurp">Where and why</label><input id="mipurp" data-keep placeholder="Supply house, then Smith job" autocomplete="off"></div>
      <div class="acts end"><button class="btn p" type="submit">${ICON.plus}Add Trip</button></div>
      <p class="hint">Log business driving only: job to job, supply runs, estimates. Driving from home to the first job usually counts if home is the business’s main office. Use either mileage or actual truck costs (fuel and repairs) each year, not both. Ask your accountant which saves more.</p></form>
    <div class="list">${list.map(m => `<div class="row swr"><span class="grow"><span class="t">${esc(num(m.miles))} miles</span><span class="s">${esc(fmtDay(m.date))}${m.purpose ? ', ' + esc(m.purpose) : ''}</span></span><button class="x" data-act="bkdel" data-id="${esc(m.id)}" aria-label="Delete trip">×</button></div>`).join('') || '<div class="empty">No trips logged for this year.</div>'}</div>`;
}
function bkPayroll(y) {
  const rows = payYear(y), emp = rows.filter(r => !r.contractor), qs = payQuarters(y), nec = necList(y), list = bookList('pay', y);
  const W = emp.reduce((a, r) => ({ gross: a.gross + r.gross, fit: a.fit + r.fit, ss: a.ss + r.ss, med: a.med + r.med }), { gross: 0, fit: 0, ss: 0, med: 0 });
  const futa = r2(emp.reduce((a, r) => a + r.futaW, 0) * FUTA_RATE), rt = r2(emp.reduce((a, r) => a + r.rtW, 0) * rtRate());
  return `<div class="sum" style="margin:0"><div><b>${usd0(W.gross)}</b><span>Wages paid</span></div><div><b>${usd0(W.ss + W.med + futa + rt)}</b><span>Your payroll taxes</span></div></div>
    <div class="acts"><button class="btn p" data-act="paysheet" data-k="-1">Record Last Pay Period</button><button class="btn" data-act="paysheet" data-k="0">This Pay Period</button></div>
    <div class="box"><h3>W-2 totals so far</h3>${emp.length ? emp.map(r => `<div class="w2"><b>${esc(r.name)}</b><div class="tot">
        <div><span>Wages (boxes 1, 3, 5)</span><span class="num">${usd(r.gross)}</span></div><div><span>Federal income tax (box 2)</span><span class="num">${usd(r.fit)}</span></div>
        <div><span>Social Security tax (box 4)</span><span class="num">${usd(r.ss)}</span></div><div><span>Medicare tax (box 6)</span><span class="num">${usd(r.med)}</span></div></div></div>`).join('')
      : '<p class="hint">No paychecks recorded for employees this year.</p>'}</div>
    <div class="box"><h3>By quarter</h3><div class="list">${qs.map(x => `<div class="row"><span class="grow"><span class="t">${['1st', '2nd', '3rd', '4th'][x.q - 1]} quarter</span><span class="s">Federal income tax ${usd(x.fit)}</span><span class="s">Social Security and Medicare ${usd(x.ssmed)}</span><span class="s">Florida RT-6 ${usd(x.rt)}</span></span><span class="rt num"><b>${usd0(x.wages)}</b><span class="s">wages</span></span></div>`).join('')}</div>
      <p class="hint">For Form 941 and Florida’s RT-6 each quarter. Social Security and Medicare is both halves: what you withheld plus your matching share. RT-6 is your Florida reemployment tax at ${Math.round(rtRate() * 1000) / 10}% of each employee’s first $7,000. Federal unemployment (Form 940) so far: ${usd(futa)}.</p>
      <div class="f"><label for="rtrate">Your Florida reemployment tax rate, %</label><input id="rtrate" type="number" inputmode="decimal" min="0" step="any" value="${esc(Math.round(rtRate() * 10000) / 100)}" data-change="rtrate"><span class="hint">New employers pay 2.7%. Florida mails your rate each December.</span></div></div>
    ${nec.length ? `<div class="box"><h3>1099 contractors</h3><div class="tot">${nec.map(n => `<div><span>${esc(n.name)}${n.needs ? ' <span class="pill unpaid">1099-NEC</span>' : ''}</span><span class="num">${usd(n.amt)}</span></div>`).join('')}</div>
      <p class="hint">Anyone you paid ${y >= 2026 ? '$2,000' : '$600'} or more this year needs a 1099-NEC by January 31. Get a W-9 from each one before you pay them.</p></div>` : ''}
    <div class="box"><h3>Paychecks</h3><div class="list">${list.map(p => `<div class="row swr"><span class="grow"><span class="t">${esc(p.name)}</span><span class="s">Paid ${esc(fmtDay(p.date))}${p.ref ? ', ' + esc(p.ref) : ''}. ${esc(fmtDay(p.from))} to ${esc(fmtDay(p.to))}</span><span class="s">Gross ${usd(p.gross)}${p.contractor ? ', contractor' : `, take-home ${usd(p.net)}`}</span></span><button class="x" data-act="bkdel" data-id="${esc(p.id)}" aria-label="Delete paycheck">×</button></div>`).join('') || '<p class="hint">Each payday, tap Record Last Pay Period. Hours and gross pay come from the time cards.</p>'}</div></div>`;
}
function bkDates() {
  const t = today(), y = new Date().getFullYear(), end = addDays(366), list = [...taxDates(y), ...taxDates(y + 1)].filter(x => x.date >= t && x.date <= end);
  return `<p class="hint">The next 12 months.</p><div class="list">${list.filter(x => !/deposit|sales tax/i.test(x.title)).map(x => `<div class="row${x.date < t ? ' past' : ''}"><span class="when">${esc(shortLong(x.date))}<small>${esc(parseDate(x.date).toLocaleDateString('en-US', { weekday: 'long' }))}</small></span><span class="grow"><span class="t">${esc(x.title)}</span><span class="s">${esc(x.note)}</span></span></div>`).join('')}</div>
    ${list.some(x => /deposit/i.test(x.title)) ? '<p class="hint">Also every month by the 15th: deposit last month’s payroll taxes through EFTPS.</p>' : ''}
    ${list.some(x => /sales tax/i.test(x.title)) ? '<p class="hint">Also every month by the 20th: file Florida sales tax (DR-15), if you file monthly.</p>' : ''}
    <p class="hint">Dates move to the next weekday when they land on a weekend. Holidays can move them too. Your accountant may set a different schedule.</p>
    <label class="pon"><input type="checkbox" data-change="taxdateshome"${S.cfg.taxDatesOff ? '' : ' checked'}> Show coming tax dates on Home</label>`;
}
/* Record a pay period: one paycheck per crew member, gross from the time cards. Federal income tax is entered from the IRS tables. */
function paySheet(offset) {
  const per = payPeriod(offset), from = ymd(per.start), to = ymd(per.end), y = per.payday.getFullYear();
  const crew = crewP().filter(p => p.status !== 'removed');
  openSheet(() => sheetHead('Record Paychecks') + `<form class="sb" id="payform" data-off="${offset}">
    <p class="hint">${esc(fmtPer(per))}, paid ${esc(fmtDay(ymd(per.payday)))}. Hours and gross pay come from the time cards. Change anything that’s different.</p>
    <div class="f"><label for="pypaid">Pay date</label><input id="pypaid" data-keep type="date" value="${esc(ymd(per.payday))}"></div>
    ${crew.map(p => {
      const x = payFor(p, per), had = bookList('pay').find(b => b.who === p.id && b.from === from), c = isContractor(p);
      const gross = had ? had.gross : x.gross, fit = had ? had.fit : '';
      return `<div class="box pyrow" data-who="${esc(p.id)}"><h3>${esc(p.name)} <span class="hint">${c ? 'Contractor, no withholding' : esc((p.empType || 'Employee').replace(/ \(.*\)$/, ''))}</span></h3>
        <p class="hint">${fmtHM(x.hrs)} worked${x.ot ? `, ${fmtHM(x.ot)} overtime` : ''}${x.rate ? ` at ${usd(x.rate)} an hour` : ', no pay rate set'}${had ? '. Already recorded, saving updates it.' : ''}</p>
        <div class="two"><div class="f"><label for="pyg-${esc(p.id)}">Gross pay, $</label><input id="pyg-${esc(p.id)}" class="pyg" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(gross || '')}" data-change="paycalc"></div>
          ${c ? '' : `<div class="f"><label for="pyf-${esc(p.id)}">Federal income tax, $</label><input id="pyf-${esc(p.id)}" class="pyf" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(fit)}" placeholder="From IRS tables" data-change="paycalc"></div>`}</div>
        <div class="f"><label for="pyr-${esc(p.id)}">Check number or method</label><input id="pyr-${esc(p.id)}" class="pyr" data-keep value="${esc(had ? had.ref || '' : '')}" placeholder="Check 1042 or Direct deposit" autocomplete="off"></div>
        <p class="hint pyout" id="pyo-${esc(p.id)}"></p></div>`;
    }).join('') || '<p class="empty">No team members yet. Add them in Settings, under Team and Time Cards.</p>'}
    <p class="hint">Social Security (6.2%) and Medicare (1.45%) are figured for you. For federal income tax, use each employee’s W-4 with the <a href="https://www.irs.gov/businesses/small-businesses-self-employed/income-tax-withholding-assistant-for-employers" target="_blank" rel="noopener">IRS Withholding Assistant</a>. Florida has no state income tax. You also owe a matching 7.65% yourself.</p>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button>${crew.length ? '<button class="btn p" type="submit">Save Paychecks</button>' : ''}</div>
  </form>`, { form: true });
  setTimeout(payCalc, 0);
}
function payCalc() {
  const per = payPeriod(num(($('#payform') || { dataset: {} }).dataset.off)), y = per.payday.getFullYear(), from = ymd(per.start);
  document.querySelectorAll('.pyrow').forEach(row => {
    const p = personById(row.dataset.who); if (!p) return;
    const had = bookList('pay').find(b => b.who === p.id && b.from === from), g = num((row.querySelector('.pyg') || {}).value), f = num((row.querySelector('.pyf') || {}).value);
    const t = payTaxes(p, g, f, y, had && had.id), out = row.querySelector('.pyout');
    if (out) out.textContent = !g ? 'No pay this period. Leave gross at 0 to skip.' : isContractor(p) ? `Pay ${usd(t.net)}. No taxes withheld for a contractor.` : `Social Security ${usd(t.ss)}, Medicare ${usd(t.med)}. Take-home pay ${usd(t.net)}.`;
  });
}
function savePaychecks(f) {
  const per = payPeriod(num(f.dataset.off)), from = ymd(per.start), to = ymd(per.end), paid = ($('#pypaid').value || ymd(per.payday)), y = +paid.slice(0, 4);
  let n = 0;
  document.querySelectorAll('.pyrow').forEach(row => {
    const p = personById(row.dataset.who); if (!p) return;
    const had = bookList('pay').find(b => b.who === p.id && b.from === from), g = r2((row.querySelector('.pyg') || {}).value), fit = r2((row.querySelector('.pyf') || {}).value);
    if (g <= 0) { if (had) dropBook(had.id); return; }
    const x = payFor(p, per), t = payTaxes(p, g, fit, y, had && had.id);
    putBook({ id: had ? had.id : uid(), ts: Date.now(), kind: 'pay', who: p.id, name: p.name, contractor: isContractor(p), from, to, date: paid, hrs: r2(x.hrs), reg: r2(x.reg), ot: r2(x.ot), rate: x.rate, gross: g, ...t, ref: ((row.querySelector('.pyr') || {}).value || '').trim() });
    n++;
  });
  BK.tab = 'pay'; BK.year = y; back(); refreshSheet(); toast(n ? `${plural(n, 'paycheck')} saved.` : 'Nothing to save. Enter a gross pay amount.');
}

/* ----- monthly report -----
   One month, reconciled against the bank: money in split the way the invoices split it, money out by category,
   what moved without being income or an expense, and anything that still needs a look. */
const bkMonths = () => { const s = new Set([today().slice(0, 7)]); books().forEach(b => { if (b.bank && b.date) s.add(b.date.slice(0, 7)); }); return [...s].sort().reverse(); };
const bkMonthName = m => new Date(m + '-15T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const monthData = m => periodData(m + '-01', m + '-31');
function periodData(from, to) {
  const inM = b => { const d = String(b.date || ''); return d >= from && d <= to; }, c = n => Math.round(n * 100) / 100;
  const deps = books().filter(b => b.kind === 'dep' && inM(b)), income = { labor: 0, mats: 0, fees: 0, tax: 0 }, rows = [];
  deps.filter(d => d.how === 'inv').forEach(d => (d.pays || []).forEach(x => {
    const v = invById(x.inv), t = v ? invTotals(v) : null, base = t ? t.labor + t.mats + t.fees + t.tax : 0, k = base ? num(x.amount) / base : 0;
    if (!t || !base) { income.fees += num(x.amount); } else { income.labor += t.labor * k; income.mats += t.mats * k; income.fees += t.fees * k; income.tax += t.tax * k; }
    rows.push([d.date, 'Money in', 'Invoice payment', v ? numTxt(v.num || '') + ' ' + ((jobById(v.jobId) || {}).customer || '') : d.vendor, c(num(x.amount))]);
  }));
  Object.keys(income).forEach(k => { income[k] = c(income[k]); });
  const sales = c(income.labor + income.mats + income.fees), otherIn = new Map(), moves = new Map();
  deps.filter(d => d.how !== 'inv').forEach(d => { const biz = d.how === 'otherin' || d.how === 'refund'; (biz ? otherIn : moves).set(d.how, c(((biz ? otherIn : moves).get(d.how) || 0) + num(d.amount))); rows.push([d.date, biz ? 'Money in' : 'Not income or expense', BANK_NX_NAME[d.how] || d.how, d.vendor, c(num(d.amount))]); });
  /* Expenses: everything from the statement, plus cash and personal-card purchases typed in by hand, which never reach the statement. */
  const exps = books().filter(b => b.kind === 'exp' && inM(b) && (b.bank || /cash|personal/i.test(b.paidWith || ''))), byCat = new Map();
  exps.forEach(e => { byCat.set(e.cat, c((byCat.get(e.cat) || 0) + num(e.amount))); rows.push([e.date, 'Money out', EXP_CAT[e.cat] || 'Other', e.vendor || '', -c(num(e.amount))]); });
  books().filter(b => b.kind === 'bankx' && inM(b)).forEach(b => { moves.set(b.cat, c((moves.get(b.cat) || 0) + num(b.amount))); rows.push([b.date, 'Not income or expense', BANK_NX_NAME[b.cat] || b.cat, b.vendor || '', -c(num(b.amount))]); });
  const out = c([...byCat.values()].reduce((a, n) => a + n, 0)), other = c([...otherIn.values()].reduce((a, n) => a + n, 0));
  /* Payments recorded this month that no deposit has confirmed. Cash is left out: it may never be banked. */
  const loose = openPays().filter(x => inM(x) && !/cash/i.test(x.method));
  return { income, sales, otherIn, other, byCat, out, moves, profit: c(sales + other - out), loose, n: deps.length + exps.length, rows: rows.sort((a, b) => a[0].localeCompare(b[0])) };
}
function bkMonth() {
  const months = bkMonths(); if (!BK.month || !months.includes(BK.month)) BK.month = months.find(m => books().some(b => b.bank && String(b.date || '').slice(0, 7) === m)) || months[0];
  const m = BK.month, d = monthData(m), line = (a, b, cls) => `<div${cls ? ` class="${cls}"` : ''}><span>${esc(a)}</span><span class="num">${b}</span></div>`;
  return `<div class="f"><label for="bkmonth">Month</label><select id="bkmonth" data-change="bkmonth">${options(months.map(x => [x, bkMonthName(x)]), m)}</select></div>
    <div class="acts">${BANK_BTN}${d.n ? `<button class="btn" data-act="monthpdf">Print or Save PDF</button><button class="btn" data-act="monthcsv">Download (CSV)</button>` : ''}</div>
    ${!d.n ? `<div class="empty">Nothing imported for ${esc(bkMonthName(m))} yet. Download the month’s activity from your bank as a CSV file, then tap Import Bank Statement.</div>` : `
    <div class="sum" style="margin:0"><div><b>${usd0(d.sales + d.other)}</b><span>Money in</span></div><div><b>${usd0(d.out)}</b><span>Money out</span></div><div><b${d.profit < 0 ? ' class="lowdot"' : ''}>${d.profit < 0 ? '-' : ''}${usd0(Math.abs(d.profit))}</b><span>Profit</span></div></div>
    <div class="box"><h3>Money in</h3><div class="tot">
      ${line('Labor', usd(d.income.labor))}${line('Materials', usd(d.income.mats))}${d.income.fees ? line('Other charges', usd(d.income.fees)) : ''}
      ${[...d.otherIn].map(([k, n]) => line(BANK_NX_NAME[k], usd(n))).join('')}
      ${line('Total income', usd(d.sales + d.other), 'g')}</div>
      ${d.income.tax ? `<p class="hint">Plus ${usd(d.income.tax)} sales tax collected. That is owed to the state, so it isn’t income.</p>` : ''}</div>
    <div class="box"><h3>Money out</h3><div class="tot">${EXP_CATS.filter(([k]) => d.byCat.has(k)).map(([k, n]) => line(n, usd(d.byCat.get(k)))).join('') || line('No expenses', usd(0))}${line('Total expenses', usd(d.out), 'g')}</div>
      <p class="hint">From the bank statement, plus cash and personal-card purchases added by hand.</p></div>
    ${d.moves.size ? `<div class="box"><h3>Not income or expense</h3><div class="tot">${[...d.moves].map(([k, n]) => line(BANK_NX_NAME[k] || k, usd(n))).join('')}</div><p class="hint">Listed for your accountant. These don’t change profit.</p></div>` : ''}
    ${d.loose.length ? `<div class="box"><h3>Needs a look</h3><p class="hint">Payments recorded in the app this month that no bank deposit matches yet. They may land on next month’s statement.</p><div class="list">${d.loose.map(x => `<button class="row" data-act="inv" data-id="${esc(x.inv)}"><span class="grow"><span class="t">${esc(x.num + ' ' + x.who)}</span><span class="s">${esc(fmtDay(x.date))}${x.method ? ', ' + esc(x.method.toLowerCase()) : ''}</span></span><span class="rt num"><b>${usd(x.amount)}</b></span></button>`).join('')}</div></div>` : ''}`}
    ${acctBox()}`;
}
/* ----- the accountant's package -----
   One Excel file for any stretch of months: profit by month, expenses by category, income by invoice, every line. */
const ACCT_PERIODS = [['lastq', 'Last quarter'], ['thisq', 'This quarter'], ['ytd', 'This year so far'], ['last6', 'Last 6 months'], ['lasty', 'Last year']];
function acctRange(k) {
  const d = new Date(today() + 'T12:00:00'), y = d.getFullYear(), mo = d.getMonth(), z = n => String(n).padStart(2, '0'), end = (yy, m) => `${yy}-${z(m)}-${z(new Date(yy, m, 0).getDate())}`;
  if (k === 'thisq') { const q = Math.floor(mo / 3); return [`${y}-${z(q * 3 + 1)}-01`, end(y, q * 3 + 3)]; }
  if (k === 'ytd') return [`${y}-01-01`, today()];
  if (k === 'lasty') return [`${y - 1}-01-01`, `${y - 1}-12-31`];
  if (k === 'last6') { const a = new Date(y, mo - 6, 1), b = new Date(y, mo, 0); return [ymd(a), ymd(b)]; }
  const q = Math.floor(mo / 3) - 1, yy = q < 0 ? y - 1 : y, qq = (q + 4) % 4; return [`${yy}-${z(qq * 3 + 1)}-01`, end(yy, qq * 3 + 3)];
}
const acctLabel = () => { const [a, b] = acctRange(BK.acct || 'lastq'); return `${a} to ${b}`; };
function acctBox() {
  const k = BK.acct || 'lastq', [a, b] = acctRange(k), d = periodData(a, b), em = (S.cfg.acctEmail || '').trim();
  return `<div class="box"><h3>For your accountant</h3>
    <p class="hint">One Excel file with profit by month, every expense by category, income by invoice, and the items that aren’t income or expenses.</p>
    <div class="f"><label for="acctper">Period</label><select id="acctper" data-change="acctper">${options(ACCT_PERIODS, k)}</select><span class="hint">${esc(fmtLong(a))} to ${esc(fmtLong(b))}. ${d.n ? `${usd(d.sales + d.other)} in, ${usd(d.out)} out.` : 'Nothing imported for these dates yet.'}</span></div>
    ${isOwner() ? `<div class="f"><label for="acctem">Accountant’s email</label><input id="acctem" type="email" inputmode="email" autocomplete="off" data-keep data-change="acctem" value="${esc(em)}" placeholder="name@example.com"></div>` : em ? `<p class="hint">Goes to ${esc(em)}.</p>` : ''}
    <div class="acts"><button class="btn p" data-act="acctsend"${d.n ? '' : ' disabled'}>Send to Accountant</button><button class="btn" data-act="acctxlsx"${d.n ? '' : ' disabled'}>Download Excel</button></div>
    <p class="hint" id="dlmsg"></p></div>`;
}
function acctSheets() {
  const [a, b] = acctRange(BK.acct || 'lastq'), B = v => ({ v, b: true }), all = periodData(a, b), months = [];
  for (let m = a.slice(0, 7); m <= b.slice(0, 7);) { months.push(m); const [y, mo] = m.split('-').map(Number); m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; }
  const per = months.map(m => [m, monthData(m)]), cats = EXP_CATS.filter(([k]) => all.byCat.has(k));
  return [
    { name: 'Profit by month', widths: [18, 13, 13, 13, 13, 13, 13, 13, 13], rows: [[B(`${S.cfg.company}: books for ${fmtLong(a)} to ${fmtLong(b)}`)], [`Prepared ${fmtLong(today())} from bank statements and invoices`], [],
      ['Month', 'Labor', 'Materials', 'Other charges', 'Other income', 'Total income', 'Expenses', 'Profit', 'Sales tax collected'].map(B),
      ...per.map(([m, d]) => [bkMonthName(m), d.income.labor, d.income.mats, d.income.fees, d.other, r2(d.sales + d.other), d.out, d.profit, d.income.tax]),
      [B('Total'), all.income.labor, all.income.mats, all.income.fees, all.other, r2(all.sales + all.other), all.out, all.profit, all.income.tax].map((v, i) => i ? { v, b: true } : v), [],
      ['Sales tax collected is owed to the state and is not counted as income.']] },
    { name: 'Expenses by category', widths: [32, ...months.map(() => 13), 14], rows: [['Category', ...months.map(bkMonthName), 'Total'].map(B),
      ...cats.map(([k, n]) => [n, ...per.map(([, d]) => d.byCat.get(k) || 0), all.byCat.get(k)]), [B('Total'), ...per.map(([, d]) => ({ v: d.out, b: true })), { v: all.out, b: true }]] },
    { name: 'All lines', widths: [12, 22, 30, 44, 13], rows: [['Date', 'Group', 'Category', 'Description', 'Amount'].map(B), ...all.rows.map(r => [usDate(r[0]), ...r.slice(1)])] },
    { name: 'Not income or expense', widths: [36, 14], rows: [['Item', 'Amount'].map(B), ...[...all.moves].map(([k, n]) => [BANK_NX_NAME[k] || k, n])] }
  ];
}
const acctName = () => `${(S.cfg.company || 'Books').replace(/[^\w]+/g, '-')}-books-${acctLabel().replace(/ /g, '-')}.xlsx`;
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
/* Send: on a phone the share menu opens with the file, and the accountant's address is on the clipboard to paste into To.
   On a computer the file downloads and an email to the accountant opens, ready for the file to be attached. */
async function acctSend(btn) {
  const em = (S.cfg.acctEmail || '').trim(), [a, b] = acctRange(BK.acct || 'lastq'), say = t => { const m = $('#dlmsg'); if (m) m.textContent = t; else toast(t); };
  const subject = `${S.cfg.company} books, ${fmtLong(a)} to ${fmtLong(b)}`, body = `Hi,\n\nAttached are our books for ${fmtLong(a)} to ${fmtLong(b)}: profit by month, expenses by category, and every bank line with its category.\n\nThank you,\n${S.cfg.owner || S.cfg.company}`;
  const blob = await xlsxBlob(acctSheets()), file = new File([blob], acctName(), { type: XLSX_TYPE });
  acctDone();
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    if (em) { try { await navigator.clipboard.writeText(em); } catch (e) { /* they can type it */ } }
    const was = document.title; document.title = subject;
    try { await navigator.share({ files: [file], title: subject, text: body }); say(em ? `Pick Mail. ${em} is copied, so paste it into To.` : 'Handed to your share menu.'); }
    catch (e) { say(e && e.name === 'AbortError' ? 'Cancelled.' : 'Couldn’t open the share menu. Use Download Excel.'); }
    finally { document.title = was; }
    return;
  }
  await download(btn, async () => blob, acctName());
  location.href = `mailto:${encodeURIComponent(em)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  say('The file is in Downloads. Attach it to the email that just opened.');
}
/* ----- reminders -----
   Once a statement has been imported, the Admin (or owner) gets a task each month to import the last one,
   and a task two weeks before each estimated tax date to send the accountant the books. */
const EST_DATES = ['01-15', '04-15', '06-15', '09-15'];
function bankTasks() {
  if (!isStaff() || readOnly || !books().some(b => b.bank)) return;
  const t0 = today(), d = new Date(t0 + 'T12:00:00'), prev = ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7), base = { ts: Date.now(), by: 'owner', byName: 'RP Manager', ...backupWho(), done: false, kind: 'task', remind: '', place: '', cart: false };
  const id = `bank-${prev}`;
  if (!todos().some(t => t.id === id) && !books().some(b => b.bank && String(b.date || '').slice(0, 7) === prev))
    put('todos', { ...base, id, title: `Import the ${bkMonthName(prev)} bank statement`, due: [t0.slice(0, 7) + '-05', t0].sort().pop(), note: 'Download last month’s activity from the bank as a CSV file. Then in RP Manager: Work, Invoices, Books, Import Bank Statement. This checks itself off when the statement is saved.' });
  const y = d.getFullYear(), next = [...EST_DATES.map(x => `${y}-${x}`), `${y + 1}-01-15`].find(x => x >= t0), gap = Math.round((new Date(next + 'T12:00:00') - d) / 864e5), aid = `acct-${next}`;
  if (gap <= 21 && !todos().some(t => t.id === aid))
    put('todos', { ...base, id: aid, title: 'Send the books to the accountant', due: [addDaysFrom(next, -14), t0].sort().pop(), note: `Estimated taxes are due ${fmtLong(next)}. In RP Manager: Work, Invoices, Books, Monthly Report, then Send to Accountant. This checks itself off when the file is sent or downloaded.` });
}
const autoDone = id => { const t = todos().find(x => x.id === id); if (t && !t.done) { Object.assign(t, { done: true, doneOn: today(), doneBy: meId(), doneByName: me().name }); put('todos', t); } };
function acctDone() { todos().filter(t => /^acct-/.test(t.id) && !t.done).forEach(t => autoDone(t.id)); }
/* ----- the monthly report as a page to print and staple to the statement ----- */
const usdN = n => (n < 0 ? '-' : '') + usd(Math.abs(n));
async function monthPDF() {
  const m = BK.month, d = monthData(m), k = await newPdf(), { doc, M, R } = k;
  pdfHeader(k, 'Monthly report', [bkMonthName(m), `Prepared ${fmtDay(today())}`]);
  const head = t => { k.room(40); k.font('bold', 12, NAVY); k.text(t, M, k.y); k.y += 8; k.rule(k.y, 0.8, [200, 208, 220]); k.y += 16; };
  const line = (a, v, bold) => { k.room(16); k.font(bold ? 'bold' : 'normal', 10.5); k.text(a, M + 4, k.y); k.text(usdN(v), R - 4, k.y, { align: 'right' }); k.y += 16; };
  head('Money in'); line('Labor', d.income.labor); line('Materials', d.income.mats); if (d.income.fees) line('Other charges', d.income.fees);
  [...d.otherIn].forEach(([c, n]) => line(BANK_NX_NAME[c], n)); line('Total income', d.sales + d.other, true);
  if (d.income.tax) { k.font('normal', 9, GREY); k.text(`Plus ${usd(d.income.tax)} sales tax collected, owed to the state and not counted as income.`, M + 4, k.y); k.y += 14; }
  k.y += 10; head('Money out'); EXP_CATS.filter(([c]) => d.byCat.has(c)).forEach(([c, n]) => line(n, d.byCat.get(c))); line('Total expenses', d.out, true);
  k.y += 10; head('Profit'); line(`Profit for ${bkMonthName(m)}`, d.profit, true);
  if (d.moves.size) { k.y += 10; head('Not income or expense'); [...d.moves].forEach(([c, n]) => line(BANK_NX_NAME[c] || c, n)); }
  if (d.loose.length) { k.y += 10; head('Recorded in the app, not on the statement yet'); d.loose.forEach(x => line(`${fmtDay(x.date)}  ${x.num} ${x.who}`, x.amount)); }
  k.y += 10; head('Every line');
  d.rows.forEach(r => { k.room(14); k.font('normal', 8.5); k.text(usDate(r[0]), M + 4, k.y); k.text(String(r[2]).slice(0, 30), M + 62, k.y); k.text(k.wrap(String(r[3]), 230)[0] || '', M + 205, k.y); k.text(usdN(r[4]), R - 4, k.y, { align: 'right' }); k.y += 13; });
  pdfFooter(k, `${S.cfg.company}  |  From the bank statement and invoices for ${bkMonthName(m)}.`);
  return doc.output('blob');
}

/* ----- monthly bank statement import -----
   Mike downloads last month's statement as a CSV from the bank's website, opens it here, and gives each line a category.
   Lines already imported are spotted and skipped. Vendors he has categorized before are filled in for him. */
const BANK = { rows: null, flip: false, name: '' };
const BANK_BTN = '<label class="btn">Import Bank Statement<input type="file" accept=".csv,text/csv,text/comma-separated-values,application/vnd.ms-excel" hidden data-bankfile="1"></label>';
/* Money out that is not a business expense, and money in that is not an invoice payment. Kept for the accountant, never counted as profit. */
const BANK_NX = [['xfer', 'Transfer between your accounts'], ['cardpay', 'Credit card payment'], ['loan', 'Loan payment'], ['taxpay', 'Tax payment'], ['draw', 'Owner draw or personal']];
const BANK_IN = [['otherin', 'Other business income'], ['refund', 'Refund from a store or vendor'], ['ownerin', 'Owner money put in'], ['xferin', 'Transfer from your other account'], ['loanin', 'Loan money received']];
const BANK_NX_NAME = Object.fromEntries([...BANK_NX, ...BANK_IN]);
function csvParse(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}
function bankDate(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s || ''); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/.exec(s || ''); if (!m) return '';
  const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}
function bankAmt(s) {
  const t = String(s || '').replace(/[$,\s]/g, ''); if (!t) return null;
  const neg = /^\(.*\)$/.test(t) || /^-/.test(t) || /-$/.test(t), n = parseFloat(t.replace(/[()\-+]/g, ''));
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}
/* Turn a statement into money-out lines: { date, desc, amt }. Works with a header row (Chase, Bank of America, most banks) or without (Wells Fargo). */
function bankLines(text) {
  const rows = csvParse(text); if (!rows.length) return { lines: [], err: 'That file is empty.' };
  let hi = rows.findIndex(r => r.some(c => /date/i.test(c)) && r.some(c => /amount|debit|withdrawal/i.test(c)));
  let iDate, iDesc, iAmt = -1, iDebit = -1, iCredit = -1, iType = -1, body;
  if (hi >= 0) {
    const h = rows[hi].map(c => c.toLowerCase());
    iDate = h.findIndex(c => /post|trans/.test(c) && /date/.test(c)); if (iDate < 0) iDate = h.findIndex(c => /date/.test(c));
    iDesc = h.findIndex(c => /desc|payee|merchant|name|memo|details/.test(c) && !/^details$/.test(c)); if (iDesc < 0) iDesc = h.findIndex(c => /memo|details/.test(c));
    iAmt = h.findIndex(c => /^amount|amount$/.test(c)); iDebit = h.findIndex(c => /debit|withdraw/.test(c)); iCredit = h.findIndex(c => /credit|deposit/.test(c)); iType = h.findIndex(c => /^type$|transaction type/.test(c));
    body = rows.slice(hi + 1);
  } else {
    const r0 = rows[0]; iDate = r0.findIndex(c => bankDate(c)); iAmt = r0.findIndex((c, i) => i !== iDate && bankAmt(c) !== null && /\d/.test(c));
    iDesc = r0.reduce((best, c, i) => (i !== iDate && i !== iAmt && c.length > ((r0[best] || '').length)) ? i : best, -1); body = rows;
  }
  if (iDate < 0 || (iAmt < 0 && iDebit < 0)) return { lines: [], err: 'Couldn’t find the date and amount columns. Download the statement as a CSV file (sometimes called Comma Delimited or Excel CSV).' };
  const raw = [];
  body.forEach(r => {
    const date = bankDate(r[iDate]); if (!date) return;
    const desc = (r[iDesc] || '').replace(/\s+/g, ' ').trim();
    let out = null;
    if (iDebit >= 0 && (r[iDebit] || '').trim()) out = Math.abs(bankAmt(r[iDebit]) || 0);
    else if (iDebit >= 0 && iAmt < 0) out = iCredit >= 0 && (r[iCredit] || '').trim() ? -Math.abs(bankAmt(r[iCredit]) || 0) : null;
    if (out === null && iAmt >= 0) { const a = bankAmt(r[iAmt]); if (a === null) return; const ty = iType >= 0 ? (r[iType] || '').toLowerCase() : ''; out = /debit|sale|purchase|withdraw|payment|fee/.test(ty) ? Math.abs(a) : /credit|deposit|return|refund/.test(ty) ? -Math.abs(a) : -a; }
    if (out === null || !out) return;
    raw.push({ date, desc, amt: r2(out) });
  });
  // With one amount column, banks show money out as negative and card statements as positive. Money out is whichever is more common.
  if (iDebit < 0 && iType < 0 && raw.filter(x => x.amt > 0).length < raw.filter(x => x.amt < 0).length) raw.forEach(x => { x.amt = -x.amt; });
  return { lines: raw };
}
const vendorKey = d => String(d || '').toUpperCase().replace(/^(POS|DEBIT CARD PURCHASE|CHECKCARD|CHECK CARD|PURCHASE AUTHORIZED ON \S+|PURCHASE|RECURRING|DEBIT|CARD|ACH|ONLINE|SQ \*|TST\*|PAYPAL \*)\s*/g, '').replace(/[#*]\s*\d+.*$/, '').replace(/\d{2}\/\d{2}.*$/, '').replace(/[^A-Z&' ]+/g, ' ').trim().split(/\s+/).slice(0, 3).join(' ');
const BANK_GUESS = [
  [/PAYROLL|GUSTO|\bADP\b|PAYCHEX|PAYCOM|ONPAY|SUREPAYROLL/, 'wages'],
  [/EFTPS|IRS |US TREASURY|FLA DEPT REV|DEPT OF REVENUE/, 'taxpay'],
  [/CREDIT CARD|CARD PAYMENT|PAYMENT THANK|AUTOPAY|EPAY/, 'cardpay'],
  [/LOAN|FINANCIAL SERV|AUTO FIN/, 'loan'],
  [/OWNER DRAW|ATM /, 'draw'],
  [/TRANSFER|XFER/, 'xfer'],
  [/SHELL|EXXON|CHEVRON|WAWA|RACETRAC|RACEWAY|\bBP\b|SUNOCO|CIRCLE K|MARATHON|SPEEDWAY|CITGO|7-ELEVEN|MURPHY|QUICK ?TRIP|\bQT\b|MOBIL|VALERO|BUC-?EE/, 'fuel'],
  [/FERGUSON|HOME DEPOT|LOWE'?S|HUGHES|HD SUPPLY|SUPPLYHOUSE|WINSUPPLY|WINNELSON|CONSOLIDATED PIPE|MORRISON SUPPLY|HAJOCA|PLUMB(ING)? SUPPLY|ACE HARDWARE|MENARDS|GRAINGER|ZORO/, 'mats'],
  [/AUTOZONE|ADVANCE AUTO|O'?REILLY|NAPA|FIRESTONE|GOODYEAR|JIFFY|TIRE|DISCOUNT TIRE|VALVOLINE|TAKE 5|MIDAS|PEP BOYS|CAR WASH|SUNPASS|E-?PASS|TOLL/, 'truck'],
  [/VERIZON|AT&T|\bATT\b|T-?MOBILE|SPECTRUM|COMCAST|XFINITY|CRICKET|GOOGLE FI/, 'phone'],
  [/INSURANCE|\bINS\b|GEICO|PROGRESSIVE|STATE FARM|HISCOX|NEXT INSUR|THE HARTFORD|ALLSTATE|NATIONWIDE|LIBERTY MUTUAL/, 'ins'],
  [/SQUARE|STRIPE|INTUIT|SERVICE CHARGE|MONTHLY FEE|\bFEE\b|OVERDRAFT/, 'fees'],
  [/FACEBK|FACEBOOK|META ADS|GOOGLE ADS|GOOGLE \*ADS|YELP|ANGI|THUMBTACK|NEXTDOOR|VISTAPRINT|GODADDY|SQUARESPACE|WIX/, 'ads'],
  [/MYFLORIDALICENSE|DBPR|PERMIT|BUILDING DEPT|COUNTY|CITY OF/, 'lic'],
  [/HARBOR FREIGHT|MILWAUKEE|RIDGID|DEWALT|NORTHERN TOOL|TOOL/, 'tools'],
  [/SUPABASE|MICROSOFT|ADOBE|DROPBOX|APPLE\.COM|OFFICE DEPOT|STAPLES|QUICKBOOKS/, 'office'],
  [/MCDONALD|CHICK-?FIL|SUBWAY|STARBUCKS|DUNKIN|WENDY|BURGER|TACO|PUBLIX DELI|RESTAURANT|GRILL|PIZZA/, 'meals'],
  [/CINTAS|UNIFORM|BOOT|WORK ?WEAR|CARHARTT/, 'gear']
];
const bankRules = () => (books().find(b => b.id === 'bankrules') || {}).map || {};
function guessCat(desc) {
  const k = vendorKey(desc), r = bankRules(); if (r[k]) return r[k];
  const u = ' ' + String(desc || '').toUpperCase() + ' ', g = BANK_GUESS.find(([re]) => re.test(u)); return g ? g[1] : '';
}
const bankHash = x => `${x.date}|${x.amt.toFixed(2)}|${vendorKey(x.desc)}`;
async function onBankFile(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  let text = ''; try { text = await f.text(); } catch (e) { return toast('Couldn’t read that file.'); }
  const { lines, err } = bankLines(text.replace(/^﻿/, ''));
  if (err) return toast(err);
  const done = new Set([...books().filter(b => b.bank).map(b => b.bank), ...((books().find(b => b.id === 'bankrules') || {}).skipped || [])]), seen = new Map();
  BANK.name = f.name; BANK.flip = false;
  BANK.rows = lines.map((x, i) => { const h = bankHash(x), n = (seen.get(h) || 0) + 1; seen.set(h, n); const key = n > 1 ? h + '#' + n : h; return { ...x, i, key, dup: done.has(key), cat: guessCat(x.desc) }; });
  bankMatch();
  if (!BANK.rows.length) return toast('No transactions found in that file.');
  bankSheet();
}
/* ----- deposits -----
   Every payment recorded on an invoice that no bank deposit has confirmed yet. */
function openPays() {
  const used = new Set(); books().filter(b => b.kind === 'dep').forEach(d => (d.pays || []).forEach(x => used.add(x.inv + '|' + x.pay)));
  const out = [];
  S.invoices.filter(v => !isQuote(v) && v.status !== 'void').forEach(v => {
    const j = jobById(v.jobId) || {};
    (v.payments || []).forEach(pm => { if (!used.has(v.id + '|' + pm.id)) out.push({ inv: v.id, pay: pm.id, amount: r2(pm.amount), date: pm.date || v.date, method: pm.method || '', num: numTxt(v.num || ''), who: j.customer || '' }); });
    if (v.status === 'paid' && !(v.payments || []).length && !used.has(v.id + '|full')) out.push({ inv: v.id, pay: 'full', amount: invTotals(v).total, date: v.paidOn || v.date, method: '', num: numTxt(v.num || ''), who: j.customer || '' });
  });
  return out;
}
const dayGap = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
/* Give each new deposit its best guess: one payment of the same amount, a card payment less the card fee,
   a few payments banked together, or an unpaid invoice with exactly that balance. Each payment is offered once. */
function bankMatch() {
  const pays = openPays(), taken = new Set(), free = () => pays.filter(x => !taken.has(x.inv + '|' + x.pay));
  const near = (x, d) => { const g = dayGap(d.date, x.date); return g >= -3 && g <= 12; };
  const deps = BANK.rows.filter(x => !x.dup && (BANK.flip ? -x.amt : x.amt) < 0);
  deps.forEach(d => { d.amount = r2(Math.abs(d.amt)); d.opts = []; d.pick = ''; });
  const take = (d, list, fee) => { list.forEach(x => taken.add(x.inv + '|' + x.pay)); d.match = { pays: list, fee: r2(fee || 0) }; d.pick = 'match'; };
  deps.forEach(d => { const c = free().filter(x => near(x, d) && Math.abs(x.amount - d.amount) < 0.005).sort((a, b) => Math.abs(dayGap(d.date, a.date)) - Math.abs(dayGap(d.date, b.date)))[0]; if (c) take(d, [c]); });
  deps.filter(d => !d.match).forEach(d => {   // several payments banked together, up to four
    const c = free().filter(x => near(x, d) && x.amount < d.amount).slice(0, 14); let hit = null;
    const walk = (i, left, set) => { if (hit || set.length > 4) return; if (Math.abs(left) < 0.005 && set.length > 1) { hit = set.slice(); return; } if (left < 0 || i >= c.length) return; walk(i + 1, r2(left - c[i].amount), set.concat(c[i])); walk(i + 1, left, set); };
    walk(0, d.amount, []); if (hit) take(d, hit);
  });
  deps.filter(d => !d.match).forEach(d => {   // a card payment arrives less the card fee, up to about 4%
    const c = free().filter(x => near(x, d) && /card|square/i.test(x.method) && x.amount > d.amount && x.amount - d.amount <= x.amount * 0.04 + 0.6)[0]; if (c) take(d, [c], c.amount - d.amount);
  });
  const due = S.invoices.filter(v => !isQuote(v) && v.status !== 'void' && invTotals(v).balance > 0.005);
  deps.filter(d => !d.match).forEach(d => {
    d.opts = due.filter(v => Math.abs(invTotals(v).balance - d.amount) < 0.005).map(v => ['due:' + v.id, `Payment for ${numTxt(v.num || '')} ${(jobById(v.jobId) || {}).customer || ''}, not recorded yet`]);
    if (d.opts.length === 1) d.pick = d.opts[0][0];
    else if (/TRANSFER|XFER/i.test(d.desc)) d.pick = 'xferin';
    else if (!d.opts.length && bankRules()['IN ' + vendorKey(d.desc)]) d.pick = bankRules()['IN ' + vendorKey(d.desc)];
  });
}
const matchLabel = m => m.pays.map(x => `${x.num} ${x.who}`.trim()).join(' + ') + (m.fee ? `, less ${usd(m.fee)} card fee` : '');
function bankSheet() {
  openSheet(() => {
    const out = BANK.rows.filter(x => (BANK.flip ? -x.amt : x.amt) > 0), fresh = out.filter(x => !x.dup), inn = BANK.rows.length - out.length;
    const picked = fresh.filter(x => x.cat && x.cat !== 'skip' && !BANK_NX_NAME[x.cat]), sum = picked.reduce((a, x) => a + Math.abs(x.amt), 0);
    const dates = out.map(x => x.date).sort(), cats = [['', 'Choose a category…'], ...EXP_CATS.map(([k, n]) => [k, n]), ...BANK_NX.map(([k, n]) => [k, 'Not an expense: ' + n]), ['skip', 'Skip: leave it out']];
    const deps = BANK.rows.filter(x => (BANK.flip ? -x.amt : x.amt) < 0), dnew = deps.filter(x => !x.dup), dsure = dnew.filter(x => x.pick);
    return sheetHead('Bank Statement') + `<form class="sb" id="bankform">
      <p class="hint">${esc(BANK.name)}: ${plural(out.length, 'charge')}${dates.length ? ` from ${esc(fmtDay(dates[0]))} to ${esc(fmtDay(dates[dates.length - 1]))}` : ''}. Money coming in (${plural(inn, 'deposit')}) is matched to your invoice payments further down. <button type="button" class="link" data-act="bankflip">Money in and out look backwards?</button></p>
      <div class="sum" style="margin:0"><div><b id="bkpicked">${picked.length}</b><span>Expenses</span></div><div><b id="bksum">${usd0(sum)}</b><span>Total</span></div>${out.length - fresh.length ? `<div><b>${out.length - fresh.length}</b><span>Added before</span></div>` : ''}</div>
      <p class="hint">Pick a category for each charge. Categories you choose are remembered for next month. Transfers, card payments, tax payments and owner draws go under Not an expense, so they’re kept for your accountant without counting against profit.</p>
      <div class="list">${out.map(x => `<div class="row bkline${x.dup ? ' past' : ''}"><span class="grow"><span class="t">${esc(x.desc || 'No description')}</span><span class="s">${esc(fmtDay(x.date))}, ${usd(Math.abs(x.amt))}</span>
        ${x.dup ? '<span class="s">Already done</span>' : `<select class="bkcat" data-i="${x.i}" data-change="bankcat" aria-label="Category for ${esc(x.desc)}">${options(cats, x.cat)}</select>`}</span></div>`).join('')}</div>
      ${deps.length ? `<h3 class="subh">Money In</h3>
      <p class="hint">${plural(dnew.length, 'new deposit')}, ${dsure.length} matched for you. A match marks that invoice payment as confirmed by the bank. Check each one, and pick for the rest.</p>
      <div class="list">${deps.map(x => `<div class="row bkline${x.dup ? ' past' : ''}"><span class="grow"><span class="t">${esc(x.desc || 'Deposit')}</span><span class="s">${esc(fmtDay(x.date))}, ${usd(Math.abs(x.amt))}</span>
        ${x.dup ? '<span class="s">Already done</span>' : `<select class="bkcat" data-i="${x.i}" data-change="bankdep" aria-label="What ${esc(x.desc)} is">${options([['', 'Choose what this is…'], ...(x.match ? [['match', matchLabel(x.match)]] : []), ...x.opts, ...BANK_IN, ['skip', 'Skip: leave it out']], x.pick)}</select>`}</span></div>`).join('')}</div>` : ''}
      <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save Statement</button></div>
    </form>`;
  }, { form: true });
}
function bankTally() {
  const out = BANK.rows.filter(x => !x.dup && (BANK.flip ? -x.amt : x.amt) > 0 && x.cat && x.cat !== 'skip' && !BANK_NX_NAME[x.cat]);
  const a = $('#bkpicked'), b = $('#bksum'); if (a) a.textContent = out.length; if (b) b.textContent = usd0(out.reduce((s, x) => s + Math.abs(x.amt), 0));
}
function saveBank() {
  const rules = { ...bankRules() }, out = BANK.rows.filter(x => !x.dup && (BANK.flip ? -x.amt : x.amt) > 0), skipped = [...((books().find(b => b.id === 'bankrules') || {}).skipped || [])];
  let n = 0, left = 0, y = 0, moved = 0, dn = 0;
  out.forEach(x => {
    if (x.cat) rules[vendorKey(x.desc)] = x.cat;
    if (!x.cat) { left++; return; }
    if (x.cat === 'skip') { skipped.push(x.key); return; }
    if (BANK_NX_NAME[x.cat]) { putBook({ id: uid(), ts: Date.now() + n, kind: 'bankx', date: x.date, amount: r2(Math.abs(x.amt)), cat: x.cat, vendor: x.desc.slice(0, 80), bank: x.key }); moved++; return; }
    putBook({ id: uid(), ts: Date.now() + n, kind: 'exp', date: x.date, amount: r2(Math.abs(x.amt)), cat: x.cat, vendor: x.desc.slice(0, 80), paidWith: 'Business bank', jobId: '', note: '', photo: false, bank: x.key });
    n++; y = Math.max(y, +x.date.slice(0, 4));
  });
  BANK.rows.filter(x => !x.dup && (BANK.flip ? -x.amt : x.amt) < 0).forEach(d => {
    if (!d.pick) { left++; return; }
    if (d.pick === 'skip') { skipped.push(d.key); return; }
    const rec = { id: uid(), ts: Date.now() + n + dn, kind: 'dep', date: d.date, amount: d.amount, vendor: d.desc.slice(0, 80), bank: d.key, how: 'inv', pays: [], fee: 0 };
    if (d.pick === 'match') { rec.pays = d.match.pays.map(x => ({ inv: x.inv, pay: x.pay, amount: x.amount })); rec.fee = d.match.fee; }
    else if (d.pick.startsWith('due:')) {   // the payment wasn't on the invoice yet: record it now, dated the day it reached the bank
      const v = invById(d.pick.slice(4)); if (!v) { left++; return; }
      const pm = { id: uid(), amount: d.amount, date: d.date, method: 'Bank deposit', note: 'From the bank statement' };
      if (v.status === 'draft') { v.status = 'unpaid'; v.sentOn = v.sentOn || today(); if (!v.num) v.num = nextNum(false); }
      v.payments = (v.payments || []).concat(pm); settle(v); logInv(v, `Payment of ${usd(d.amount)} found on the bank statement`); put('invoices', v);
      rec.pays = [{ inv: v.id, pay: pm.id, amount: d.amount }];
    } else { rec.how = d.pick; rules['IN ' + vendorKey(d.desc)] = d.pick; }
    if (rec.fee) putBook({ id: uid(), ts: Date.now() + n + dn, kind: 'exp', date: d.date, amount: rec.fee, cat: 'fees', vendor: 'Card fee on ' + d.desc.slice(0, 60), paidWith: 'Business bank', jobId: '', note: '', photo: false, bank: d.key + '#fee' });
    putBook(rec); dn++; y = Math.max(y, +d.date.slice(0, 4));
  });
  const kept = Object.fromEntries(Object.entries(rules).filter(([k]) => k).slice(-500));
  putBook({ id: 'bankrules', kind: 'rules', ts: Date.now(), map: kept, skipped: skipped.slice(-3000) });
  const last = BANK.rows.filter(x => !x.dup).map(x => x.date).sort().pop(); if (last) BK.month = last.slice(0, 7);
  new Set(BANK.rows.map(x => x.date.slice(0, 7))).forEach(mo => autoDone('bank-' + mo)); setTimeout(bankTasks, 1500);
  BANK.rows = null; if (y) BK.year = y; BK.tab = 'month'; back(); refreshSheet(); render();
  toast(`${plural(n, 'expense')}${dn ? ' and ' + plural(dn, 'deposit') : ''} saved.${moved ? ` ${moved} not counted as expenses.` : ''}${left ? ` ${left} without a category ${left === 1 ? 'was' : 'were'} left out. Import the file again to add ${left === 1 ? 'it' : 'them'}.` : ''}`);
}

/* ----- books in the yearly report ----- */
function bookTotals(a, b) {
  if (!isStaff()) return null;
  const inR = s => !!s && s >= a && s <= b, exp = books().filter(x => x.kind === 'exp' && inR(x.date)), miles = books().filter(x => x.kind === 'mile' && inR(x.date)), pays = books().filter(x => x.kind === 'pay' && inR(x.date));
  const cats = new Map(); exp.forEach(e => cats.set(e.cat, r2((cats.get(e.cat) || 0) + num(e.amount))));
  const mi = miles.reduce((s, m) => s + num(m.miles), 0), mded = r2(miles.reduce((s, m) => s + num(m.miles) * mileRate(+String(m.date).slice(0, 4)), 0));
  const emp = pays.filter(p => !p.contractor), con = pays.filter(p => p.contractor), sum = (L, k) => r2(L.reduce((s, p) => s + num(p[k]), 0));
  const wages = sum(emp, 'gross'), match = r2(sum(emp, 'ss') + sum(emp, 'med'));
  return { exp, miles, pays, cats: EXP_CATS.filter(([k]) => cats.has(k)).map(([k, n]) => [n, cats.get(k)]), expTotal: r2(exp.reduce((s, e) => s + num(e.amount), 0)), mi: r2(mi), mded, wages, fit: sum(emp, 'fit'), match, contract: sum(con, 'gross') };
}

/* ================= backup ================= */
let RESTORE = null;
const backupBlob = () => new Blob([JSON.stringify({ app: 'rp-management', version: 1, exported: new Date().toISOString(), ...Object.fromEntries(COLS.map(c => [c, S[c]])), ...(isStaff() ? { books: books() } : {}), cfg: S.cfg }, null, 1)], { type: 'application/json' });
async function onRestorePick(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  try {
    const o = JSON.parse(await f.text());
    if (!o || o.app !== 'rp-management' || !Array.isArray(o.jobs) || !Array.isArray(o.invoices)) throw new Error('shape');
    RESTORE = { ...Object.fromEntries(COLS.map(c => [c, Array.isArray(o[c]) ? o[c].filter(x => x && typeof x.id === 'string') : []])), cfg: { ...DEF_CFG, ...(o.cfg || {}) }, books: Array.isArray(o.books) ? o.books.filter(x => x && typeof x.id === 'string') : null, when: o.exported || '' };
  } catch (e) { RESTORE = null; toast('That file isn’t an RP Manager backup.'); return; }
  const top = STACK[STACK.length - 1]; if (top) $('#sheet').innerHTML = top.render();
  const b = $('[data-act=restore]'); if (b) b.scrollIntoView({ block: 'center' });
}

/* ================= month calendar ================= */
const CAL_KIND = { job: 'Jobs', todo: 'Tasks', due: 'Invoices due', quote: 'Estimates expiring', paid: 'Payments' };
function calItems(from, to) {
  const out = {}, add = (d, k, x) => { if (d < from || d > to) return; (out[d] = out[d] || { job: [], todo: [], due: [], quote: [], paid: [] })[k].push(x); };
  S.jobs.forEach(j => { if (!j.start || j.status === 'cancelled') return; let d = dayOf(j.start); const end = dayOf(j.end || j.start); for (let n = 0; d <= end && n < 62; n++, d = addDays(1, d)) add(d, 'job', j); });
  todos().forEach(t => { if (t.due && todoSeen(t)) add(t.due.slice(0, 10), 'todo', t); });
  if (isStaff()) S.invoices.forEach(v => {
    const s = invState(v);
    if (isQuote(v)) { if (v.due) add(v.due, 'quote', v); }
    else if (s === 'unpaid' && v.due) add(v.due, 'due', v);
    if (v.status !== 'void') (v.payments || []).forEach(p => p.date && add(p.date, 'paid', { v, p }));
  });
  return out;
}
function vCalendar() {
  const now = new Date(), first = new Date(now.getFullYear(), now.getMonth() + UI.calMonth, 1);
  const y = first.getFullYear(), m = first.getMonth(), days = new Date(y, m + 1, 0).getDate();
  const gridStart = new Date(y, m, 1 - first.getDay()), cells = Math.ceil((first.getDay() + days) / 7) * 7;
  const from = ymd(gridStart), to = addDays(cells - 1, from), items = calItems(from, to);
  if (!UI.calDay || UI.calDay.slice(0, 7) !== ymd(first).slice(0, 7)) UI.calDay = UI.calMonth === 0 ? today() : ymd(first);
  const sel = UI.calDay, it = items[sel] || { job: [], todo: [], due: [], quote: [], paid: [] };
  const grid = [...Array(cells)].map((_, i) => {
    const d = addDays(i, from), x = items[d], out = d.slice(0, 7) !== ymd(first).slice(0, 7);
    const dots = x ? Object.keys(CAL_KIND).filter(k => x[k].length).map(k => `<i class="dot k-${k}"></i>`).join('') : '';
    const titles = x ? x.job.slice(0, 2).map(j => `<span class="ct">${esc(j.title)}</span>`).join('') + (x.job.length > 2 ? `<span class="ct more">+${x.job.length - 2} more</span>` : '') : '';
    const n = x ? Object.values(x).reduce((a, l) => a + l.length, 0) : 0;
    return `<button class="cd${out ? ' out' : ''}${d === today() ? ' now' : ''}${d === sel ? ' sel' : ''}" data-act="calday" data-day="${d}" aria-pressed="${d === sel}" aria-label="${esc(fmtLong(d))}${n ? `, ${plural(n, 'item')}` : ''}"><b>${+d.slice(8)}</b>${titles}<span class="dots">${dots}</span></button>`;
  }).join('');
  const jobLine = j => `<div class="calj"><button class="row" data-act="job" data-id="${esc(j.id)}"><span class="grow"><span class="calt">${esc(dayOf(j.start) === sel ? fmtTime(j.start) || 'Any time' : 'Continues from ' + fmtDay(j.start))}</span><span class="t">${esc(j.title)}</span><span class="s">${esc(j.customer || 'No customer')}</span>${(j.crew || []).length ? `<span class="s">Crew: ${esc(j.crew.join(', '))}</span>` : ''}</span><span class="pill ${esc(j.status)}">${JOB_STATUS[j.status] || ''}</span></button>
    <span class="calmv"><button data-act="shiftjob" data-id="${esc(j.id)}" data-d="-1" aria-label="Move ${esc(j.title)} a day earlier">‹</button><button data-act="shiftjob" data-id="${esc(j.id)}" data-d="1" aria-label="Move ${esc(j.title)} a day later">›</button></span></div>`;
  const group = (k, html) => html ? `<div class="calg"><div class="k"><i class="dot k-${k}"></i>${CAL_KIND[k]}</div><div class="list">${html}</div></div>` : '';
  const agenda = group('job', it.job.sort(byStart).map(jobLine).join(''))
    + group('todo', it.todo.sort(byDue).map(todoRow).join(''))
    + group('due', it.due.map(v => invRow(v)).join(''))
    + group('quote', it.quote.map(v => invRow(v)).join(''))
    + group('paid', it.paid.map(({ v, p }) => { const j = jobById(v.jobId); return `<button class="row" data-act="inv" data-id="${esc(v.id)}"><span class="grow"><span class="t">${esc(j ? j.customer || j.title : 'Job removed')}</span><span class="s">${esc(p.method || 'Payment')} on ${esc(invLabel(v))}</span></span><b class="amt num">${usd(p.amount)}</b></button>`; }).join(''));
  return `<div class="mhead"><button class="ib" data-act="calmonth" data-d="-1" aria-label="Previous month">‹</button><h2>${esc(first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))}</h2><button class="ib" data-act="calmonth" data-d="1" aria-label="Next month">›</button></div>
  ${UI.calMonth ? '<div class="mtoday"><button class="link" data-act="calmonth" data-d="0">Back to today</button></div>' : ''}
  <div class="month"><div class="wk">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<span>${w}</span>`).join('')}</div><div class="cells">${grid}</div></div>
  <div class="legend">${Object.entries(CAL_KIND).filter(([k]) => k === 'job' || k === 'todo' || isStaff()).map(([k, l]) => `<span><i class="dot k-${k}"></i>${l}</span>`).join('')}</div>
  <section class="sec agenda"><div class="sh"><h2>${esc(nearDay(sel) ? nearDay(sel) + ', ' : '')}${esc(fmtLong(sel))}</h2><button class="link" data-act="calnew" data-day="${sel}">+ New</button></div>
  ${agenda || `<div class="empty">Nothing on this day. <button class="link" data-act="calnew" data-day="${sel}">+ New</button></div>`}</section>`;
}

const shortLong = s => { const d = parseDate(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''; };

/* ================= on my way ================= */
/* The arrival time is picked from one menu, 5 minutes to an hour. It's an estimate from the person driving:
   the app never asks for the phone's location and uses no map service. Directions hands off to the phone's own Maps. */
const OMW = { who: '', id: '', mins: 30 };
const OMW_STEPS = Array.from({ length: 12 }, (_, i) => (i + 1) * 5);
const omwArrive = mins => { const d = new Date(Date.now() + mins * 60000); d.setMinutes(Math.round(d.getMinutes() / 5) * 5, 0, 0); return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
function omwMsg(j) {
  const first = (j.customer || '').trim().split(/\s+/)[0], n = OMW.mins || 30;
  return `Hi${first ? ' ' + first : ''}, this is ${OMW.who || 'your plumber'} with ${S.cfg.company}. I’m on my way${j.title ? ' for your appointment (' + j.title + ')' : ''} and should arrive around ${omwArrive(n)}, in about ${n === 60 ? 'an hour' : n + ' minutes'}.${portalLine(j)}`;
}
/* On My Way or Directions on a job set for another day (Dec 15 when it's Dec 13, or a day that has passed): a small box says so in red
   and offers to move the job to today, at the current time. Either way the On My Way sheet or Maps opens after. Multi-day jobs that
   cover today, finished or cancelled jobs, and people who can't change jobs go straight through. */
function dayCheck(id, go) {
  const j = jobById(id), s = j && dayOf(j.start), e = j && (dayOf(j.end) || s), t = today();
  if (!j || !s || (s <= t && t <= e) || j.status === 'done' || j.status === 'cancelled' || readOnly || isClerk()) return go();
  const when = fmtDay(s) + (fmtTime(j.start) ? ' at ' + fmtTime(j.start) : '');
  let m = $('#cfm'); if (!m) { m = document.createElement('div'); m.id = 'cfm'; document.body.appendChild(m); }
  const prev = document.activeElement;
  m.innerHTML = `<div class="cfmbox" role="alertdialog" aria-modal="true" aria-labelledby="cfmt" aria-describedby="cfmn"><h3 id="cfmt">Not Scheduled for Today</h3>
    <p class="cfmwarn" id="cfmn">This job ${s < t ? 'was' : 'is'} scheduled for ${esc(when)}.</p><p>Would you like to move it to today?</p>
    <div class="cfmacts stack"><button type="button" class="btn p" data-cfm="move">Yes, Move to Today</button><button type="button" class="btn" data-cfm="keep">No, Keep ${esc(shortDay(j.start))}</button><button type="button" class="link" data-cfm="no">Cancel</button></div></div>`;
  m.classList.add('on');
  const close = () => { m.classList.remove('on'); m.innerHTML = ''; document.removeEventListener('keydown', key, true); try { if (prev && prev.isConnected) prev.focus({ preventScroll: true }); } catch (err) { /* fine */ } };
  const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true);
  m.onclick = ev => { ev.stopPropagation(); const b = ev.target.closest('[data-cfm]'); if (!b && ev.target !== m) return; ev.preventDefault();
    const v = b ? b.dataset.cfm : 'no'; close(); if (v === 'move') moveToToday(id); if (v !== 'no') go(); };
  setTimeout(() => { const b = m.querySelector('[data-cfm=move]'); if (b) b.focus({ preventScroll: true }); }, 30);
}
/* Today at the current time (to the 5 minutes). A set end time moves with it, keeping the job's length. */
function moveToToday(id) {
  const x = jobById(id); if (!x) return;
  const d = new Date(); d.setMinutes(Math.floor(d.getMinutes() / 5) * 5, 0, 0);
  const local = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  const len = x.start && x.end ? new Date(x.end) - new Date(x.start) : 0;
  x.start = local(d); if (len > 0) x.end = local(new Date(d.getTime() + len)); else delete x.end;
  if (x.status === 'request') x.status = 'scheduled'; jobAuto(x); stampArrival(x);
  put('jobs', x); render(); refreshSheet(); toast(`Moved to today, ${fmtTime(x.start)}.`);
}
function omwSheet(id) {
  const j0 = jobById(id); Object.assign(OMW, { who: (j0 && (j0.crew || [])[0]) || (S.cfg.owner || '').split(/\s+/)[0] || '', id, mins: 30 });
  openSheet(() => {
    const j = jobById(id); if (!j) return gone('Job');
    const tel = telHref(j.phone), names = [...new Set([...(j.crew || []), ...crewNames()])], n = OMW.mins || 30;
    return sheetHead('On My Way') + `<div class="sb">
      ${names.length > 1 ? `<div class="f"><label for="omwwho">Who’s heading over</label><select id="omwwho" data-change="omwwho">${options(names.map(x => [x, x]), OMW.who)}</select></div>` : ''}
      <div class="box"><h3>Arrival</h3>
        <div class="f"><label for="omwmins">Time to Get There</label><select id="omwmins" data-change="omwmins">${options(OMW_STEPS.map(m => [m, m === 60 ? '1 hour' : m + ' minutes']), n)}</select></div>
        <p><b>Arriving around ${esc(omwArrive(n))}.</b></p>
        <p class="hint">Just an estimate. The app doesn’t use your location, and the customer gets the arrival time only.</p></div>
      ${tel ? `<div class="box"><h3>Text to ${esc(j.customer || 'the customer')}</h3><p>${esc(omwMsg(j))}</p></div>
      <button type="button" class="btn p big wide" data-act="omwgo" data-id="${esc(id)}">Text Customer</button>
      <p class="hint">Messages opens with the text filled in. Tap Send.${j.address ? ' When you’re ready to drive, Directions opens your Maps app.' : ''}</p>` : ''}
      ${j.address ? `<a class="btn big wide" ${dirAttr(j.address)}>Directions</a>` : ''}</div>`;
  }, { live: true });
}

/* ================= Customer Portal =================
   The Customer Portal: a private, view-only web page for one job (portal/#<key>): live status, the task checklist, the estimate and invoice,
   ways to pay and the reports. The customer can look and pay. They can change nothing.

   How it stays safe:
   - The page never reads the database tables. It calls three database functions (supabase/customer-portal.sql) that need the key.
   - This app saves a customer-safe copy of the job at portal/<job id>, built by portalSnap below. That copy is ALL the page can
     ever show, and it carries no address, phone, email, notes, costs or crew details. Add a field there only if a stranger
     holding the link could safely see it.
   - What the page reports back (times opened and "I sent my payment") lands in portalx/<job id>,
     written only by the database functions.
   - The link closes by itself 24 hours after the job is completed and paid. Owner and Admin can turn one off at any time.
   - The link is sent once (portalMsg). The page then keeps itself up to date; the app never sends update texts. */
const PORTAL = { q: new Set(), t: 0, sweepT: 0, health: null };
const portalAny = jobId => (S.portal || []).find(p => p.id === jobId);
const portalOf = jobId => { const p = portalAny(jobId); return p && p.k && !p.off ? p : null; };
const portalX = jobId => (S.portalx || []).find(p => p.id === jobId) || {};
const portalCan = () => !!(SB.client && mode === 'cloud' && !readOnly);
const portalUrl = p => new URL('portal/', location.href.split(/[?#]/)[0]).href + '#' + p.k;
/* 32 random bytes from the phone's secure generator, as 43 letters, digits, - and _. Far too many to guess. */
function portalKey() { const b = new Uint8Array(32); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const firstWord = s => String(s || '').trim().split(/\s+/)[0] || '';
const whenTxt = iso => { const d = new Date(iso); return isNaN(d) ? '' : (ymd(d) === today() ? 'today' : fmtDay(ymd(d))) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };

/* The customer-safe copy. old is the copy already saved, so first-seen times carry over. */
function portalSnap(j, old) {
  const c = S.cfg, now = new Date().toISOString(), staff = isStaff();
  const oldTasks = new Map((old.tasks || []).map(t => [t.id, t])), oldDocs = new Map((old.docs || []).map(d => [d.id, d]));
  const tasks = (j.tasks || []).map(t => { const o = oldTasks.get(t.id);
    return { id: t.id, n: String(t.name || '').slice(0, 140), d: !!t.done, at: t.done ? t.doneAt || (o && o.d && o.at) || now : '', add: o ? o.add || '' : old.made ? now : '' }; });
  /* Crew can't see invoices or every setting, so a crew phone updates the job part and leaves the money part as the office saved it. */
  let docs = old.docs || [], ways = old.ways || [], cardFee = old.cardFee || '', biz = old.biz || {}, plan = old.plan || null;
  if (staff) {
    /* A plan member sees the month of their next visit, and nothing else about the plan. */
    const pp = planOf(j.customerId && realCust(j.customerId)), mine = pp && j.plan === pp.next && j.id !== pp.lastJob;
    plan = !pp ? null : mine && j.status !== 'done' && j.status !== 'cancelled' ? { visit: true } : { next: mine && j.status === 'done' ? ymAdd((j.doneOn || today()).slice(0, 7), planEvery(pp)) : pp.next };
    docs = invoicesOf(j.id).filter(v => v.status !== 'void').sort((a, b) => num(a.ts) - num(b.ts)).map(v => {
      const m = docModel(v), o = oldDocs.get(v.id), same = o && o.q === m.q, moved = same && Math.abs(num(o.total) - m.t.total) > 0.004;
      return { id: v.id, q: m.q, num: v.num ? numTxt(v.num) : '', date: v.date || '', due: v.due || '', status: invState(v), rows: m.rows, sums: m.sums, pays: m.pays,
        total: m.t.total, paid: m.t.paid, bal: m.t.balance, paidOn: v.paidOn || '', how: m.stamp ? m.stamp.how : '', opts: m.opts, terms: m.q ? m.terms : '',
        card: !m.q && sqWanted(v) && payOn(c, 'card') ? payUrl(v) : '',
        was: moved ? num(o.total) : same ? o.was || 0 : 0, chg: moved ? now : same ? o.chg || '' : '' };
    });
    const vh = (c.venmo || '').trim().replace(/^@/, ''), ct = (c.cashapp || '').trim().replace(/^\$/, ''), to = (c.checkTo || c.company || '').trim();
    ways = [];
    if (payOn(c, 'zelle') && (c.zelle || '').trim()) ways.push({ k: 'Zelle', to: c.zelle.trim(), as: (c.zelleName || '').trim() });
    if (payOn(c, 'venmo') && vh) ways.push({ k: 'Venmo', to: '@' + vh, link: 'https://venmo.com/u/' + encodeURIComponent(vh) });
    if (payOn(c, 'cashapp') && ct) ways.push({ k: 'Cash App', to: '$' + ct, link: 'https://cash.app/$' + encodeURIComponent(ct) });
    if (payOn(c, 'check') && to) ways.push({ k: 'Check', to, mail: (c.checkMail || '').trim() });
    if (payOn(c, 'cash')) ways.push({ k: 'Cash' });
    cardFee = (c.cardFee || '').trim();
    biz = { name: c.company || 'Rowland Plumbing', phone: c.phone || '', email: c.email || '', review: reviewUrl(), warranty: (c.warranty || '').trim(), license: c.license || '' };
  }
  return { id: j.id, k: old.k, v: 1, made: old.made || now, by: old.by || '', sent: old.sent || '', off: false,
    name: firstWord(j.customer), full: String(j.customer || '').trim().slice(0, 80), title: String(j.title || '').slice(0, 120), status: j.status,
    start: j.start || '', end: j.end || '', tech: firstWord((j.crew || [])[0] || c.owner), omwAt: j.omwAt || '', eta: j.omwEta || '', arrivedAt: j.arrivedAt || '', doneOn: j.doneOn || '',
    tasks, docs, ways, cardFee, biz, rep: j.repSent ? 'done' : j.progSent ? 'prog' : '', photos: num(j.afterN) > 0 && !j.photosGone, pn: num(j.afterN), upd: old.upd || now, ...(plan ? { plan } : {}) };
}
/* Save the copy again when what the customer sees has changed. Every phone works out the same copy, so two phones never fight. */
function portalSync(jobId) {
  const p = portalOf(jobId); if (!p || !portalCan()) return;
  const j = jobById(jobId); if (!j) return;
  /* Compared with keys in a fixed order: the database hands records back with their keys rearranged. */
  const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = sorted(v[k]); return o; }, {}) : v;
  const next = portalSnap(j, p), flat = o => JSON.stringify(sorted({ ...o, upd: '' }));
  if (flat(next) === flat(p)) return;
  next.upd = new Date().toISOString(); put('portal', next);
}
function portalQueue(jobId) {
  if (!jobId || !(S.portal || []).length || !portalOf(jobId)) return;
  PORTAL.q.add(jobId); clearTimeout(PORTAL.t);
  PORTAL.t = setTimeout(() => { const ids = [...PORTAL.q]; PORTAL.q.clear(); ids.forEach(portalSync); portalSweep(); }, 500);
}
/* A change arrived from another phone or from Square: bring every live page up to date, and clear out pages that have closed. */
function portalSweep() {
  clearTimeout(PORTAL.sweepT);
  PORTAL.sweepT = setTimeout(() => {
    if (!portalCan()) return;
    const now = Date.now(), cut90 = addDays(-90);
    (S.portal || []).slice().forEach(p => {
      const j = jobById(p.id), x = portalX(p.id), closed = x.closeAt && Date.parse(x.closeAt) < now;
      const paid = j && invoicesOf(j.id).some(v => !isQuote(v) && v.status !== 'void') && invoicesOf(j.id).every(v => isQuote(v) || v.status === 'void' || v.status === 'paid');
      /* Closed for good: the job is gone or cancelled, its 24 hours are up, or it passed the 90-day backstop. Nothing is kept. */
      if (isStaff() && (!j || j.status === 'cancelled' || (closed && j.status === 'done' && paid) || (j.status === 'done' && j.doneOn && j.doneOn < cut90))) return portalDrop(p.id);
      if (p.k && !p.off) portalSync(p.id);
      /* The confirm-payment task ticks itself off once a payment has been recorded since the customer said they sent it. */
      if (isStaff() && j && (!x.said || sumDue(invoicesOf(j.id)) < num(x.said.bal) - 0.004)) portalTaskDone(p.id);
    });
  }, 1500);
}
function portalDrop(jobId) {
  if (portalAny(jobId)) drop('portal', jobId);
  if ((S.portalx || []).some(x => x.id === jobId)) drop('portalx', jobId);
}
/* Clear "I sent my payment": by hand when the money didn't arrive. (Once a payment is recorded, the database clears it by itself.) */
function portalSaidClear(jobId) {
  const x = (S.portalx || []).find(r => r.id === jobId); if (!x || !x.said || !portalCan()) return;
  delete x.said; SB.client.rpc('portal_said_clear', { p_job: jobId }).then(({ error }) => { if (error) toast('Couldn’t clear that. Check your connection and try again.'); });
  portalTaskDone(jobId);
}
const portalTaskDone = jobId => { const t = todos().find(r => r.id === 'portalpay-' + jobId); if (t && !t.done) { t.done = true; t.doneOn = today(); put('todos', t); } };
/* Make the link (or a fresh one, which kills the old key at the same moment). */
function portalNew(jobId) {
  const j = jobById(jobId); if (!j || !portalCan() || !isStaff()) return null;
  if ((S.portalx || []).some(x => x.id === jobId)) drop('portalx', jobId);
  const p = portalSnap(j, { k: portalKey(), by: meId() });
  put('portal', p); return p;
}
function portalOff(jobId) {
  const p = portalAny(jobId); if (!p) return;
  /* The key is thrown away, so the old link can never work again, even if the page is turned back on later. */
  put('portal', { id: p.id, k: '', off: true, offOn: today(), offBy: me().name || '', name: p.name, made: p.made });
  if ((S.portalx || []).some(x => x.id === jobId)) drop('portalx', jobId);
}
/* The link an invoice or estimate text carries: the job's Customer Portal page. make: create the page now if the job
   has none yet (only when a text is actually going out). Never when the portal is turned off in Settings or for this job,
   or for a job finished more than 90 days ago (its page would close right away). */
const portalCanMake = j => !!(j && j.id && !S.cfg.portalOff && SB.client && portalCan() && isStaff() && !portalAny(j.id) && j.status !== 'cancelled' && !(j.status === 'done' && j.doneOn && j.doneOn < addDays(-90)));
const portalReady = j => !!(j && !S.cfg.portalOff && (portalOf(j.id) || portalCanMake(j)));
function docPortalUrl(j, make) {
  if (!j || !j.id || S.cfg.portalOff) return '';
  const p = portalOf(j.id) || (make && portalCanMake(j) ? portalNew(j.id) : null);
  return p ? portalUrl(p) : '';
}
/* The line added to texts and emails the app already sends, so the customer always has the link at hand. */
const portalLine = j => { const p = j && !S.cfg.portalOff && portalOf(j.id); return p ? `\n\nOptional: you can also follow your job, see your paperwork and pay online in your Customer Portal:\n${portalUrl(p)}` : ''; };

/* The one message that carries the link. It is sent once; the page keeps itself up to date after that. */
function portalMsg(j) {
  const p = portalOf(j.id), f = firstWord(j.customer), who = firstWord(S.cfg.owner), co = S.cfg.company || 'Rowland Plumbing';
  return p ? `Hello${f ? ' ' + f : ''}, this is ${who ? who + ' from ' + co : co}, reaching out about your requested service.\n\nIf you would like to track our progress and view any applicable estimates, invoices, ways to pay and completion reports, please tap the link below to follow along:\n${portalUrl(p)}` : '';
}
/* Share with Customer, from the job's Customer card: its own page listing everything that can go to the customer. The Customer Portal,
   the estimate, the invoice (or receipt), the completion report, and a progress report while tasks are still open. Portal upkeep
   (live state, turn off, replace) is on this page too. */
function jobShareSheet(jobId) {
  openSheet(() => {
    const j = jobById(jobId); if (!j) return gone('Job');
    const staff = isStaff(), id = esc(j.id), invs = invoicesOf(j.id), live = portalOf(j.id), p = portalAny(j.id), x = portalX(j.id), canPortal = !!SB.client && !S.cfg.portalOff;
    const tile = (act, data, icon, label, sub) => `<button type="button" class="qa" data-act="${act}" ${data}><span class="qi">${icon}</span>${label}<small>${sub}</small></button>`;
    const est = staff && invs.find(v => isQuote(v) && v.status !== 'void'), bill = staff && invs.find(v => !isQuote(v) && v.status !== 'void');
    const prog = (j.tasks || []).some(t => !t.done) && j.status !== 'done';
    const tiles = [
      canPortal && (live || staff) ? tile(live ? 'portalsend' : 'portalnew', `data-id="${id}"`, ICON.portal, 'Customer Portal', live ? 'Live link, updates itself' : p && p.off ? 'Makes a new link' : 'One link, sent once') : '',
      est ? tile('shareinv', `data-id="${esc(est.id)}"`, ICON.pdf, 'Estimate', 'PDF by email or text') : '',
      bill ? tile('shareinv', `data-id="${esc(bill.id)}"`, ICON.pdf, bill.status === 'paid' ? 'Receipt' : 'Invoice', 'PDF by email or text') : '',
      tile('report', `data-id="${id}"`, ICON.pdf, 'Completion Report', 'Tasks, parts and photos'),
      prog ? tile('progreport', `data-id="${id}"`, ICON.pdf, 'Progress Report', 'Where the job stands') : ''].filter(Boolean);
    const closes = x.closeAt && Date.parse(x.closeAt) > Date.now() ? whenTxt(x.closeAt) : '';
    const state = !SB.client ? '' : S.cfg.portalOff ? `The Customer Portal is turned off for everyone.${isOwner() ? ' <button class="link" data-act="portalset">Open the setting</button>' : ''}`
      : live ? `<span class="pill paid">Portal live</span> ${num(x.views) ? `Opened ${plural(num(x.views), 'time')}, last ${esc(whenTxt(x.seen))}.` : live.sent ? 'Sent, not opened yet.' : 'Not sent yet.'}${closes ? ` Closes ${esc(closes)}.` : ''} It updates by itself, so it only needs sending once.`
      : p && p.off ? `The last portal link was turned off${p.offOn ? ' ' + esc(fmtDay(p.offOn)) : ''}${p.offBy ? ' by ' + esc(p.offBy) : ''} and can never be used again.`
      : canPortal && staff ? 'The Customer Portal is one private link where the customer can follow the job, see the paperwork and pay.' : '';
    return sheetHead('Share with Customer') + `<div class="sb">
      <p class="hint">${esc(j.title || 'This job')} for ${esc(j.customer || 'the customer')}. Pick what to send.</p>
      <div class="qacts shareacts duo${tiles.length === 1 ? ' one' : ''}">${tiles.join('')}</div>
      ${state ? `<p class="hint">${state}</p>` : ''}
      ${live && staff ? `<div class="acts end"><button class="btn sm d" data-act="portaloff" data-id="${id}">Turn Off Portal Link</button><button class="btn sm" data-act="portalrenew" data-id="${id}">Replace Link</button></div>` : ''}
    </div>`;
  }, { live: true });
}
/* The customer said on their portal that they sent a payment: shown on the job's Customer card until it is recorded or cleared. */
function paidSaid(j) {
  const said = portalX(j.id).said; if (!said || !isStaff()) return '';
  return `<div class="notice"><div><b>${esc(j.customer || 'The customer')} says they sent ${usd(said.amount)} by ${esc(said.how)}</b>, ${esc(whenTxt(said.at))}. When it arrives, record the payment on the invoice. Their page shows Payment pending until then.</div>
      <div class="acts"><button class="btn sm" data-act="portalsaidx" data-id="${esc(j.id)}">It Didn’t Arrive, Clear</button></div></div>`;
}
/* Share with the customer: the Customer Portal link and the PDF (estimate, invoice or receipt), side by side.
   Used on a job and on an invoice or estimate. v is the paperwork to send; on a job it is the current invoice, else the estimate. */
/* The Customer card on an estimate or invoice, laid out like the job's: who, how to reach them, and one Share with Customer button
   that opens the same share page as the job. */
function invCustCard(j, isVoid) {
  const cid = custIdOf(j), c = custOfJob(j), tel = telHref(c.phone);
  const btns = [tel ? `<a class="btn sm" href="tel:${esc(tel)}">Call</a><a class="btn sm" href="sms:${esc(tel)}">Text</a>` : '', c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">Email</a>` : ''].join('');
  return `<div class="box sharebox custcard"><h3>Customer</h3>
      <div>${cid ? `<button class="link" style="padding:0;font-size:17px;font-weight:700" data-act="cust" data-id="${esc(cid)}">${esc(j.customer)} ›</button>` : `<b style="font-size:17px">${esc(j.customer || 'No customer yet')}</b>`}${c.phone ? `<div class="hint">${esc(fmtPhone(c.phone) || c.phone)}</div>` : ''}${j.address ? `<div class="hint">${esc(j.address)}</div>` : ''}</div>
      ${btns ? `<div class="acts grid4 g${(tel ? 2 : 0) + (c.email ? 1 : 0)}">${btns}</div>` : ''}
      ${isVoid || j.status === 'cancelled' ? '' : `<button type="button" class="btn p wide jsharebtn" data-act="jobshare" data-id="${esc(j.id)}">${ICON.share}Share with Customer</button>`}
      ${paidSaid(j)}
    </div>`;
}
/* Share the link: Email, Text or More, laid out like sharing an invoice. */
function portalSheet(jobId) {
  openSheet(() => {
    const j = jobById(jobId), p = j && portalOf(jobId); if (!p) return gone('Customer Portal');
    const c = custOfJob(j), tel = telHref(c.phone), msg = portalMsg(j), id = esc(jobId);
    const subj = `${S.cfg.company || 'Rowland Plumbing'} Customer Portal${j.title ? ': ' + j.title : ''}`;
    return sheetHead('Customer Portal') + `<div class="sb">
      <div class="box"><h3>Message to ${esc(j.customer || 'the customer')}</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(msg)}</p></div>
      <div class="qacts shareacts">
        <button type="button" class="qa" data-act="portalmail" data-id="${id}" data-s="${esc(subj)}"><span class="qi">${ICON.mail}</span>Email</button>
        <button type="button" class="qa" data-act="portaltext" data-id="${id}"${tel ? '' : ' disabled'}><span class="qi">${ICON.chat}</span>Text</button>
        <button type="button" class="qa" data-act="portalmore" data-id="${id}"><span class="qi">${ICON.more}</span>More</button>
      </div>
      <ul class="sharehints">
        <li><b>Email:</b> opens Mail to ${c.email ? esc(c.email) : 'the customer'} with this message.</li>
        <li><b>Text:</b> ${tel ? `opens Messages to ${esc(fmtPhone(c.phone) || tel)} with this message.` : 'add a phone number to the customer to text them.'}</li>
        <li><b>More:</b> ${navigator.share ? 'your share menu, to copy the message or send it another way.' : 'copies the message.'}</li>
      </ul>
      <p class="hint">Send this once. The same link keeps updating by itself, so there is nothing to resend. It works only for this job, shows no address or phone number, and closes 24 hours after the job is completed and paid.</p></div>`;
  }, { live: true });
}
const portalSent = jobId => { const p = portalOf(jobId); if (p && !readOnly && p.sent !== today()) put('portal', { ...p, sent: today() }); };
/* Settings: the off switch for the whole Customer Portal, and a look at wrong-link attempts. */
async function portalHealth() {
  if (!portalCan()) return;
  try { const { data, error } = await SB.client.rpc('portal_health'); PORTAL.health = error ? { err: /function|schema cache|does not exist/i.test(error.message || '') ? 'setup' : 'net' } : data; } catch (e) { PORTAL.health = { err: 'net' }; }
  refreshSheet();
  const h = PORTAL.health;
  if (h && num(h.hour) > 20 && isStaff()) {
    const id = 'portalguess-' + today();
    if (!todos().some(t => t.id === id)) { put('todos', { id, ts: Date.now(), by: 'owner', byName: 'RP Manager', who: 'owner', whoName: nameFor('owner') || 'Owner', done: false, kind: 'task', title: 'Customer Portal: many wrong links tried', due: today(), remind: '', place: '', cart: false,
      note: `${h.hour} wrong Customer Portal links were tried in the last hour. The database slows guessing down by itself and no page was opened by a wrong link. If it keeps up, turn the Customer Portal off in Settings, Customer Portal, and call for help.` }); notifyPush({ kind: 'task', id }); }
  }
}
function portalSet() {
  PORTAL.health = null; setTimeout(portalHealth, 0);
  openSheet(() => {
    const on = !S.cfg.portalOff, live = (S.portal || []).filter(p => p.k && !p.off), h = PORTAL.health;
    return sheetHead('Customer Portal') + `<div class="sb">
      <div class="box"><h3>Customer Portal ${on ? '<span class="pill paid">On</span>' : '<span class="pill overdue">Off</span>'}</h3>
        <p class="hint">Each job can have a private, view-only page for its customer. This switch is the emergency stop: off closes every customer page at once, and each one shows “please call us” instead. The app itself keeps working as usual.</p>
        <label class="pon"><input type="checkbox" data-change="portalonoff"${on ? ' checked' : ''}> Customer Portal is on</label></div>
      <div class="box"><h3>Open links <span class="hint">${live.length}</span></h3>
        ${live.length ? `<div class="list">${live.map(p => { const j = jobById(p.id) || {}, x = portalX(p.id); return `<button class="row" data-act="job" data-id="${esc(p.id)}"><span class="grow"><span class="t">${esc(j.customer || p.name || 'Customer')}</span><span class="s">${esc([j.title, num(x.views) ? 'opened ' + plural(num(x.views), 'time') : 'not opened yet'].filter(Boolean).join(' · '))}</span></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}</div><p class="hint">Open a job to turn off or replace its link.</p>` : '<p class="hint">No customer pages are open right now.</p>'}</div>
      <div class="box"><h3>Wrong links tried</h3>
        <p class="hint">${!h ? 'Checking…' : h.err === 'setup' ? '<b>One step left:</b> run supabase/customer-portal.sql in Supabase (SQL Editor) so customer pages can open. See CUSTOMER-PORTAL-SETUP.md.' : h.err ? 'Couldn’t check right now.' : `${num(h.hour)} in the last hour, ${num(h.day)} in the last day. A few are normal (mistyped or old links). The database blocks guessing by itself, and the owner gets a task if this jumps.`}</p></div>
      <button class="btn p big wide" data-act="saveclose">Save and Close</button></div>`;
  }, { live: true });
}

/* ================= flat-rate price list ================= */
const sortedFlat = () => [...S.flat].sort((a, b) => a.name.localeCompare(b.name));
function flatSheet() {
  openSheet(() => sheetHead('Flat-rate price list') + `<div class="sb">
    <p class="hint">Your own set prices for common jobs. Add one to an estimate or invoice in a tap under Other charges, instead of building it from hours and parts.</p>
    <div class="list">${sortedFlat().map(f => `<div class="row swr"><span class="grow"><span class="t">${esc(f.name)}</span>${f.note ? `<span class="s">${esc(f.note)}</span>` : ''}</span><b class="num">${usd(f.price)}</b><button class="x" data-act="delflat" data-id="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">×</button></div>`).join('') || '<div class="empty">Nothing on the list yet.</div>'}</div>
    <div class="box"><h3>Add a flat rate</h3>
      <div class="f"><label for="flname">What it covers</label><input id="flname" data-keep placeholder="Replace toilet, customer supplied" autocomplete="off"></div>
      <div class="two"><div class="f"><label for="flprice">Price, $</label><input id="flprice" data-keep type="number" inputmode="decimal" min="0" step="any"></div><div class="f"><label for="flnote">Note</label><input id="flnote" data-keep placeholder="What’s included" autocomplete="off"></div></div>
      <div class="acts end"><button class="btn p" data-act="addflat">${ICON.plus}Add to List</button></div></div></div>`, { live: true });
}

/* ================= time clock ================= */
const hrsOf = t => Math.max(0, ((t.out ? new Date(t.out) : new Date()) - new Date(t.in)) / 3600000);
const clockedHrs = (j, who) => (j.time || []).filter(t => !who || t.who === who).reduce((a, t) => a + hrsOf(t), 0);
const h1 = n => (Math.round(n * 10) / 10).toFixed(1);
function timeBox(j) {
  const id = j.id, names = ((j.crew || []).length ? j.crew : crewP().map(p => firstName(p.name))).filter(n => !(S.cfg.owner && n === firstName(S.cfg.owner))), total = clockedHrs(j), est = progress(j).hrs, log = j.time || [];
  return `<div class="box"><h3>Time on the job <span class="big num">${h1(total)} h</span></h3>
    <div>${names.map(n => { const open = log.find(t => t.who === n && !t.out); return `<div class="mline"><div class="tx"><div class="t">${esc(n)}</div><div class="s">${open ? `On the clock since ${esc(new Date(open.in).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}` : `${h1(clockedHrs(j, n))} h so far`}</div></div><div class="mact"><button class="btn sm${open ? ' d' : ' p'}" data-act="clock" data-id="${esc(id)}" data-who="${esc(n)}">${open ? 'Clock out' : 'Clock in'}</button></div></div>`; }).join('') || '<p class="hint">Assign crew to this job to clock them in.</p>'}</div>
    <p class="hint">${est ? `Tasks were estimated at ${est} h. ` : ''}Clocked hours fill in the invoice’s labor${num(S.cfg.wage) ? ' and count as a cost in what the job made' : ''}.</p>
    ${log.length ? `<details class="more" data-k="time:${esc(id)}"${isOpen('time:' + id, false) ? ' open' : ''}><summary>Time entries</summary><div>${[...log].reverse().map(t => `<div class="mline swr"><div class="tx"><div class="t">${esc(t.who)} · ${h1(hrsOf(t))} h</div><div class="s">${esc(fmtDay(ymd(new Date(t.in))))}, ${esc(new Date(t.in).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))} to ${t.out ? esc(new Date(t.out).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) : 'now'}</div></div><div class="mact"><button class="x" data-act="deltime" data-id="${esc(id)}" data-t="${esc(t.id)}" aria-label="Remove time entry">×</button></div></div>`).join('')}</div></details>` : ''}
  </div>`;
}

/* ================= equipment on file ================= */
const EQUIP_KINDS = ['Water heater', 'Tankless water heater', 'Water softener', 'Filtration system', 'Sump pump', 'Well pump', 'Toilet', 'Garbage disposal', 'Faucet', 'Backflow preventer', 'Pressure regulator', 'Other'];
const equipAt = (customer, address) => S.equip.filter(e => e.custKey === nameKey(customer) && nameKey(e.address) === nameKey(address));
const equipLine = e => `<button class="row" data-act="equip" data-id="${esc(e.id)}">${safeImg(e.photo) ? `<span class="thumb1"><img src="${esc(e.photo)}" alt=""></span>` : ''}<span class="grow"><span class="t">${esc(e.kind)}${e.brand || e.model ? ' · ' + esc([e.brand, e.model].filter(Boolean).join(' ')) : ''}</span><span class="s">${esc([e.serial ? 'Serial ' + e.serial : '', e.installed ? 'Installed ' + fmtLong(e.installed) : '', e.warranty ? (e.warranty < today() ? 'Warranty ended ' : 'Warranty until ') + fmtLong(e.warranty) : ''].filter(Boolean).join(' · ') || 'Tap to add details')}</span></span></button>`;
function equipBox(j) {
  if (!nameKey(j.customer)) return '';
  const list = equipAt(j.customer, j.address);
  return `<div class="box"><h3>Equipment at this address <button class="btn sm" data-act="newequip" data-id="${esc(j.id)}">${ICON.plus}New Equipment</button></h3>
    ${list.length ? `<div class="list">${list.map(equipLine).join('')}</div>` : '<p class="hint">No equipment on file.</p>'}</div>`;
}
let EQP = null;
function equipForm(id, jobId) {
  const ex = id && S.equip.find(e => e.id === id), j = jobId && jobById(jobId);
  const e = ex || { id: uid(), ts: Date.now(), custKey: nameKey(j && j.customer), customer: (j && j.customer) || '', address: (j && j.address) || '', kind: 'Water heater', brand: '', model: '', serial: '', installed: today(), warranty: '', notes: '', photo: '' };
  EQP = { photo: e.photo || '', base: e };
  openSheet(() => sheetHead(ex ? 'Edit Equipment' : 'New Equipment') + `<form class="sb" id="equipform" data-id="${esc(e.id)}">
    <div class="box"><h3>Equipment Details</h3>
    <p class="hint">${esc(e.customer)}${e.address ? ' · ' + esc(e.address) : ''}</p>
    <div class="f"><label for="ekind">What is it</label><select id="ekind">${options([...new Set([...EQUIP_KINDS, e.kind])].map(x => [x, x]), e.kind)}</select></div>
    <div class="two"><div class="f"><label for="ebrand">Brand</label><input id="ebrand" value="${esc(e.brand)}" autocomplete="off"></div><div class="f"><label for="emodel">Model</label><input id="emodel" value="${esc(e.model)}" autocomplete="off"></div></div>
    <div class="f"><label for="eserial">Serial number</label><input id="eserial" value="${esc(e.serial)}" autocomplete="off"></div>
    </div>
    <div class="box"><h3>Install and Warranty</h3>
    <div class="two"><div class="f"><label for="einst">Installed</label><input id="einst" type="date" value="${esc(e.installed)}"></div><div class="f"><label for="ewar">Warranty until</label><input id="ewar" type="date" value="${esc(e.warranty)}"></div></div>
    <div class="f"><label for="enotes">Notes</label><textarea id="enotes" placeholder="Where it is, fuel type, anything odd about the install">${esc(e.notes)}</textarea></div>
    <div class="acts" id="eqphoto">${equipPhotoHTML()}</div>
    </div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delequip" data-id="${esc(e.id)}" style="margin-right:auto">Delete Equipment</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
const equipPhotoHTML = () => EQP && safeImg(EQP.photo) ? `<span class="thumb1" style="width:72px;height:72px"><img src="${esc(EQP.photo)}" alt="Data plate"></span><button type="button" class="link" data-act="cleareqphoto">Remove photo</button>` : `<label class="btn sm">${ICON.plus}Photo of the data plate<input type="file" accept="image/*" hidden data-eqphoto="1"></label>`;
async function onEquipPhoto(el) {
  const f = el.files[0]; el.value = ''; if (!f || !EQP) return;
  try { EQP.photo = (await shrinkPhoto(f, 900, 120000)).data; } catch (e) { toast('Couldn’t read that photo. Try a JPG or PNG.'); return; }
  const box = $('#eqphoto'); if (box) box.innerHTML = equipPhotoHTML();
}

/* ================= sign in (ready for Supabase) ================= */
/* The screen is built now; it starts guarding the app once the shared database is connected. Until then it opens from an
   invite link or from Settings, and Continue goes straight into the app on this phone. */
const AUTH = { show: false, mode: 'in', email: '', err: '', msg: '', invite: null, preview: false };
const ROLES = ['Crew', 'Admin', 'Clerk'];
const ROLE_HINT = { Crew: 'Their own time card, jobs, job checklists and inventory. No invoices, customers, services, books or settings.', Admin: 'Office and paperwork: sees everything, including invoices, customers, tax books and everyone’s time cards, but not Settings. Has a time card if they want to use it.' , Clerk: 'Office help: invoices, estimates, payments, customers, reports and exports. Can see jobs, services and inventory but not change them. No Settings.' };
/* Older records used other position names. Office maps to Admin, everything else to Crew. Only one Owner. */
const roleOf = m => !m ? 'Crew' : (m.id === 'owner' || m.role === 'Owner') ? 'Owner' : m.role === 'Clerk' ? 'Clerk' : ['Admin', 'Office'].includes(m.role) ? 'Admin' : 'Crew';
const EMP_TYPES = ['Full-time employee (W-2)', 'Part-time employee (W-2)', 'Contractor (1099)'];
const phoneOf = m => (m.phone || (!/@/.test(m.contact || '') ? m.contact : '') || '').trim(), emailOf = m => (m.email || (/@/.test(m.contact || '') ? m.contact : '') || '').trim();
function readInvite() {
  try {
    const q = new URLSearchParams(location.search), code = q.get('invite'); if (!code) return null;
    return { code, name: (q.get('n') || '').slice(0, 60), role: (q.get('r') || '').slice(0, 40) };
  } catch (e) { return null; }
}
function authHTML() {
  const up = AUTH.mode === 'up', inv = AUTH.invite, c = S.cfg;
  if (AUTH.mode === 'reset') return `<div class="auth-in"><div class="auth-logo"><img src="${LOGO}" alt="Rowland Plumbing"></div><h1>Set a new password</h1>
    ${AUTH.err ? `<p class="cerr" role="alert">${esc(AUTH.err)}</p>` : ''}
    <form id="authform" class="auth-form" method="post" action="#" novalidate><input type="email" name="email" autocomplete="username" value="${esc(AUTH.email)}" readonly tabindex="-1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"><p>${AUTH.email ? `For ${esc(AUTH.email)}. ` : ''}Your phone can save the new password for next time.</p><div class="f"><label for="authpass">New password</label><span class="passbox"><input id="authpass" name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters"><button type="button" class="passeye" data-act="passshow" aria-pressed="false" aria-label="Show password">Show</button></span></div>
    <button type="submit" class="btn p big">Save Password</button></form></div>`;
  return `<div class="auth-in">
    <div class="auth-logo"><img src="${LOGO}" alt="Rowland Plumbing"></div>
    ${up ? '<h1>Create your account</h1>' : ''}
    ${inv ? `<p class="cnote"><b>You’re invited to join ${esc(c.company)}${inv.role ? ' as ' + esc(inv.role) : ''}.</b> ${up ? 'Create your account to join the team.' : 'Sign in, or create an account, to join.'}</p>`
      : `<p>${up ? 'Everyone on the team uses their own email and password.' : 'Sign in to see your jobs, invoices and stock.'}</p>`}
    ${AUTH.msg ? `<p class="cnote">${esc(AUTH.msg)}</p>` : ''}${AUTH.err ? `<p class="cerr" role="alert">${esc(AUTH.err)}</p>` : ''}
    <form id="authform" class="auth-form" method="post" action="#" novalidate>
      ${up ? `<div class="f"><label for="authname">Your name</label><input id="authname" autocomplete="name" value="${esc(inv ? inv.name : '')}" placeholder="First and last name"></div>` : ''}
      <div class="f"><label for="authemail">Email</label><input id="authemail" name="email" type="email" inputmode="email" autocapitalize="off" autocomplete="username" value="${esc(AUTH.email)}" placeholder="name@example.com"></div>
      <div class="f"><label for="authpass">Password</label><span class="passbox"><input id="authpass" name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? 'At least 8 characters' : ''}"><button type="button" class="passeye" data-act="passshow" aria-pressed="false" aria-label="Show password">Show</button></span></div>
      <div class="authseg" role="group" aria-label="What would you like to do?"><button type="button" data-act="authmode" data-m="up" aria-pressed="${up}">Create account</button><button type="button" data-act="authmode" data-m="in" aria-pressed="${!up}">Sign in</button></div>
      <button type="submit" class="btn p big">${up ? 'Create account' : 'Sign in'}</button>
    </form>
    ${up ? '' : '<button class="link" data-act="authforgot" style="align-self:center">Forgot your password?</button>'}
    <p class="hint" style="text-align:center">${esc(c.company)}${c.phone ? ' · ' + esc(c.phone) : ''}</p>
  </div>`;
}
function showAuth(on) {
  AUTH.show = on; const el = $('#auth');
  if (!el) return;
  el.hidden = !on; document.body.classList.toggle('authing', on);
  if (on) { el.innerHTML = authHTML(); el.scrollTop = 0; }
}
const paintAuth = () => { if (AUTH.show) { const em = $('#authemail'); if (em) AUTH.email = em.value.trim(); $('#auth').innerHTML = authHTML(); } };

/* ================= team and invites ================= */
const team = () => Array.isArray(S.cfg.team) ? S.cfg.team : [];
/* The app's own address: wherever it is running, so a new domain needs no code change. */
const SITE_URL = /^https:$/.test(location.protocol) && !window.claude ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://app.rowlandplumbing.com/';
const inviteLink = m => `${window.claude || !/^https?:$/.test(location.protocol) ? SITE_URL : location.origin + location.pathname}?invite=${encodeURIComponent(m.code)}&n=${encodeURIComponent(m.name)}&r=${encodeURIComponent(roleOf(m))}`;
const inviteMsg = m => `Hi ${m.name.split(/\s+/)[0]}, ${(S.cfg.owner || '').split(/\s+/)[0] || 'we'} added you to RP Manager for ${S.cfg.company} as ${roleOf(m)}. Open this link to set up your account: ${inviteLink(m)}`;
function teamBox() {
  const list = team();
  const live = list.filter(m => m.status !== 'removed'), gone = list.filter(m => m.status === 'removed');
  return `<div class="box"><h3>Team Members <button type="button" class="btn sm" data-act="timecards">Time Cards</button></h3>
    <p class="hint">Add each crew member with their contact details and hourly rate, then send them an invite. Their account links to their record. Only you see Settings, everyone’s hours and pay.</p>
    <div class="list"><div class="row"><span class="grow"><span class="t">${esc(S.cfg.owner || 'Owner')}</span><span class="s">You · No time card for the owner</span></span><span class="rt"><span class="pill paid">Owner</span></span></div>
    ${live.map(m => `<button type="button" class="row" data-act="person" data-id="${esc(m.id)}"><span class="grow"><span class="t">${esc(m.name)}</span><span class="s">${esc([m.empType ? m.empType.replace(/ \(.*\)$/, '') : '', m.pay ? usd(m.pay) + '/hr' : '', fmtPhone(phoneOf(m)) || phoneOf(m) || emailOf(m)].filter(Boolean).join(' · ') || 'No phone or email')}</span>${missingPapers(m).length ? `<span class="s lowdot">Missing ${esc(missingPapers(m).join(' and '))}</span>` : ''}</span><span class="rt"><span class="pill ${m.status === 'joined' ? 'paid' : 'unpaid'}">${esc(roleOf(m))}</span><span class="s">${openPunch(m.id) ? 'On the clock · ' : ''}${m.status === 'joined' ? fmtHM(cardHrs(m.id).day) + ' today' : 'Invited ' + esc(fmtDay(m.invitedOn))}</span></span></button>`).join('')
      }</div>
    ${gone.length ? `<details class="more" data-k="removedusers"><summary>Removed users (${gone.length})</summary><div class="list">${gone.map(m => `<button type="button" class="row" data-act="person" data-id="${esc(m.id)}"><span class="grow"><span class="t">${esc(m.name)}</span><span class="s">Removed ${esc(fmtDay(m.removedOn || today()))}. Can’t sign in.</span></span><span class="pill void">Removed</span></button>`).join('')}</div></details>` : ''}
    <div class="f"><label for="cpayday">Next payroll day</label><input id="cpayday" type="date" value="${esc(ymd(payPeriod(0).payday))}"><span class="hint">Run payroll every other Wednesday. Money reaches the crew that Friday. Each pay period is the two weeks that end the Tuesday before. The owner and Clerk get a reminder at 7 AM on payroll day.</span></div>
    <div class="acts"><button type="button" class="btn p" data-act="invite">${ICON.plus}New Team Member</button><button type="button" class="btn" data-act="authpreview">Preview login page</button></div></div>`;
}
let INV = null;
const PAPERS = [['w4', 'W-4 on file', 'Employees: how much federal tax to withhold.'], ['i9', 'I-9 on file', 'Employees: proof they can work in the US.'], ['w9', 'W-9 on file', 'Contractors only: their tax ID for the 1099.']];
const missingPapers = m => { if (!m || noCard(m)) return []; const d = m.docs || {}, need = isContractor(m) ? ['w9'] : ['w4', 'i9']; return need.filter(k => !d[k]).map(k => k.toUpperCase().replace(/(\D)(\d)/, '$1-$2')); };
function inviteForm(id) {
  const ex = id && team().find(m => m.id === id);
  INV = ex ? clone(ex) : { id: uid(), code: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), name: '', contact: '', role: 'Crew', status: 'invited', invitedOn: today() };
  const roleSel = ROLES.includes(roleOf(INV)) ? roleOf(INV) : 'Crew';
  openSheet(() => sheetHead(ex ? 'Edit Team Member' : 'New Team Member') + `<form class="sb" id="inviteform">
    <div class="box"><h3>Team Member Details</h3>
    <div class="f"><label for="tmname">Name <b>*</b></label><input id="tmname" data-keep value="${esc(INV.name)}" placeholder="First and last name" autocomplete="off"></div>
    <div class="two"><div class="f"><label for="tmphone">Phone</label><input id="tmphone" data-keep type="tel" inputmode="tel" placeholder="(000) 000-0000" value="${esc(fmtPhone(phoneOf(INV)) || phoneOf(INV))}" autocomplete="off"></div>
      <div class="f"><label for="tmemail">Email</label><input id="tmemail" data-keep type="email" inputmode="email" value="${esc(emailOf(INV))}" autocomplete="off"></div></div>
    <div class="f"><label for="tmaddr">Address</label><input id="tmaddr" data-keep value="${esc(INV.address || '')}" autocomplete="off"></div>
    </div>
    <div class="box"><h3>Access and Pay</h3>
    <div class="two"><div class="f"><label for="tmrole">Access</label><select id="tmrole" data-keep data-change="tmrole">${options(ROLES.map(r => [r, r]), roleSel)}</select></div>
      <div class="f"><label for="tmemp">Employment type</label><select id="tmemp" data-keep>${options([['', 'Choose…'], ...EMP_TYPES.map(r => [r, r])], INV.empType || '')}</select></div></div>
    <span class="hint" id="tmrolehint">${esc(ROLE_HINT[roleSel])}</span>
    <div class="f"><label for="tmpay">Hourly rate, $</label><input id="tmpay" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(INV.pay || '')}"><span class="hint">Used for payroll totals. Only you see this record.</span></div>
    </div>
    <div class="box"><h3>Hiring paperwork</h3>
      <div class="f"><label for="tmhire">Hire date</label><input id="tmhire" data-keep type="date" value="${esc(INV.hired || '')}"></div>
      ${PAPERS.map(([k, n, d]) => `<label class="pon"><input type="checkbox" id="tmdoc-${k}" data-keep${(INV.docs || {})[k] ? ' checked' : ''}> ${esc(n)} <span class="hint">${esc(d)}</span></label>`).join('')}
      <p class="hint">Keep the signed forms in a safe place. Don’t type Social Security numbers into the app.</p></div>
    <div class="box"><h3>Notes</h3><div class="f"><label for="tmnotes" class="vh">Notes</label><textarea id="tmnotes" data-keep rows="3">${esc(INV.notes || '')}</textarea></div></div>
    ${ex && ex.status !== 'removed' ? `<div class="box"><h3>${ex.status === 'joined' ? 'Signed in' : 'Invite to sign in'}</h3>${ex.status === 'joined' ? `<p class="hint">${esc(firstName(ex.name))} has an account, and their hours and rate are linked to this record.</p>` : `<p class="hint">Send this link. When ${esc(firstName(ex.name))} makes an account with it, the account is linked to this record and hourly rate.</p>${inviteSendHTML(ex)}`}</div>` : ''}
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delteam" data-id="${esc(ex.id)}" style="margin-right:auto">Remove User</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">${ex ? 'Save' : 'Save and Invite'}</button></div>
  </form>`, { form: true });
}
function inviteSendHTML(m) {
  const em = emailOf(m), email = !!em, tel = telHref(phoneOf(m)), body = encodeURIComponent(inviteMsg(m));
  return `<p class="hint" style="word-break:break-all">${esc(inviteLink(m))}</p>
    <div class="acts">${tel ? `<a class="btn${email ? '' : ' p'}" href="sms:${esc(tel)}?&body=${body}">Text Invite</a>` : `<a class="btn" href="sms:?&body=${body}">Text Invite</a>`}<a class="btn${email ? ' p' : ''}" href="mailto:${esc(em)}?subject=${encodeURIComponent('Join ' + S.cfg.company + ' on RP Manager')}&body=${body}">Email Invite</a><button type="button" class="btn" data-act="copyinvite" data-id="${esc(m.id)}">Copy link</button></div>`;
}
function saveTeam(list) {
  const before = new Map(team().map(m => [m.id, JSON.stringify(m)]));
  S.cfg.team = list; putCfg();
  if (SB.client) list.filter(m => before.get(m.id) !== JSON.stringify(m)).forEach(syncMember);
}

/* ================= people and time cards =================
   The owner is whoever set the app up. Crew members join through an invite link; this device remembers who is using it.
   Removing someone keeps their time history but locks them out. */
const ME_KEY = 'rp-me', PREV_KEY = 'rp-preview';
const meId = () => { if (SB.me) return SB.me.member_id; try { return localStorage.getItem(ME_KEY) || 'owner'; } catch (e) { return 'owner'; } };
const setMe = id => { try { if (id === 'owner') localStorage.removeItem(ME_KEY); else localStorage.setItem(ME_KEY, id); } catch (e) { /* private mode */ } };
const previewing = () => { try { return sessionStorage.getItem(PREV_KEY) === '1' && meId() !== 'owner'; } catch (e) { return false; } };
const ownerP = () => ({ id: 'owner', name: S.cfg.owner || 'Owner', role: 'Owner', status: 'joined' });
const people = () => [ownerP(), ...team().filter(m => m.status !== 'removed')];
/* Owners run the business and don't keep a time card. Only crew clock in and out. */
const noCard = p => !p || p.id === 'owner' || p.role === 'Owner';
const crewP = () => people().filter(p => !noCard(p));
const personById = id => id === 'owner' ? ownerP() : team().find(m => m.id === id) || (SB.me && id === SB.me.member_id ? { id, name: SB.me.name, role: SB.me.is_owner ? 'Owner' : SB.me.is_admin ? 'Admin' : 'Crew', status: 'joined' } : undefined);
const me = () => personById(meId()) || (SB.me ? { id: SB.me.member_id, name: SB.me.name, role: SB.me.is_owner ? 'Owner' : SB.me.is_admin ? 'Admin' : 'Crew', status: 'joined' } : ownerP());
const removedMe = () => { if (SB.me) return SB.me.status === 'removed'; if (meId() === 'owner' || mode === 'loading' || !team().length) return false; const m = team().find(x => x.id === meId()); return !m || m.status === 'removed'; };
const isOwner = () => { if (SB.me) return !!SB.me.is_owner && SB.me.status === 'active'; if (meId() === 'owner') return true; const m = team().find(x => x.id === meId()); return !!(m && m.status !== 'removed' && m.role === 'Owner'); };
const isAdmin = () => { if (isOwner()) return false; if (SB.me) return !!SB.me.is_admin && SB.me.status === 'active'; const m = team().find(x => x.id === meId()); return !!(m && m.status !== 'removed' && ['Admin', 'Clerk'].includes(roleOf(m))); };
/* Clerk: an Admin in the database (sees invoices and customers) who can't change jobs, services or stock in the app. */
const isClerk = () => { if (isOwner()) return false; const m = team().find(x => x.id === meId()); return !!(m && m.status !== 'removed' && roleOf(m) === 'Clerk'); };
/* Owner or Admin: sees invoices, customers, books and everyone's time cards. Settings and the team stay with the owner. */
const isStaff = () => isOwner() || isAdmin();
const crewNames = () => S.cfg.sample ? (S.cfg.crew || []) : people().map(p => firstName(p.name));
const firstName = n => String(n || '').trim().split(/\s+/)[0] || 'them';
const punches = () => S.punches || [];
/* Older versions kept time cards inside settings. Move them to their own records once. */
function movePunches() {
  if (!Array.isArray(S.cfg.punches) || mode === 'loading' || readOnly) return;
  const old = S.cfg.punches; delete S.cfg.punches;
  setTimeout(() => { old.forEach(x => { if (!punches().some(y => y.id === x.id)) put('punches', x); }); putCfg(); }, 0);
}
const openPunch = who => punches().find(p => p.who === who && !p.out);
const openBreak = p => p && (p.breaks || []).find(b => !b.e);
const msOf = t => new Date(t).getTime();
const DAY_MS = 864e5;
/* Worked time inside [from, to): time on the clock minus breaks. An owner-entered break total replaces the break list. */
function workedMs(p, from, to) {
  const now = Date.now(), s = msOf(p.in), e = p.out ? msOf(p.out) : now, a = Math.max(s, from), z = Math.min(e, to);
  if (z <= a) return 0;
  let brk;
  if (p.breakMin != null && p.breakMin !== '') brk = num(p.breakMin) * 6e4 * ((z - a) / Math.max(1, e - s));
  else brk = (p.breaks || []).reduce((t, b) => t + Math.max(0, Math.min(b.e ? msOf(b.e) : now, z) - Math.max(msOf(b.s), a)), 0);
  return Math.max(0, z - a - brk);
}
const punchHrs = (who, from, to) => punches().filter(p => p.who === who).reduce((a, p) => a + workedMs(p, from, to), 0) / 36e5;
const breakMins = p => p.breakMin != null && p.breakMin !== '' ? num(p.breakMin) : Math.round((p.breaks || []).reduce((t, b) => t + ((b.e ? msOf(b.e) : Date.now()) - msOf(b.s)), 0) / 6e4);
function periodStarts() {
  const n = new Date(), d = new Date(n.getFullYear(), n.getMonth(), n.getDate()), w = new Date(d);
  w.setDate(d.getDate() - (d.getDay() + 6) % 7);   // weeks start Monday
  return { day: d.getTime(), week: w.getTime(), month: new Date(n.getFullYear(), n.getMonth(), 1).getTime() };
}
const cardHrs = who => { const st = periodStarts(), end = Date.now() + 1; return { day: punchHrs(who, st.day, end), week: punchHrs(who, st.week, end), month: punchHrs(who, st.month, end) }; };
const fmtHM = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
const clockTime = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const clockState = who => { const o = openPunch(who), b = openBreak(o); return b ? `On break since ${clockTime(b.s)}` : o ? `On the clock since ${clockTime(o.in)}` : doneToday(who) ? 'Clocked out for today' : 'Off the clock'; };
const doneToday = who => !openPunch(who) && punches().some(p => p.who === who && p.out && msOf(p.in) >= periodStarts().day);

/* ---- payroll: paid every other Wednesday. A pay period is the 14 days that end the day before payday. ---- */
function nextWed(from) { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d.setDate(d.getDate() + (3 - d.getDay() + 7) % 7); return d; }
const fromYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const PAY_START = '2026-12-09';   // first payroll Wednesday, then every other Wednesday
const payAnchor = () => fromYmd(/^\d{4}-\d{2}-\d{2}$/.test(S.cfg.payday || '') ? S.cfg.payday : PAY_START);
function payPeriod(offset = 0) {   // 0 is the period being worked now, -1 the one before
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const pay = payAnchor(), days = Math.round((t - pay) / DAY_MS);
  const k = Math.floor(days / 14) + 1 + offset;   // payday that closes the current period
  const payday = new Date(pay); payday.setDate(pay.getDate() + k * 14);
  const start = new Date(payday); start.setDate(payday.getDate() - 14);
  const end = new Date(payday); end.setDate(payday.getDate() - 1);
  return { start, end, payday, from: start.getTime(), to: payday.getTime() };
}
const payRate = p => num(p.pay) || 0;
/* Federal overtime: time and a half past 40 hours in a workweek. Workweeks run Wednesday to Tuesday, in step with the pay period. */
function payFor(p, per) {
  const mid = new Date(per.start); mid.setDate(mid.getDate() + 7);
  const w1 = punchHrs(p.id, per.from, mid.getTime()), w2 = punchHrs(p.id, mid.getTime(), per.to);
  const reg = Math.min(40, w1) + Math.min(40, w2), ot = Math.max(0, w1 - 40) + Math.max(0, w2 - 40), rate = payRate(p);
  return { hrs: w1 + w2, reg, ot, rate, gross: Math.round((reg * rate + ot * rate * 1.5) * 100) / 100 };
}
const fmtPer = per => `${fmtDay(ymd(per.start))} to ${fmtDay(ymd(per.end))}`;
/* Unpaid invoices a week old (and again each week until paid): remind the owner and office to text the customer. */
const needsNudge = v => !isQuote(v) && v.status === 'unpaid' && invTotals(v).balance > 0.005 && dayOf(v.sentOn || v.date) <= addDays(-7) && (!v.remindedOn || v.remindedOn <= addDays(-7));
function nudgeCard() {
  if (!isStaff()) return '';
  const list = S.invoices.filter(needsNudge).sort((a, b) => dayOf(a.sentOn || a.date).localeCompare(dayOf(b.sentOn || b.date))); if (!list.length) return '';
  return `<section class="sec" data-owner><div class="sh"><h2>Send Payment Reminders</h2><span class="hint">a week or more unpaid</span></div><div class="list">${list.slice(0, 5).map(v => { const j = jobById(v.jobId) || {}, tel = telHref(j.phone), age = daysBetween(v.sentOn || v.date, today());
    return `<div class="row"><button class="grow" data-act="inv" data-id="${esc(v.id)}" style="all:unset;flex:1;cursor:pointer"><span class="t">${esc(j.customer || 'No customer')}</span><span class="s">${esc(numTxt(v.num))} · ${usd(invTotals(v).balance)} · ${plural(age, 'day')} old${v.remindedOn ? ` · last reminded ${esc(fmtDay(v.remindedOn))}` : ''}</span></button>${tel ? `<a class="btn sm p" data-act="remind" data-id="${esc(v.id)}" href="sms:${esc(tel)}?&body=${encodeURIComponent(reminderText(v))}">Send Reminder</a>` : '<button class="btn sm" data-act="inv" data-id="' + esc(v.id) + '">Open</button>'}</div>`; }).join('')}${list.length > 5 ? `<button class="row" data-tab="invoices"><span class="grow s">And ${list.length - 5} more</span></button>` : ''}</div></section>`;
}
/* Payroll day (every other Wednesday): a reminder on Home for the owner and office. Crew is paid that Friday. */
const isPayrollDay = () => ymd(payPeriod(-1).payday) === today();
function payrollDayCard() {
  if (!isStaff() || !isPayrollDay()) return '';
  const per = payPeriod(-1);
  return `<div class="banner q"><span class="grow"><b>Run payroll today.</b> ${esc(fmtPer(per))}. Crew gets paid ${esc(fmtDay(addDays(2)))}.</span><button class="btn sm p" data-act="timecards">Open Payroll</button></div>`;
}
function payrollBox(offset) {
  const per = payPeriod(offset), crew = crewP(), rows = crew.map(p => ({ p, x: payFor(p, per) }));
  const total = rows.reduce((a, r) => a + r.x.gross, 0), noRate = rows.filter(r => !r.x.rate && r.x.hrs > 0);
  return `<div class="box payroll"><h3>${offset ? 'Last Pay Period' : 'This Pay Period'} <span class="hint">run ${esc(fmtDay(ymd(per.payday)))}, paid ${esc(fmtDay(addDays(2, ymd(per.payday))))}</span></h3>
    <p class="hint">${esc(fmtPer(per))}${offset ? '' : ', still adding up'}</p>
    <div class="tc"><div class="tch pr"><span>Name</span><span>Hours</span><span>Overtime</span><span>Pay</span></div>
    ${rows.map(({ p, x }) => `<button class="tcr pr" data-act="person" data-id="${esc(p.id)}"><span class="t">${esc(p.name)}<small>${x.rate ? usd(x.rate) + ' an hour' : 'No pay rate set'}</small></span><span class="num">${fmtHM(x.hrs)}</span><span class="num">${x.ot ? fmtHM(x.ot) : '-'}</span><span class="num"><b>${x.rate ? usd(x.gross) : '-'}</b></span></button>`).join('') || '<p class="hint" style="padding:10px 12px">No crew yet.</p>'}
    <div class="tcr pr tot"><span class="t">Total</span><span class="num">${fmtHM(rows.reduce((a, r) => a + r.x.hrs, 0))}</span><span class="num">${fmtHM(rows.reduce((a, r) => a + r.x.ot, 0))}</span><span class="num"><b>${usd(total)}</b></span></div></div>
    <p class="hint">Gross pay before taxes. Over 40 hours in a Wednesday-to-Tuesday week is paid at time and a half.${noRate.length ? ` Add a pay rate for ${esc(noRate.map(r => firstName(r.p.name)).join(', '))} under Edit or Remove.` : ''}</p></div>`;
}

function doClock(who, what) {
  const p = personById(who); if (!p) return;
  if (noCard(p)) return toast('Owners don’t keep a time card. Only crew clock in and out.');
  const owner = isOwner();
  if (!owner && who !== meId()) return toast('You can only clock yourself in and out.');
  const o = openPunch(who), now = new Date().toISOString(), b = openBreak(o), fn = firstName(p.name);
  if (what === 'break') {
    if (!o) return;
    if (b) { b.e = now; toast(`${fn} is back from break.`); }
    else { o.breaks = [...(o.breaks || []), { s: now }]; toast(`${fn} started a break at ${clockTime(now)}.`); }
  } else if (o) {
    if (b) b.e = now;
    o.out = now; toast(`${fn} clocked out. ${fmtHM(cardHrs(who).day)} today.`);
  } else {
    if (!owner && doneToday(who)) return toast('You already clocked out for today. You can clock in again tomorrow.');
    put('punches', { id: uid(), who, in: now, breaks: [] });
    toast(`${fn} clocked in at ${clockTime(now)}.`);
    render(); repaintTop(); return;
  }
  put('punches', o); render(); repaintTop();
}
/* The buttons someone sees: clock in, then break or clock out. Crew who clocked out are done until tomorrow. */
function clockBtns(who, big) {
  const o = openPunch(who), b = openBreak(o), sz = big ? 'big' : 'sm', id = esc(who);
  if (b) return `<button class="btn ${sz} p" data-act="punch" data-who="${id}" data-w="break">End Break</button>${big ? `<button class="btn ${sz}" data-act="punch" data-who="${id}">Clock Out</button>` : ''}`;
  if (o) return `${big ? `<button class="btn ${sz}" data-act="punch" data-who="${id}" data-w="break">Start Break</button>` : ''}<button class="btn ${sz} d" data-act="punch" data-who="${id}">Clock Out</button>`;
  if (doneToday(who) && !isOwner()) return `<button class="btn ${sz}" disabled>Done for Today</button>`;
  return `<button class="btn ${sz} ok" data-act="punch" data-who="${id}">Clock In</button>`;
}
function clockCard() {
  if (mode === 'loading') return '';
  let mine = '';
  if (!isOwner()) {
    const m = me(), o = openPunch(m.id), b = openBreak(o), h = cardHrs(m.id);
    mine = `<section class="card clockc"><div class="ch"><h2>Time Card${isAdmin() ? ' <small class="hint">optional</small>' : ''}</h2><span class="pill ${b ? 'unpaid' : o ? 'paid' : ''}">${b ? 'On break' : o ? 'On the clock' : doneToday(m.id) ? 'Done for today' : 'Off the clock'}</span></div>
      <p class="hint">${esc(m.name)} · ${esc(clockState(m.id))}</p>
      <div class="sum"><div><b>${fmtHM(h.day)}</b><span>Today</span></div><div><b>${fmtHM(h.week)}</b><span>This week</span></div><div><b>${fmtHM(h.month)}</b><span>This month</span></div></div>
      <div class="clockbtns">${clockBtns(m.id, true)}</div>
      <p class="hint">Breaks don’t count toward your hours. If a time is wrong, ask ${esc(firstName(S.cfg.owner || 'the owner'))} to fix it. <button class="link" data-act="person" data-id="${esc(m.id)}">See My Time Card</button>${SB.client ? ' · <button class="link" data-act="signout">Sign Out</button>' : ''}</p></section>`;
    if (!isAdmin()) return mine;
  }
  const crew = crewP().filter(p => p.id !== meId());
  if (!crew.length) return mine;
  return `${mine}<section class="sec"><div class="sh"><h2>Team Time Cards</h2><button class="link" data-act="timecards">View All</button></div>
    <div class="list">${crew.map(p => { const o = openPunch(p.id), b = openBreak(o); return `<div class="row"><button class="grow plain" data-act="person" data-id="${esc(p.id)}"><span class="t">${esc(p.name)}${b ? ' <span class="pill unpaid">Break</span>' : o ? ' <span class="pill paid">On</span>' : ''}</span><span class="s">${esc(clockState(p.id))} · ${fmtHM(cardHrs(p.id).day)} today</span></button>
      ${isOwner() ? `<span class="rowbtns">${clockBtns(p.id, false)}</span>` : ''}</div>`; }).join('')}</div></section>`;
}
const TC = { per: 'week' };
const TC_PERIODS = { day: 'Today', week: 'This week', lastweek: 'Last week', month: 'This month', lastmonth: 'Last month', pay: 'This pay period', lastpay: 'Last pay period' };
function tcRange(k) {
  const st = periodStarts(), d = new Date(st.day), now = Date.now() + 1;
  if (k === 'day') return [st.day, now];
  if (k === 'week') return [st.week, now];
  if (k === 'lastweek') return [st.week - 7 * DAY_MS, st.week];
  if (k === 'month') return [st.month, now];
  if (k === 'lastmonth') return [new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), st.month];
  const per = payPeriod(k === 'pay' ? 0 : -1); return [per.from, per.to];
}
/* Today's shifts for one person, as "7:02 AM to 3:30 PM, 30 min break". */
const todayShifts = who => punches().filter(x => x.who === who && msOf(x.in) >= periodStarts().day).sort((a, b) => msOf(a.in) - msOf(b.in))
  .map(x => { const bm = breakMins(x), b = openBreak(x); return `${clockTime(x.in)} to ${x.out ? clockTime(x.out) : b ? 'now (on break)' : 'now'}${bm ? `, ${bm} min break` : ''}`; });
const tcStatus = who => { const o = openPunch(who), b = openBreak(o); return b ? ['unpaid', 'On break'] : o ? ['paid', 'Working'] : doneToday(who) ? ['', 'Clocked out'] : ['void', 'Not in today']; };
function timeEntryRows(k) {
  const [a, b] = tcRange(k), ids = new Set(crewP().map(p => p.id).concat(team().map(m => m.id)));
  return punches().filter(x => ids.has(x.who) && msOf(x.in) < b && (x.out ? msOf(x.out) : Date.now()) > a).sort((x, y) => msOf(x.in) - msOf(y.in))
    .map(x => { const p = personById(x.who) || { name: 'Unknown' }, bm = breakMins(x), hrs = workedMs(x, 0, Infinity) / 36e5;
      return [p.name, usDate(ymd(new Date(x.in))), clockTime(x.in), x.out ? clockTime(x.out) : '', bm, r2(hrs), x.out ? 'Done' : openBreak(x) ? 'On break' : 'Working', x.edited ? 'Yes' : '']; });
}
function timeCards() {
  openSheet(() => {
    const crew = crewP();
    return sheetHead('Time Cards and Payroll') + `<div class="sb endbar">
    <div class="box"><h3>Right now</h3><div class="list">${crew.map(p => { const [cl, st] = tcStatus(p.id), sh = todayShifts(p.id); return `<button class="row" data-act="person" data-id="${esc(p.id)}"><span class="grow"><span class="t">${esc(p.name)} <span class="pill ${cl}">${st}</span></span>${sh.map(t => `<span class="s">${esc(t)}</span>`).join('') || '<span class="s">No time today</span>'}</span><span class="rt num"><b>${fmtHM(cardHrs(p.id).day)}</b><span class="s">today</span></span></button>`; }).join('') || '<p class="hint">No crew members yet.</p>'}</div></div>
    <div class="box"><h3>Hours</h3><p class="hint">Breaks are taken out. Weeks start Monday.</p>
    <div class="tc"><div class="tch"><span>Name</span><span>Today</span><span>Week</span><span>Month</span></div>
    ${crew.map(p => { const h = cardHrs(p.id), on = !!openPunch(p.id); return `<button class="tcr" data-act="person" data-id="${esc(p.id)}"><span class="t">${esc(p.name)}${on ? '<i class="ondot" title="On the clock"></i>' : ''}<small>${esc(roleOf(p))}</small></span><span class="num">${fmtHM(h.day)}</span><span class="num">${fmtHM(h.week)}</span><span class="num">${fmtHM(h.month)}</span></button>`; }).join('')}</div></div>
    ${payrollBox(0)}
    ${payrollBox(-1)}
    <div class="box"><h3>Downloads</h3>
      ${canDL() ? `<p class="hint"><b>Payroll</b>: one line per person with regular hours, overtime, rate and gross pay for the pay period.</p>
      <div class="acts"><button class="btn p" data-act="paycsv" data-k="-1">Last Pay Period (CSV)</button><button class="btn" data-act="paycsv" data-k="0">This Pay Period (CSV)</button></div>
      <p class="hint" style="margin-top:12px"><b>Time entries</b>: every shift with clock in, clock out, breaks and hours.</p>
      <div class="f"><label for="tcper">Dates</label><select id="tcper" data-change="tcper">${options(Object.entries(TC_PERIODS), TC.per)}</select></div>
      <div class="acts"><button class="btn" data-act="tccsv">Time Entries (CSV)</button></div>
      <p class="hint">${plural(timeEntryRows(TC.per).length, 'shift')} in these dates. CSV files open in Excel, Numbers or Google Sheets.</p>` : `<p class="hint">${NO_PDF}</p>`}</div>
    <div class="acts"><button class="btn" data-act="invite">${ICON.plus}New Team Member</button></div></div>`;
  }, { live: true });
}
function personSheet(id) {
  openSheet(() => {
    const p = personById(id); if (!p) return gone('Person');
    const h = cardHrs(id), st = periodStarts(), owner = isOwner(), per = payPeriod(0), pp = payFor(p, per);
    const mine = punches().filter(x => x.who === id && msOf(x.in) >= Math.min(st.month, per.from) - 31 * DAY_MS).sort((a, b) => msOf(b.in) - msOf(a.in));
    const days = new Map(); mine.forEach(x => { const k = dayOf(x.in); if (!days.has(k)) days.set(k, []); days.get(k).push(x); });
    const dur = x => workedMs(x, 0, Infinity) / 36e5;
    return sheetHead('<span data-no-tc>' + esc(p.name) + '</span>') + `<div class="sb endbar">
      <div class="ch"><span class="pill ${p.status === 'removed' ? 'void' : 'cu'}">${esc(p.status === 'removed' ? 'Removed' : roleOf(p))}</span><span class="hint">${esc(noCard(p) ? 'Owners don’t keep a time card' : clockState(id))}</span></div>
      ${noCard(p) ? '' : `<div class="sum"><div><b>${fmtHM(h.day)}</b><span>Today</span></div><div><b>${fmtHM(h.week)}</b><span>This week</span></div><div><b>${fmtHM(pp.hrs)}</b><span>Pay period</span></div></div>
      ${isStaff() && pp.rate ? `<p class="hint">This pay period: ${fmtHM(pp.reg)} regular${pp.ot ? ` and ${fmtHM(pp.ot)} overtime` : ''} at ${usd(pp.rate)} an hour is <b>${usd(pp.gross)}</b>, paid ${esc(fmtDay(ymd(per.payday)))}.</p>` : ''}
      ${p.status === 'removed' || !(owner || id === meId()) ? '' : `<div class="clockbtns">${clockBtns(id, true)}</div>`}`}
      ${isStaff() && id !== 'owner' ? (m => m ? `<div class="box jdcard"><h3>Team Member Details ${owner ? `<button class="link" data-act="teammate" data-id="${esc(id)}">Edit</button>` : ''}</h3><dl class="rec">${[
        ['Phone', (ph => ph ? `<a href="tel:${esc(telHref(ph))}">${esc(fmtPhone(ph) || ph)}</a>` : '')(phoneOf(m) || profileOf(id).phone)], ['Email', emailOf(m) ? `<a href="mailto:${esc(emailOf(m))}">${esc(emailOf(m))}</a>` : ''], ['Address', esc(m.address || profileOf(id).address || '')],
        ['Access', esc(roleOf(m))], ['Employment', esc(m.empType || '')], ['Hourly rate', m.pay ? usd(m.pay) : ''], ['Hired', m.hired ? esc(fmtDay(m.hired)) : ''], ['Paperwork', (x => x.length ? `<span class="lowdot">Missing ${esc(x.join(' and '))}</span>` : (m.docs ? 'All on file' : ''))(missingPapers(m))], ['Account', m.status === 'joined' ? 'Signed up' : m.status === 'removed' ? 'Removed' : 'Invited, not signed up yet'], ['Notes', esc(m.notes || '')]
      ].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl></div>` : '')(team().find(x => x.id === id)) : ''}
      ${noCard(p) ? '' : `<div class="box"><h3>Time Entries ${owner ? `<button class="btn sm" data-act="punchedit" data-who="${esc(id)}">${ICON.plus}Add Time</button>` : ''}</h3>
        ${[...days.entries()].map(([d, list]) => `<div class="tday"><div class="tdh"><b>${esc(fmtDay(d))}</b><span class="num">${fmtHM(list.reduce((a, x) => a + dur(x), 0))}</span></div>
          ${list.map(x => { const bm = breakMins(x); return `<div class="tent"><span>${esc(clockTime(x.in))} to ${x.out ? esc(clockTime(x.out)) : '<b>now</b>'}${bm ? `<small> · ${bm} min break</small>` : ''}${x.edited ? '<small class="edited"> · edited</small>' : ''}</span><span class="num">${fmtHM(dur(x))}</span>${owner ? `<button class="link" data-act="punchedit" data-who="${esc(id)}" data-id="${esc(x.id)}">Edit</button>` : ''}</div>`; }).join('')}</div>`).join('') || '<p class="hint">No time yet.</p>'}
        ${owner ? '' : `<p class="hint">Only ${esc(firstName(S.cfg.owner || 'the owner'))} can change times.</p>`}
      </div>`}
      ${owner && id !== 'owner' ? `<div class="acts">${p.status === 'removed' ? `<button class="btn p" data-act="restoreuser" data-id="${esc(id)}">Restore Access</button>` : `<button class="btn" data-act="previewas" data-id="${esc(id)}">See the App as ${esc(firstName(p.name))}</button>`}</div>` : ''}
    </div>`;
  }, { live: true });
}
/* Owner only: fix a time entry or add one that was missed. */
const localDT = t => { const d = new Date(t); return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function punchForm(who, pid) {
  if (!isOwner()) return;
  const ex = pid && punches().find(x => x.id === pid), p = personById(who) || {};
  const start = new Date(); start.setHours(7, 0, 0, 0); const end = new Date(); end.setHours(15, 30, 0, 0);
  openSheet(() => sheetHead(ex ? 'Edit Time' : 'Add Time') + `<form class="sb" id="punchform" data-who="${esc(who)}" data-id="${esc(pid || '')}">
    <div class="box"><h3>Time Entry</h3>
    <p class="hint">${p.name ? esc(p.name) + '. ' : ''}Changes are marked as edited on the time card.</p>
    <div class="f"><label for="pin">Clocked in</label><input id="pin" type="datetime-local" required value="${esc(localDT(ex ? ex.in : start))}"></div>
    <div class="f"><label for="pout">Clocked out</label><input id="pout" type="datetime-local" value="${esc(ex ? (ex.out ? localDT(ex.out) : '') : localDT(end))}"><span class="hint">Leave blank if they’re still on the clock.</span></div>
    <div class="f"><label for="pbrk">Break, minutes</label><input id="pbrk" type="number" inputmode="numeric" min="0" step="any" value="${esc(ex ? breakMins(ex) : 30)}"></div>
    </div>
    <div class="acts end">${ex ? `<button type="button" class="btn d" data-act="delpunch" data-id="${esc(ex.id)}" style="margin-right:auto">Delete Time Entry</button>` : ''}<button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
const vRemoved = () => `<div class="empty lockmsg"><h2>Your access was removed</h2><p>Talk to ${esc(S.cfg.owner || 'the owner')} at ${esc(S.cfg.phone || '')} if this is a mistake.</p>${SB.client ? '<button class="btn" data-act="signout">Sign Out</button>' : ''}</div>`;
const previewBar = () => previewing() ? `<div class="banner q"><span class="grow">You’re seeing the app as <b>${esc(me().name)}</b>. Settings and other owner tools are hidden.</span><button class="btn sm p" data-act="previewend">Back to Owner</button></div>` : '';

/* ================= settings ================= */
/* ================= settings: a menu of sections, each role sees its own =================
   Everyone: Account, Appearance, Notifications, About.  Owner adds Business, Invoices and Estimates, Ways to Pay, Team, Data. */
const THEMES = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
const themePref = () => { try { return localStorage.getItem('rp-theme') || 'auto'; } catch (e) { return 'auto'; } };
const applyTheme = () => { const t = themePref(); if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; };
const viewPref = () => { try { return localStorage.getItem('rp-view') || ''; } catch (e) { return ''; } };
const profiles = () => Array.isArray(S.profiles) ? S.profiles : [];
const profileOf = id => profiles().find(x => x.id === id) || {};
/* About the App page: this version, what changed lately, and Update App. Add new changes to the top of CHANGES. */
const CHANGES = [
  ['2026-12-15', ['Pages you only look at, like reports, lists and Settings, now end with a Close bar where Save and Close sits on forms', 'Settings is grouped under headings: Your Settings, Business, Data, and Help and About. App Version moved into About the App', 'Home: Crew Time Cards is now Team Time Cards. Price Book and Categories have one close button, the X at the top right', 'Invoices: the All chip no longer shows a count, the same as Jobs', 'Clerk access is tighter: a Clerk can’t change services, stock or equipment, and is told why', 'Pull down to update now shows the RP logo and “Updating…” at the top instead of the spinning circle. Update App in Settings shows the same', 'Every form is now laid out in titled cards, like the job page: customers, services, stock items, tasks, equipment, team members, stores, expenses, estimates and invoices', 'Every Delete button says what it deletes, and every form ends with the same Save and Close bar at the bottom', 'Tasks and team members open on a Details card with Edit at the top right, the same as jobs, customers and invoices', 'Team: the form is called Team Member, and the button is New Team Member', 'Price Book: only the owner can change prices. Admin and Clerk can look. Before, a price an Admin changed looked saved but was not', 'Notifications and One-Tap PDF end with Save and Close like the other settings pages']],
  ['2026-12-13', ['Invoices always opens on Unpaid', 'Settings: About and Help is now called About the App, so the Help Center is the one place for help', 'Work, Jobs: Today, Requests and In Progress show how many jobs are in each']],
  ['2026-12-12', ['The app is now called RP Manager', 'Job dates start at 8 AM and end dates at 5 PM when you pick them, instead of whatever time it is', 'Help Center is open to everyone: Admin, Clerk and Crew see only the guides and steps for what their access can use', 'Help Center: Troubleshooting sits second with a Something not working? link at the top, and guides link to each other instead of repeating', 'People who ask for a free quote on the website are saved to Customers by themselves', 'On a job, a saved service on Job Details is a blue link that opens it', 'Estimates and invoices open on a Details card and a Customer card, with one Share with Customer button like the job page', 'Help Center: new Troubleshooting section with quick fixes and what to do when something won’t save, looks old, freezes, won’t send or goes missing', 'No more Pick one to start note on New Estimate or Invoice and the calendar Add New', 'New Estimate or Invoice: both descriptions are two lines', 'Customer records in clear cards: Customer Profile, Open Jobs and Owed, and Past Jobs and Payments', '+ Estimate and + Invoice on a job are normal button height again', 'A job opens on a Job Details card: service and status, job address, job date, and Add Another Service (moved from Tasks). Edit is at the top right of the card. Below it, the Customer card with Call, Text, On My Way and Directions, and a Share with Customer button that opens its own page: Customer Portal, Estimate, Invoice, Completion Report and Progress Report. The Photos card is just for adding photos', 'Job photos: one Photos button, no more Before and After. Photos on the left, Completion Report on the right', 'On My Way or Directions on a job set for another day asks if you want to move it to today', 'Estimate and Invoice buttons on a job show the plus to the left of the word', 'New and Edit Job: Job Address and Job Date sit together on a Job Details card, like the Customer card', 'Work tab: the search bar sits right under the Jobs and Invoices toggle, then the filters', 'Pull down to update shows just the spinning circle, without the Updating message, and the circle sits right at the top of the screen', 'Work tab, Jobs: a Today chip next to All shows every job on today’s date, whatever its status, earliest first. Cancelled jobs are left out', 'Calendar: the green payments group says Payments', 'Work tab, Jobs: the filter chips are All, Requests, Scheduled and In Progress. Completed and cancelled jobs are under All', 'Search: the search box is pinned to the top of the screen and stays there, with results underneath', 'Add New and New Estimate or Invoice: every choice is a card of the same size, with a two-line description. On the Calendar’s Add New, the cards are white and the titles use the calendar’s colors: Task gold, Job navy, Invoice red', 'Directory: every page reads the same way. The Customers, Services, Inventory toggle is on top, then search, then that page’s own buttons, like Maintenance Program and Import Contacts on Customers, or Price Book and Categories on Inventory', 'Work tab, Jobs: the filter chips show just the name, like All or Scheduled, without a count', 'Header: the saving dot, Search, Cart and Settings are spaced evenly', 'Maintenance Plan is now called Maintenance Program. A month before a member’s visit month, the visit goes on the job list by itself as a New Request with the maintenance checklist, and a task reminds you to pick the date. The task checks itself off once the visit has a date', 'Jobs: the Estimate and Invoice box is simpler. Estimate on the left, Invoice on the right, each with a small status on top (Not sent, Sent, Approved, Converted, Unpaid, Paid) and its next step underneath. The Estimate, Work, Invoice, Paid bar is gone', 'On My Way: the app no longer opens a map when you come back from sending the text. Directions on iPhone opens the Maps app itself instead of a web map inside the app, so the app never asks for your location', 'Jobs, estimates and invoices are kept for good. The 18-month archive and its reminder are off, and Settings, Data Usage says so. Photos and sent PDFs still clear on the same schedule', 'Work tab: Jobs opens on Requests when there are any, otherwise Scheduled, otherwise All. Invoices opens on Unpaid when there are any, otherwise All', 'Jobs: whatever you do inside a job, you come back to the job afterward. The × on On My Way, Share, the Customer Portal, reports and the other pages opened from a job goes back to the job. Only the job’s own × or Save and Close leaves it', 'On My Way: one menu for the arrival time, 5 minutes to an hour in 5-minute steps. The app no longer asks for your location or uses a map service. On a job and on Home, Directions now opens Maps right away without texting the customer; On My Way is the one that texts', 'Job status: picking Scheduled on a job with no date asks for the date in a small box, filled in with today. In the job form, picking Scheduled fills in today, and adding a date to a request sets it to Scheduled', 'Shopping cart: it now opens as a full page that stays the same height on Cart, Bought and In Store, with a back arrow at the top left', 'Deleting: small rows like tasks, materials, payments and category types have no × on a phone anymore. Start on the right side of the row and slide it all the way left in one go to delete it; a message offers Undo. Bigger deletes like a job or an invoice ask first in a small box, with Cancel on the left and Delete on the right', 'Work tab: In Progress now shows only when a job is in progress, the same as the other statuses', 'Texting an invoice or estimate now sends a short note with a link where the customer sees it and the ways to pay, instead of listing every way to pay in the text. If the job has no Customer Portal page yet, tapping Text makes one. Payment reminders carry the same link', 'Price Book and Inventory: every category, type and item name now has each word capitalized, like Pipe & Tubing and PVC Pressure, and uses the common trade name instead of a brand or model, like Hammer Drill or Push-to-Connect Coupling. Items that were listed twice are merged, and PVC pipe, copper pipe, water heater and fitting prices were updated from current store prices. Your stock, services, jobs and saved prices moved over to the new names by themselves']],
  ['2026-12-11', ['A new estimate or invoice on a job starts with the job’s price filled in: its service price, or the One-Time price', 'Search is solid all the way down, so the screen behind no longer shows through around the keyboard', 'Maintenance Plan: enroll a customer for a visit once or twice a year. A task reminds the office when a visit is due, Schedule Visit starts the job, and the member rate goes on the invoice by itself', 'Referral thank-you: set Referred By on a customer. When the new customer pays an invoice, the one who sent them gets a discount on a maintenance visit, with a ready thank-you text', 'Search is its own page, like Safari. The box sits right above the keyboard so you see what you type, results fill the page as you type, the Search key puts the keyboard away, and the X beside the box closes it. Tapping a result leaves Search and opens it', 'New Job: the Service box works like the Customer box. Existing searches your services, New Service adds one right there, and One-Time is a quick task for this job only, like cleaning a showerhead filter, that is not saved as a service. Its price goes on the invoice', 'Price Book and Categories look the same: search at the top, then New Item or New Category, and a back arrow to Inventory. The Price Book no longer has its own Categories tab', 'Help Center brought up to date: a Search guide, On My Way, pictures for Monthly Books, and every picture retaken to match the app', 'New Search button at the top of every screen: type a name, phone, address, invoice number or part and open any customer, job, invoice, service or stock item from one list', 'Much faster with years of records. Long lists show 60 rows at a time and add more as you scroll, and saving no longer slows down as records build up', 'Dropdowns open on the first tap everywhere, and nothing stays stuck after closing one without choosing', 'Service names always read as titles, like Water Heater Replacement', 'Add a Service on a job now lists the service names', 'On My Way: the arrival time comes from two map services with a fallback, a time you picked is never replaced, and it explains how to turn on location. Customers only ever get the time, never your location', 'The app opens in about 3 seconds on a weak signal by using its saved copy, then updates itself', 'Extra protection so text typed into a record can never run as code', 'Estimates say estimate everywhere, and number hints read the same on every screen', 'Only the office can delete a job. Crew no longer see Delete Job, since it also removes the job’s invoices', 'Invoices with some money in show as Partly paid, and lists show what is left to pay', 'New invoices are due in 15 days, so Net 15 is picked for you', 'The To Buy count on Home matches the cart', 'Books: print the Monthly Report as a PDF, and Send to Accountant makes one Excel file for a quarter, half year or year. Reminders to import each month’s statement and to send the books two weeks before each estimated tax date', 'Monthly books: in Taxes and Books, Import Bank Statement reads the month’s bank file, sorts each charge into a category, and matches each deposit to its invoice payment. The new Monthly Report shows money in (labor and materials apart), money out by category, and profit', 'Fixed: opening one service after another could show the last service’s price in the materials math, and a price under the materials cost showed a minus sign', 'Team phone numbers are formatted, task titles keep your own capitals, and the Zelle email on the customer page wraps cleanly', 'Checked boxes, the Approved button, finished steps and Used materials now use the app blue instead of green. Green stays for Paid and Completed', 'Help Center in Settings (owner only): step-by-step guides with pictures for every part of the app, plus a Reports and Exports guide for each download', 'Invoice payment terms (On Receipt, Net 15, Net 30) now show which one is picked and follow the invoice date', 'One Share with the Customer box on jobs, invoices and estimates: Customer Portal and Invoice side by side', 'The invoice record reads top to bottom: status, summary, sharing, payments, materials', 'Fixed: on iPhone the bottom tab bar could float partway up the screen after typing or coming back to the app. It now stays on the bottom edge, and so do open records', 'The app icon shows a number, like unread texts: your open tasks plus new website requests. On iPhone it needs the Home Screen app with phone notifications on']],
  ['2026-12-10', ['Customer Portal (optional): one private, view-only link per job. It shows the job status, estimate, invoice, ways to pay and reports, and updates by itself', 'Share Customer Portal on a job sends the link once, by Email, Text or More. Invoice, estimate and report messages include it too', 'Reports can be saved straight to the Customer Portal without sending them', 'Customers can tap I Sent My Payment; the owner gets a task to confirm it', 'Links close 24 hours after the job is completed and paid. Owner and Admin can turn off or replace a link, and Settings has an off switch for the whole Customer Portal', 'New job status, In Progress. The first time a job is set to it, the Customer Portal shows the arrival time', 'Two finish buttons on a job: Complete, or Complete and Invoice', 'Work inside a job stays in the job: saving an estimate, invoice or job edit returns to the job, not another tab', 'PDF names are simpler: Estimate_EST-100234, Invoice_INV-100356, Paid_Receipt_INV-100356, Progress_Report and Completion_Report with the customer name', 'Backup files are named with the date first, like 2026-12-10_RPM Data Export.json, so one folder sorts by date']],
  ['2026-12-09', ['Home: Remind Tomorrow’s Customers, a one-tap text confirming each appointment', 'A month after a job is completed, a Check In task appears with a ready-made text to the customer', 'Progress Report for jobs that are not finished: percent complete, done and remaining tasks, optional photos, shared like any report', 'On My Way: estimates the drive time from the phone location, texts the customer an arrival time, then opens directions', 'Completion report: navy table header, thank-you band and photo page header; photos in a navy frame, labeled Photo 1, Photo 2', 'Storage alert: at 85% of the free plan, the owner and Admin get a task on Home and a phone alert', 'Completion report: photos labeled Photo 1, Photo 2; the review tile never lands on a page by itself', 'Paid receipt: the PAID stamp no longer covers the last line', 'Job photos are saved at about half the size (receipts stay full size so they stay readable)', 'Job photos now delete after midnight on the day the completion report is sent', 'Delete Invoice for unpaid or voided invoices (paid ones are voided instead); deleted numbers are never reused', 'Save and Close pinned on Appearance and Edit Category; Material Request buttons stay at the bottom', 'Voided invoices no longer show a Share button', 'New customers with no invoices show New Customer, not All Paid', 'Edit Job: pick or change the service to load its tasks and materials (turns a website request into a real job)', 'Delete Customer works for website requests too and removes their unbilled jobs; customers with invoices are kept', 'Every search box has an X button to clear it', 'Categories: item counts under type names removed']],
  ['2026-12-08', ['New completion report: invoice-style header, checked-off tasks, materials only when itemized on the invoice, After photos 3 to a page', 'Completion report asks before checking off unfinished tasks', 'Job photos delete themselves 3 days after the report is sent (14 days after completion if never sent)', 'Shopping Cart: Send to a Store makes a Material Request PDF to email or text a supply house; stores can save an order email and account number', 'Google review request on completion reports and paid receipts (add the link in Settings, Business Info)', 'Red Offline warning when the phone loses service; changes wait and save when it is back', 'Settings, Data Usage: storage estimate for the last 1, 3, 6 and 12 months', 'Old cart history (90 days) and finished tasks (6 months) clear automatically', 'Android setup notes for Home Screen and notifications', 'Cleaner Price Book: items grouped in cards, price shown as from $X per unit, smarter search', 'Invoices and estimates show the service, job address, scheduled date and completed date', 'One-Tap PDF: Email and Text attach the PDF on iPhone, for invoices, estimates, receipts and completion reports', 'Completion reports have a Share page too', 'Share page: Email, Text and More (plus Download on computers)', 'Sent PDF copies are deleted from online storage after a day', 'Monthly backup reminder for the Admin, and a Backup page in Settings', 'Income: Year to Date with a projection; weeks and months labeled by date', 'Invoices: QuickBooks Export replaces Taxes and Books and Reports; tax tools removed', 'Time Cards: payroll first, with Payroll and Time Entries downloads', 'Customer numbers (C-1001) on each customer and in the exports', 'Text opens Messages to the customer with the amount due and ways to pay', 'Email opens Mail with To and Subject filled in; One-Tap Invoice Email attaches the PDF', 'App Version page with Update App, and pull down to refresh', 'Desktop side panel with every section, including Shopping Cart and Settings', 'Number boxes take any value, like 0.917', 'Computers start in Detailed view, phones in Simple', 'Free quote requests from the website come straight into Jobs', 'Crew see only Inventory; jobs still show service, customer, address and invoice number', 'Shopping cart search and Add Item', 'Payroll day and week-old invoice reminders', 'Detailed Home: this month, the week ahead and top customers', 'Urgent tag on jobs; Scheduled needs a job date', 'Job statuses: New Request, Scheduled, Completed, Cancelled']],
  ['2026-12-07', ['Website service request form and New Request alerts', 'New Job customer search; Income report by week or month', 'Clerk role and Take Card Payment in Square', 'Desktop and laptop layout with a left sidebar', '37 standard services with tasks and priced materials', 'Fill a new customer from iPhone Contacts']]
];
const appVerId = () => { const sc = $('script[src^="app.js"]'), v = sc ? sc.getAttribute('src') || '' : ''; return (v.split('v=')[1] || '').slice(0, 12); };
const verLabel = id => { if (!/^\d{12}$/.test(id)) return 'Local copy'; const d = new Date(+id.slice(0, 4), +id.slice(4, 6) - 1, +id.slice(6, 8), +id.slice(8, 10), +id.slice(10, 12)); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const VER = { latest: '', checking: false };
async function checkVer() {
  if (VER.checking) return; VER.checking = true; refreshSheet();
  try { const t = await (await fetch('index.html?check=' + Date.now(), { cache: 'no-store' })).text(); VER.latest = (/app\.js\?v=(\d{12})/.exec(t) || [])[1] || ''; } catch (e) { VER.latest = ''; }
  VER.checking = false; refreshSheet();
}
/* Update App: check for a new version, clear the saved copy and reload. Also runs on pull down from the top of a page.
   Both ways show the same pill at the top of the screen: the app logo and "Updating…". */
const appVer = () => { const sc = $('script[src^="app.js"]'), v = sc ? sc.getAttribute('src') || '' : ''; return 'version ' + ((v.split('v=')[1] || '').slice(0, 12) || 'local'); };
const updPill = (() => {
  let el = null;
  return (d, label, busy) => {
    if (!(d > 0)) { if (el) { el.remove(); el = null; } return; }
    if (!el) {
      el = document.createElement('div'); el.className = 'ptr'; el.setAttribute('role', 'status');
      el.innerHTML = '<i><img alt=""></i><span></span>'; el.querySelector('img').src = window.RP_MARK || 'icons/icon-180.png';
      document.body.appendChild(el); void el.offsetWidth;   // so it fades in
    }
    el.style.setProperty('--d', Math.min(d * 2, 90) + 'px');   /* fully in view by half a pull, so the words can be read */ el.style.setProperty('--grow', String(0.6 + 0.4 * Math.min(1, d / 80)));
    el.classList.add('on'); el.classList.toggle('busy', !!busy); el.lastChild.textContent = label;
  };
})();
async function updateApp() {
  updPill(90, 'Updating…', true);
  const seen = new Promise(ok => setTimeout(ok, 600));   // long enough to read
  try {
    if ('serviceWorker' in navigator) { const r = await navigator.serviceWorker.getRegistration(); if (r) await Promise.race([r.update(), new Promise(ok => setTimeout(ok, 4000))]); }
    if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); }
  } catch (e) { /* reload anyway */ }
  await seen;
  location.reload();
}
(function pullToRefresh() {
  /* Only in the Home Screen app; Safari already has its own pull to refresh. */
  const standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!standalone || !('ontouchstart' in window)) return;
  let y0 = null, pull = 0, busy = false;
  document.addEventListener('touchstart', e => {
    y0 = (!busy && e.touches.length === 1 && window.scrollY <= 0 && !document.body.classList.contains('locked') && !e.target.closest('input,textarea,select,#scrim')) ? e.touches[0].clientY : null; pull = 0;
  }, { passive: true });
  /* The pill slides down from above and stops right under the status bar. */
  document.addEventListener('touchmove', e => {
    if (y0 === null) return;
    pull = (e.touches[0].clientY - y0) * 0.5;
    if (pull > 5 && window.scrollY <= 0) updPill(pull, pull > 80 ? 'Release to update' : 'Pull to update'); else updPill(0);
  }, { passive: true });
  const end = go => { if (y0 === null) return; y0 = null; if (go && pull > 80) { busy = true; updateApp(); } else updPill(0); };
  document.addEventListener('touchend', () => end(true), { passive: true });
  document.addEventListener('touchcancel', () => end(false), { passive: true });
})();
/* Keep the bottom tab bar (and open sheets) on the bottom edge in the Home Screen app.
   iPhone can leave the page measured short after the keyboard closes or the app comes back from the background, so
   anything pinned to the bottom floats partway up the screen. When that happens: first ask WebKit to measure again;
   if the page is still short, shift the bottom bar and sheets down by the missing amount. Nothing changes on a phone
   that measures correctly, or while someone is typing (the keyboard really is up then). */
(function keepBottomBar() {
  const standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!standalone || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
  const root = document.documentElement, tall = {}, side = () => (innerWidth > innerHeight ? 'w' : 'h') + innerWidth;
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100vh;pointer-events:none;visibility:hidden';
  document.body.appendChild(probe);
  const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
  const note = () => { const k = side(); tall[k] = Math.max(tall[k] || 0, innerHeight); };
  function fix() {
    note(); if (typing()) return;
    const short = (tall[side()] || innerHeight) - innerHeight;
    if (short > 4) { const y = scrollY; probe.style.display = 'none'; void probe.offsetHeight; probe.style.display = ''; scrollTo(scrollX, y); }
    const left = Math.max(0, (tall[side()] || innerHeight) - innerHeight);
    root.style.setProperty('--vhfix', left > 4 ? left + 'px' : '0px');
  }
  const soon = () => { setTimeout(fix, 150); setTimeout(fix, 600); };
  note();
  addEventListener('resize', soon); addEventListener('orientationchange', soon); addEventListener('pageshow', soon); addEventListener('focusout', soon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  if (window.visualViewport) visualViewport.addEventListener('resize', soon);
})();
document.addEventListener('focusin', e => { if (e.target && e.target.id === 'jsq' && !e.target.value.trim()) { const r = $('#jsres'); if (r) r.innerHTML = jsResults(''); } });
/* How much of the screen is showing right now. On a phone this shrinks while the keyboard is up, and Search keeps its results inside it. */
(function seenHeight() {
  const vv = window.visualViewport; if (!vv) return;
  const root = document.documentElement, tall = {};
  const set = () => {
    const k = innerWidth > innerHeight ? 'w' : 'h'; tall[k] = Math.max(tall[k] || 0, vv.height);
    root.style.setProperty('--vvh', Math.round(vv.height) + 'px'); root.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px');
    root.classList.toggle('kbup', tall[k] - vv.height > 120);
  };
  set(); vv.addEventListener('resize', set); vv.addEventListener('scroll', set);
})();
const setRow = (act, icon, title, sub) => `<button class="row setrow" data-act="${act}"><span class="grow"><span class="t">${title}</span><span class="s">${sub}</span></span><span class="chev" aria-hidden="true">›</span></button>`;
function settings() {
  const owner = isOwner(), m = me();
  openSheet(() => sheetHead('Settings') + `<div class="sb endbar">
    <h3 class="subh">Your Settings</h3><div class="list">
      ${setRow('setacct', '👤', 'Account', esc(m.name || 'Your name') + ' · ' + esc(roleOf(m)))}
      ${setRow('setlook', '🎨', 'Appearance', (SIMPLE() ? 'Simple' : 'Detailed') + ' view · ' + (THEMES.find(t => t[0] === themePref()) || THEMES[0])[1] + ' theme')}
      ${isStaff() && canDL() ? setRow('backupset', '💾', 'Backup', lastBk() ? 'Last backup ' + esc(fmtDay(lastBk())) : 'Download a backup each month') : ''}
      ${SB.client && !window.claude ? setRow('pushsheet', '🔔', 'Notifications', pushOnNow() ? 'On for this phone' : 'Off for this phone') : ''}
    </div>
    ${owner ? `<h3 class="subh">Business</h3><div class="list">
      ${setRow('setbiz', '🏢', 'Business Info', 'Name, phone, email, website, license')}
      ${setRow('setinv', '🧾', 'Invoices and Estimates', 'Labor rate, tax, numbers, terms')}
      ${isIOS() && isStaff() ? setRow('sendscset', '📎', 'One-Tap PDF', `Email ${useSendSc() ? 'on' : 'off'} · Text ${useTextSc() ? 'on' : 'off'} for this iPhone`) : ''}
      ${setRow('ways', '💳', 'Ways to Pay', 'Card, Zelle, Venmo, check and cash')}
      ${setRow('setplan', '🛠️', 'Maintenance Program and Referrals', `${plural(planMembers().length, 'member')} · ${esc(planPct())}% member rate`)}
      ${SB.client ? setRow('portalset', '🔗', 'Customer Portal', (S.cfg.portalOff ? 'Off for everyone' : 'On') + ' · ' + plural((S.portal || []).filter(x => x.k && !x.off).length, 'open link')) : ''}
      ${setRow('setteam', '👥', 'Team and Time Cards', (n => n + (n === 1 ? ' person' : ' people'))(team().filter(x => x.status !== 'removed').length + 1) + ', payday, invites')}
    </div>
    <h3 class="subh">Data</h3><div class="list">
      ${setRow('setdata', '🗄️', 'Data', 'Backup, restore, clear')}
      ${setRow('usage', '📊', 'Data Usage', 'How much is stored and how long it’s kept')}
    </div>` : ''}
    <h3 class="subh">Help and About</h3><div class="list">${setRow('helpcenter', '📘', 'Help Center', 'Step-by-step guides with pictures')}${setRow('setabout', 'ℹ️', 'About the App', 'Version ' + esc(appVerId() || 'local') + ' · Update App')}</div>
    ${SB.client && SB.session ? '<div class="acts end"><button type="button" class="btn" data-act="signout">Sign Out</button></div>' : ''}
  </div>`, { live: true, tag: 'settings' });
}
function setAccount() {
  openSheet(() => {
    const m = me(), owner = isOwner(), rec = owner ? {} : team().find(x => x.id === m.id) || {}, pr = profileOf(m.id), c = S.cfg;
    const name = owner ? c.owner || m.name : pr.name || m.name, phone = pr.phone || (owner ? c.ownerPhone || '' : phoneOf(rec)), addr = pr.address || (owner ? c.ownerAddress || '' : rec.address || '');
    const signIn = SB.session ? SB.session.user.email || '' : '', added = owner ? (SB.me && SB.me.joined_at ? ymd(new Date(SB.me.joined_at)) : '') : rec.joinedOn || rec.invitedOn || (SB.me && SB.me.joined_at ? ymd(new Date(SB.me.joined_at)) : '');
    return sheetHead('Account') + `<form class="sb" id="acctform">
      <div class="box"><h3>Your Details</h3>
    <div class="f"><label for="acname">Name</label><input id="acname" data-keep value="${esc(name)}" autocomplete="name"></div>
      <div class="f"><label for="acphone">Phone</label><input id="acphone" data-keep type="tel" inputmode="tel" placeholder="(000) 000-0000" value="${esc(fmtPhone(phone) || phone)}" autocomplete="tel"></div>
      <div class="f"><label for="acaddr">Home address</label><input id="acaddr" data-keep value="${esc(addr)}" autocomplete="street-address"><span class="hint">Only you${owner ? '' : ' and ' + esc(firstName(c.owner || 'the owner'))} can see this.</span></div>
      <dl class="rec">${[['Sign-in email', esc(signIn)], ['Access', esc(roleOf(m))], ['Added', added ? esc(fmtLong(added)) : '']].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
      </div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
      ${!noCard(m) ? '<div class="acts"><button type="button" class="btn" data-act="person" data-id="' + esc(m.id) + '">My Time Card</button></div>' : ''}
      ${SB.client && SB.session ? `<div class="box"><h3>Sign-in</h3><p class="hint">To change your password, we’ll email you a link.</p><div class="acts"><button type="button" class="btn" data-act="pwreset">Email Me a Password Link</button><button type="button" class="btn" data-act="signout">Sign Out</button></div></div>` : ''}
    </form>`;
  }, { form: true });
}
function setLook() {
  openSheet(() => sheetHead('Appearance') + `<div class="sb">
    <div class="box"><h3>View</h3>
      <div class="authseg viewseg" role="group" aria-label="App view"><button type="button" data-act="viewmode" data-v="simple" aria-pressed="${SIMPLE()}">Simple</button><button type="button" data-act="viewmode" data-v="detailed" aria-pressed="${!SIMPLE()}">Detailed</button></div>
      <p class="hint" id="viewhint">${viewHint()} This only changes this phone.</p></div>
    <div class="box"><h3>Theme</h3>
      <div class="authseg viewseg seg3" role="group" aria-label="Theme">${THEMES.map(([k, l]) => `<button type="button" data-act="themepick" data-v="${k}" aria-pressed="${themePref() === k}">${l}</button>`).join('')}</div>
      <p class="hint">Light is the standard white and blue. Dark is the same app in darker colors, easier at night. Auto follows your phone, so if your iPhone switches to dark at night, the app does too.</p></div>
  <button class="btn p big wide" data-act="saveclose">Save and Close</button>
  </div>`, { live: true, tag: 'look' });
}
function setBiz() {
  const c = S.cfg;
  openSheet(() => sheetHead('Business Info') + `<form class="sb" id="bizform">
    <div class="box"><h3>Business</h3>
      <div class="f"><label for="clegal">Legal business name</label><input id="clegal" value="${esc(c.legal || '')}" placeholder="Mike Rowland Plumbing, LLC" autocomplete="off"><span class="hint">As registered with the state. Prints in the footer of estimates and invoices.</span></div>
      <div class="two stack"><div class="f"><label for="cco">Trade name (DBA)</label><input id="cco" value="${esc(c.company)}" autocomplete="off"><span class="hint">The name customers see.</span></div><div class="f"><label for="cow">Owner</label><input id="cow" value="${esc(c.owner)}"></div></div>
      <div class="two stack"><div class="f"><label for="cph">Phone</label><input id="cph" type="tel" inputmode="tel" placeholder="(000) 000-0000" value="${esc(fmtPhone(c.phone) || c.phone || "")}"></div><div class="f"><label for="cwe">Website</label><input id="cwe" type="url" value="${esc(c.web)}"></div></div>
      <div class="f"><label for="cem">Business email, printed on every estimate and invoice</label><input id="cem" type="email" value="${esc(c.email || '')}" placeholder="office@rowlandplumbing.com" autocomplete="off"></div>
      <div class="f"><label for="crev">Google review link</label><input id="crev" type="url" value="${esc(c.review || '')}" placeholder="https://g.page/r/…/review" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hint">Printed on completion reports and paid receipts, and added to their email and text, asking for a review. Leave blank to hide it.</span></div>
      <div class="f"><label for="car">Service area</label><input id="car" value="${esc(c.area)}"></div>
      <div class="f"><label for="chome">Home base, for miles to each job</label><input id="chome" value="${esc(c.homeAddr || HOME_DEF)}" autocomplete="off"></div></div>
    <div class="box"><h3>State and federal registration</h3><p class="hint">For your records and paperwork. Only the FL License Number prints on estimates and invoices.</p>
      <div class="f"><label for="cli">FL License Number</label><input id="cli" value="${esc(c.license)}" placeholder="CFC0000000" autocomplete="off"></div>
      <div class="two stack"><div class="f"><label for="cfein">FEIN</label><input id="cfein" value="${esc(c.fein || '')}" placeholder="00-0000000" inputmode="numeric" autocomplete="off"></div><div class="f"><label for="cfldoc">FL Document Number</label><input id="cfldoc" value="${esc(c.flDoc || '')}" placeholder="L00000000000" autocomplete="off"></div></div>
      <div class="two stack"><div class="f"><label for="cficname">Fictitious Name</label><input id="cficname" value="${esc(c.ficName || '')}" placeholder="Rowland Plumbing" autocomplete="off"></div><div class="f"><label for="cficreg">Fictitious Name Registration Number</label><input id="cficreg" value="${esc(c.ficReg || '')}" placeholder="G00000000000" autocomplete="off"></div></div>
      <div class="f"><label for="crtid">FL Reemployment Tax ID</label><input id="crtid" value="${esc(c.rtId || '')}" placeholder="0000000" inputmode="numeric" autocomplete="off"><span class="hint">Your Florida Department of Revenue account number for the RT-6 quarterly report.</span></div></div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
function setInv() {
  const c = S.cfg;
  openSheet(() => sheetHead('Invoices and Estimates') + `<form class="sb" id="invcfgform">
    <div class="box"><h3>Invoicing</h3>
      <div class="two"><div class="f"><label for="cra">Labor rate, $ per hour</label><input id="cra" type="number" inputmode="decimal" min="0" value="${esc(c.rate)}"></div><div class="f"><label for="ctx">Tax on materials, %</label><input id="ctx" type="number" inputmode="decimal" min="0" step="any" value="${esc(c.tax)}"></div></div>
      <p class="hint">Starts at 7% (Florida 6% plus Seminole County 1%). Check the current rate with your accountant, or set 0 to leave tax off.</p>
      <div class="two"><div class="f"><label for="cis">Invoice numbers start at INV-</label><input id="cis" type="number" inputmode="numeric" min="${NUM_MIN}" step="any" value="${esc(Math.max(NUM_MIN, num(c.invStart)))}"></div><div class="f"><label for="ces">Estimate numbers start at EST-</label><input id="ces" type="number" inputmode="numeric" min="${NUM_MIN}" step="any" value="${esc(Math.max(NUM_MIN, num(c.estStart)))}"></div></div>
      <p class="hint">Moving from another invoice app? Enter the next number after your last one there. Numbers never go below the highest one already used here, so there are no duplicates.</p>
      <p class="hint">The next invoice will be ${esc(nextNum(false))}. Numbers go up by one and are never reused.</p>
    </div>
    <div class="box"><h3>Printed on invoices</h3>
      <div class="f"><label for="cih">Header layout</label><select id="cih">${options(Object.entries(INV_HEADS), invHeadStyle())}</select><span class="hint">How your logo, business info, customer and job sit at the top of invoices and estimates. Business info comes from Settings, Business.</span></div>
      <div class="f"><label for="cpn">Payment terms, printed under the list</label><textarea id="cpn" rows="3" placeholder="Payment due within 15 days. Deposit and late fee terms.">${esc(c.payNote)}</textarea></div>
      <div class="f"><label for="cpv">Privacy note, small print under everything else</label><textarea id="cpv" rows="3" placeholder="Left blank, nothing prints.">${esc(c.privacy == null ? PRIVACY : c.privacy)}</textarea></div></div>
    <div class="box"><h3>Estimates and reports</h3>
      <div class="f"><label for="cqd">Estimates are good for, days</label><input id="cqd" type="number" inputmode="numeric" min="1" step="any" value="${esc(c.quoteDays)}"></div>
      <div class="f"><label for="cqt">Terms printed on every estimate</label><textarea id="cqt" rows="5">${esc(c.quoteTerms)}</textarea></div>
      <div class="f"><label for="cwa">Warranty note printed on completion reports</label><textarea id="cwa" rows="3" placeholder="Your own warranty wording. Left blank, reports print without one.">${esc(c.warranty)}</textarea></div></div>
    <div class="box"><h3>Job Costs</h3><div class="f"><label for="cwg">Average crew cost per hour, $</label><input id="cwg" type="number" inputmode="decimal" min="0" step="any" value="${esc(c.wage)}" placeholder="Optional"><span class="hint">Used only to show what a job made after clocked labor. Never printed.</span></div></div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
function setTeam() {
  openSheet(() => sheetHead('Team and Time Cards') + `<form class="sb" id="teamcfgform">${teamBox()}
    <div class="acts end"><button class="btn p" type="submit">Save Payday</button></div></form>`, { live: true, tag: 'team' });
}
function setData() {
  const c = S.cfg, where = SB.client ? 'Saved to Rowland Plumbing’s secure online database. Everyone signed in sees the same jobs, invoices and stock on any device, and changes show up live.' : mode === 'cloud' ? (readOnly ? 'You’re viewing shared data. You have view-only access, so changes aren’t saved.' : 'Saved to this app’s shared database. Everyone with edit access sees the same jobs, invoices and stock on any device.') : 'Saved in this browser on this device only.';
  openSheet(() => sheetHead('Data') + `<div class="sb endbar">
    <div class="box danger"><h3>Data</h3><p class="hint">${where}</p>
      <div class="acts">${canDL() ? '<button type="button" class="btn" data-act="backup">Download backup</button>' : ''}<label class="btn">Restore a backup<input type="file" accept="application/json,.json" hidden data-restore="1"></label></div>
      ${RESTORE ? `<div class="banner"><span class="grow">Backup${RESTORE.when ? ' from ' + esc(fmtLong(RESTORE.when.slice(0, 10))) : ''}: ${plural(RESTORE.jobs.length, 'job')}, ${plural(RESTORE.invoices.length, 'invoice')}, ${plural(RESTORE.customers.length, 'customer')}, ${plural(RESTORE.items.length, 'stock item')}. Restoring replaces everything here.</span><button type="button" class="btn sm d" data-act="restore">Restore it</button></div>` : ''}
      <p class="hint">A backup is one file with every job, invoice, customer and stock item. Keep a copy somewhere safe, like email or iCloud. Photos aren’t included.</p>
      </div>
    <div class="box danger"><h3>Clear</h3>
      <div class="acts">${window.RP_TEST_SAMPLE ? '<button type="button" class="btn" data-act="loadsample">Reset to sample data</button>' : ''}<button type="button" class="btn d" data-act="wipeask" data-k="services">Delete all services</button><button type="button" class="btn d" data-act="wipeask">Clear all data</button></div></div>
    <p class="hint">Clearing data asks for your password first. Only the owner can see this page.</p>
  </div>`, { live: true, tag: 'data' });
}
/* Jobs, estimates and invoices are kept until someone deletes them. The 18-month archive was turned off
   in Dec 2026, so this only clears an archive task a phone may have made before then. */
const ARCH = { checked: false };
function archTask() {
  if (!isOwner() || readOnly) return;
  todos().filter(t => /^arch-\d{4}q\d$/.test(t.id || '') && !t.done).forEach(t => drop('todos', t.id));
}
/* Monthly backup: a task for the Admin (the owner if there is no Admin) each month until a backup is downloaded. */
const BACKUP_FOLDER = 'RP Management Backups';
const backupWho = () => { const a = team().find(m => roleOf(m) === 'Admin' && m.status !== 'removed'); return a ? { who: a.id, whoName: a.name || 'Admin' } : { who: 'owner', whoName: nameFor('owner') || 'Owner' }; };
function backupTask() {
  if (!isStaff() || readOnly) return;
  const mo = today().slice(0, 7), id = `backup-${mo}`;
  if (todos().some(t => t.id === id) || lastBk() >= mo + '-01') return;
  put('todos', { id, ts: Date.now(), by: 'owner', byName: 'RP Manager', ...backupWho(), done: false, kind: 'task', title: 'Download the monthly backup',
    due: [`${mo}-07`, today()].sort().pop(), remind: '', place: '', cart: false,
    note: `In RP Manager: Settings, then Backup, then Download Backup. Save the file to the "${BACKUP_FOLDER}" folder in iCloud Drive (Files app), or on a computer move it from Downloads into a "${BACKUP_FOLDER}" folder. Checking this off happens on its own once the backup downloads.` });
}
const lastBk = () => [S.cfg.lastBackup || '', ...todos().filter(t => /^backup-/.test(t.id) && t.done).map(t => t.doneOn || '')].sort().pop() || '';
function backupDone() {
  if (isOwner()) { S.cfg.lastBackup = today(); putCfg(); }
  const id = `backup-${today().slice(0, 7)}`, t = todos().find(x => x.id === id);
  const done = { done: true, doneOn: today(), doneBy: meId(), doneByName: me().name };
  if (t) { if (!t.done) { Object.assign(t, done); put('todos', t); } }
  else put('todos', { id, ts: Date.now(), by: 'owner', byName: 'RP Manager', ...backupWho(), kind: 'task', title: 'Download the monthly backup', due: today(), remind: '', place: '', cart: false, note: '', ...done });
}
function backupSheet() {
  openSheet(() => sheetHead('Backup') + `<div class="sb endbar">
    <p class="hint">${lastBk() ? `Last backup: <b>${esc(fmtLong(lastBk()))}</b>.` : 'No backup downloaded yet.'} Download one each month. It is one file with every job, invoice, customer and stock item.</p>
    <div class="acts"><button type="button" class="btn p big wide" data-act="backup">Download Backup</button></div>
    <div class="box"><h3>Where to save it</h3><ol class="steps">
      <li>One time: open the <b>Files</b> app, tap <b>iCloud Drive</b>, then the <b>⋯</b> button, then <b>New Folder</b>. Name it <b>${BACKUP_FOLDER}</b>.</li>
      <li>Each month: tap Download Backup above. When iPhone asks, save it into <b>${BACKUP_FOLDER}</b>. On a computer, move it there from Downloads.</li>
      <li>Keep every file. Each name has its date, like ${today()}_RPM Data Export.json, so they sort by date in one folder.</li></ol></div>
    ${isOwner() ? '<p class="hint">To restore a backup: Settings, then Data.</p>' : ''}
  </div>`, { live: true, tag: 'backup' });
}
const addDaysFrom = (day, n) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
/* ================= Help Center =================
   How-to guides with pictures, for everyone. Each person sees only the guides, steps and tips for what their role can use.
   who: 'oakc' on a guide, a step (its 4th item) or a tip ([text, who]) lists the roles that see it: o Owner, a Admin, k Clerk, c Crew. Left out means everyone.
   alt: { c: { t, s, intro } } swaps the title, line or intro for a role. ro: 'k' marks an area that role can look at but not change.
   {{id}} in the text links to another guide, and drops out when that guide isn't for this person.
   The words and pictures load on first open from help/, so the app itself stays small.
   Each step is text on the left and a small cropped picture on the right. Tap a picture to see it full size. */
const HELP = { q: '' };
function helpLoad(then) {
  if (window.RP_HELP) return then();
  const sc = document.createElement('script'); sc.src = 'help/guides.js?v=' + (appVerId() || Date.now());
  sc.onload = then; sc.onerror = () => { sc.remove(); toast('Couldn’t load the guides. Check the connection and try again.'); };
  document.head.appendChild(sc);
}
const helpImg = n => n ? `help/img/${n}.webp?v=${appVerId()}` : '';
const helpWho = () => isOwner() ? 'o' : isClerk() ? 'k' : isAdmin() ? 'a' : 'c';
const helpFor = w => !w || w.includes(helpWho());
const helpOk = k => { const g = window.RP_HELP && window.RP_HELP.guides[k]; return !!g && helpFor(g.who); };
/* One guide the way this person sees it. */
function helpG(k) {
  const g = window.RP_HELP.guides[k], r = helpWho();
  return { ...g, ...((g.alt || {})[r] || {}), steps: (g.steps || []).filter(x => helpFor(x[3])), kids: (g.kids || []).filter(helpOk), see: (g.see || []).filter(helpOk), ro: (g.ro || '').includes(r),
    tips: (g.tips || []).filter(x => typeof x === 'string' || helpFor(x[1])).map(x => typeof x === 'string' ? x : x[0]) };
}
const helpTx = s => String(s || '').replace(/\s*\{\{([\w-]+)\}\}/g, (m, k) => helpOk(k) ? ` <button type="button" class="link hgo" data-act="helpguide" data-k="${esc(k)}">${esc(helpG(k).t)} ›</button>` : '');
const helpPlain = s => String(s || '').replace(/\{\{[\w-]+\}\}/g, '').replace(/<[^>]+>/g, '');
const helpRow = k => { const g = helpG(k); return `<button class="row setrow hrow" data-act="helpguide" data-k="${esc(k)}"${g.list ? ' data-list="1"' : ''} data-find="${esc(helpPlain(g.t + ' ' + g.s + ' ' + (g.intro || '') + ' ' + g.steps.map(x => x[0] + ' ' + x[1]).join(' ')).toLowerCase())}"><span class="grow"><span class="t">${esc(g.t)}</span><span class="s">${esc(g.s)}</span></span><span class="chev" aria-hidden="true">›</span></button>`; };
function helpCenter() {
  helpLoad(() => {
    HELP.q = '';
    openSheet(() => {
      const H = window.RP_HELP, groups = H.groups.map(gr => ({ t: (gr.alt || {})[helpWho()] || gr.t, ids: gr.ids.filter(helpOk) })).filter(gr => gr.ids.length);
      const lists = Object.keys(H.guides).filter(k => H.guides[k].list && helpOk(k));
      return sheetHead('Help Center') + `<div class="sb helpc endbar">
        <p class="hint">${isOwner() ? 'How-to guides for every part of the app, with pictures.' : 'How-to guides, with pictures, for the parts of the app your account uses.'} Start with A Job From Start to Finish for the big picture.</p>
        ${helpOk('fix') ? `<div class="list hfix"><button class="row setrow" data-act="helpguide" data-k="fix"><span class="grow"><span class="t">Something not working?</span><span class="s">Quick fixes and what to try next</span></span><span class="chev" aria-hidden="true">›</span></button></div>` : ''}
        <div class="search">${ICON.search}<input id="helpq" type="search" placeholder="Search, like ${isStaff() ? 'invoice or payroll' : 'clock in or photos'}" autocomplete="off" aria-label="Search the guides"></div>
        ${groups.map(gr => `<div class="hgrp"><h3 class="subh">${esc(gr.t)}</h3><div class="list">${gr.ids.map(helpRow).join('')}</div></div>`).join('')}
        ${lists.map(k => `<div class="hgrp hkids" hidden><h3 class="subh">${esc(helpG(k).t)}</h3><div class="list">${helpG(k).kids.map(helpRow).join('')}</div></div>`).join('')}
        <p class="hint hnone" hidden>No guides match that. Try a shorter word.</p>
      </div>`;
    }, { tag: 'help' });
  });
}
/* Search: hide the rows that don't match. The guides inside a list, like the exports and Troubleshooting, only show while searching, so a search for "payroll" finds the file too. */
document.addEventListener('input', e => {
  if (!e.target || e.target.id !== 'helpq') return;
  const q = e.target.value.trim().toLowerCase(), root = $('#sheet'); HELP.q = q;
  const words = q.split(/\s+/).filter(Boolean);
  $$('.hgrp', root).forEach(gr => {
    let any = false;
    $$('.hrow', gr).forEach(r => { const hit = !words.length || (!r.dataset.list && words.every(w => r.dataset.find.includes(w))); r.hidden = !hit; any = any || hit; });
    gr.hidden = gr.classList.contains('hkids') ? !words.length || !any : !any;
  });
  const none = $('.hnone', root); if (none) none.hidden = $$('.hrow', root).some(r => !r.hidden && !r.closest('[hidden]'));
});
function helpGuide(k) {
  if (!helpOk(k)) return;
  openSheet(() => {
    const g = helpG(k), steps = g.steps, n = steps.length;
    const body = g.list
      ? `<div class="list">${g.kids.map(helpRow).join('')}</div>`
      : `${g.table ? `<div class="htable"><table><thead><tr>${g.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map(r => `<tr>${r.map((c, i) => i ? `<td class="${c === 'No' ? 'no' : c === 'Yes' || c === 'All' ? 'yes' : ''}">${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
        <ol class="hsteps">${steps.map(([t, d, img], i) => `<li class="hstep${img ? '' : ' noimg'}">
          <div class="htx"><div class="hnum">${n > 1 ? `<span>${i + 1}</span>` : ''}<b>${esc(t.replace(/^\d+\.\s*/, ''))}</b></div><p>${helpTx(d)}</p></div>
          ${img ? `<button type="button" class="himg" data-act="helpzoom" data-src="${esc(helpImg(img))}" aria-label="See the picture for ${esc(t)} full size"><img src="${esc(helpImg(img))}" alt="" loading="lazy" decoding="async"></button>` : ''}
        </li>`).join('')}</ol>`;
    return sheetHead(esc(g.t)) + `<div class="sb helpg endbar">
      ${g.ro ? `<p class="hro">Your account can look at this but not change it. Ask ${esc(S.cfg.owner ? firstName(S.cfg.owner) : 'the owner')} to make changes.</p>` : ''}
      <p class="hintro">${helpTx(g.intro)}</p>
      ${body}
      ${g.tips.length ? `<div class="box htips"><h3>Good to Know</h3><ul>${g.tips.map(x => `<li>${helpTx(x)}</li>`).join('')}</ul></div>` : ''}
      ${g.see.length ? `<h3 class="subh">Related Guides</h3><div class="list">${g.see.map(helpRow).join('')}</div>` : ''}
    </div>`;
  }, { tag: 'helpguide' });
}
/* Full-size picture over everything. Tap anywhere or press Escape to close. */
function helpZoom(el) {
  const src = el.dataset.src; if (!src) return;
  const z = document.createElement('div'); z.className = 'hzoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Picture, tap to close');
  z.innerHTML = `<img src="${esc(src)}" alt=""><button type="button" class="ib" aria-label="Close">${ICON.close}</button>`;
  const shut = () => { z.remove(); document.removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
  z.addEventListener('click', e => { e.stopPropagation(); shut(); });
  document.addEventListener('keydown', key, true);
  document.body.appendChild(z);
}
/* About the App: the version and Update App, whether it is saving online, how to put it on the Home Screen, and what changed. */
function setAbout() {
  VER.latest = ''; setTimeout(checkVer, 0);
  openSheet(() => {
    const cur = appVerId(), newer = VER.latest && cur && VER.latest > cur;
    const status = VER.checking ? 'Checking for a newer version…' : newer ? `<b>A newer version is ready</b> (${esc(VER.latest)}). Tap Update App.` : VER.latest ? 'You have the newest version.' : '';
    return sheetHead('About the App') + `<div class="sb endbar">
    <div class="box"><h3>App Version</h3><p class="hint">RP Manager, version ${esc(cur || 'local')}, from ${esc(verLabel(cur))}.</p>
      <p class="hint">${status}</p>
      <div class="acts"><button type="button" class="btn p big wide" data-act="reloadapp">Update App</button></div></div>
    <div class="box"><h3>Saving</h3><p class="hint">${mode === 'cloud' && !readOnly ? (cloudFresh ? '<b>Saving online: yes.</b> Changes show up on every phone.' : 'Connecting…') : `<b>Saving online: NO.</b> ${esc(SYNC_ERR || (readOnly ? 'Connection lost.' : 'Not connected.'))}`}</p></div>
    <div class="box"><h3>Put it on your Home Screen</h3><p class="hint"><b>iPhone:</b> in Safari, tap Share, then Add to Home Screen.<br><b>Android:</b> in Chrome, tap the ⋮ menu, then <b>Add to Home screen</b> or <b>Install app</b>.<br>It opens like an app, works with no signal, and can send notifications.</p></div>
    <div class="box"><h3>RP Manager</h3><p class="hint">Built for ${esc(S.cfg.company || 'Rowland Plumbing')}. Questions or problems: tell Solomon.</p></div>
    <h3 class="subh">Recent Changes</h3>
    ${CHANGES.map(([d, items]) => `<div class="box"><h3>${esc(fmtLong(d))}</h3><ul class="chg">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}
    <p class="hint">Tip: in the Home Screen app, pull down from the top of any page to update.</p>
  </div>`; }, { live: true, tag: 'about' });
}

/* ================= events ================= */
/* A: taps. Anything in CHANGES_DATA is blocked for view-only visitors. */
const CHANGES_DATA = new Set(['sqtake', 'startfresh', 'delstore', 'convertquote', 'archdel', 'impgo', 'sqretry', 'wipeask', 'punchedit', 'punch', 'delpunch', 'restoreuser', 'matsave', 'matreset', 'completeinv', 'level', 'matqty', 'pbreset', 'pbdel', 'vmatuse', 'cartundo', 'qty', 'deltask', 'addtask', 'delmat', 'buymat', 'usemats', 'undouse', 'deljob', 'delinv', 'delitem', 'delloc', 'buyline', 'buyall', 'buyneed', 'move', 'invstatus', 'loadsample', 'wipe', 'approvequote', 'addpay', 'delpay', 'voidinv', 'restore', 'payfull', 'delsvc', 'delteam', 'invite', 'teammate', 'shiftjob', 'clock', 'deltime', 'addflat', 'delflat', 'delequip', 'addreceipt', 'delreceipt', 'delphoto', 'restock', 'delcust']);
const A = {
  settings: () => settings(),
  closebar: () => { if (STACK.length > 1) back(); else closeSheet(); },
  setacct: () => setAccount(), setlook: () => setLook(), setabout: () => setAbout(),
  helpcenter: () => helpCenter(), helpguide: el => helpGuide(el.dataset.k), helpzoom: el => helpZoom(el),
  setplan: () => isOwner() && setPlan(), planlist: () => isStaff() && planSheet(), planedit: el => planForm(el.dataset.id),
  planend: el => {
    if (!isStaff() || !sure(el, 'End their Maintenance Program enrollment?', 'End Enrollment', 'A visit the app made that has no date yet comes off the job list.')) return; const c = realCust(el.dataset.id); if (!c || !c.plan) return;
    custJobs(c).filter(j => j.auto === 'plan' && j.status === 'request' && !j.start && !invoicesOf(j.id).length).forEach(j => drop('jobs', j.id));
    c.plan = { ...c.plan, on: false, ended: today() }; put('customers', c); back(); refreshSheet(); render(); portalSweep(); toast('Enrollment ended. Past visits and invoices stay as they are.');
  },
  planvisit: el => { const c = isStaff() && realCust(el.dataset.id), p = planOf(c); if (!p) return; const v = planVisit(c); if (noDate(v)) return askJobDate(v); if (v) return openJob(v.id);
    /* The visit service arrives the first time the owner opens this version. If the office gets here first, add it now (the owner's copy won't double it). */
    let svc = planSvc(); if (!svc && !readOnly) { svc = tplServices().find(f => f.id === PLAN_SVC); if (svc) put('flat', svc); }
    jobForm(null, c.id, undefined, { plan: p.next, svc: (svc || {}).id || '' }); },
  plantext: el => { const c = isStaff() && realCust(el.dataset.id), tel = c && planOf(c) && telHref(c.phone); if (tel) location.href = `sms:${tel}?&body=${encodeURIComponent(planMsg(c))}`; },
  reftext: el => { const t = todos().find(x => x.id === el.dataset.id), c = isStaff() && t && realCust(t.custId), x = t && realCust(t.refId), tel = c && telHref(c.phone); if (tel && x) location.href = `sms:${tel}?&body=${encodeURIComponent(refMsg(c, x))}`; },
  vdeal: el => {
    readDraft(); const j = jobById(DRAFT.jobId), c = j && j.customerId && realCust(j.customerId), p = planOf(c), r = c ? refReady(c, DRAFT.id)[0] : null;
    const d = el.dataset.k === 'ref' ? (r ? { discount: refPct(), discType: 'pct', discWhy: 'ref', refFrom: r.c.id } : null) : (p ? { discount: planRate(p), discType: 'pct', discWhy: 'plan' } : null);
    if (!d || !d.discount) return; setDeal(DRAFT, d); $('#vdisc').value = d.discount; $('#vdtype').value = 'pct'; paintTotals();
  },
  setbiz: () => isOwner() && setBiz(), setinv: () => isOwner() && setInv(), setteam: () => isOwner() && setTeam(), setdata: () => isOwner() && setData(),
  themepick: el => { try { localStorage.setItem('rp-theme', el.dataset.v); } catch (e) { /* ok */ } applyTheme(); refreshSheet(); },
  pwreset: async () => { if (!SB.client || !SB.session) return; const { error } = await SB.client.auth.resetPasswordForEmail(SB.session.user.email, { redirectTo: location.origin + location.pathname }); toast(error ? 'Couldn’t send the email: ' + error.message : 'Check your email for the password link.'); }, pricebook: () => isStaff() && priceBook(), sharebiz: shareBiz, shopping: cartSheet, lowlist: () => restockSheet('all'), restocklist: el => restockSheet(el.dataset.id),
  close: closeTop, back,
  showmore: el => showMore(el),
  find: () => openFind(), findall: el => { FIND_ALL[el.dataset.k] = true; const r = $('#findres'); if (r) r.innerHTML = findResults(); },
  customers: () => { if (!isStaff()) return; UI.dir = 'customers'; saveUI(); if (STACK.length) closeSheet(); go('inventory'); }, cust: el => isStaff() && openCust(el.dataset.id), newcust: () => isStaff() && custForm(), editcust: el => isStaff() && custForm(el.dataset.id),
  delcust: el => {
    const id = el.dataset.id, c = custById(id); if (!c || !isStaff()) return;
    const jobs = custJobs(c), billed = jobs.filter(j => invoicesOf(j.id).some(v => !isQuote(v) && v.status !== 'void'));
    if (billed.length) { toast(`${c.name} has ${plural(billed.length, 'job')} with invoices, so the customer stays. Void or delete those invoices first.`); return; }
    if (!sure(el, `Delete ${c.name || 'this customer'}?`, 'Delete', jobs.length ? `Their ${plural(jobs.length, 'job')} and estimates are deleted too.` : '')) return;
    jobs.forEach(j => { dropJobPhotos(j.id); invoicesOf(j.id).forEach(v => drop('invoices', v.id)); drop('jobs', j.id); });
    if (!c.virtual) drop('customers', id); STACK.pop(); if (STACK.length && STACK[STACK.length - 1].tag === 'cust') STACK.pop(); if (STACK.length) { STACK.push({}); back(); } else closeSheet(); toast('Customer deleted.'); },
  quotes: () => { UI.invFilter = 'quote'; saveUI(); go('invoices'); },
  newpick: () => isStaff() && openSheet(() => sheetHead('New Estimate or Invoice') + `<div class="sb">
    <button class="pick" data-act="pickquote"><b>Estimate</b><span>A price the customer approves first. Then it becomes the invoice.</span></button>
    <button class="pick" data-act="pickinv"><b>Invoice</b><span>The work is done or agreed. Send the customer the bill to pay now.</span></button>
  </div>`, { tag: 'newpick' }),
  copyfield: el => { const i = el.parentElement.querySelector('input'), t = ((i && i.value) || '').trim(); if (!t) return toast('Nothing to copy yet.'); copyText(t, 'Copied ' + t); },
  copytext: el => copyText(el.dataset.v, 'Copied ' + el.dataset.v),
  pickquote: () => { if (!isStaff()) return; closeSheet(); invForm(null, '', 'quote'); },
  calnew: el => { const day = el.dataset.day || today(); openSheet(() => sheetHead('Add New') + `<div class="sb">
    <p class="hint">For ${esc(fmtLong(day))}.</p>
    <button class="pick pk-task" data-act="calpick" data-v="task" data-day="${esc(day)}"><b>Task</b><span>A to-do with a deadline${isStaff() ? ' for you or the team' : ''}, plus an optional reminder.</span></button>
    <button class="pick pk-job" data-act="calpick" data-v="job" data-day="${esc(day)}"><b>Job</b><span>Schedule work for a customer on this day, with its tasks and crew.</span></button>
    ${isStaff() ? `<button class="pick pk-inv" data-act="calpick" data-v="inv"><b>Invoice</b><span>Bill a customer, same as New Invoice on the Invoices tab.</span></button>` : ''}
  </div>`, { tag: 'calnew' }); },
  calpick: el => { const v = el.dataset.v, day = el.dataset.day; closeSheet(); if (v === 'task') todoForm('', day); else if (v === 'job') jobForm(null, undefined, day); else if (isStaff()) invForm(null, ''); },
  pickinv: () => { if (!isStaff()) return; closeSheet(); invForm(null, ''); },
  newquote: el => isStaff() && invForm(null, el.dataset.job, 'quote'),
  convertquote: el => { const v = invById(el.dataset.id); if (isStaff() && v && isQuote(v)) convertQuote(v); },
  approvequote: el => {
    const v = invById(el.dataset.id); if (!v || !isQuote(v)) return;
    if ((v.options || []).length && !el.dataset.o) return;
    approveQuote(v, el.dataset.o); render(); refreshSheet(); toast(`Converted. It’s now invoice ${numTxt(v.num)}, ready to send.`);
  },
  qapprove: el => { const v = S.invoices.find(x => x.id === el.dataset.id); if (!v) return; const yes = el.dataset.v === 'yes';
    v.approved = v.approved === yes ? undefined : yes; if (v.approved === undefined) delete v.approved; else v.approvedOn = today();
    logInv(v, v.approved === true ? 'Marked approved' : v.approved === false ? 'Marked not approved' : 'Approval cleared'); put('invoices', v); refreshSheet(); render();
    toast(v.approved === true ? 'Estimate marked Approved.' : v.approved === false ? 'Estimate marked Not Approved.' : 'Approval cleared.'); },
  addpay: el => {
    const v = invById(el.dataset.id), amt = r2($('#payamt').value); if (!v) return;
    if (amt <= 0) { toast('Enter the amount paid.'); $('#payamt').focus(); return; }
    const method = $('#paymethod').value;
    if (v.status === 'draft') { v.status = 'unpaid'; v.sentOn = v.sentOn || today(); if (!v.num) v.num = nextNum(false); }
    v.payments = (v.payments || []).concat({ id: uid(), amount: amt, date: $('#paydate').value || today(), method, note: $('#paynote').value.trim() });
    settle(v); logInv(v, `Payment of ${usd(amt)} by ${method.toLowerCase()}`); put('invoices', v);
    $('#paynote').value = ''; refreshSheet(); const a = $('#payamt'); if (a) a.value = invTotals(v).balance.toFixed(2);
    toast(v.status === 'paid' ? 'Paid in full.' : `Payment recorded. ${usd(invTotals(v).balance)} still due.`);
  },
  sqtake: el => sqTake(el.dataset.id),
  payfull: el => {
    const v = invById(el.dataset.id); if (!v) return; const bal = invTotals(v).balance; if (bal <= 0.005) return;
    const method = ($('#paymethod') || {}).value || 'Check';
    if (v.status === 'draft') { v.status = 'unpaid'; v.sentOn = v.sentOn || today(); if (!v.num) v.num = nextNum(false); }
    v.payments = (v.payments || []).concat({ id: uid(), amount: bal, date: ($('#paydate') || {}).value || today(), method, note: (($('#paynote') || {}).value || '').trim() });
    settle(v); logInv(v, `Paid in full, ${usd(bal)} by ${method.toLowerCase()}`); put('invoices', v); refreshSheet(); toast('Marked paid in full.');
  },
  delpay: el => {
    const v = invById(el.dataset.id); if (!v) return; const undo = snap(['invoices']);
    const p = (v.payments || []).find(x => x.id === el.dataset.p); v.payments = (v.payments || []).filter(x => x.id !== el.dataset.p);
    if (!v.payments.length && v.status === 'paid') { v.status = 'unpaid'; delete v.paidOn; } else settle(v);
    logInv(v, `Removed payment of ${usd(p ? p.amount : 0)}`); put('invoices', v); refreshSheet(); gone2('Payment removed.', undo); const a = $('#payamt'); if (a) a.value = invTotals(v).balance.toFixed(2);
  },
  voidinv: el => { const v = invById(el.dataset.id); if (!v || !sure(el, `Void ${v.num ? numTxt(v.num) : 'this invoice'}?`, 'Void', 'It stays in your records, marked void.')) return; v.status = 'void'; delete v.paidOn; logInv(v, 'Voided'); put('invoices', v); refreshSheet(); toast('Invoice voided. It stays in your records.'); },
  copymsg: () => copyText($('#invmsg').value, 'Message copied.'),
  addfee: () => { readDraft(); DRAFT.fees.push({ id: uid(), name: '', amount: '' }); paintFees(); const i = $$('#vfees [data-k=name]').pop(); if (i) i.focus(); },
  delfee: el => { const was = DRAFT.fees.slice(); DRAFT.fees = DRAFT.fees.filter(f => f.id !== el.dataset.f); paintFees(); paintTotals(); gone2('Charge removed.', () => { DRAFT.fees = was; paintFees(); paintTotals(); }); },
  taxreport: () => isStaff() && taxSheet(), income: () => isStaff() && incomeSheet(), incby: el => { INC.by = el.dataset.v; refreshSheet(); }, flatlist: () => { UI.dir = 'services'; saveUI(); if (STACK.length) closeSheet(); go('inventory'); },
  invite: () => isOwner() && inviteForm(), teammate: el => isOwner() && inviteForm(el.dataset.id),
  copyinvite: el => { const m = team().find(x => x.id === el.dataset.id); if (m) copyText(inviteLink(m), 'Invite link copied.'); },
  delteam: el => { if (!isOwner() || !sure(el, 'Remove this user?', 'Remove', 'They can’t sign in anymore. Their time cards stay.')) return; const m = team().find(x => x.id === el.dataset.id); saveTeam(team().map(x => x.id === el.dataset.id ? { ...x, status: 'removed', removedOn: today() } : x)); const o = openPunch(el.dataset.id); if (o) { o.out = new Date().toISOString(); putCfg(); } closeSheet(); settings(); setTeam(); toast(`${m ? firstName(m.name) : 'They'} can no longer sign in. Their hours are kept.`); },
  restoreuser: el => { if (!isOwner()) return; saveTeam(team().map(x => x.id === el.dataset.id ? { ...x, status: x.joinedOn ? 'joined' : 'invited', removedOn: undefined } : x)); repaintTop(); render(); toast('Access restored.'); },
  punch: el => doClock(el.dataset.who, el.dataset.w),
  punchedit: el => punchForm(el.dataset.who, el.dataset.id),
  person: el => { if (!isStaff() && el.dataset.id !== meId()) return; personSheet(el.dataset.id); },
  timecards: () => { if (isStaff()) timeCards(); },
  tccsv: el => { if (isStaff()) download(el, async () => csvBlob([['Name', 'Date', 'Clock in', 'Clock out', 'Break minutes', 'Hours worked', 'Status', 'Edited by owner'], ...timeEntryRows(TC.per)]), `Time-entries-${TC_PERIODS[TC.per].replace(/\s+/g, '-')}-${today()}.csv`); },
  delpunch: el => { if (!isOwner() || !sure(el, 'Delete this time entry?')) return; drop('punches', el.dataset.id); back(); repaintTop(); render(); toast('Time entry deleted.'); },
  previewas: el => { if (!isOwner()) return; setMe(el.dataset.id); try { sessionStorage.setItem(PREV_KEY, '1'); } catch (e) { /* ok */ } closeSheet(); go('home'); render(); },
  previewend: () => { try { sessionStorage.removeItem(PREV_KEY); } catch (e) { /* ok */ } setMe('owner'); render(); toast('Back to the owner view.'); },
  authpreview: () => { AUTH.preview = true; AUTH.mode = 'in'; AUTH.err = ''; AUTH.msg = ''; AUTH.invite = null; closeSheet(); showAuth(true); },
  authmode: el => { AUTH.mode = el.dataset.m; AUTH.err = ''; paintAuth(); },
  passshow: el => { const i = $('#authpass'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; el.textContent = on ? 'Hide' : 'Show'; el.setAttribute('aria-pressed', on); },
  authforgot: async () => {
    const em = (($('#authemail') || {}).value || '').trim(); AUTH.email = em; AUTH.err = ''; AUTH.msg = '';
    if (!SB.client || AUTH.preview) AUTH.msg = 'Password reset emails start working once accounts are switched on.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) AUTH.err = 'Type your email above first.';
    else { const { error } = await SB.client.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); if (error) AUTH.err = error.message; else AUTH.msg = `If ${em} has an account, a reset link is on its way.`; }
    paintAuth();
  },
  signout: async () => { if (SB.client) await SB.client.auth.signOut(); },
  authskip: () => { const inv = AUTH.invite, m = inv && team().find(x => x.code === inv.code); if (m && m.status !== 'removed') { setMe(m.id); saveTeam(team().map(x => x.id === m.id ? { ...x, status: 'joined', joinedOn: x.joinedOn || today() } : x)); } showAuth(false); render(); try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* keep the link */ } },
  dirtab: el => { UI.dir = el.dataset.k; saveUI(); render(); },
  newsvc: () => isStaff() && serviceForm(), svc: el => isStaff() && serviceForm(el.dataset.id),
  svcaddmat: () => {
    const name = $('#svmname').value.trim(), qty = num($('#svmqty').value) || 1; if (!name) { $('#svmname').focus(); return; }
    const it = catalogItem(name);
    SVC.mats.push({ id: uid(), name: it ? it.n : name, size: it && it.sizes[0] ? it.sizes[0].z : '', qty, unit: it ? it.u : 'ea' });
    $('#svmname').value = ''; $('#svmqty').value = '1'; $('#svmats').innerHTML = svcMatsHTML(); $('#svmname').focus();
  },
  svcdelmat: el => { const was = SVC.mats.slice(); SVC.mats = SVC.mats.filter(m => m.id !== el.dataset.m); $('#svmats').innerHTML = svcMatsHTML(); gone2('Material removed.', () => { SVC.mats = was; const x = $('#svmats'); if (x) x.innerHTML = svcMatsHTML(); }); },
  delsvc: el => { if (!isStaff() || !sure(el, 'Delete this service?')) return; drop('flat', el.dataset.id); back(); toast('Service deleted.'); },
  calmonth: el => { const d = num(el.dataset.d); UI.calMonth = d ? UI.calMonth + d : 0; UI.calDay = d ? '' : today(); render(); },
  jobview: el => { UI.jobView = el.dataset.k; saveUI(); render(); },
  gocalday: el => { UI.calDay = el.dataset.day; const cur = new Date(), t = parseDate(UI.calDay); UI.calMonth = (t.getFullYear() - cur.getFullYear()) * 12 + t.getMonth() - cur.getMonth(); go('calendar'); },
  calday: el => { UI.calDay = el.dataset.day; const cur = new Date(), t = parseDate(UI.calDay); UI.calMonth = (t.getFullYear() - cur.getFullYear()) * 12 + t.getMonth() - cur.getMonth(); render(); },
  shiftjob: el => { const j = jobById(el.dataset.id), n = num(el.dataset.d); if (!j || !j.start) return; const mv = s => s ? addDays(n, s) + s.slice(10) : s; j.start = mv(j.start); j.end = mv(j.end); put('jobs', j); render(); if (UI.jobView === 'calendar') UI.calDay = dayOf(j.start); render(); toast(`Moved to ${fmtDay(j.start)}.`); },
  jobshare: el => jobShareSheet(el.dataset.id),
  omw: el => dayCheck(el.dataset.id, () => omwSheet(el.dataset.id)),
  jobdir: el => { const href = el.getAttribute('href'); dayCheck(el.dataset.id, () => { if (isIOS()) location.href = href; else window.open(href, '_blank', 'noopener'); }); },
  tomtext: el => { const j = jobById(el.dataset.id), tel = j && telHref(j.phone); if (!tel) return; if (!readOnly) { j.tomSent = today(); put('jobs', j); } location.href = `sms:${tel}?&body=${encodeURIComponent(tomMsg(j))}`; },
  checkintext: el => { const t = todos().find(x => x.id === el.dataset.id), j = t && jobById(t.jobId), tel = j && telHref(j.phone); if (!tel) return; location.href = `sms:${tel}?&body=${encodeURIComponent(checkinMsg(j))}`; },
  omwgo: el => { const j = jobById(el.dataset.id), tel = j && telHref(j.phone); if (!tel) return;
    if (!readOnly) { j.omwAt = new Date().toISOString(); j.omwEta = omwArrive(OMW.mins || 30); put('jobs', j); }   // the customer page shows "on the way"
    location.href = `sms:${tel}?&body=${encodeURIComponent(omwMsg(j))}`; },
  clock: el => {
    const j = jobById(el.dataset.id), who = el.dataset.who; if (!j) return;
    j.time = j.time || []; const open = j.time.find(t => t.who === who && !t.out);
    if (open) open.out = new Date().toISOString(); else { j.time.push({ id: uid(), who, in: new Date().toISOString(), out: null }); }
    put('jobs', j); refreshSheet(); toast(open ? `${who} clocked out, ${h1(hrsOf(open))} h.` : `${who} is on the clock.`);
  },
  deltime: el => { const j = jobById(el.dataset.id); if (!j) return; const undo = snap(['jobs']); j.time = (j.time || []).filter(t => t.id !== el.dataset.t); put('jobs', j); refreshSheet(); gone2('Time entry removed.', undo); },
  addflat: () => { const name = $('#flname').value.trim(), price = r2($('#flprice').value); if (!name) { $('#flname').focus(); return; } put('flat', { id: uid(), ts: Date.now(), name, price, note: $('#flnote').value.trim() }); ['flname', 'flprice', 'flnote'].forEach(k => { $('#' + k).value = ''; }); refreshSheet(); toast('Added to your flat rates.'); },
  delflat: el => { if (!isStaff()) return; const undo = snap(['flat']); drop('flat', el.dataset.id); refreshSheet(); gone2('Removed.', undo); },
  addopt: () => { readDraft(); if (DRAFT.options.length >= 4) return; DRAFT.options.push({ id: uid(), name: '', amount: '' }); paintOpts(); const i = $$('#vopts [data-k=name]').pop(); if (i) i.focus(); },
  delopt: el => { const was = DRAFT.options.slice(); DRAFT.options = DRAFT.options.filter(o => o.id !== el.dataset.o); paintOpts(); gone2('Option removed.', () => { DRAFT.options = was; paintOpts(); paintTotals(); }); },
  newequip: el => equipForm(null, el.dataset.id), equip: el => equipForm(el.dataset.id),
  cleareqphoto: () => { if (EQP) EQP.photo = ''; const b = $('#eqphoto'); if (b) b.innerHTML = equipPhotoHTML(); },
  delequip: el => { if (!sure(el, 'Delete this equipment?')) return; drop('equip', el.dataset.id); back(); toast('Equipment removed.'); },
  qbcust: el => download(el, async () => csvBlob([QB_CUST_HEAD, ...qbCustomerRows()]), `QuickBooks-customers-${repLabel()}.csv`),
  qbcsv: el => { let f; try { f = qbInvoiceFile(); } catch (e) { toast(e.message); return; } download(el, async () => f.blob, `QuickBooks-invoices-${repLabel()}.${f.zip ? 'zip' : 'csv'}`).then(() => refreshSheet()); },
  invsum: el => download(el, async () => { const d = taxData(), t = d.tot; return csvBlob([['Invoice No', 'Date', 'Due', 'Customer', 'Customer No', 'Job', 'Status', 'Labor', 'Materials', 'Other charges', 'Discount', 'Sales tax', 'Total', 'Paid', 'Balance'],
    ...d.invs.map(v => { const x = invTotals(v), j = jobById(v.jobId) || {}, z = v.status === 'void'; return [numTxt(v.num || ''), usDate(v.date), usDate(v.due), j.customer || '', jobCustNo(j), j.title || '', INV_STATUS[invState(v)] || v.status, ...(z ? [0, 0, 0, 0, 0, 0, 0, 0] : [x.labor, x.mats, x.fees, x.discount, x.tax, x.total, x.paid, x.balance].map(r2))]; }),
    ['Total', '', '', '', '', '', '', ...[t.labor, t.mats, t.fees, t.discount, t.tax, t.invoiced, t.invoiced - t.outstanding, t.outstanding].map(r2)]]); }, `Invoice-totals-${repLabel()}.csv`),
  qbpaid: el => download(el, async () => csvBlob([['Date', 'Invoice No', 'Customer', 'Customer No', 'Method', 'Amount', 'Note'], ...taxData().payments.map(x => [usDate(x.date), String(x.num), x.customer, x.custNo || '', x.method, r2(x.amount), x.note])]), `Payments-received-${repLabel()}.csv`),
  paycsv: el => { if (!isStaff()) return; const o = +el.dataset.k, per = payPeriod(o); download(el, async () => csvBlob([PAY_HEAD, ...payrollRows(o).filter(r => num(r[6]) > 0)]), `Payroll-${ymd(per.start)}-to-${ymd(per.end)}.csv`); },
  qbpay: el => { if (isStaff()) download(el, async () => csvBlob([PAY_HEAD, ...payrollRows(-1), ...payrollRows(0)]), `Payroll-hours-${ymd(payPeriod(-1).start)}-to-${ymd(payPeriod(0).end)}.csv`); },
  qbxlsx: el => download(el, async () => xlsxBlob(qbSheets()), `QuickBooks-export-${repLabel()}.xlsx`),
  xlsxtax: el => download(el, async () => xlsxBlob(taxSheets()), `Rowland-Plumbing-report-${repLabel()}.xlsx`),
  pdftax: el => download(el, taxPDF, `Rowland-Plumbing-report-${repLabel()}.pdf`),
  savecontact: el => { const c = custById(el.dataset.id); if (c && isStaff()) saveContact(c); },
  importcust: () => { if (!isStaff()) return; IMP.list = []; IMP.pick = new Set(); importSheet(); },
  impall: () => { IMP.pick = new Set(IMP.list.map((_, i) => i)); refreshSheet(); }, impnone: () => { IMP.pick = new Set(); refreshSheet(); },
  sendscset: () => sendScSheet(),
  schelp: () => { const h = $('#schelp'); if (h) h.hidden = !h.hidden; },
  pickhelp: () => { const h = $('#pickhelp'); if (h) h.hidden = !h.hidden; },
  custpick: async () => {
    if (!PICKER()) { const h = $('#pickhelp'); if (h) h.hidden = false; toast('Contact picker is off on this phone. See the setup steps.'); return; }
    let g; try { g = (await navigator.contacts.select(PICK_PROPS, { multiple: false }))[0]; } catch (e) { toast('Could not open Contacts: ' + (e && e.message || e)); return; }
    if (!g) return; const a = (g.address || [])[0] || {}, set = (id, v) => { if (v) $(id).value = v; };
    set('#cname', (g.name || [])[0]); set('#cphone', fmtPhone((g.tel || [])[0] || '') || (g.tel || [])[0]); set('#cemail', (g.email || [])[0]);
    set('#caddr', [(a.addressLine || []).join(' '), a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', '));
  },
  imppicker: async () => { try { const got = await navigator.contacts.select(PICK_PROPS, { multiple: true }); impLoad(got.map(g => { const a = (g.address || [])[0] || {}; return { name: (g.name || [])[0] || '', phone: fmtPhone((g.tel || [])[0] || '') || (g.tel || [])[0] || '', email: (g.email || [])[0] || '', address: [(a.addressLine || []).join(' '), a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', '), notes: '' }; }).filter(c => c.name)); } catch (e) { /* closed */ } },
  impgo: () => { if (!isStaff()) return; let n = 0; const had = IMP.list.map(c => !!custDupe(c)), names = new Set(S.customers.map(c => nameKey(c.name))); [...IMP.pick].sort((a, b) => a - b).forEach(i => { const c = IMP.list[i]; if (!c || had[i] || names.has(nameKey(c.name))) return; names.add(nameKey(c.name)); put('customers', { id: uid(), ts: Date.now(), ...c }); n++; }); IMP.list = []; IMP.pick = new Set(); back(); render(); toast(n ? `${plural(n, 'customer')} added.` : 'Those were already customers.'); },
  backup: async el => { if (await download(el, async () => backupBlob(), `${today()}_RPM Data Export.json`)) { backupDone(); refreshSheet(); toast(`Backup saved. Keep it in the ${BACKUP_FOLDER} folder.`); } },
  backupset: () => isStaff() && backupSheet(),
  restore: el => { if (!RESTORE || !sure(el, 'Replace everything with this backup?', 'Replace', 'What’s in the app now is replaced.')) return; const next = RESTORE; RESTORE = null; replaceAll(next); if (next.books && isOwner()) { const keep = new Set(next.books.map(b => b.id)); books().filter(b => !keep.has(b.id)).forEach(b => write(`books/${b.id}`, null)); S.books = next.books; S.books.forEach(b => write(`books/${b.id}`, b)); saveLocal(); } cloudEmpty = false; UI.loc = 'all'; closeSheet(); toast('Backup restored.'); },
  report: el => reportGate(el.dataset.id),
  repconfirm: el => { const j = jobById(el.dataset.id); if (!j) return; (j.tasks || []).forEach(t => { if (!t.done) { t.done = true; t.doneOn = t.doneOn || today(); } }); put('jobs', j); back(); reportSheet(j.id); toast('Tasks checked off.'); },
  progreport: el => { if (el.dataset.swap) STACK.pop(); reportSheet(el.dataset.id, true); },
  sharereport: el => { const j = jobById(el.dataset.id), prog = !!el.dataset.prog; if (j && !prog && (j.tasks || []).some(t => !t.done)) return reportGate(j.id); shareDoc((prog ? 'prog:' : 'rep:') + el.dataset.id); },
  reportsave: el => { const j = jobById(el.dataset.id), prog = !!el.dataset.prog; if (!j || !portalOf(j.id)) return; if (!prog && (j.tasks || []).some(t => !t.done)) return reportGate(j.id);
    const k = prog ? 'progSent' : 'repSent'; if (j[k] !== today()) { j[k] = today(); put('jobs', j); } refreshSheet(); toast('Saved. The report now shows in the Customer Portal.'); },
  copyreport: el => { const j = jobById(el.dataset.id); if (j) copyText(reportText(j, !!el.dataset.prog), 'Report copied.'); },
  photo: el => photoSheet(el.dataset.id, el.dataset.p),
  delphoto: el => {
    if (!sure(el, 'Delete this photo?')) return;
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
  delreceipt: el => { const j = jobById(el.dataset.id); if (!j) return; const undo = snap(['jobs']), r = (j.receipts || []).find(x => x.id === el.dataset.r);
    const t = r && r.photo ? setTimeout(() => dropPhoto(j.id, r.photo), 7000) : 0;   // the photo goes once Undo has passed
    j.receipts = (j.receipts || []).filter(x => x.id !== el.dataset.r); put('jobs', j); refreshSheet(); gone2('Receipt removed.', () => { clearTimeout(t); undo(); }); },
  clearrc: el => { delete RC[el.dataset.id]; refreshSheet(); },
  restock: el => { const i = itemById(el.dataset.id), n = num(el.dataset.n); if (!i || n <= 0) return; i.qty = round(num(i.qty) + n); if (trackOf(i) === 'level') i.level = 'full'; put('items', i); refreshSheet(); toast(`Added ${n} to ${locName(i.loc)}.`); },
  pdfrestock: el => download(el, restockPDF, `Rowland-Plumbing-restock-${restockName()}.pdf`),
  copyrestock: () => copyText(restockText(), 'Restock list copied.'),
  newjob: el => jobForm(null, el.dataset.cust, el.dataset.day), editjob: el => jobForm(el.dataset.id), job: el => openJob(el.dataset.id),
  newinv: el => isStaff() && invForm(null, el.dataset.job), editinv: el => isStaff() && invForm(el.dataset.id), inv: el => isStaff() && openInv(el.dataset.id), shareinv: el => shareInvoice(el.dataset.id),
  newloc: () => locForm(), editloc: el => locForm(el.dataset.id), newitem: () => itemForm(), item: el => itemForm(el.dataset.id),
  jobfilter: el => { UI.jobFilter = el.dataset.k; saveUI(); if (UI.tab !== 'jobs') go('jobs'); else render(); },
  invfilter: el => { UI.invFilter = el.dataset.k; saveUI(); render(); },
  locfilter: el => { UI.loc = el.dataset.k; saveUI(); render(); },
  toggle: el => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
  loctype: el => { $$('[data-act=loctype]').forEach(b => b.setAttribute('aria-pressed', b === el)); $('#ltype').value = el.dataset.k; },
  uselocal: () => startLocal(),
  reloadapp: () => updateApp(), appver: () => setAbout(),

  qty: el => { const i = itemById(el.dataset.id); if (!i) return; i.qty = Math.max(0, round(num(i.qty) + num(el.dataset.d))); put('items', i); render(); },
  addtask: el => {
    const name = $('#taskname').value.trim(); if (!name) { $('#taskname').focus(); return; }
    const j = jobById(el.dataset.id); if (!j) return;
    const diff = $('#taskdiff').value;
    const typed = num($('#taskhrs').value), u = ($('#tasktu') || { dataset: {} }).dataset.u || 'min';
    j.tasks = (j.tasks || []).concat({ id: uid(), name, diff, hrs: typed ? toHrs(typed, u) : DIFF[diff].hrs, u: typed ? u : undefined, done: false });
    put('jobs', j); $('#taskname').value = ''; $('#taskhrs').value = ''; refreshSheet(); $('#taskname').focus();
  },
  deltask: el => { const j = jobById(el.dataset.id); if (!j) return; const undo = snap(['jobs']); j.tasks = j.tasks.filter(t => t.id !== el.dataset.t); put('jobs', j); refreshSheet(); gone2('Task deleted.', undo); },
  delmat: el => { const j = jobById(el.dataset.id); if (!j) return; const undo = snap(['jobs', 'items']), m = j.mats.find(x => x.id === el.dataset.m); if (m && m.used) undoUse(j, m.id); j.mats = j.mats.filter(x => x.id !== el.dataset.m); put('jobs', j); refreshSheet(); gone2(`${m ? m.name : 'Material'} removed.`, undo); },
  buymat: el => { const j = jobById(el.dataset.id), m = j && j.mats.find(x => x.id === el.dataset.m); if (!m) return; const short = round(num(m.qty) - onHand(m.name, m.size).qty); if (short > 0) buy(locById(j.loc) ? j.loc : (sortedLocs()[0] || {}).id, m, short); refreshSheet(); },
  usemats: el => { const j = jobById(el.dataset.id); if (!j) return; const r = useMaterials(j); refreshSheet(); toast(r.used ? `Took ${plural(r.used, 'material')} out of inventory.` : 'Nothing in stock to use yet.'); },
  undouse: el => { const j = jobById(el.dataset.id); if (!j) return; undoUse(j, el.dataset.m); refreshSheet(); toast('Put back in inventory.'); },
  deljob: el => { if (!isStaff()) return; if (!sure(el, 'Delete this job?', 'Delete', 'Its estimates, invoices and photos are deleted too.')) return; dropJobPhotos(el.dataset.id); portalDrop(el.dataset.id); invoicesOf(el.dataset.id).forEach(v => drop('invoices', v.id)); drop('jobs', el.dataset.id); closeSheet(); toast('Job deleted.'); },

  terms: el => { $('#vdue').value = addDays(num(el.dataset.n), $('#vdate').value || today()); paintTerms(); },
  copymats: () => copyFromJob(false),
  delline: el => { const was = DRAFT.lines.slice(); DRAFT.lines = DRAFT.lines.filter(l => l.id !== el.dataset.l); paintLines(); gone2('Line removed.', () => { DRAFT.lines = was; paintLines(); paintTotals(); }); },
  invstatus: el => {
    const v = invById(el.dataset.id); if (!v) return;
    v.status = el.dataset.s; delete v.paidOn;
    if (!v.num) v.num = nextNum(false);
    if (!v.sentOn) { v.sentOn = today(); logInv(v, 'Marked sent'); } else logInv(v, 'Marked unpaid');
    put('invoices', v); refreshSheet(); toast(`Invoice ${numTxt(v.num)} marked sent.`);
  },
  buyline: el => { const v = invById(el.dataset.id), l = v && v.lines.find(x => x.id === el.dataset.l); if (!l) return; const short = round(num(l.qty) - onHand(l.name, l.size).qty); if (short > 0) buy($('#buyloc').value, l, short); refreshSheet(); },
  buyall: el => {
    const v = invById(el.dataset.id), loc = $('#buyloc').value; if (!v || !locById(loc)) return;
    const j = jobById(v.jobId); let n = 0;
    v.lines.forEach(l => { const m = j && (j.mats || []).find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); if (m && m.used) return; const short = round(num(l.qty) - onHand(l.name, l.size).qty); if (short > 0) { addStock(loc, l, short); n++; } });
    refreshSheet(); toast(`Added ${plural(n, 'item')} to ${locName(loc)}.`);
  },
  delinv: el => {
    const v = invById(el.dataset.id); if (!v) return;
    if (!isQuote(v) && v.status !== 'void' && (v.payments || []).length) { toast('This invoice has payments. Void it instead, so the record stays.'); return; }
    if (!sure(el, `Delete ${v.num ? numTxt(v.num) : isQuote(v) ? 'this estimate' : 'this invoice'}?`)) return;
    if (!isQuote(v) && num(numDigits(v.num)) >= num(S.cfg.invUsed || 0)) { S.cfg.invUsed = num(numDigits(v.num)); putCfg(); }   // never hand out a deleted invoice's number again
    drop('invoices', el.dataset.id); closeTop(); toast(isQuote(v) ? 'Estimate deleted.' : 'Invoice deleted.');
  },
  docemail: el => {
    const d = docOf(el.dataset.doc); if (!d) return;
    if (scOn(false)) return docViaShortcut(d, el, false);
    if (isPhone() || !canDL()) { d.sent('emailed'); location.href = `mailto:${encodeURIComponent(d.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.emailFull)}`; return; }
    d.sent('emailed'); download(el, d.build, d.file);   // computer: save the PDF, then open the email to drag it into
    setTimeout(() => { location.href = `mailto:${encodeURIComponent(d.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.msg)}`; toast('PDF saved to Downloads. Drag it into the email.'); }, 900);
  },
  doctext: el => {
    let d = docOf(el.dataset.doc); if (!d) return;
    if (scOn(true) && d.phone) return docViaShortcut(d, el, true);
    if (!el.href) return;
    const j = d.key.startsWith('inv:') && d.kind !== 'Receipt' && jobById(d.obj.jobId);
    if (j && docPortalUrl(j, true)) { d = docOf(el.dataset.doc) || d; portalSent(j.id); }
    d.sent('texted'); location.href = el.href.replace(/body=.*$/, 'body=' + encodeURIComponent(d.textFull));
  },
  docdl: el => { const d = docOf(el.dataset.doc); if (d) download(el, d.build, d.file); },
  docmore: el => { const d = docOf(el.dataset.doc); if (!d) return; if (!canSend()) return d.copy(); d.sent('shared'); sendFile(el, d.build, d.file, d.msg, d.subject); },
  copyinv: el => { const v = invById(el.dataset.id); if (v) copyText(invoiceText(v), isQuote(v) ? 'Estimate copied.' : 'Invoice summary copied.'); },

  cart: cartSheet,
  viewmode: el => { try { localStorage.setItem('rp-view', el.dataset.v === 'simple' ? 'simple' : 'detailed'); } catch (e) { /* ok */ } $$('[data-act=viewmode]').forEach(b => b.setAttribute('aria-pressed', b === el)); const h = $('#viewhint'); if (h) h.textContent = viewHint(); render(); toast(SIMPLE() ? 'Simple view on.' : 'Detailed view on.'); },
  sqcheck: () => sqCheck(),
  sqretry: el => { SQ.err.delete(el.dataset.id); makeSqLink(el.dataset.id); },
  matsave: el => { const v = invById(el.dataset.id), n = r2(Math.max(0, num($('#mattot').value))); if (!v) return; const was = invTotals(v);
    if ($('#mattot').value.trim() === '' || n === was.mats) return toast('Materials total is unchanged.');
    if (n === was.matsAuto) delete v.matsTotal; else v.matsTotal = n;
    settle(v); logInv(v, `Materials total changed from ${usd(was.mats)} to ${usd(n)}`); put('invoices', v); render(); repaintTop(); toast(`Materials set to ${usd(n)}. New total ${usd(invTotals(v).total)}.`); },
  matreset: el => { const v = invById(el.dataset.id); if (!v) return; delete v.matsTotal; settle(v); logInv(v, 'Materials total reset to the parts list'); put('invoices', v); render(); repaintTop(); toast('Materials total matches the parts list again.'); },
  level: el => { const i = itemById(el.dataset.id); if (!i) return; i.level = el.dataset.v; if (i.level === 'out') i.qty = 0; else if (!num(i.qty)) i.qty = 1; put('items', i); render(); },
  ways: () => isOwner() && waysSheet(),
  matqty: el => { const j = jobById(el.dataset.id), m = j && (j.mats || []).find(x => x.id === el.dataset.m); if (!m || m.used) return; m.qty = Math.max(0, round(num(m.qty) + num(el.dataset.d))); if (!m.qty) j.mats = j.mats.filter(x => x !== m); put('jobs', j); refreshSheet(); },
  svcaddtask: () => { const n = $('#svtname').value.trim(); if (!n) { $('#svtname').focus(); return; } const u = $('#svtu').dataset.u, typed = num($('#svthrs').value); SVC.tasks.push({ id: uid(), name: n, diff: $('#svtdiff').value, hrs: typed ? toHrs(typed, u) : DIFF[$('#svtdiff').value].hrs, u: typed ? u : undefined }); $('#svtname').value = ''; $('#svthrs').value = ''; const tu = $('#svtu'); tu.dataset.u = 'min'; tu.textContent = 'Min'; $('#svtasks').innerHTML = svcTasksHTML(); $('#svtname').focus(); },
  svctaskunit: el => { const t = SVC && SVC.tasks.find(x => x.id === el.dataset.t); if (!t) return; t.u = unitOf(t) === 'h' ? 'min' : 'h'; $('#svtasks').innerHTML = svcTasksHTML(); },
  tuflip: el => { el.dataset.u = el.dataset.u === 'h' ? 'min' : 'h'; el.textContent = el.dataset.u === 'h' ? 'Hr' : 'Min'; },
  svcdeltask: el => { const was = SVC.tasks.slice(); SVC.tasks = SVC.tasks.filter(t => t.id !== el.dataset.t); $('#svtasks').innerHTML = svcTasksHTML(); gone2('Task removed.', () => { SVC.tasks = was; const x = $('#svtasks'); if (x) x.innerHTML = svcTasksHTML(); }); },
  pbitem: el => isStaff() && pbForm(el.dataset.n),
  pbnew: () => isStaff() && pbForm(),
  pbsize: () => { pbRead(); PBE.sizes.push({ z: '', p: '' }); refreshSheet(); },
  pbreset: () => { const p = S.cfg.prices || {}; PBE.sizes.forEach(z => { delete p[pbKey(PBE.builtin, z.z)]; }); S.cfg.prices = p; pbDone('Back to standard prices.'); },
  pbdel: el => { if (!sure(el, 'Delete this item from the Price Book?')) return; S.cfg.myItems = (S.cfg.myItems || []).filter(m => m.id !== PBE.id); pbDone('Item deleted from the price book.'); },
  vmatall: () => $$('.vmat').forEach(c => { c.checked = true; }),
  vmatnone: () => $$('.vmat').forEach(c => { c.checked = false; }),
  vmatuse: el => {
    const j = jobById(el.dataset.id); if (!j) return;
    const ids = $$('.vmat').filter(c => c.checked).map(c => c.value);
    const r = useMaterials(j, ids, true);
    (j.mats || []).forEach(m => { if (!m.used) m.skip = true; }); put('jobs', j);
    back(); refreshSheet();
    if (AFTER_VERIFY === j.id) { AFTER_VERIFY = null; invoiceJob(j); return; }
    toast('Job complete.' + (r.used ? ` Took ${plural(r.used, 'material')} out of inventory.` : ' Nothing taken out of inventory.'));
  },
  vmatskip: el => { back(); refreshSheet(); const j = jobById(el.dataset.id); if (j && AFTER_VERIFY === j.id) { AFTER_VERIFY = null; invoiceJob(j); return; } toast('Job complete. Materials left as they were.'); },
  completeinv: el => completeAndInvoice(el.dataset.id),
  completeonly: el => { const j = jobById(el.dataset.id); if (!j) return; j.status = 'done'; j.doneOn = j.doneOn || today(); put('jobs', j); render(); refreshSheet();
    if ((j.mats || []).some(m => !m.used && !m.skip)) { openSheet(() => verifyMatsSheet(j.id), { tag: 'verify' }); return; } toast('Job complete.'); },
  saveclose: el => { const m = el.dataset.inv && $('#mattot'), v = m && invById(el.dataset.inv);
    if (v && Math.abs(r2(num(m.value)) - r2(invTotals(v).mats)) > 0.004) { const b = document.querySelector('[data-act=matsave]'); if (b) A.matsave(b); }
    if (STACK.length > 1) back(); else closeSheet(); toast('Saved.'); },
  remind: el => { const v = invById(el.dataset.id); if (!v) return; if (!readOnly) { v.remindedOn = today(); logInv(v, 'Payment reminder sent by text'); put('invoices', v); }
    const j = jobById(v.jobId), url = docPortalUrl(j, true); if (url) portalSent(j.id);
    location.href = el.href.replace(/body=.*$/, 'body=' + encodeURIComponent(reminderText(v, url))); },
  vdetail: el => { $('#vdetail').value = el.dataset.k; $$('[data-act=vdetail]').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  jcres: el => { const h = $('#jcsel'); if (!h) return; h.value = el.dataset.id; C.jcpick(h); $('#jcq').value = ''; $('#jcres').innerHTML = ''; $('#jcold').classList.add('picked'); },
  reqcust: el => { const j = jobById(el.dataset.id); if (!j || !j.customer) return; linkCustomer(j, ''); const c = S.customers.find(x => x.id === j.customerId); if (c && !c.email && j.email) { c.email = j.email; put('customers', c); } put('jobs', j); refreshSheet(); toast(`${j.customer} saved to Customers.`); },
  jsres: el => { const h = $('#jt'); if (!h) return; h.value = el.dataset.id; const f = S.flat.find(x => x.id === el.dataset.id); $('#jscard').innerHTML = f ? jsCard(f) : ''; $('#jsq').value = ''; $('#jsres').innerHTML = ''; $('#jsold').classList.add('picked'); C.formtemplate(h); },
  jschange: () => { const h = $('#jt'); if (!h) return; h.value = ''; $('#jscard').innerHTML = ''; $('#jsold').classList.remove('picked'); $('#jsq').focus(); $('#jsres').innerHTML = jsResults(''); },
  jsmode: el => {
    const b = $('#jsbox'); if (!b) return; const v = el.dataset.v, q = $('#jsq') ? $('#jsq').value.trim() : '';
    b.dataset.mode = v; $$('.viewseg [data-act=jsmode]', b).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v));
    if ($('#jsres')) $('#jsres').innerHTML = '';
    if (v === 'new') { if (q && !$('#jsname').value.trim()) $('#jsname').value = q; $('#jsname').focus(); }
    else if (v === 'once') { if (q && !$('#jsonce').value.trim()) $('#jsonce').value = q; $('#jsonce').focus(); }
    if (v !== 'old' && $('#jsq')) $('#jsq').value = '';
  },
  jcchange: () => { const h = $('#jcsel'); if (!h) return; h.value = ''; C.jcpick(h); $('#jcold').classList.remove('picked'); $('#jcq').focus(); },
  jcmode: el => { const b = $('#jcbox'); if (!b) return; b.dataset.mode = el.dataset.v; $$('.viewseg [data-act=jcmode]', b).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === el.dataset.v)); if (el.dataset.v === 'new' && $('#jcid').value) { $('#jcid').value = ''; $('#jcsel').value = ''; $('#jccard').innerHTML = ''; ['jcust', 'jphone', 'jemail', 'jaddr'].forEach(id => { $('#' + id).value = ''; }); } if (el.dataset.v === 'new') { $('#jcold') && $('#jcold').classList.remove('picked'); const q = $('#jcq'); if (q && q.value.trim() && !$('#jcust').value.trim()) $('#jcust').value = q.value.trim(); if (q) q.value = ''; $('#jcres') && ($('#jcres').innerHTML = ''); $('#jcust').focus(); } },
  cartview: el => { CART.view = ['got', 'stores'].includes(el.dataset.v) ? el.dataset.v : 'need'; refreshSheet(); },
  newstore: () => isStaff() && storeForm(''), editstore: el => isStaff() && storeForm(el.dataset.id),
  delstore: el => { if (!isOwner() || !sure(el, 'Delete this store?')) return; S.cfg.stores = stores().filter(x => x.id !== el.dataset.id); putCfg(); back(); refreshSheet(); toast('Store deleted.'); },
  cartundo: el => {
    const g = buysRecent().find(x => x.id === el.dataset.id); if (!g) return;
    const row = S.items.find(x => x.loc === g.loc && keyOf(x.name, x.size) === keyOf(g.name, g.size));
    if (row) { row.qty = round(Math.max(0, num(row.qty) - g.qty)); put('items', row); }
    drop('buys', g.id); refreshSheet(); render(); toast('Undone. It’s back in the Cart.');
  },
  buyneed: el => { const n = toBuy().find(x => x.key === el.dataset.k); if (n) buy($('#buyloc').value, n, n.short); refreshSheet(); },
  cartadd: () => cartAddForm(),
  cartdel: el => { drop('buys', el.dataset.id); refreshSheet(); cartFilter(); paintCartBadge(); toast('Removed from the cart.'); },
  copyshop: () => { const { need, low, added } = cartLists(); copyText(`${S.cfg.company} shopping list\n` + [...added.map(a => `- ${a.qty} ${a.unit || 'ea'} ${a.name}${a.size ? ', ' + a.size : ''}${a.note ? ' (' + a.note + ')' : ''}`), ...need.map(n => `- ${n.short} ${n.unit} ${n.name}${n.size ? ', ' + n.size : ''} (for jobs)`), ...low.map(i => `- ${restockQty(i)} ${i.unit || 'ea'} ${i.name}${i.size ? ', ' + i.size : ''} (restock ${locName(i.loc)})`)].join('\n'), 'Shopping list copied.'); },
  move: el => {
    const i = itemById(el.dataset.id), to = $('#moveto').value, q = Math.min(num($('#moveqty').value), num(i ? i.qty : 0));
    if (!i || !locById(to) || q <= 0) { toast('Enter how many to move.'); return; }
    i.qty = round(num(i.qty) - q); put('items', i); addStock(to, i, q); closeSheet(); toast(`Moved ${q} to ${locName(to)}.`);
  },
  delitem: el => { if (!sure(el, 'Delete this item?')) return; drop('items', el.dataset.id); closeSheet(); toast('Item deleted.'); },
  delloc: el => { if (!sure(el, 'Delete this inventory?', 'Delete', 'Every item in it is deleted too.')) return; const id = el.dataset.id; S.items.filter(i => i.loc === id).forEach(i => drop('items', i.id)); drop('locs', id); UI.loc = 'all'; saveUI(); closeSheet(); toast('Inventory deleted.'); },

  pkpick: el => { const id = el.dataset.pid, p = PK[id], it = FLAT[+el.dataset.i]; if (!p || !it) return; Object.assign(p, { c: it.ci, s: it.si, i: it.fi, z: it.sizes[0].z, query: '' }); pkPaint(id); if (p.onPick) p.onPick(); const q = document.getElementById(id + '-q'); if (q) q.focus({ preventScroll: true }); },
  pkadd: el => { const id = el.dataset.pid, val = pkValue(id); if (!val) { toast('Pick an item, or choose Other and type its name.'); return; } if (val.qty <= 0) { toast('Enter a quantity.'); return; } Object.assign(PK[id], { i: '', z: '', q: 1, custom: '' }); if (PKCB[id]) PKCB[id](val); pkPaint(id); },

  pdfbiz: el => download(el, businessPDF, 'Rowland-Plumbing-services.pdf'),
  copybiz: () => copyText($('#bizmsg').value, 'Message copied. Paste it into a text or email.'),
  loadsample: el => { if ((S.jobs.length || S.items.length) && !sure(el, 'Replace everything with sample data?', 'Replace')) return; replaceAll(sampleData()); cloudEmpty = false; closeSheet(); toast('Sample data loaded.'); },
  wipeask: el => isOwner() && wipeSheet(el && el.dataset.k),
  startfresh: () => { replaceAll(freshData(tplServices(), { ...DEF_CFG, ...S.cfg })); cloudEmpty = false; UI.loc = 'all'; render(); toast('Ready for your first real job.'); }
};

/* C: selects and checkboxes that save as soon as they change. */
const C = {
  jobstatus: el => {
    const j = jobById(el.dataset.id); if (!j) return;
    if (el.value === 'scheduled' && !j.start) { el.value = j.status; askJobDate(j); return; }
    j.status = el.value; jobAuto(j); stampArrival(j); const msg = `Status set to ${JOB_STATUS[j.status]}.`;
    if (j.status === 'done') j.doneOn = j.doneOn || today(); else delete j.doneOn;
    put('jobs', j); refreshSheet();
    if (j.status === 'done' && (j.mats || []).some(m => !m.used)) { openSheet(() => verifyMatsSheet(j.id), { tag: 'verify' }); return; }
    toast(j.status === 'done' ? 'Job complete.' : msg);
  },
  svctaskhrs: el => { const t = SVC && SVC.tasks.find(x => x.id === el.dataset.t); if (t) { const u = unitOf(t); t.hrs = toHrs(el.value, u); t.u = u; $('#svtasks').innerHTML = svcTasksHTML(); } },
  svcmatqty: el => { const m = SVC && SVC.mats.find(x => x.id === el.dataset.m); if (m) { m.qty = num(el.value) || 1; $('#svmats').innerHTML = svcMatsHTML(); } },
  tasktoggle: el => {
    const j = jobById(el.dataset.id), t = j && j.tasks.find(x => x.id === el.dataset.t); if (!t) return;
    const undo = el.checked ? snap(['jobs']) : null; t.done = el.checked;
    if (t.done) t.doneAt = new Date().toISOString(); else delete t.doneAt;   // the customer page shows when each task was finished
    put('jobs', j); refreshSheet();
    if (t.done && progress(j).pct === 100 && j.status !== 'done') toastUndo('All tasks done. Set the job to Completed to wrap it up.', undo);
    else if (undo) toastUndo('Task checked off.', undo);
  },
  jobtemplate: el => { const j = jobById(el.dataset.id); if (!j || !el.value) return; const f = applyTemplate(j, el.value); put('jobs', j); toast(`Added ${f ? f.name : 'the service'}.`); refreshSheet(); },
  jobcust: el => { const c = custById(el.value); if (!c) return; $('#jcust').value = c.name; $('#jphone').value = c.phone || ''; if (c.address && !$('#jaddr').value.trim()) $('#jaddr').value = c.address; },
  restockloc: el => { UI.restockLoc = el.value; refreshSheet(); },
  repperiod: el => { repRange(); REP.period = el.value; refreshSheet(); },
  repdates: () => { REP.from = $('#repfrom').value; REP.to = $('#repto').value; refreshSheet(); },
  invtot: () => paintTotals(),
  itemkind: el => { const p = PK.item; if (!p) return; Object.assign(p, { kind: el.value, c: '', s: '', i: '', z: '', query: '', custom: '' }); pkPaint('item'); const f = $('#iserialf'); if (f) f.hidden = el.value === 'material'; const l = $('#ilenf'); if (l) l.hidden = el.value !== 'material'; },
  cartcheck: el => {
    if (!el.checked) return;
    const undo = snap(['items', 'buys']), nb = (S.buys || []).length; LAST_TOAST = '';
    const row = el.closest('.crow'); if (row) row.classList.add('ticking');
    C.cartbuy(el);
    if ((S.buys || []).length > nb) { el.disabled = true; toastUndo(LAST_TOAST || 'Checked off.', undo); } else if (row) row.classList.remove('ticking');
  },
  cartbuy: el => {
    const k = el.dataset.k, q = num(($('#' + cartId(k)) || {}).value), val = sfx => (($('#' + cartId(k) + sfx) || {}).value || '').trim();
    const extra = row => { if (!row) return; if (num(val('-c'))) row.cost = r2(val('-c')); if (num(val('-l'))) row.len = num(val('-l')); if (val('-b')) row.bin = val('-b'); put('items', row); };
    if (q <= 0) { el.checked = false; toast('Enter how many you picked up.'); return; }
    if (k.startsWith('job:')) {
      const n = toBuy().find(x => x.key === k.slice(4)), loc = $('#buyloc').value; if (!n) return;
      if (!buy(loc, n, q)) { el.checked = false; return; }
      extra(S.items.find(x => x.loc === loc && keyOf(x.name, x.size) === n.key));
      if (q > n.short) toast(`Added ${q} to ${locName(loc)}: ${n.short} for the job, ${round(q - n.short)} extra in stock.`);
      logBuy({ name: n.name, size: n.size, unit: n.unit, qty: q, loc }, 'job', n.jobs);
    } else if (k.startsWith('add:')) {
      const a = cartAdded().find(x => x.id === k.slice(4)), loc = (sortedLocs()[0] || {}).id; if (!a) return;
      if (!buy(loc, { name: a.name, size: a.size, unit: a.unit }, q)) { el.checked = false; return; }
      extra(S.items.find(x => x.loc === loc && keyOf(x.name, x.size) === keyOf(a.name, a.size)));
      const { want: _w, ...g } = a; put('buys', { ...g, qty: q, loc, on: today(), ts: Date.now(), why: 'manual', by: meId(), byName: me().name });
    } else {
      const i = itemById(k.slice(4)); if (!i) return;
      i.qty = round(num(i.qty) + q); if (trackOf(i) === 'level') i.level = 'full'; extra(i); put('items', i); toast(trackOf(i) === 'level' ? `${i.name} marked Full.` : `Added ${q}${i.unit && i.unit !== 'ea' ? ' ' + i.unit : ''} to ${locName(i.loc)}.`);
      logBuy({ name: i.name, size: i.size, unit: i.unit, qty: q, loc: i.loc }, 'restock');
    }
    setTimeout(() => { refreshSheet(); render(); }, TICK_MS);
  },
  jcpick: el => { const c = custById(el.value); $('#jcid').value = c ? c.id : ''; $('#jcust').value = c ? c.name : ''; $('#jphone').value = c ? fmtPhone(c.phone) || c.phone || '' : ''; $('#jemail').value = c ? c.email || '' : ''; $('#jaddr').value = c ? c.address || '' : ''; $('#jccard').innerHTML = c ? jcCard(c) : ''; },
  tmrole: el => { const f = $('#tmrolehint'); if (f) f.textContent = ROLE_HINT[el.value] || ''; },
  omwwho: el => { OMW.who = el.value; refreshSheet(); },
  omwmins: el => { OMW.mins = num(el.value) || 30; refreshSheet(); },
  pickflat: el => { const f = S.flat.find(x => x.id === el.value); el.value = ''; if (!f) return; readDraft(); DRAFT.fees.push({ id: uid(), name: f.name, amount: f.price }); paintFees(); paintTotals(); toast(`Added ${f.name}.`); },
  formtemplate: el => { const t = $('#jtitle'), f = S.flat.find(x => x.id === el.value); if (f && (!t.value.trim() || t.dataset.auto)) { t.value = f.name; t.dataset.auto = '1'; } },
  invdate: () => { const on = $('#vterms [aria-pressed=true]'); if (on && $('#vdate').value) $('#vdue').value = addDays(num(on.dataset.n), $('#vdate').value); paintTerms(); },
  invdue: () => paintTerms(),
  invjob: () => { dealForJob(); if ($('#invform').dataset.new && !DRAFT.lines.length) copyFromJob(true); else { readDraft(); paintJobHint(); paintTotals(); } }
};
C.pbcat = el => { pbRead(); const c = CATALOG.find(x => x[1] === el.value); PBE.cat = el.value; PBE.sub = c ? c[2][0][0] : ''; refreshSheet(); };
const CLERK_BLOCK = new Set(['newjob', 'editjob', 'deljob', 'calnew', 'completeinv', 'completeonly', 'addtask', 'deltask', 'delmat', 'usemats', 'undouse', 'vmatuse', 'vmatskip', 'matqty', 'newitem', 'delitem', 'qty', 'level', 'move', 'restock', 'buyline', 'buyall', 'buyneed', 'newsvc', 'delsvc', 'svc', 'shiftjob', 'clock', 'photo', 'delphoto', 'addreceipt', 'delreceipt', 'newequip', 'delequip', 'pbnew', 'pbdel', 'pbreset', 'catedit', 'catadd', 'cartundo', 'newstore', 'delstore', 'editstore', 'editloc', 'delloc', 'newloc', 'addflat', 'delflat']);
const CLERK_FORMS = new Set(['svcform', 'itemform', 'locform', 'equipform']);
const CLERK_CHANGE = new Set(['cartcheck', 'jobstatus', 'tasktoggle', 'jobtemplate']);
/* These save into Settings, which only the owner's sign-in can change. For anyone else they would look saved and then vanish. */
const OWNER_SAVES = new Set(['pbnew', 'pbdel', 'pbreset']);
const ownerName = () => S.cfg.owner ? firstName(S.cfg.owner) : 'the owner';
const ownerOnlyMsg = () => toast(`Only ${ownerName()} can change the Price Book.`);
const CHANGE_SAVES = new Set(['cartcheck', 'jobstatus', 'tasktoggle', 'jobtemplate']);
const viewOnly = () => { toast('You have view-only access. Ask the owner for edit access to make changes.'); };

/* F: form submits. */
/* Keep a job's material list in step with what its invoice bills. */
function syncJobMats(j, v) {
  j.mats = j.mats || [];
  (v.lines || []).forEach(l => { const m = j.mats.find(x => keyOf(x.name, x.size) === keyOf(l.name, l.size)); if (!m) j.mats.push({ id: uid(), name: l.name, size: l.size, qty: num(l.qty), unit: l.unit, used: false }); else if (!m.used && num(l.qty) > num(m.qty)) m.qty = num(l.qty); });
}
const F = {
  waysform: () => { Object.assign(S.cfg, readPayFields()); putCfg(); back(); refreshSheet(); render(); toast('Ways to pay saved.'); },
  pbform: () => {
    pbRead();
    if (PBE.builtin) {
      const p = S.cfg.prices = { ...(S.cfg.prices || {}) };
      PBE.sizes.forEach(z => { const k = pbKey(PBE.builtin, z.z); if (String(z.p).trim() === '' || num(z.p) === z.base) delete p[k]; else p[k] = r2(z.p); });
      return pbDone('Your prices are saved.');
    }
    if (!PBE.n) { toast('Give the item a name.'); return; }
    const clash = catalogItem(PBE.n); if (clash && clash.mine !== PBE.id) { toast('That name is already in the price book. Tap it to set your price.'); return; }
    PBE.sizes = PBE.sizes.filter((z, i) => i === 0 || z.z || String(z.p).trim()).map(z => ({ z: z.z, p: r2(z.p) }));
    const list = (S.cfg.myItems || []).filter(m => m.id !== PBE.id); list.push(PBE); S.cfg.myItems = list;
    pbDone('Added to the price book.');
  },
  equipform: f => {
    const base = (EQP && EQP.base) || {};
    put('equip', { ...base, id: f.dataset.id, kind: $('#ekind').value, brand: $('#ebrand').value.trim(), model: $('#emodel').value.trim(), serial: $('#eserial').value.trim(), installed: $('#einst').value, warranty: $('#ewar').value, notes: $('#enotes').value.trim(), photo: safeImg(EQP && EQP.photo) });
    EQP = null; back(); toast('Equipment saved.');
  },
  svcform: () => {
    const name = $('#svname').value.trim(); if (!name) { $('#svname').focus(); return; }
    put('flat', { ...SVC, name, price: r2($('#svprice').value), hrs: num($('#svhrs').value) || '', note: $('#svnote').value.trim() });
    SVC = null; back(); toast('Service saved.');
  },
  punchform: f => {
    if (!isOwner()) return;
    const tin = new Date($('#pin').value), tout = $('#pout').value ? new Date($('#pout').value) : null;
    if (isNaN(tin)) { $('#pin').focus(); return; }
    if (tout && tout <= tin) { toast('Clock out has to be after clock in.'); $('#pout').focus(); return; }
    const brk = Math.max(0, Math.round(num($('#pbrk').value)));
    if (tout && brk * 6e4 >= tout - tin) { toast('The break is longer than the shift.'); $('#pbrk').focus(); return; }
    const id = f.dataset.id, ex = id && punches().find(x => x.id === id);
    const rec = { ...(ex || { id: uid(), who: f.dataset.who }), in: tin.toISOString(), out: tout ? tout.toISOString() : undefined, edited: true };
    if (!ex || brk !== breakMins(ex)) { rec.breakMin = brk; rec.breaks = []; }
    if (!rec.out) { delete rec.out; if (punches().some(x => x.who === rec.who && !x.out && x.id !== rec.id)) { toast('They already have an open shift. Add a clock out time.'); return; } }
    put('punches', rec); back(); repaintTop(); render(); toast(ex ? 'Time updated.' : 'Time added.');
  },
  wipeform: async () => {
    if (!isOwner()) return;
    const val = $('#wipepass').value, msg = t => { const el = $('#wipemsg'); if (el) el.textContent = t; };
    if (!val) { msg('Enter your password.'); return; }
    if (SB.client && SB.session) {
      msg('Checking your password…');
      const { error } = await SB.client.auth.signInWithPassword({ email: SB.session.user.email, password: val });
      if (error) { msg('That password isn’t right. Nothing was erased.'); $('#wipepass').value = ''; return; }
    } else if (val.trim().toUpperCase() !== 'ERASE') { msg('Type ERASE to confirm. Nothing was erased.'); return; }
    doWipe();
  },
  inviteform: () => {
    const v = id => (($('#' + id) || {}).value || '').trim();
    const name = v('tmname'), phone = v('tmphone'), email = v('tmemail');
    if (!name) { $('#tmname').focus(); return; }
    if (!phone && !email) { toast('Add a phone number or email so you can send the invite.'); $('#tmemail').focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('That email doesn’t look right.'); $('#tmemail').focus(); return; }
    const role = ROLES.includes($('#tmrole').value) ? $('#tmrole').value : 'Crew';
    const was = team().some(m => m.id === INV.id), m = { ...INV, name, phone, email, contact: email || phone, address: v('tmaddr'), empType: v('tmemp'), notes: v('tmnotes'), role, pay: num(v('tmpay')) || '', hired: v('tmhire'), docs: Object.fromEntries(PAPERS.map(([k]) => [k, !!($('#tmdoc-' + k) || {}).checked])) };
    saveTeam(was ? team().map(x => x.id === m.id ? m : x) : [...team(), m]);
    if (was) { back(); toast('Saved.'); return; }
    back(); inviteForm(m.id); toast('Crew member added. Send the invite by email or text.');
  },
  authform: () => {
    const em = ($('#authemail') || { value: '' }).value.trim(), pw = $('#authpass').value; AUTH.email = em; AUTH.msg = ''; AUTH.err = '';
    if (AUTH.mode === 'reset') { if (pw.length < 8) { AUTH.err = 'Use a password with at least 8 characters.'; paintAuth(); return; } supaAuth('reset', '', pw).then(r => { AUTH.err = r.err || ''; if (r.err) paintAuth(); }); return; }
    if (AUTH.mode === 'up' && !($('#authname').value || '').trim()) AUTH.err = 'Add your name.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) AUTH.err = 'That email doesn’t look right.';
    else if (pw.length < (AUTH.mode === 'up' ? 8 : 1)) AUTH.err = AUTH.mode === 'up' ? 'Use a password with at least 8 characters.' : 'Enter your password.';
    else if (SB.client && !AUTH.preview) {
      const btn = $('#authform button[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'One moment…'; }
      supaAuth(AUTH.mode, em, pw, ($('#authname') || {}).value ? $('#authname').value.trim() : '').then(r => { AUTH.err = r.err || ''; AUTH.msg = r.msg || ''; if (r.err || r.msg) paintAuth(); });
      return;
    }
    else AUTH.msg = 'Accounts switch on once RP Manager is connected to its shared database. Tap Continue to use the app on this phone for now.';
    paintAuth();
    if (AUTH.msg) { const f = $('#authform'); if (f && !$('[data-act=authskip]')) f.insertAdjacentHTML('afterend', '<button class="btn" data-act="authskip">Continue</button>'); }
  },
  storeform: f => {
    if (!isOwner()) return; const name = $('#stname').value.trim(); if (!name) { $('#stname').focus(); return; }
    const id = f.dataset.id || uid(), x = { id, name, address: $('#staddr').value.trim(), phone: $('#stphone').value.trim(), web: $('#stweb').value.trim(), notes: $('#stnotes').value.trim(), email: ($('#stemail') || {}).value ? $('#stemail').value.trim() : '', acct: ($('#stacct') || {}).value ? $('#stacct').value.trim() : '' };
    S.cfg.stores = stores().filter(s => s.id !== id).concat(x); putCfg(); back(); refreshSheet(); toast(f.dataset.id ? 'Store saved.' : 'Store added.');
  },
  custform: f => {
    const name = $('#cname').value.trim(); if (!name) { $('#cname').focus(); return; }
    const old = f.dataset.id ? custById(f.dataset.id) : null, saved = old && !old.virtual;
    if (S.customers.some(c => nameKey(c.name) === nameKey(name) && !(saved && c.id === old.id))) { toast('There’s already a customer with that name.'); return; }
    const jobs = old ? custJobs(old) : [];
    const c = { ...(saved ? realCust(old.id) : { id: uid(), ts: Date.now() }), name, phone: $('#cphone').value.trim(), email: $('#cemail').value.trim(), address: $('#caddr').value.trim(), notes: $('#cnotes').value.trim() };
    if ($('#cref') && isStaff()) {
      const rn = $('#cref').value.trim(), r = rn && S.customers.find(x => nameKey(x.name) === nameKey(rn) && x.id !== c.id);
      if (rn && !r) { toast('Referred By has to be an existing customer. Pick one from the list, or leave it blank.'); $('#cref').focus(); return; }
      if (r) { if (c.refBy !== r.id) delete c.refOn; c.refBy = r.id; } else { delete c.refBy; delete c.refOn; }
    }
    put('customers', c);
    jobs.forEach(j => { if (j.customerId === c.id && j.customer === c.name) return; j.customerId = c.id; j.customer = c.name; if (c.phone && !j.phone) j.phone = c.phone; put('jobs', j); });
    STACK.pop(); if (STACK.length && STACK[STACK.length - 1].tag === 'cust') STACK.pop();
    openCust(c.id); toast('Customer saved.');
  },
  jobform: f => {
    const ex = jobById(f.dataset.id), j = ex || { id: f.dataset.id, ts: Date.now(), tasks: [], mats: [] }, hadStart = ex ? ex.start : '';
    const sm = $('#jsbox') ? $('#jsbox').dataset.mode : '', once = sm === 'once' ? { name: $('#jsonce').value.trim().slice(0, 120), price: r2($('#jsoprice').value) || '', hrs: num($('#jsohrs').value) || '' } : null;
    if ($('#jcbox') && $('#jcbox').dataset.mode === 'old' && !$('#jcid').value && !ex) { toast('Choose a customer, or tap New Customer.'); $('#jcq').focus(); return; }
    if ($('#jstat').value === 'scheduled' && !$('#jstart').value && $('#jstat').dataset.touched) { toast('Add a start date to schedule this job.'); $('#jstart').focus(); return; }
    if (sm === 'once' && !once.name) { toast('Say what the one-time job is, or pick a service.'); $('#jsonce').focus(); return; }
    if (sm === 'new') {
      const nm = $('#jsname').value.trim(); if (!nm) { toast('Name the new service, or pick an existing one.'); $('#jsname').focus(); return; }
      if (S.flat.some(x => nameKey(x.name) === nameKey(nm))) { toast('There’s already a service with that name. Pick it under Existing.'); $('#jsname').focus(); return; }
      const nf = { id: uid(), ts: Date.now(), name: nm, price: r2($('#jsprice').value), hrs: num($('#jshrs').value) || '', note: $('#jsnote').value.trim(), tasks: [], mats: [] };
      put('flat', nf); $('#jt').value = nf.id;
    }
    if (sm === 'once') $('#jt').value = $('#jt').dataset.was || '';
    const svc = $('#jt') && $('#jt').value !== ($('#jt').dataset.was || '') && S.flat.find(x => x.id === $('#jt').value), cust = $('#jcust').value.trim();
    const autoT = !$('#jtitle').value.trim() || $('#jtitle').dataset.auto;
    const title = (once && autoT ? once.name : '') || (svc && $('#jtitle').dataset.auto ? svc.name : $('#jtitle').value.trim()) || (svc ? svc.name : ex ? ex.title : cust ? `Service call, ${cust}` : 'Service call');
    let start = $('#jstart').value, end = $('#jend').value; if (start && end && end < start) end = start;
    if (start && !end) end = plusHrs(start, (svc && num(svc.hrs)) || (once && num(once.hrs)) || 2);
    Object.assign(j, { title, customer: $('#jcust').value.trim(), phone: $('#jphone').value.trim(), address: $('#jaddr').value.trim(), desc: $('#jdesc').value.trim(), status: $('#jstat').value, urgent: $('#jurgent').checked, loc: $('#jloc').value, start, end, crew: $$('[data-crew]', f).length ? $$('[data-crew][aria-pressed=true]', f).map(b => b.dataset.crew) : (j.crew || []) });
    if (!ex && $('#jt') && $('#jt').value) applyTemplate(j, $('#jt').value);
    if (ex && $('#jt') && $('#jt').value && $('#jt').value !== ($('#jt').dataset.was || '')) swapService(j, $('#jt').value);
    /* One-time: the description goes on this job as its task, and a price goes on its invoice. Nothing is saved as a service. */
    if (once) {
      const was = j.once; j.once = once;
      if (!was) { if (ex) { j.tasks = (j.tasks || []).filter(t => t.done); j.mats = (j.mats || []).filter(m => m.used); } delete j.svcId; }
      const t = (j.tasks || []).find(x => !x.done && was && x.name === was.name);
      if (t) Object.assign(t, { name: once.name, hrs: num(once.hrs) || t.hrs }); else if (!(j.tasks || []).some(x => x.name === once.name)) j.tasks = (j.tasks || []).concat({ id: uid(), name: once.name, diff: 'e', hrs: num(once.hrs) || 1, done: false });
    } else if (j.once && j.svcId) delete j.once;
    if (!$('#jstat').dataset.touched && j.status === 'request' && start && start !== hadStart) j.status = 'scheduled';   // adding a date schedules a request, unless the status was picked
    if (!start && j.status === 'scheduled') j.status = 'request';   // no date, not scheduled (date cleared, status not picked)
    stampArrival(j);
    linkCustomer(j, $('#jcid').value);
    if (!ex && $('#jplan') && isYm($('#jplan').value)) j.plan = $('#jplan').value;
    if ($('#jplanon')) { const pp = planOf(j.customerId && realCust(j.customerId)); if (!$('#jplanon').checked) delete j.plan; else if (!isYm(j.plan) && pp) j.plan = pp.next; }
    const em = ($('#jemail') || {}).value ? $('#jemail').value.trim() : '', jc = j.customerId && S.customers.find(x => x.id === j.customerId);
    if (jc && em && !jc.email) { jc.email = em; put('customers', jc); }
    jobAuto(j);
    if (j.status === 'done') { j.doneOn = j.doneOn || today(); useMaterials(j); } else delete j.doneOn;
    put('jobs', j);
    if (inJob()) { back(); render(); toast('Job saved.'); return; }
    closeSheet(); if (UI.tab !== 'jobs') go('jobs'); openJob(j.id); toast('Job saved.');
  },
  invform: () => {
    readDraft();
    const j = jobById(DRAFT.jobId); if (!j) { toast('Choose the job this is for.'); $('#vjob').focus(); return; }
    const q = isQuote(DRAFT), old = invById(DRAFT.id);
    DRAFT.lines = DRAFT.lines.filter(l => num(l.qty) > 0);
    if (DRAFT._ls !== undefined && DRAFT._ls !== invTotals({ ...DRAFT, matsTotal: '' }).mats) delete DRAFT.matsTotal;
    delete DRAFT._ls;
    DRAFT.options = q ? (DRAFT.options || []).filter(o => String(o.name || '').trim()).map(o => ({ id: o.id, name: String(o.name).trim(), amount: r2(o.amount) })) : [];
    DRAFT.fees = (DRAFT.fees || []).filter(f => String(f.name || '').trim() || num(f.amount)).map(f => ({ id: f.id, name: String(f.name || '').trim(), amount: r2(f.amount) }));
    DRAFT.num = DRAFT.num ? normNum(DRAFT.num, q) : nextNum(q);
    if (!q && DRAFT.num && S.invoices.some(x => x.id !== DRAFT.id && !isQuote(x) && numDigits(x.num) === numDigits(DRAFT.num))) { toast(`Invoice ${numTxt(DRAFT.num)} already exists. Each invoice needs its own number.`); $('#vnum').focus(); return; }
    if (DRAFT.status === 'paid') DRAFT.paidOn = DRAFT.paidOn || today(); else delete DRAFT.paidOn;
    settle(DRAFT);
    if (!q && !DRAFT.sentOn) DRAFT.sentOn = today();
    logInv(DRAFT, !old ? (q ? 'Estimate created' : 'Invoice created') : !q ? `Edited after sending, total ${usd(invTotals(old).total)} to ${usd(invTotals(DRAFT).total)}` : 'Edited');
    const v = clone(DRAFT); put('invoices', v);
    const stay = inJob(), shown = msg => { if (stay) { back(); render(); } else { closeSheet(); if (UI.tab !== 'invoices') go('invoices'); openInv(v.id); } toast(msg); };
    if (q) { shown(stay ? 'Estimate saved. It’s on this job.' : 'Estimate saved.'); return; }
    syncJobMats(j, v);
    put('jobs', j); shown(`Invoice${v.num ? ' ' + numTxt(v.num) : ''} saved. Its materials are on the job too.`);
  },
  locform: f => {
    const name = $('#lname').value.trim(); if (!name) { $('#lname').focus(); return; }
    const l = { ...(locById(f.dataset.id) || { id: f.dataset.id, ts: Date.now() }), name, type: $('#ltype').value, note: $('#lnote').value.trim() };
    put('locs', l); UI.loc = l.id; saveUI(); closeSheet(); if (UI.tab !== 'inventory') go('inventory'); toast('Inventory saved.');
  },
  itemform: f => {
    const val = pkValue('item'); if (!val) { toast('Pick an item, or choose Other and type its name.'); return; }
    const id = f.dataset.id, loc = $('#iloc').value;
    const fields = { loc, name: val.name, size: val.size, qty: round(Math.max(0, val.qty)), unit: val.unit, cat: val.cat, sub: val.sub, min: num($('#imin').value), len: num($('#ilen').value), kind: $('#ikind').value, track: ($('#itrack') || {}).value || '', serial: ($('#iserial') || {}).value || '', cost: num($('#icost').value) || val.price, bin: $('#ibin').value.trim() };
    const same = S.items.find(x => x.id !== id && x.loc === loc && keyOf(x.name, x.size) === keyOf(val.name, val.size));
    if (id) { if (same) { toast(`${locName(loc)} already has this item. Use Move to combine them.`); return; } put('items', { ...itemById(id), ...fields }); toast('Item saved.'); }
    else if (same) { same.qty = round(num(same.qty) + fields.qty); if (fields.min) same.min = fields.min; if (fields.bin) same.bin = fields.bin; put('items', same); toast(`Added ${fields.qty} to the ${val.name} already in ${locName(loc)}.`); }
    else { put('items', { id: uid(), ...fields }); toast(`Added to ${locName(loc)}.`); }
    closeSheet();
  },
  acctform: () => {
    const name = $('#acname').value.trim(), phone = $('#acphone').value.trim(), address = $('#acaddr').value.trim();
    if (!name) { $('#acname').focus(); return; }
    if (isOwner()) { Object.assign(S.cfg, { owner: name, ownerPhone: phone, ownerAddress: address }); putCfg(); }
    put('profiles', { ...profileOf(meId()), id: meId(), name, phone, address, ts: Date.now() });
    back(); refreshSheet(); render(); toast('Account saved.');
  },
  bizform: () => {
    if (!isOwner()) return;
    const web = $('#cwe').value.trim();
    Object.assign(S.cfg, { legal: $('#clegal').value.trim(), company: $('#cco').value.trim() || BIZ.company, owner: $('#cow').value.trim(), phone: $('#cph').value.trim(), email: $('#cem').value.trim(), web: /^https:\/\//.test(web) ? web : BIZ.web, area: $('#car').value.trim(), homeAddr: ($('#chome') || {}).value ? $('#chome').value.trim() : (S.cfg.homeAddr || ''), license: $('#cli').value.trim(), fein: $('#cfein').value.trim(), flDoc: $('#cfldoc').value.trim(), ficName: $('#cficname').value.trim(), ficReg: $('#cficreg').value.trim(), rtId: $('#crtid').value.trim() });
    { const rv = ($('#crev') || {}).value; if (rv != null) S.cfg.review = /^https:\/\/\S+$/.test(rv.trim()) ? rv.trim() : ''; }
    putCfg(); back(); refreshSheet(); render(); toast('Business info saved.');
  },
  catform: () => A.catadd(),
  planform: f => {
    const c = isStaff() && realCust(f.dataset.id), next = $('#pnext').value; if (!c || !isYm(next)) return;
    const was = planOf(c);
    const wait = was && was.next !== next && custJobs(c).find(j => j.plan === was.next && j.auto === 'plan' && j.status === 'request' && !j.start && j.id !== was.lastJob);
    if (wait) { wait.plan = next; put('jobs', wait); }
    c.plan = { ...(c.plan || {}), on: true, every: $('#pevery').value === '6' ? 6 : 12, next, pct: pctOf($('#ppct').value, planPct()), since: (was && c.plan.since) || today() };
    if (wait) c.plan.made = next; else if (was && was.next !== next) delete c.plan.made;
    delete c.plan.ended;
    put('customers', c); back(); refreshSheet(); render(); portalSweep(); toast(was ? 'Enrollment saved.' : `${c.name} is enrolled in the Maintenance Program.`);
  },
  plancfgform: () => {
    if (!isOwner()) return;
    Object.assign(S.cfg, { planSvc: $('#cps').value || '', planPct: pctOf($('#cpp').value, 10), refPct: pctOf($('#crp').value, 50) });
    putCfg(); back(); refreshSheet(); render(); toast('Maintenance Program settings saved.');
  },
  invcfgform: () => {
    if (!isOwner()) return;
    Object.assign(S.cfg, { invHead: ($('#cih') || {}).value || invHeadStyle(), rate: num($('#cra').value), tax: num($('#ctx').value), quoteDays: Math.max(1, Math.round(num($('#cqd').value)) || 30), quoteTerms: $('#cqt').value.trim(), warranty: $('#cwa').value.trim(),
      invStart: Math.max(NUM_MIN, Math.round(num($('#cis').value)) || NUM_MIN), estStart: Math.max(NUM_MIN, Math.round(num($('#ces').value)) || NUM_MIN), payNote: $('#cpn').value.trim(), privacy: $('#cpv').value.trim(), wage: num($('#cwg').value) || '' });
    putCfg(); back(); refreshSheet(); render(); toast('Invoice settings saved.');
  },
  teamcfgform: () => {
    if (!isOwner()) return;
    if ($('#cpayday') && /^\d{4}-\d{2}-\d{2}$/.test($('#cpayday').value)) { S.cfg.payday = $('#cpayday').value; putCfg(); toast('Payday saved.'); }
  }
};

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { if (STACK.length) closeSheet(); if (tab.dataset.dir) { UI.dir = tab.dataset.dir; saveUI(); }
    if (tab.dataset.tab !== UI.tab) { if (tab.dataset.tab === 'jobs') UI.jobFilter = 'auto'; if (tab.dataset.tab === 'invoices') UI.invFilter = 'auto'; }   // opening the tab starts on its default chip
    go(tab.dataset.tab); return; }
  const el = e.target.closest('[data-act]');
  if (!el || !A[el.dataset.act]) return;
  e.preventDefault();
  if (readOnly && CHANGES_DATA.has(el.dataset.act)) return viewOnly();
  if (CLERK_BLOCK.has(el.dataset.act) && isClerk()) return toast(`Clerks can’t change jobs, services or stock. Ask ${ownerName()}.`);
  if (OWNER_SAVES.has(el.dataset.act) && SB.client && !isOwner()) return ownerOnlyMsg();
  A[el.dataset.act](el);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.type === 'file' && el.dataset.photo) return onPhotoPick(el);
  if (el.type === 'file' && el.dataset.bkpic) return readOnly ? viewOnly() : onBookPic(el);
  if (el.type === 'file' && el.dataset.bankfile) return readOnly ? viewOnly() : onBankFile(el);
  if (el.type === 'file' && el.dataset.eqphoto) return onEquipPhoto(el);
  if (el.type === 'file' && el.dataset.restore) return readOnly ? viewOnly() : onRestorePick(el);
  if (el.dataset.pk) return pkChange(el);
  const fn = C[el.dataset.change]; if (!fn) return;
  if (readOnly && CHANGE_SAVES.has(el.dataset.change)) { viewOnly(); refreshSheet(); return; }
  if (CLERK_CHANGE.has(el.dataset.change) && isClerk()) { toast('Clerks can’t change jobs, services or stock.'); refreshSheet(); return; }
  fn(el);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.classList && (el.classList.contains('pyg') || el.classList.contains('pyf'))) payCalc();
  if (el.id === 'jobq') { UI.jobQuery = el.value; $('#joblist').innerHTML = jobList(); }
  else if (el.id === 'itemq') { UI.itemQuery = el.value; $('#itemlist').innerHTML = itemGroups();  }
  else if (el.id === 'jcust') jobCustTyped(el);
  else if (el.id === 'jcq') { const r = $('#jcres'); if (r) r.innerHTML = jcResults(el.value); }
  else if (el.id === 'jstat') { el.dataset.touched = '1'; const d = $('#jstart'); if (el.value === 'scheduled' && d && !d.value) { d.value = dayStart(); toast('Job date set to today at 8 AM. Change it if it’s another day or time.'); } }
  else if (el.id === 'jstart') { const st = $('#jstat'); if (st && el.value && st.value === 'request') st.value = 'scheduled'; }
  else if (el.id === 'cartq') { CART.q = el.value; cartFilter(); }
  else if (el.id === 'pbq') { PBQ = el.value; $('#pblist').innerHTML = priceBookList(el.value); }
  else if (el.id === 'catq') { CATQ = el.value; const r = $('#catres'); if (r) r.innerHTML = catListHTML(el.value); }
  else if (el.id === 'jsq') { const r = $('#jsres'); if (r) r.innerHTML = jsResults(el.value); }
  else if (el.id === 'invq') { invQuery = el.value; $('#invlist').innerHTML = invList(); }
  else if (el.id === 'svcq') { svcQuery = el.value; $('#svclist').innerHTML = svcList(); }
  else if (el.id === 'custq') { custQuery = el.value; $('#custlist').innerHTML = custList(); }
  else if (el.id === 'findq') { FINDQ = el.value; FIND_ALL = {}; const r = $('#findres'); if (r) r.innerHTML = findResults(); }
  else if (el.dataset.pkq) { const id = el.dataset.pkq; PK[id].query = el.value; document.getElementById('pkr-' + id).innerHTML = pkResults(id); }
  else if (el.dataset.pkv) PK[el.dataset.pkv][el.dataset.k] = el.value;
  else if (el.dataset.line) { const l = DRAFT.lines.find(x => x.id === el.dataset.line); if (!l) return; l[el.dataset.k] = num(el.value); $('[data-linetotal]', el.closest('.ln')).textContent = usd(num(l.qty) * num(l.price)); paintTotals(); }
  else if (el.dataset.opt) { const o = DRAFT.options.find(x => x.id === el.dataset.opt); if (o) o[el.dataset.k] = el.dataset.k === 'amount' ? num(el.value) : el.value; }
  else if (el.dataset.fee) { const f = DRAFT.fees.find(x => x.id === el.dataset.fee); if (!f) return; f[el.dataset.k] = el.dataset.k === 'amount' ? num(el.value) : el.value; paintTotals(); }
  else if (el.id === 'vhours' || el.id === 'vrate' || el.id === 'vdisc') paintTotals();
});
/* Phones: 10 digits, shown as (000) 000-0000. Emails: must look like name@place.com. Checked on every form. */
const phoneDigits = v => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d; };
const fmtPhone = v => { const d = phoneDigits(v).slice(0, 10); if (!d) return ''; if (d.length < 4) return '(' + d; if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`; return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;
function badContact(form) {
  if (form.id === 'authform') return false;
  for (const el of form.querySelectorAll('input[type=tel]')) { if (el.value.trim() && phoneDigits(el.value).length !== 10) { toast('Phone numbers need 10 digits, like (407) 555-0123.'); el.focus(); return true; } if (el.value.trim()) el.value = fmtPhone(el.value); }
  for (const el of form.querySelectorAll('input[type=email]')) { el.value = el.value.trim(); if (el.value && !EMAIL_RE.test(el.value)) { toast('That email doesn’t look right. It should look like name@example.com.'); el.focus(); return true; } }
  return false;
}
document.addEventListener('input', e => { const el = e.target; if (el.type === 'tel' && !el.closest('#authform')) { const f = fmtPhone(el.value); if (f !== el.value && !(e.inputType || '').startsWith('delete')) el.value = f; } });
document.addEventListener('change', e => { const el = e.target; if (el.type === 'tel') el.value = fmtPhone(el.value) || el.value; });
document.addEventListener('submit', e => {
  e.preventDefault();
  const fn = F[e.target.id]; if (!fn) return;
  if (readOnly) return viewOnly();
  if (e.target.id === 'pbform' && SB.client && !isOwner()) return ownerOnlyMsg();
  if (CLERK_FORMS.has(e.target.id) && isClerk()) return toast(`Clerks can’t change jobs, services or stock. Ask ${ownerName()}.`);
  if (badContact(e.target)) return;
  fn(e.target);
});
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.k; if (k) OPEN[k] = e.target.open; }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && STACK.length) back();
  else if (e.key === 'Enter' && e.target.id === 'findq') { e.preventDefault(); e.target.blur(); }
  else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !STACK.length && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !e.target.isContentEditable && $('.top [data-act=find]') && $('.top [data-act=find]').offsetParent) { e.preventDefault(); openFind(); }
  else if (e.key === 'Enter' && ['svtname', 'svthrs', 'svmname', 'svmqty'].includes(e.target.id)) { e.preventDefault(); const b = $(`[data-act=${e.target.id.startsWith('svt') ? 'svcaddtask' : 'svcaddmat'}]`); if (b) b.click(); }
  else if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('q') && e.target.closest('#svcform')) { e.preventDefault(); e.target.blur(); }
  else if (e.key === 'Enter' && e.target.id === 'taskname') { e.preventDefault(); const b = $('[data-act=addtask]'); if (b) b.click(); }
  else if (e.key === 'Enter' && e.target.dataset && (e.target.dataset.pkq || e.target.dataset.pkv) && !PK[e.target.dataset.pkq || e.target.dataset.pkv].inline) e.preventDefault();
});
/* Drawing in the signature box. */
$('#scrim').addEventListener('click', e => { const top = STACK[STACK.length - 1]; if (e.target.id === 'scrim' && top && !top.form) closeTop(); });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== UI.tab) { if (h === 'invoices') UI.invFilter = 'auto'; UI.tab = h; render(); } });

/* ================= Supabase: shared data and sign-in on the website =================
   Everything is stored in one table of documents, addressed by path, so the rest of the app reads and writes the same way
   it does in the other modes. Security lives in the database (see supabase-setup.sql in the repository). */
const SUPA = { url: 'https://nocsbsddrpklglxpuqjc.supabase.co', key: window.RP_SUPA_KEY || 'sb_publishable_6Lf0LdyB8hAmwApPlAJ9XQ_ldLTg9ku' };   // publishable: safe in the page, the database rules do the protecting
const SB = { client: null, me: null, session: null };
const TEAM_DOC = { list: [] };
const INVITE_KEY = 'rp-invite';
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
function supaDB(sb) {
  const subs = new Map();   // col -> Set of listeners
  const cache = new Map();  // col -> Map(path -> row)
  const err = e => { const x = new Error(e && e.message || 'Request failed'); x.code = e && (e.code === '42501' || /row-level security|permission/i.test(e.message || '')) ? 'not_granted' : 'network'; return x; };
  const colOf = path => path.split('/').slice(0, -1).join('/');
  const snapOf = (id, data) => ({ id, exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
  async function load(col) {
    const out = new Map(); let from = 0;
    for (;;) {
      const { data, error } = await sb.from('docs').select('path,data').eq('col', col).order('path').range(from, from + 999);
      if (error) throw err(error);
      data.forEach(r => out.set(r.path, r.data)); if (data.length < 1000) break; from += 1000;
    }
    cache.set(col, out); return out;
  }
  /* A single change shows at once. A burst (a restore, an import) refreshes each list at most four times a second,
     so thousands of saves in a row don't each rebuild the whole list. */
  const fired = new Map(), waiting = new Map();
  const fire = col => { fired.set(col, Date.now()); (subs.get(col) || new Set()).forEach(f => f()); };
  const emit = col => {
    if (waiting.has(col)) return;
    const gap = Date.now() - (fired.get(col) || 0);
    if (gap >= 250) return fire(col);
    waiting.set(col, setTimeout(() => { waiting.delete(col); fire(col); }, 250 - gap));
  };
  sb.channel('docs-live').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, ev => {
    const row = ev.new && ev.new.path ? ev.new : ev.old || {}, col = row.col || colOf(row.path || ''), m = cache.get(col);
    if (!m) return;
    if (ev.eventType === 'DELETE') m.delete(row.path); else m.set(row.path, ev.new.data);
    emit(col);
  }).subscribe();
  return {
    doc(path) {
      const id = path.split('/').pop(), col = colOf(path);
      return { id, path,
        async set(d) { const { error } = await sb.from('docs').upsert({ path, col, data: d }); if (error) throw err(error); const m = cache.get(col); if (m) { m.set(path, d); emit(col); } },
        async delete() { const { error } = await sb.from('docs').delete().eq('path', path); if (error) throw err(error); const m = cache.get(col); if (m) { m.delete(path); emit(col); } },
        onSnapshot(next, fail) {
          const f = () => next(snapOf(id, (cache.get(col) || new Map()).get(path)));
          if (!subs.has(col)) subs.set(col, new Set()); subs.get(col).add(f);
          (cache.has(col) ? Promise.resolve() : load(col)).then(f, e => fail && fail(e));
          return () => subs.get(col).delete(f);
        } };
    },
    collection(col) {
      const list = () => [...(cache.get(col) || new Map()).entries()].filter(([p]) => colOf(p) === col).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(([p, d]) => snapOf(p.split('/').pop(), d));
      const pack = () => { const docs = list(); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } }; };
      return {
        async get() { await load(col); return pack(); },
        onSnapshot(next, fail) {
          const f = () => next(pack());
          if (!subs.has(col)) subs.set(col, new Set()); subs.get(col).add(f);
          (cache.has(col) ? Promise.resolve() : load(col)).then(f, e => fail && fail(e));
          return () => subs.get(col).delete(f);
        } };
    }
  };
}
async function startSupabase() {
  render();
  try { if (!window.supabase) await loadScript('supabase.umd.js'); }
  catch (e) { SYNC_ERR = 'sign-in service: ' + (e && e.message || (e && e.type ? 'couldn’t load' : String(e))); toast('Couldn’t reach the sign-in service. Using this device only for now.'); return startLocal(); }
  const sb = SB.client = window.supabase.createClient(SUPA.url, SUPA.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  if (AUTH.invite) try { localStorage.setItem(INVITE_KEY, JSON.stringify(AUTH.invite)); } catch (e) { /* ok */ }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') { AUTH.mode = 'reset'; AUTH.recover = true; AUTH.err = ''; AUTH.msg = ''; SB.session = session; showAuth(true); }
    if (ev === 'SIGNED_OUT') { SB.session = null; SB.me = null; location.reload(); }
  });
  const { data } = await sb.auth.getSession();
  SB.session = data && data.session;
  if (AUTH.recover) { AUTH.mode = 'reset'; AUTH.email = (SB.session && SB.session.user && SB.session.user.email) || AUTH.email; showAuth(true); try { history.replaceState(null, '', location.pathname); } catch (e) { /* ok */ } return; }
  if (!SB.session) { AUTH.mode = AUTH.invite ? 'up' : 'in'; showAuth(true); return; }
  enterSupabase();
}
/* Signed in: find (or create) this person's membership, then open the shared data. */
async function enterSupabase() {
  if (AUTH.recover) return;   // a reset link signs in only to set a new password
  if (SB.entered) { showAuth(false); return; }
  const sb = SB.client, user = SB.session.user;
  let { data: row } = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle();
  if (!row) {
    let inv = null; try { inv = JSON.parse(localStorage.getItem(INVITE_KEY) || 'null'); } catch (e) { /* none */ }
    const name = (user.user_metadata && user.user_metadata.name) || '';
    const r = inv ? await sb.rpc('accept_invite', { p_code: inv.code, p_name: name }) : await sb.rpc('claim_owner', { p_name: name || S.cfg.owner || '' });
    if (r.error) { AUTH.mode = 'in'; AUTH.err = /function|relation|schema cache|does not exist/i.test(r.error.message) ? 'The database setup isn’t finished yet. Run supabase-setup.sql in Supabase, then sign in again.' : r.error.message; AUTH.msg = ''; showAuth(true); return; }
    row = r.data; try { localStorage.removeItem(INVITE_KEY); } catch (e) { /* ok */ }
  }
  SB.me = row; showAuth(false);
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ok */ }
  if (row.status === 'removed') { mode = 'cloud'; render(); return; }
  const db = supaDB(sb);
  if (row.is_owner) {
    try { const t = await db.doc('meta/team'); await new Promise(res => { const off = t.onSnapshot(s => { TEAM_DOC.list = s.exists ? (s.data().list || []) : []; off(); res(); }, () => res()); }); } catch (e) { /* empty team */ }
    const { data: ms } = await sb.from('members').select('member_id,status,email');
    (ms || []).forEach(m => { const t = TEAM_DOC.list.find(x => x.id === m.member_id); if (t) { t.status = m.status === 'removed' ? 'removed' : 'joined'; t.email = m.email; } });
  }
  canWrite = true; readOnly = false; SB.entered = true; startCloud(db);
}
async function syncMember(m) {
  if (!SB.client || !isOwner()) return;
  const base = { p_member_id: m.id, p_name: m.name, p_is_owner: false, p_status: m.status === 'removed' ? 'removed' : 'active', p_code: m.code || uid() };
  let { error } = await SB.client.rpc('owner_sync_member', { ...base, p_is_admin: ['Admin', 'Clerk'].includes(roleOf(m)) });
  if (error && /function|schema cache|p_is_admin/i.test(error.message || '')) { ({ error } = await SB.client.rpc('owner_sync_member', base)); if (!error && ['Admin', 'Clerk'].includes(roleOf(m))) toast('Saved. Run roles.sql in Supabase so Admin access works.'); }
  if (error) toast('Couldn’t update sign-in access. Check your connection and try again.');
}
async function supaAuth(mode, email, pass, name) {
  const sb = SB.client;
  if (mode === 'up') {
    const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { name }, emailRedirectTo: location.origin + location.pathname } });
    if (error) return { err: error.message };
    if (!data.session) return { msg: `Almost done. We sent a link to ${email}. Open it to confirm your email, then sign in here.` };
    SB.session = data.session; enterSupabase(); return {};
  }
  if (mode === 'reset') { const { error } = await sb.auth.updateUser({ password: pass }); if (error) return { err: /same|different/i.test(error.message) ? 'Pick a password you haven’t used here before.' : error.message }; AUTH.mode = 'in'; AUTH.recover = false; toast('Password saved. You’re signed in.'); const { data } = await sb.auth.getSession(); SB.session = data.session; enterSupabase(); return {}; }
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) return { err: /invalid/i.test(error.message) ? 'That email and password don’t match.' : /confirm/i.test(error.message) ? 'Confirm your email first. Check your inbox for the link.' : error.message };
  SB.session = data.session; enterSupabase(); return {};
}

/* Customer Portal */
Object.assign(A, {
  portalset: () => isOwner() && portalSet(),
  portalnew: async el => { if (!isStaff()) return; if (!portalCan()) return toast('The Customer Portal needs the website version, signed in and online.');
    const id = el.dataset.id; if (!PORTAL.health || PORTAL.health.err) await portalHealth();   // make sure the database piece is installed before handing out a link
    if (PORTAL.health && PORTAL.health.err === 'setup') return toast('One step left: run supabase/customer-portal.sql in Supabase. See CUSTOMER-PORTAL-SETUP.md.');
    const p = portalNew(id); if (p) { refreshSheet(); portalSheet(id, 'link'); } },
  portalrenew: el => { if (!isStaff() || !sure(el, 'Make a new link?', 'Make New Link', 'The old link stops working.')) return; if (portalNew(el.dataset.id)) { refreshSheet(); portalSheet(el.dataset.id, 'link'); toast('New link made. The old one no longer works.'); } },
  portaloff: el => { if (!isStaff() || !sure(el, 'Turn off this link?', 'Turn Off', 'It can never be used again.')) return; portalOff(el.dataset.id); refreshSheet(); toast('Link turned off. It can never be used again.'); },
  portalsend: el => portalSheet(el.dataset.id),
  portaltext: el => { const j = jobById(el.dataset.id), tel = j && telHref(custOfJob(j).phone); if (!tel || !portalOf(j.id)) return; const msg = portalMsg(j); portalSent(j.id); location.href = `sms:${tel}?&body=${encodeURIComponent(msg)}`; },
  portalmail: el => { const j = jobById(el.dataset.id), to = (j && custOfJob(j).email) || ''; if (!j || !portalOf(j.id)) return; const msg = portalMsg(j); portalSent(j.id); location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(el.dataset.s || '')}&body=${encodeURIComponent(msg)}`; },
  portalmore: async el => { const j = jobById(el.dataset.id); if (!j || !portalOf(j.id)) return; const msg = portalMsg(j);
    if (navigator.share) { try { await navigator.share({ text: msg }); portalSent(j.id); } catch (e) { if (e && e.name !== 'AbortError') copyText(msg, 'Message copied.'); } }
    else { copyText(msg, 'Message copied.'); portalSent(j.id); } },
  portalsaidx: el => { if (!isStaff() || !sure(el, 'Clear “I sent my payment”?', 'Clear', 'Their page shows the balance as due again.')) return; portalSaidClear(el.dataset.id); refreshSheet(); toast('Cleared. Their page shows the balance as due again.'); }
});
Object.assign(C, { portalonoff: el => { if (!isOwner()) return; S.cfg.portalOff = !el.checked; putCfg(); refreshSheet(); toast(el.checked ? 'The Customer Portal is on.' : 'The Customer Portal is off. Every link now shows “please call us”.'); } });
['portalnew', 'portalrenew', 'portaloff', 'portalsaidx', 'reportsave'].forEach(k => CHANGES_DATA.add(k)); CHANGE_SAVES.add('portalonoff');
Object.assign(A, CAT_ACTS, {
  books: el => booksSheet(el.dataset.k),
  bktab: el => { BK.tab = el.dataset.k; refreshSheet(); },
  monthpdf: el => isStaff() && download(el, monthPDF, `Monthly-report-${BK.month}.pdf`),
  acctxlsx: el => { if (!isStaff()) return; download(el, async () => xlsxBlob(acctSheets()), acctName()).then(ok => { if (ok) acctDone(); }); },
  acctsend: el => isStaff() && acctSend(el),
  monthcsv: el => { if (!isStaff()) return; const m = BK.month, d = monthData(m); download(el, async () => csvBlob([['Date', 'Group', 'Category', 'Description', 'Amount'], ...d.rows, [], ['', '', 'Labor income', '', d.income.labor], ['', '', 'Materials income', '', d.income.mats], ['', '', 'Other charges', '', d.income.fees], ['', '', 'Other income', '', d.other], ['', '', 'Sales tax collected', '', d.income.tax], ['', '', 'Total expenses', '', -d.out], ['', '', 'Profit', '', d.profit]]), `Monthly-report-${m}.csv`); },
  expform: el => isStaff() && expForm(el.dataset.id),
  paysheet: el => isStaff() && paySheet(num(el.dataset.k)),
  bankflip: () => { if (!BANK.rows) return; BANK.flip = !BANK.flip; back(); bankSheet(); },
  bkdel: el => { const id = el.dataset.id, inForm = !!el.closest('#expform'), was = books().find(x => x.id === id); if (inForm && !sure(el, 'Delete this?')) return; dropBook(id); if (inForm) back(); refreshSheet();
    if (inForm || !was) toast('Deleted.'); else gone2('Deleted.', () => { S.books = [...books().filter(x => x.id !== id), was]; write(`books/${id}`, was); saveLocal(); render(); refreshSheet(); }); }
});
Object.assign(C, {
  bkyear: el => { BK.year = +el.value; refreshSheet(); },
  qbnew: el => { QB.onlyNew = el.checked; refreshSheet(); },
  tcper: el => { TC.per = el.value; refreshSheet(); },
  excat: el => { const h = $('#excathint'); if (h) h.textContent = (EXP_CATS.find(c => c[0] === el.value) || [])[2] || ''; },
  paycalc: () => payCalc(),
  bkmonth: el => { BK.month = el.value; refreshSheet(); },
  acctper: el => { BK.acct = el.value; refreshSheet(); },
  acctem: el => { if (!isOwner()) return; S.cfg.acctEmail = el.value.trim(); putCfg(); },
  bankdep: el => { const x = BANK.rows && BANK.rows[+el.dataset.i]; if (x) x.pick = el.value; },
  bankcat: el => { const x = BANK.rows && BANK.rows[+el.dataset.i]; if (x) { x.cat = el.value; bankTally(); } },
  rtrate: el => { if (SB.client && !isOwner()) { toast(`Only ${ownerName()} can change this.`); return refreshSheet(); } S.cfg.rtRate = el.value === '' ? '' : num(el.value); putCfg(); refreshSheet(); },
  taxdateshome: el => { if (SB.client && !isOwner()) { toast(`Only ${ownerName()} can change this.`); return refreshSheet(); } S.cfg.taxDatesOff = !el.checked; putCfg(); render(); }
});
Object.assign(F, {
  expform: f => {
    const id = f.dataset.id, ex = books().find(b => b.id === id), amount = r2($('#examt').value), cat = $('#excat').value, vendor = $('#exvendor').value.trim();
    if (amount <= 0) { toast('Enter the amount paid.'); $('#examt').focus(); return; }
    if (cat === 'subs' && !vendor) { toast('Add who you paid. Subcontractors need a 1099 when they pass $2,000 a year.'); $('#exvendor').focus(); return; }
    const e = { ...(ex || {}), id, kind: 'exp', ts: ex ? ex.ts : Date.now(), date: $('#exdate').value || today(), amount, cat, vendor, paidWith: $('#expaid').value, jobId: $('#exjob').value, note: $('#exnote').value.trim(), photo: !!(ex && ex.photo) };
    if (BKPEND.img) { saveBookPic(id, BKPEND.img); e.photo = true; BKPEND.img = null; }
    putBook(e); BK.year = +e.date.slice(0, 4); BK.tab = 'exp'; back(); refreshSheet(); toast(ex ? 'Expense saved.' : 'Expense added.');
  },
  mileform: () => {
    const miles = r2($('#mimiles').value); if (miles <= 0) { toast('Enter the miles driven.'); $('#mimiles').focus(); return; }
    const date = $('#midate').value || today();
    putBook({ id: uid(), ts: Date.now(), kind: 'mile', date, miles, purpose: $('#mipurp').value.trim() });
    BK.year = +date.slice(0, 4); refreshSheet(); toast(`${miles} miles logged.`);
  },
  payform: f => savePaychecks(f),
  bankform: () => { if (BANK.rows) saveBank(); }
});
['bkdel'].forEach(k => CHANGES_DATA.add(k)); ['taxdateshome', 'rtrate'].forEach(k => CHANGE_SAVES.add(k));

/* ================= tasks: reminders and assignments =================
   Owner can assign to anyone. Admin can assign to anyone too (owner, themselves, crew).
   Crew can only make tasks for themselves, as reminders. */
const todos = () => Array.isArray(S.todos) ? S.todos : [];
const todoSeen = t => isStaff() || t.who === meId() || t.by === meId();
const todoCanEdit = t => isOwner() || t.by === meId();
const todoCanTick = t => isStaff() || t.who === meId() || t.by === meId();
const todoWhen = t => t.due ? fmtDay(t.due) + (t.due.length > 10 ? ' at ' + fmtTime(t.due) : '') : '';
const remWhen = t => t.remind ? fmtDay(t.remind) + ' at ' + fmtTime(t.remind) : '';
const isRem = () => false; /* reminders are now part of tasks (the Reminder alert time) */
const remPast = t => isRem(t) && !!t.due && (t.due.length > 10 ? new Date(t.due) < new Date(Date.now() - 3600e3) : t.due < today());
const todoLate = t => !isRem(t) && !t.done && !!t.due && (t.due.length > 10 ? new Date(t.due) < new Date() : t.due < today());
const byDue = (a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.ts || 0) - (b.ts || 0);
const assignable = () => isStaff() ? people().filter(p => p.status !== 'removed') : [me()];
const nameFor = id => (personById(id) || {}).name || '';
function todoRow(t) {
  const who = t.who !== meId() ? 'For ' + (t.whoName || nameFor(t.who) || 'someone') : t.by && t.by !== meId() ? 'From ' + (t.byName || nameFor(t.by) || 'the office') : '';
  const sub = [who, t.due ? 'Due ' + todoWhen(t) : '', t.place].filter(Boolean).join(' · ');
  if (isRem(t)) return `<div class="row todo rem${remPast(t) ? ' dn' : ''}"><span class="tdbell" aria-hidden="true">🔔</span>
    <button class="grow plain" data-act="todo" data-id="${esc(t.id)}"><span class="t">${esc(t.title)}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}</button></div>`;
  return `<div class="row todo${t.done ? ' dn' : ''}"><input type="checkbox" class="tdck" data-change="tododone" data-id="${esc(t.id)}"${t.done ? ' checked' : ''}${todoCanTick(t) ? '' : ' disabled'} aria-label="Done: ${esc(t.title)}">
    <button class="grow plain" data-act="todo" data-id="${esc(t.id)}"><span class="t">${esc(t.title)}</span>${sub ? `<span class="s${todoLate(t) ? ' lowdot' : ''}">${esc(sub)}</span>` : ''}${t.cart ? '<span class="s">Shopping cart attached</span>' : ''}</button></div>`;
}
function todoCard() {
  if (mode === 'loading' || removedMe()) return '';
  const open = todos().filter(t => !isRem(t) && !t.done && todoSeen(t)).sort(byDue);
  const mine = open.filter(t => t.who === meId()), others = open.filter(t => t.who !== meId());
  const doneToday = todos().filter(t => !isRem(t) && t.done && t.doneOn === today() && todoSeen(t));
  return `<section class="sec"><div class="sh"><h2>Tasks</h2><button class="link" data-act="newtodo">+ New Task</button></div>
    <div class="list">${mine.map(todoRow).join('') || '<div class="empty">Nothing on your list.</div>'}</div>
    ${others.length ? `<h3 class="subh">${isStaff() ? 'Assigned to others' : 'Made by you'}</h3><div class="list">${others.map(todoRow).join('')}</div>` : ''}
    ${doneToday.length ? `<details class="more"><summary>Done today (${doneToday.length})</summary><div class="list">${doneToday.map(todoRow).join('')}</div></details>` : ''}
    ${pushPrompt()}</section>`;
}
function todoSheet(id) {
  openSheet(() => {
    const t = todos().find(x => x.id === id); if (!t) return gone('Task');
    const rows = [['For', esc(t.whoName || nameFor(t.who))], ['From', esc(t.byName || nameFor(t.by))], ['Deadline', esc(todoWhen(t))], ['Reminder', esc(remWhen(t))], ['Where', esc(t.place || '')], ['Notes', esc(t.note || '')], ['Done', t.done ? esc(fmtDay(t.doneOn) + (t.doneByName ? ' by ' + t.doneByName : '')) : '']].filter(r => r[1]);
    return sheetHead(isRem(t) ? 'Reminder' : 'Task') + `<div class="sb">
      <div class="box jdcard"><h3>${isRem(t) ? 'Reminder' : 'Task'} Details${todoCanEdit(t) ? `<button class="link" data-act="edittodo" data-id="${esc(id)}">Edit</button>` : ''}</h3>
      <h2 class="tdh" data-no-tc>${esc(t.title)}</h2>
      <dl class="rec">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
      ${t.cart ? '<div class="acts"><button class="btn" data-act="shopping">Open the Shopping Cart</button></div>' : ''}</div>
      ${(() => { const cj = t.jobId && /^checkin-/.test(t.id) && jobById(t.jobId), tel = cj && telHref(cj.phone); return tel ? `<div class="box"><p>${esc(checkinMsg(cj))}</p></div><div class="acts"><button class="btn p" data-act="checkintext" data-id="${esc(id)}">Text Check-In</button><button class="btn" data-act="job" data-id="${esc(cj.id)}">Open Job</button></div>` : ''; })()}
      ${(() => { const c = isStaff() && t.custId && realCust(t.custId), tel = c && telHref(c.phone); if (!c) return '';
        if (/^plan-/.test(t.id)) { if (!planOf(c)) return ''; const v = planVisit(c);
          return `${tel && (!v || noDate(v)) ? `<div class="box"><p>${esc(planMsg(c))}</p></div>` : ''}<div class="acts">${v && !noDate(v) ? `<button class="btn p" data-act="job" data-id="${esc(v.id)}">Open Visit</button>` : `<button class="btn p" data-act="planvisit" data-id="${esc(c.id)}">Schedule Visit</button>${tel ? `<button class="btn" data-act="plantext" data-id="${esc(c.id)}">Text Customer</button>` : ''}`}<button class="btn" data-act="cust" data-id="${esc(c.id)}">Open Customer</button></div>`; }
        if (/^ref-/.test(t.id)) { const x = realCust(t.refId);
          return `${tel && x ? `<div class="box"><p>${esc(refMsg(c, x))}</p></div>` : ''}<div class="acts">${tel && x ? `<button class="btn p" data-act="reftext" data-id="${esc(id)}">Text Thank-You</button>` : ''}<button class="btn" data-act="cust" data-id="${esc(c.id)}">Open Customer</button></div>`; }
        return ''; })()}
      ${todoCanTick(t) && !isRem(t) ? `<div class="acts"><button class="btn ${t.done ? '' : 'ok'}" data-act="ticktodo" data-id="${esc(id)}">${t.done ? 'Not Done Yet' : 'Mark Done'}</button></div>` : ''}
      ${todoCanEdit(t) ? `<div class="acts end"><button class="btn d" data-act="deltodo" data-id="${esc(id)}">Delete ${isRem(t) ? 'Reminder' : 'Task'}</button></div>` : ''}
      <button class="btn p big wide" data-act="saveclose">Save and Close</button>
    </div>`;
  }, { live: true, tag: 'todo' });
}
function todoForm(id, day) {
  const ex = id && todos().find(x => x.id === id);
  if (ex && !todoCanEdit(ex)) return;
  const t = ex || { who: meId(), title: '', due: day || today(), remind: '', place: '', note: '', cart: false };
  const ppl = assignable(), d = (t.due || '').slice(0, 10), tm = (t.due || '').slice(11, 16), rd = (t.remind || '').slice(0, 10), rt = (t.remind || '').slice(11, 16);
  openSheet(() => sheetHead(ex ? 'Edit Task' : 'New Task') + `<form class="sb" id="todoform" data-id="${esc(ex ? ex.id : '')}">
    <div class="box"><h3>Task Details</h3>
    <div class="f"><label for="tdtitle">What needs doing <b>*</b></label><input id="tdtitle" data-keep required value="${esc(t.title)}" placeholder="Like: Pick up the cart items" autocomplete="off"></div>
    ${ppl.length > 1 ? `<div class="f"><label for="tdwho">Assign to</label><select id="tdwho" data-keep>${options(ppl.map(p => [p.id, p.id === meId() ? p.name + ' (me)' : p.name + (roleOf(p) !== 'Crew' ? ', ' + roleOf(p) : '')]), t.who)}</select></div>` : '<p class="hint">Crew tasks are for yourself.</p>'}
    <div class="two"><div class="f"><label for="tddate">Deadline <b>*</b></label><input id="tddate" data-keep type="date" required value="${esc(d)}"></div><div class="f"><label for="tdtime">Due by</label><input id="tdtime" data-keep type="time" value="${esc(tm)}"></div></div>
    </div>
    <div class="box"><h3>Reminder</h3>
    <label class="pon"><input type="checkbox" id="tdron" data-keep data-change="tdron"${t.remind || !ex ? ' checked' : ''}> Send a reminder alert <span class="hint">Sends a phone alert at the time you pick. Off means no alert.</span></label>
    <div id="tdrbox"${t.remind || !ex ? '' : ' hidden'}><div class="two"><div class="f"><label for="tdrdate">Reminder date</label><input id="tdrdate" data-keep type="date" value="${esc(rd || d)}"></div><div class="f"><label for="tdrtime">Reminder time</label><input id="tdrtime" data-keep type="time" value="${esc(rt)}"></div></div><p class="hint">Leave the time blank to get the alert at the Due by time, or 8 AM if there is none.</p></div>
    </div>
    <div class="box"><h3>More Details</h3>
    <div class="f"><label for="tdplace">Where</label><input id="tdplace" data-keep value="${esc(t.place || '')}" placeholder="Like: Ferguson, Sanford" autocomplete="off"></div>
    <label class="pon"><input type="checkbox" id="tdcart" data-keep${t.cart ? ' checked' : ''}> Attach the shopping cart <span class="hint">They can open the cart right from the task.</span></label>
    <div class="f"><label for="tdnote">Notes</label><textarea id="tdnote" data-keep rows="2">${esc(t.note || '')}</textarea></div>
    </div>
    <div class="acts end"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p" type="submit">Save</button></div>
  </form>`, { form: true });
}
function setTodoDone(t, done, withUndo) {
  const undo = done && withUndo ? snap(['todos']) : null;
  t.done = done; if (done) { t.doneOn = today(); t.doneBy = meId(); t.doneByName = me().name; } else { delete t.doneOn; delete t.doneBy; delete t.doneByName; }
  put('todos', t); render(); refreshSheet();
  if (done && t.by && t.by !== meId()) notifyPush({ kind: 'done', id: t.id });
  if (undo) toastUndo('Task done.', undo); else toast(done ? 'Task done.' : 'Task reopened.');
}

/* ================= iPhone and Android notifications =================
   Works once the app is on the Home Screen (iPhone needs iOS 16.4 or later) and the person taps Allow.
   Supabase sends them: the notify function, run every morning and every 15 minutes. */
const VAPID_PUB = 'BNfLtzjTA_RKDvGN2_1CsTdYzJ6VyWj53RuhiRi1P_EeN9DkEtKoDLwCTLqXlQ_skcwyIZGz3-0h_O1KFrxVwXw';
const PUSH = { state: '' };
/* The phone keeps its permission after Turn Off (a web app can't take it back), so remember Off here. */
const pushIsOff = () => { try { return localStorage.getItem('rp-push-off') === '1'; } catch (e) { return false; } };
const pushOnNow = () => pushReady() && Notification.permission === 'granted' && !pushIsOff();
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const isAndroid = () => /Android/i.test(navigator.userAgent);
/* Phones and tablets get the share menu. On a computer the share menu can't fill in the To or Subject, so Send uses email instead. */
const isPhone = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
/* Contact Picker: ask only for fields this phone supports, or select() refuses the whole request. */
const PICKER = () => 'contacts' in navigator && !!navigator.contacts.select;
let PICK_PROPS = ['name', 'tel', 'email'];
if (PICKER() && navigator.contacts.getProperties) navigator.contacts.getProperties().then(p => { PICK_PROPS = ['name', 'tel', 'email', 'address'].filter(x => p.includes(x)); if (!PICK_PROPS.length) PICK_PROPS = ['name', 'tel', 'email']; }).catch(() => {});
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const pushReady = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushDismissed = () => { try { return localStorage.getItem('rp-push-later') === today(); } catch (e) { return false; } };
const PUSH_PREFS_DEF = { jobs: true, tasks: true, invoices: true, estimates: true, requests: true, payroll: true };
const pushPrefs = () => { try { return { ...PUSH_PREFS_DEF, ...JSON.parse(localStorage.getItem('rp-push-prefs') || '{}') }; } catch (e) { return { ...PUSH_PREFS_DEF }; } };
function pushPrompt() {
  if (!SB.client || !SB.session || window.claude || pushDismissed()) return '';
  if (pushOnNow()) return `<p class="hint">Notifications are on for this phone. <button class="link" data-act="pushsheet">Notification settings</button></p>`;
  return `<p class="hint">Get a pop-up alert for new tasks, today's jobs${isStaff() ? ' and invoices due' : ''}. <button class="link" data-act="pushsheet">Turn on notifications</button></p>`;
}
function pushSheet() {
  openSheet(() => {
    const p = pushPrefs(), granted = pushOnNow(), denied = pushReady() && Notification.permission === 'denied';
    const step = isIOS() && !isStandalone() ? `<div class="box"><h3>First, add the app to your Home Screen</h3><ol class="steps"><li>In Safari, tap the Share button (the square with the arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Close Safari and open <b>RP Manager</b> from the Home Screen icon.</li><li>Come back here and tap Turn On.</li></ol><p class="hint">iPhones only allow notifications from apps on the Home Screen, not from a Safari tab.</p></div>` : '';
    const box = (k, label, sub, show = true) => show ? `<label class="nprow"><input type="checkbox" data-change="pushpref" data-k="${k}"${p[k] ? ' checked' : ''}><span class="grow"><span class="t">${label}</span><span class="s">${sub}</span></span></label>` : '';
    return sheetHead('Notifications') + `<div class="sb">
      ${step}
      <div class="box"><h3>This phone</h3><p class="hint">${granted ? '<b>On.</b> Alerts come to this phone. ' + (isAndroid() ? 'To turn them off, open the phone’s Settings, then Apps, then RP Manager (or Chrome), then Notifications.' : 'To turn them off, open iPhone Settings, then Notifications, then RP Manager, and turn off Allow Notifications.') + ' Or uncheck what you don’t want below.' : denied ? '<b>Blocked.</b> ' + (isAndroid() ? 'Open the phone’s Settings, then Apps, then RP Manager (or Chrome), then Notifications, and allow them. Or tap the lock icon next to the address in Chrome, then Permissions, then Notifications.' : 'Open iPhone Settings, then Notifications, then RP Manager, and turn on Allow Notifications.') : !pushReady() ? (isIOS() ? 'Add the app to your Home Screen first, then open it from there.' : 'This browser can’t show notifications.') : 'Off.'}</p>
        <div class="acts">${granted ? '<button class="btn" data-act="pushtest">Send a Test</button>' : pushReady() && !denied ? '<button class="btn p" data-act="pushon">Turn On</button>' : ''}</div></div>
      <div class="box"><h3>What to send</h3><p class="hint">Check what you want alerts for on this phone.</p>
        <div class="nplist">
        ${box('requests', 'New service requests', 'Right away, when someone fills out the website form', isStaff())}
        ${box('tasks', 'Tasks and reminders', 'When made for you, and at its reminder time')}
        ${box('jobs', 'Today’s jobs', 'Each morning at 7 AM')}
        ${box('invoices', 'Invoices', 'Due, overdue or a week unpaid, each morning at 7 AM', isStaff())}
        ${box('estimates', 'Estimates expiring', 'Expiring today, each morning at 7 AM', isStaff())}
        ${box('payroll', 'Payroll day', 'Every other Wednesday at 7 AM', isStaff())}
        </div>
      </div>
      ${PUSH.state ? `<p class="hint">${esc(PUSH.state)}</p>` : ''}
      <button class="btn p big wide" data-act="saveclose">Save and Close</button>
    </div>`;
  }, { live: true, tag: 'push' });
}
const b64uBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushSave(sub) {
  /* A phone can get a new address after an update. Drop its old one so alerts don't arrive twice. */
  const prev = localStorage.getItem('rp-push-ep');
  if (prev && prev !== sub.endpoint) await SB.client.from('push_subs').delete().eq('endpoint', prev);
  /* Only one saved address per person per phone, so an alert can't arrive twice. */
  await SB.client.from('push_subs').delete().eq('user_id', SB.session.user.id).eq('ua', navigator.userAgent.slice(0, 150)).neq('endpoint', sub.endpoint);
  localStorage.setItem('rp-push-ep', sub.endpoint);
  const { error } = await SB.client.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: SB.session.user.id, member_id: meId(), sub: sub.toJSON(), prefs: pushPrefs(), ua: navigator.userAgent.slice(0, 150), updated_at: new Date().toISOString() });
  return error;
}
async function pushOn() {
  if (!pushReady()) return toast(isIOS() ? 'Add the app to your Home Screen first, then open it from there.' : 'This browser can’t show notifications.');
  const perm = await Notification.requestPermission();
  if (perm === 'granted') try { localStorage.removeItem('rp-push-off'); } catch (e) { /* ok */ }
  if (perm !== 'granted') { PUSH.state = 'Notifications were not allowed. You can turn them on in your phone’s Settings.'; refreshSheet(); return; }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(VAPID_PUB) });
    const err = await pushSave(sub);
    PUSH.state = err ? 'Allowed on this phone, but couldn’t save it online (' + err.message + '). Ask Solomon to run push.sql in Supabase.' : 'Done. This phone will get alerts.';
    if (!err) notifyPush({ kind: 'test' });
  } catch (e) { PUSH.state = 'Couldn’t turn on notifications: ' + (e.message || e); }
  render(); refreshSheet();
}
async function pushOff() {
  try { localStorage.setItem('rp-push-off', '1'); } catch (e) { /* ok */ }
  try {
    /* Remove every saved address for this person on this phone, then stop the phone's subscription. */
    const prev = localStorage.getItem('rp-push-ep'); if (prev) await SB.client.from('push_subs').delete().eq('endpoint', prev);
    await SB.client.from('push_subs').delete().eq('user_id', SB.session.user.id).eq('ua', navigator.userAgent.slice(0, 150));
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await SB.client.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    localStorage.removeItem('rp-push-ep');
  } catch (e) { /* already off */ }
  PUSH.state = 'Notifications are off for this phone.'; render(); refreshSheet();
}
async function pushPrefsSync() {
  try { if (!pushOnNow()) return; const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await pushSave(sub); } catch (e) { /* next time */ }
}
function notifyPush(body) {
  if (!SB.client || !SB.session) return;
  SB.client.functions.invoke('notify', { body }).then(({ error }) => { if (error) console.log('RP notify:', error.message); }).catch(() => {});
}

Object.assign(A, {
  newtodo: el => todoForm('', el && el.dataset.day), edittodo: el => todoForm(el.dataset.id), todo: el => todoSheet(el.dataset.id),
  ticktodo: el => { const t = todos().find(x => x.id === el.dataset.id); if (t && todoCanTick(t) && !isRem(t)) setTodoDone(t, !t.done, true); },
  deltodo: el => { const t = todos().find(x => x.id === el.dataset.id); if (!t || !todoCanEdit(t) || !sure(el, isRem(t) ? 'Delete this reminder?' : 'Delete this task?')) return; drop('todos', t.id); closeSheet(); render(); toast(isRem(t) ? 'Reminder deleted.' : 'Task deleted.'); },
  pushsheet: () => pushSheet(), pushon: () => pushOn(), pushoff: () => pushOff(), pushtest: () => { notifyPush({ kind: 'test' }); toast('Test sent. It should pop up in a few seconds.'); }
});
Object.assign(C, {
  imppick: el => { const i = +el.dataset.i; if (el.checked) IMP.pick.add(i); else IMP.pick.delete(i); refreshSheet(); },
  tododone: el => {
    const t = todos().find(x => x.id === el.dataset.id); if (!t || !todoCanTick(t)) { el.checked = !el.checked; return; }
    if (!el.checked) { setTodoDone(t, false); return; }
    /* Let the check show for a moment before the task moves to Done. */
    const row = el.closest('.row'); if (row) row.classList.add('ticking'); el.disabled = true;
    setTimeout(() => { if (!t.done) setTodoDone(t, true, true); }, TICK_MS);
  },
  textscuse: el => { try { localStorage.setItem('rp-textsc', el.checked ? '1' : '0'); } catch (e) { /* private mode */ } toast(el.checked ? 'Text now attaches the PDF.' : 'Text sends the message without the PDF.'); },
  sendscuse: el => { try { localStorage.setItem('rp-sendsc', el.checked ? '1' : '0'); } catch (e) { /* private mode */ } toast(el.checked ? 'Email now attaches the PDF.' : 'Email writes the invoice into the email.'); },
  scuse: el => { try { localStorage.setItem('rp-shortcut', el.checked ? '1' : '0'); } catch (e) { /* private mode */ } refreshSheet(); },
  tdron: el => { const b = $('#tdrbox'); if (b) b.hidden = !el.checked; if (el.checked && !$('#tdrdate').value) $('#tdrdate').value = $('#tddate').value; },
  pushpref: el => { const p = pushPrefs(); p[el.dataset.k] = el.checked; try { localStorage.setItem('rp-push-prefs', JSON.stringify(p)); } catch (e) { /* ok */ } pushPrefsSync(); }
});
Object.assign(F, {
  cartaddform: () => {
    const name = $('#caname').value.trim(), qty = num($('#caqty').value); if (!name) { $('#caname').focus(); return; }
    if (qty <= 0) { toast('Enter how many.'); $('#caqty').focus(); return; }
    const c = catalogItem(name);
    put('buys', { id: uid(), ts: Date.now(), want: true, name, size: $('#casize').value.trim(), unit: $('#caunit').value || (c ? c.u : 'ea'), qty, note: $('#canote').value.trim(), by: meId(), byName: me().name });
    back(); refreshSheet(); cartFilter(); paintCartBadge(); toast(`${name} added to the cart.`);
  },
  todoform: f => {
    const title = $('#tdtitle').value.trim(); if (!title) { $('#tdtitle').focus(); return; }
    const id = f.dataset.id, ex = id && todos().find(x => x.id === id);
    if (ex && !todoCanEdit(ex)) return;
    let who = $('#tdwho') ? $('#tdwho').value : meId();
    if (!assignable().some(p => p.id === who)) who = meId();
    const d = $('#tddate').value, tm = $('#tdtime').value, rd = $('#tdrdate').value, rt = $('#tdrtime').value;
    if (!d) { $('#tddate').focus(); toast('Pick a deadline for the task.'); return; }
    const remind = $('#tdron').checked ? (rd || d) + 'T' + (rt || tm || '08:00') : '';
    const due = d ? (tm ? d + 'T' + tm : d) : tm ? today() + 'T' + tm : '';
    const t = { ...(ex || { id: uid(), ts: Date.now(), by: meId(), byName: me().name, done: false }), title, who, whoName: nameFor(who) || me().name, due, place: $('#tdplace').value.trim(), note: $('#tdnote').value.trim(), cart: $('#tdcart').checked, remind, remindAt: remind ? new Date(remind).toISOString() : '', kind: 'task' };   // remindAt is the exact moment, so the alert comes on time in any time zone
    if (!ex || ex.due !== due || ex.remind !== remind) delete t.reminded;
    put('todos', t); back(); render();
    if (who !== meId() && (!ex || ex.who !== who)) notifyPush({ kind: 'task', id: t.id });
    const word = 'Task';
    toast(ex ? word + ' saved.' : who === meId() ? word + ' added.' : `${word} sent to ${firstName(t.whoName)}.`);
  }
});

['newtodo', 'edittodo', 'ticktodo', 'deltodo', 'qapprove', 'completeonly'].forEach(x => CHANGES_DATA.add(x)); CHANGE_SAVES.add('tododone');

/* ================= start-up ================= */
function startLocal() {
  UNSUB.splice(0).forEach(off => { try { off(); } catch (e) { /* already closed */ } });
  DB = null; PEND.clear(); PCOPY.clear(); TOUCHED.clear(); for (const k in COPIES) COPIES[k] = new Map(); mode = 'local'; loadSlow = false;
  S = loadLocal(); S.cfg = { ...DEF_CFG, ...(S.cfg || {}) }; pbCfgTidy();
  COLS.forEach(c => { if (!Array.isArray(S[c])) S[c] = []; pbTidy(c); });
  PORTAL_COLS.forEach(c => { S[c] = []; });
  if (!Array.isArray(S.books)) S.books = [];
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
    } else if (key !== 'meta') { applySnap(key, got[key]); if (key === 'jobs' || key === 'invoices') portalSweep(); if (key === 'jobs' || key === 'invoices' || key === 'customers') planQueue(); }
    if (!PEND.has('meta/settings')) { S.cfg = { ...DEF_CFG, ...(got.meta || {}), ...(SB.client ? { team: TEAM_DOC.list, ...PRIV_DOC } : {}) }; if (pbCfgTidy() && got.meta && isOwner() && !readOnly) setTimeout(putCfg, 0); }
    if (SB.client && isOwner() && got.meta && PRIV_KEYS.some(k => k in got.meta) && !PRIV_MOVED) { PRIV_MOVED = true; setTimeout(putCfg, 0); }   // move older saved IDs out of the shared settings
    cloudFresh = all.every(k => fresh[k]);
    cloudEmpty = cloudFresh && !got.meta && COLS.every(c => !S[c].length);
    if (cloudEmpty && !window.RP_TEST_SAMPLE && !readOnly && canWrite !== false && (!SB.client || isOwner())) { cloudEmpty = false; replaceAll(freshData(tplServices(), { ...DEF_CFG, ...S.cfg })); }
    if (UPD_T) return; UPD_T = setTimeout(() => { UPD_T = 0; render(); refreshSheet(); }, 40);
  };
  const failed = e => { SYNC_ERR = (e && (e.message || e.code)) || 'unknown error'; console.log('RP sync failed:', e); if (!entered) { clearTimeout(slow); startLocal(); } else { readOnly = true; cloudFresh = false; syncLabel(); toast('Lost the connection to your saved data. Reload to try again.'); } };
  COLS.forEach(c => UNSUB.push(db.collection(c).onSnapshot(snap => {
    got[c] = snapDocs(c, snap);
    update(c, !snap.metadata.fromCache);
  }, failed)));
  /* Customer pages: loaded on the side, so a hiccup here never holds up the app. */
  PORTAL_COLS.forEach(c => UNSUB.push(db.collection(c).onSnapshot(snap => {
    applySnap(c, snapDocs(c, snap));
    portalSweep();
    if (entered && !UPD_T) UPD_T = setTimeout(() => { UPD_T = 0; refreshSheet(); }, 40);
  }, () => { /* the page's own setup may not be run yet */ })));
  UNSUB.push(db.doc('meta/settings').onSnapshot(snap => {
    got.meta = snap.exists ? clone(snap.data()) : null;
    if (SB.client && got.meta) got.meta.team = TEAM_DOC.list;
    update('meta', !snap.metadata.fromCache);
  }, failed));
  S.books = [];
  if (!SB.client || isStaff()) UNSUB.push(db.collection('books').onSnapshot(snap => { applySnap('books', snapDocs('books', snap)); if (mode === 'cloud') { render(); refreshSheet(); } }, e => console.log('RP books not loaded:', e)));
  if (SB.client && isStaff()) UNSUB.push(db.doc('meta/private').onSnapshot(snap => { PRIV_DOC = snap.exists ? clone(snap.data() || {}) : {}; if (!PEND.has('meta/settings')) { Object.assign(S.cfg, PRIV_DOC); render(); refreshSheet(); } }, () => {}));
  if (SB.client && isStaff()) UNSUB.push(db.doc('meta/team').onSnapshot(snap => { TEAM_DOC.list = snap.exists ? (snap.data().list || []) : []; if (!PEND.has('meta/settings')) { S.cfg.team = TEAM_DOC.list; render(); refreshSheet(); } }, () => {}));
}
window.addEventListener('hashchange', () => { if (/type=recovery/.test(location.hash)) location.reload(); });
async function start() {
  applyTheme();
  if (/type=recovery/.test(location.hash + location.search)) { AUTH.mode = 'reset'; AUTH.recover = true; }   // a password reset link
  $('#mark').src = window.RP_MARK;
  AUTH.invite = readInvite(); if (AUTH.invite) { AUTH.mode = 'up'; setTimeout(() => showAuth(true), 0); }
  const h = location.hash.slice(1); if (TABS.includes(h)) UI.tab = h;
  const claude = window.claude;
  if (!claude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is a bonus */ });
  if (!claude && SUPA.key && !window.RP_LOCAL_ONLY && /^https?:$/.test(location.protocol)) return startSupabase();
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
/* ================= offline warning =================
   When the phone loses service, a red card asks everyone to stop adding or changing things.
   After OK it shrinks to a red OFFLINE bar until service returns. Changes made anyway wait and save when it's back. */
const NET = { off: typeof navigator !== 'undefined' && navigator.onLine === false, seen: false, tries: 0 };
const WARN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>';
function netPaint() {
  let el = document.getElementById('netwarn');
  document.body.classList.toggle('isoff', NET.off);
  if (!NET.off) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'netwarn'; document.body.appendChild(el); }
  el.className = NET.seen ? 'netbar' : 'netcard';
  el.setAttribute('role', NET.seen ? 'status' : 'alertdialog');
  el.innerHTML = NET.seen
    ? `<span class="netic">${WARN_SVG}</span><b>OFFLINE</b><span class="grow">Don’t add or change anything.</span><button type="button" class="link" data-act="netinfo">Why?</button>`
    : `<div class="netbox"><div class="netic big">${WARN_SVG}</div><h2>You’re Offline</h2><p><b>This phone lost its connection.</b> Please don’t add or change anything (jobs, invoices, payments, inventory or time) until service is back.</p><p class="hint">Changes made now may not save. This warning clears by itself when you’re back online.</p><button type="button" class="btn p wide" data-act="netok">OK, Got It</button></div>`;
}
function netDown() { if (NET.off) return; NET.off = true; NET.seen = false; netPaint(); syncLabel(); }
function netUp() {
  if (!NET.off) return;
  NET.off = false; NET.tries = 0; netPaint(); syncLabel();
  toast(PEND.size ? 'Back online. Saving your changes now.' : 'Back online. Changes save again.');
  pump();
}
window.addEventListener('offline', netDown);
window.addEventListener('online', netUp);
/* A save that fails on the network also counts as offline, even when the phone still shows bars. */
const netErr = msg => (typeof navigator !== 'undefined' && navigator.onLine === false) || /network|fetch|load failed|timed? ?out|offline|connection/i.test(msg || '');
function netRetry() {
  if (!NET.off) return;
  if (navigator.onLine === false) { setTimeout(netRetry, 10000); return; }
  NET.tries++; pump();
  setTimeout(netRetry, Math.min(60000, 8000 * NET.tries));
}
Object.assign(A, {
  netok: () => { NET.seen = true; netPaint(); },
  netinfo: () => { NET.seen = false; netPaint(); }
});
if (NET.off) setTimeout(netPaint, 0);

/* ================= data usage and clean-up =================
   Estimates how much the app stores, by how recently it was added, against Supabase Free's limits.
   Old shopping-cart history and finished tasks are cleared automatically. */
const FREE_DB = 500 * 1024 * 1024, FREE_FILES = 1024 * 1024 * 1024, PHOTO_EST = 90 * 1024, DB_OVERHEAD = 1.6;
const USAGE = { photos: null, pdf: null, busy: false };
const recTs = r => num(r && r.ts) || (r && r.date ? +new Date(r.date + 'T12:00:00') : 0);
const fmtMB = b => b < 1024 * 1024 ? (b / 1024 < 1 ? '<1 KB' : Math.round(b / 1024) + ' KB') : (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
const USAGE_GROUPS = [['Jobs', ['jobs']], ['Estimates and invoices', ['invoices']], ['Customers', ['customers']], ['Time cards', ['punches']], ['Inventory and cart', ['items', 'buys', 'locs', 'equip']], ['Tasks', ['todos']], ['Services, team and settings', ['flat', 'profiles']]];
function usageRows() {
  const now = Date.now(), M = 30.44 * 864e5, periods = [['Last month', 1], ['Last 3 months', 3], ['Last 6 months', 6], ['Last 12 months', 12], ['Everything', 0]];
  const all = [];
  COLS.forEach(c => (Array.isArray(S[c]) ? S[c] : []).forEach(r => all.push({ c, ts: recTs(r), b: JSON.stringify(r).length })));
  all.push({ c: 'cfg', ts: 0, b: JSON.stringify(S.cfg || {}).length });
  const ph = USAGE.photos || [];
  const rows = periods.map(([l, m]) => {
    const since = m ? now - m * M : -Infinity, recs = all.filter(x => x.ts >= since), pics = ph.filter(p => p.ts >= since);
    const db = recs.reduce((a, x) => a + x.b, 0) * DB_OVERHEAD + pics.length * PHOTO_EST;
    return { l, n: recs.length, pics: pics.length, db };
  });
  const groups = USAGE_GROUPS.map(([l, cs]) => { const r = all.filter(x => cs.includes(x.c)); return [l, r.length, r.reduce((a, x) => a + x.b, 0) * DB_OVERHEAD]; });
  if (ph.length) groups.push(['Job photos', ph.length, ph.length * PHOTO_EST]);
  return { rows, groups, total: rows[rows.length - 1].db };
}
async function usageLoad() {
  if (USAGE.busy || !(SB.client && mode === 'cloud')) return;
  USAGE.busy = true;
  try {
    const out = []; let from = 0;
    for (;;) {
      const { data, error } = await SB.client.from('docs').select('path').like('col', 'jobs/%/photos').order('path').range(from, from + 999);
      if (error) throw error;
      data.forEach(r => { const j = jobById(r.path.split('/')[1]); out.push({ ts: j ? recTs(j) : 0 }); });
      if (data.length < 1000) break; from += 1000;
    }
    USAGE.photos = out;
  } catch (e) { console.log('RP usage photos:', e); if (!USAGE.photos) USAGE.photos = []; }
  try {
    const { data } = await SB.client.storage.from('invoices').list('', { limit: 1000 });
    let b = 0, n = 0;
    for (const f of data || []) {
      if (f.metadata && f.metadata.size) { b += f.metadata.size; n++; continue; }
      const { data: sub } = await SB.client.storage.from('invoices').list(f.name, { limit: 1000 });
      (sub || []).forEach(x => { if (x.metadata && x.metadata.size) { b += x.metadata.size; n++; } });
    }
    USAGE.pdf = { b, n };
  } catch (e) { USAGE.pdf = USAGE.pdf || { b: 0, n: 0 }; }
  USAGE.busy = false; refreshSheet();
}
function usageSheet() {
  if (USAGE.photos === null && SB.client && mode === 'cloud') setTimeout(usageLoad, 0);
  openSheet(() => {
    const u = usageRows(), pct = Math.max(0.1, u.total / FREE_DB * 100), loading = USAGE.photos === null && SB.client && mode === 'cloud';
    return sheetHead('Data Usage') + `<div class="sb endbar">
    <div class="usehero"><div><b>${fmtMB(u.total)}</b><span>stored in the database, estimated</span></div><div><b>${pct < 1 ? '<1' : Math.round(pct)}%</b><span>of the Free plan’s 500 MB</span></div></div>
    <div class="usebar" role="img" aria-label="${Math.round(pct)} percent used"><i style="width:${Math.min(100, pct).toFixed(1)}%"></i></div>
    <p class="hint">${pct >= STORAGE_WARN ? '<b>Storage is nearly full.</b> Download a backup and tell Solomon.' : `The owner and Admin get a task and a phone alert if this ever reaches ${STORAGE_WARN}%.`}</p>
    ${loading ? '<p class="hint">Counting photos…</p>' : ''}
    <div class="box"><h3>Added Over Time</h3>
      <table class="usetab"><thead><tr><th>Period</th><th>Records</th><th>Photos</th><th>Size</th></tr></thead><tbody>
      ${u.rows.map(r => `<tr><td>${r.l}</td><td class="num">${r.n.toLocaleString('en-US')}</td><td class="num">${loading ? '…' : r.pics}</td><td class="num"><b>${fmtMB(r.db)}</b></td></tr>`).join('')}
      </tbody></table>
      <p class="hint">Based on when each record was created. “Everything” is what the app holds today, after any clean-up.</p></div>
    <div class="box"><h3>What Takes the Space</h3>
      <table class="usetab"><tbody>${u.groups.filter(g => g[1]).sort((a, b) => b[2] - a[2]).map(g => `<tr><td>${g[0]}</td><td class="num">${g[1].toLocaleString('en-US')}</td><td class="num"><b>${fmtMB(g[2])}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="box"><h3>File Storage</h3><p class="hint">Sent PDFs: ${USAGE.pdf ? `<b>${plural(USAGE.pdf.n, 'file')}, ${fmtMB(USAGE.pdf.b)}</b> of the Free plan’s 1 GB` : '…'}. They delete themselves a day after sending.</p></div>
    <div class="box"><h3>How Long Data Is Kept</h3><ul class="keep">
      <li><b>Sent PDF copies:</b> deleted after 1 day.</li>
      <li><b>Job photos:</b> deleted after midnight on the day the completion report is sent, or 14 days after the job is completed.</li>
      <li><b>Shopping cart history:</b> cleared after 90 days.</li>
      <li><b>Finished tasks:</b> cleared 6 months after they’re checked off.</li>
      <li><b>Jobs, estimates, invoices, customers, services, time cards and settings:</b> kept until you delete them.</li>
    </ul><p class="hint">Sizes are estimates from the records on this device. The exact numbers are on the <a href="https://supabase.com/dashboard/project/nocsbsddrpklglxpuqjc/settings/billing/usage" target="_blank" rel="noopener">Supabase usage page</a>.</p></div>
    </div>`; }, { live: true, tag: 'usage' });
}
/* Once a day on the owner's or office's device: clear cart history over 90 days and finished tasks over 6 months. */
function pruneOld() {
  if (readOnly || !isStaff()) return;
  const day = today(); if (localStorage.getItem('rp-prune') === day) return;
  try { localStorage.setItem('rp-prune', day); } catch (e) { /* fine */ }
  const cartCut = addDays(-90), todoCut = addDays(-182);
  let n = 0;
  (Array.isArray(S.buys) ? S.buys : []).filter(b => !b.want && b.on && b.on < cartCut).forEach(b => { drop('buys', b.id); n++; });
  todos().filter(t => t.done && t.doneOn && t.doneOn < todoCut && !/^backup-/.test(t.id || '')).forEach(t => { drop('todos', t.id); n++; });
  todos().filter(t => t.done && t.doneOn && /^backup-/.test(t.id || '') && t.doneOn < addDays(-400)).forEach(t => { drop('todos', t.id); n++; });
  if (n) console.log('RP cleared', n, 'old records');
  setTimeout(prunePhotos, 3000);
  setTimeout(storageCheck, 8000);
  setTimeout(() => { portalSweep(); if (isStaff() && (S.portal || []).some(x => x.k && !x.off)) portalHealth(); }, 5000);
}
/* Once a day: when storage reaches 85% of the free plan, the owner and every Admin get a task on Home and a phone alert (once a month). */
const STORAGE_WARN = 85;
async function storageCheck() {
  try {
    await usageLoad(); const pct = usageRows().total / FREE_DB * 100; if (pct < STORAGE_WARN) return;
    toast(`Storage is ${Math.round(pct)}% full on the free plan. Open Settings, then Data Usage.`);
    const mo = today().slice(0, 7), admins = team().filter(m => roleOf(m) === 'Admin' && m.status !== 'removed').map(m => ({ who: m.id, whoName: m.name || 'Admin' }));
    [{ who: 'owner', whoName: nameFor('owner') || 'Owner' }, ...admins].forEach(w => {
      const id = `storage-${mo}-${w.who}`; if (todos().some(t => t.id === id)) return;
      put('todos', { id, ts: Date.now(), by: 'owner', byName: 'RP Manager', ...w, done: false, kind: 'task', title: `Storage is ${Math.round(pct)}% full`, due: today(), remind: '', place: '', cart: false,
        note: `The app is using ${Math.round(pct)}% of the free 500 MB. Nothing is lost and it still works. Open Settings, then Data Usage, to see what takes the space, download a backup, and tell Solomon before it fills.` });
      if (w.who !== meId()) notifyPush({ kind: 'task', id });
    });
  } catch (e) { /* try again tomorrow */ }
}
Object.assign(A, { usage: () => isStaff() && usageSheet() });
/* ================= material request to a supply house =================
   Turns the cart into a one-page PDF request for a store (Ferguson and so on), shared from the phone's menu. */
const ORD = { store: '', rows: [], note: '', by: '' };
function orderStart(storeId) {
  const { need, low, added } = cartLists();
  ORD.rows = [
    ...added.map(a => ({ k: 'add:' + a.id, name: a.name, size: a.size || '', qty: a.qty, unit: a.unit || 'ea', why: a.note || '', on: true })),
    ...need.map(n => ({ k: 'job:' + n.key, name: n.name, size: n.size || '', qty: n.short, unit: n.unit || 'ea', why: n.jobs.join(', '), on: true })),
    ...low.map(i => ({ k: 'low:' + i.id, name: i.name, size: i.size || '', qty: restockQty(i), unit: i.unit || 'ea', why: 'Restock', on: true }))];
  ORD.store = storeId || (stores()[0] || {}).id || ''; ORD.note = ''; ORD.by = '';
  if (!ORD.rows.length) return toast('The cart is empty. Add items first.');
  orderSheet();
}
function orderRead() {
  ORD.rows.forEach((r, i) => { const c = $('#ordon' + i), q = $('#ordq' + i); if (c) r.on = c.checked; if (q) r.qty = q.value; });
  const s = $('#ordstore'), n = $('#ordnote'), b = $('#ordby'); if (s) ORD.store = s.value; if (n) ORD.note = n.value.trim(); if (b) ORD.by = b.value;
}
const ordStore = () => stores().find(s => s.id === ORD.store) || null;
const ordPicked = () => ORD.rows.filter(r => r.on && num(r.qty) > 0);
function orderSheet() {
  openSheet(() => {
    const L = stores();
    return sheetHead('Material Request') + `<div class="sb">
    <p class="hint">Makes a one-page PDF of what you need, with Rowland Plumbing at the top, to email or text to the store.</p>
    <div class="f"><label for="ordstore">Send to</label><select id="ordstore" data-keep>${options([['', 'No store picked'], ...L.map(s => [s.id, s.name])], ORD.store)}</select>${L.length ? '' : '<span class="hint">Add your supply houses under Shopping Cart, then Stores.</span>'}</div>
    <div class="box"><h3>Items <span class="hint">${ORD.rows.length}</span></h3><div class="clist">
      ${ORD.rows.map((r, i) => `<div class="crow"><label><input type="checkbox" id="ordon${i}" data-keep${r.on ? ' checked' : ''}><span class="grow"><span class="t">${esc(r.name)}</span><span class="s">${esc([szTxt(r.size), r.why].filter(Boolean).join(' · '))}</span></span></label><span class="cq"><input id="ordq${i}" data-keep type="number" inputmode="decimal" min="0" step="any" value="${esc(r.qty)}" aria-label="How many ${esc(r.name)}"><small>${esc(r.unit)}</small></span></div>`).join('')}
    </div></div>
    <div class="two"><div class="f"><label for="ordby">Needed by</label><input id="ordby" data-keep type="date" value="${esc(ORD.by)}"></div><div></div></div>
    <div class="f"><label for="ordnote">Note to the store</label><textarea id="ordnote" data-keep rows="2" placeholder="Like: Will pick up Thursday morning. Please call if anything is out of stock.">${esc(ORD.note)}</textarea></div>
    <p class="hint" id="dlmsg"></p>
    <div class="acts end pin"><button type="button" class="btn" data-act="ordcopy">Copy as Text</button><button type="button" class="btn p" data-act="ordsend">${canSend() ? 'Share PDF' : 'Download PDF'}</button></div>
    </div>`; }, { live: true, tag: 'order' });
}
async function orderPDF() {
  const k = await newPdf(), { M, R } = k, c = S.cfg, st = ordStore(), rows = ordPicked();
  pdfHeader(k, 'Material Request', [fmtDay(today()), ORD.by ? 'Needed by ' + fmtDay(ORD.by) : ''].filter(Boolean));
  k.font('normal', 10);
  pdfParties(k, 'To', st ? [st.name, fmtPhone(st.phone) || st.phone, st.email, ...k.wrap(st.address || '', k.W / 2 - M - 16), st.acct ? 'Account ' + st.acct : ''] : ['Supply house'],
    'From', [c.company, c.owner ? c.owner + ', owner' : '', c.phone, (c.email || '').trim()]);
  pdfTable(k, [{ t: 'Item' }, { t: 'Size', w: 90 }, { t: 'Qty', w: 56, r: true }, { t: 'Unit', w: 50 }], rows.map(r => [r.name, szTxt(r.size) || '', String(r.qty), r.unit]));
  k.font('normal', 9, GREY); k.text(`${plural(rows.length, 'item')} requested.`, M, k.y + 2); k.y += 20;
  if (ORD.note) pdfPara(k, 'Note', ORD.note);
  pdfPara(k, 'Please confirm', `Please confirm availability and pricing by calling or texting ${c.phone || 'us'}${(c.email || '').trim() ? ' or replying to ' + c.email.trim() : ''}. Thank you!`);
  pdfFooter(k, `${c.company}  |  ${c.owner}, owner  |  ${c.phone}`);
  return k.doc.output('blob');
}
const ordText = () => { const st = ordStore(), c = S.cfg; return `${c.company} material request${st ? ' for ' + st.name : ''}${ORD.by ? ', needed by ' + fmtLong(ORD.by) : ''}\n\n` + ordPicked().map(r => `- ${r.qty} ${r.unit} ${r.name}${r.size ? ', ' + szTxt(r.size) : ''}`).join('\n') + `${ORD.note ? '\n\nNote: ' + ORD.note : ''}\n\nPlease confirm availability and pricing: ${c.phone}.\nThank you!`; };
Object.assign(A, {
  ordernew: el => orderStart(el.dataset.id || ''),
  ordcopy: () => { orderRead(); if (!ordPicked().length) return toast('Check at least one item.'); copyText(ordText(), 'Request copied.'); },
  ordsend: el => {
    orderRead(); if (!ordPicked().length) return toast('Check at least one item.');
    const st = ordStore(), c = S.cfg, file = `Rowland-Plumbing-material-request${st ? '-' + st.name : ''}-${today()}.pdf`.replace(/[^\w.-]+/g, '-');
    const msg = `Hello${st ? ' ' + st.name : ''}, this is ${c.owner ? c.owner + ' with ' : ''}${c.company}. Attached is a material request${ORD.by ? ' for ' + fmtLong(ORD.by) : ''}. Please confirm availability and pricing. Thank you!`;
    if (canSend()) sendFile(el, orderPDF, file, msg, `${c.company} material request`); else download(el, orderPDF, file);
  }
});
/* ================= clear (X) button on every search box =================
   iPhone Safari shows no clear button on search fields, so each one gets its own X on the right. */
const CLR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
function addClears(root) {
  (root || document).querySelectorAll('input[type=search]:not([data-x])').forEach(inp => {
    inp.dataset.x = '1';
    let host = inp.parentElement;
    if (!host.classList.contains('search') && !host.classList.contains('sxw')) { const w = document.createElement('span'); w.className = 'sxw'; host.insertBefore(w, inp); w.appendChild(inp); host = w; }
    if (!inp.placeholder) inp.placeholder = ' ';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sclear'; b.setAttribute('aria-label', 'Clear search'); b.innerHTML = CLR_SVG;
    inp.insertAdjacentElement('afterend', b);
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.sclear'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const inp = b.previousElementSibling; if (!inp) return;
  inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('search', { bubbles: true })); inp.focus();
}, true);
new MutationObserver(() => addClears()).observe(document.body, { childList: true, subtree: true });
addClears();
start();
setTimeout(() => { if (canDL()) loadJsPDF().catch(() => {}); }, 2500);   // ready before the first Send tap
}
