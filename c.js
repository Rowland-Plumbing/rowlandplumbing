'use strict';
/* Rowland Plumbing customer page.
   Opens from a private link: c.html#<key>. The key goes to three database functions (supabase/customer-page.sql) and
   nowhere else. They answer with a customer-safe copy of one job. This page only shows it: it has no sign-in, reads no
   tables, and can't change a job or an invoice. The two things it can send are the customer's choice about update texts
   and "I sent my payment", which a person at Rowland Plumbing then checks.
   Everything from the server is treated as plain text and escaped before it is shown. */
(() => {
const API = 'https://nocsbsddrpklglxpuqjc.supabase.co', PUB = 'sb_publishable_6Lf0LdyB8hAmwApPlAJ9XQ_ldLTg9ku';   // publishable key: safe in a page, it only reaches the three functions
const PHONE = '(717) 577-6929', POLL_MS = 20000;
const KEY = /^[A-Za-z0-9_-]{40,64}$/.test(location.hash.slice(1)) ? location.hash.slice(1) : '';
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const usd = n => '$' + num(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const https = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const tel = p => String(p || '').replace(/[^\d+]/g, '');
const nicePhone = p => { const d = String(p || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(p || PHONE); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dayOf = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const fmtDay = s => { const d = dayOf(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
const fmtWeekday = s => { const d = dayOf(s); return d ? d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) : ''; };
const wallTime = s => { const m = /T(\d{2}):(\d{2})/.exec(s || ''); if (!m) return ''; const h = +m[1]; return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
const clock = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
const sameDay = iso => { const d = new Date(iso), n = new Date(); return !isNaN(d) && d.toDateString() === n.toDateString(); };
const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : (sameDay(iso) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ') + clock(iso); };
const CHECK = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON = {
  chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
};

/* ---------- state ---------- */
let P = null;                    // the page data, as last received
let X = {};                      // what the page has told us before: update texts choice, "I sent my payment", closing time
let view = 'home', docId = '', openWay = '', err = '', busy = false, justPaid = null, lastBal = null;
let flash = new Set(), seenTasks = null;
const PH = { pn: -1, list: null, loading: false };

/* ---------- talking to the database ---------- */
async function call(fn, body) {
  const res = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
    headers: { apikey: PUB, Authorization: 'Bearer ' + PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: KEY, ...body }) });
  if (!res.ok) throw new Error('http ' + res.status);
  return res.json();
}
async function load(quiet) {
  if (!KEY) { err = 'none'; return draw(); }
  if (busy) return; busy = true;
  try {
    const r = await call('customer_page', {});
    if (!r || r.err || !r.page) { err = (r && r.err) || 'none'; P = null; busy = false; return draw(); }
    take(r); err = '';
  } catch (e) { if (!P) err = 'net'; else if (!quiet) toast('Couldn’t refresh just now. Showing the last update.'); }
  busy = false; draw(true);
}
/* Fold the live paid or unpaid state into each estimate and invoice, and notice what changed since the last look. */
function take(r) {
  const live = new Map((r.inv || []).map(v => [v.id, v])), page = r.page;
  page.docs = (page.docs || []).filter(d => live.has(d.id)).map(d => {
    const v = live.get(d.id), paid = v.status === 'paid', q = v.status === 'quote';
    return { ...d, q, status: v.status === 'draft' ? 'unpaid' : v.status, bal: q ? 0 : paid ? 0 : num(v.bal != null ? v.bal : d.bal) };
  });
  const tasks = page.tasks || [];
  if (seenTasks) tasks.forEach(t => { const was = seenTasks.get(t.id); if (was === undefined || (t.d && !was)) flash.add(t.id); });
  seenTasks = new Map(tasks.map(t => [t.id, !!t.d]));
  P = page; X = r.x || {};
  const b = balance();
  if (lastBal !== null && lastBal > 0.004 && b <= 0.004 && bills().length) { justPaid = { amount: lastBal }; view = 'paid'; }
  lastBal = b;
  if (num(P.pn) !== PH.pn) { PH.pn = num(P.pn); PH.list = null; if (view === 'report') photos(); }
}
async function photos() {
  if (PH.loading || PH.list || !P || !P.photos) return;
  PH.loading = true;
  try { const r = await call('customer_photos', {}); PH.list = (r && r.photos || []).filter(p => /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p.data || '')); } catch (e) { PH.list = null; }
  PH.loading = false; if (view === 'report') draw(true);
}

/* ---------- what the data means ---------- */
const bills = () => (P.docs || []).filter(d => !d.q);
const ests = () => (P.docs || []).filter(d => d.q);
const balance = () => Math.round(bills().reduce((a, d) => a + num(d.bal), 0) * 100) / 100;
const dueBill = () => bills().find(d => num(d.bal) > 0.004);
const doneCount = () => (P.tasks || []).filter(t => t.d).length;
const started = () => !!P.arrivedAt || doneCount() > 0;
const isDone = () => P.status === 'done';
const paidUp = () => bills().length > 0 && balance() <= 0.004;
const pending = () => X.said && balance() > 0.004 ? X.said : null;
function stageNow() {
  if (isDone() && paidUp()) return [5, 'Paid in full', 'ok'];
  if (isDone()) return [4, !bills().length ? 'Work complete' : pending() ? 'Payment pending' : 'Payment due', !bills().length ? 'ok' : pending() ? 'blue' : 'warn'];
  if (started()) return [2, 'In progress', 'blue'];
  if (P.omwAt && sameDay(P.omwAt)) return [1, 'On the way', 'blue'];
  if (P.start) return [1, 'Scheduled', 'blue'];
  return [0, ests().length ? 'Estimate ready' : 'Getting started', 'blue'];
}

/* ---------- pieces ---------- */
const top = () => '<div class="top"><img src="logo/rp-logo.svg" alt="Rowland Plumbing" width="203" height="52"></div>';
const back = (to, label) => `<button class="link" data-a="go" data-v="${to}">&lsaquo; ${label}</button>`;
function stage() {
  const [cur, label, tone] = stageNow();
  return `<div class="stage"><div class="now"><b>Job status</b><div class="pill ${tone}" style="font-size:13px;padding:5px 12px">${esc(label)}</div></div>
    <div class="steps" role="img" aria-label="Job status: ${esc(label)}">${['Estimate', 'Scheduled', 'In progress', 'Completed', 'Paid'].map((n, i) => {
      const c = i < cur ? 'done' : i === cur ? 'cur' : ''; return `<div class="step ${c}"><i>${c === 'done' ? CHECK : ''}</i>${n}</div>`; }).join('')}</div></div>`;
}
function reach() {
  const b = P.biz || {}, t = tel(b.phone || PHONE), first = esc(P.tech || 'Us');
  const subj = encodeURIComponent(`${P.title || 'My job'} with ${b.name || 'Rowland Plumbing'}`);
  return `<div class="two"><a class="btn sec" href="sms:${esc(t)}">${ICON.chat}Text ${first}</a>${b.email ? `<a class="btn sec" href="mailto:${esc(encodeURIComponent(b.email).replace(/%40/g, '@'))}?subject=${subj}">${ICON.mail}Email ${first}</a>` : `<a class="btn sec" href="tel:${esc(t)}">Call ${first}</a>`}</div>`;
}
function notifyCard() {
  if (X.notify || isDone() && paidUp()) return '';
  return `<div class="card p tight"><div style="font-size:15px;font-weight:600">Want a text for big updates?</div>
    <div class="sub" style="font-size:13px">We’ll text you when we arrive, when your invoice is ready and when the job is done. Never marketing.</div>
    <div class="two"><button class="btn" style="min-height:46px;font-size:15px" data-a="notify" data-v="yes">Yes, Text Me</button><button class="btn sec" data-a="notify" data-v="no">No Thanks</button></div></div>`;
}
function moneyCard() {
  const bs = bills(); if (!bs.length) return '';
  const b = balance(), d = dueBill(), pend = pending();
  if (b <= 0.004) return `<div class="card p"><div class="row"><div class="lab">Balance due</div><div class="pill ok">Paid in full</div></div><div class="big">$0.00</div>
    <div class="sub">Thank you${P.name ? ', ' + esc(P.name) : ''}. ${bs.length === 1 ? 'Invoice ' + esc(bs[0].num) + ' is' : 'Your invoices are'} paid in full.</div>
    <button class="btn sec" data-a="doc" data-id="${esc(bs[bs.length - 1].id)}">View Paid Receipt</button></div>`;
  return `<div class="card p"><div class="row"><div class="lab">Balance due</div>${pend ? '<div class="pill blue">Payment pending</div>' : d.due ? `<div class="pill warn">Due ${esc(fmtDay(d.due).replace(/, \d{4}$/, ''))}</div>` : ''}</div>
    <div class="big">${usd(b)}</div><div class="sub">Invoice ${esc(d.num)}${P.title ? ' &nbsp;|&nbsp; ' + esc(P.title) : ''}</div>
    ${pend ? `<div class="sub">You told us you sent ${usd(pend.amount)} by ${esc(pend.how)}. It shows as paid here once Rowland Plumbing confirms it arrived, usually the same day.</div>` : `<button class="btn" data-a="pay" data-id="${esc(d.id)}">Make a Payment</button>`}
    <button class="btn sec" data-a="doc" data-id="${esc(d.id)}">View Invoice</button></div>`;
}
function jobLine() {
  const who = esc(P.tech || 'Your plumber');
  if (isDone()) return `Completed${P.doneOn ? ' ' + esc(fmtDay(P.doneOn)) : ''}.`;
  if (P.arrivedAt) return `${who} arrived${sameDay(P.arrivedAt) ? ' at ' + esc(clock(P.arrivedAt)) + ' and is working on your job now' : ' ' + esc(when(P.arrivedAt))}.`;
  if (P.omwAt && sameDay(P.omwAt)) return `${who} is on the way${P.eta ? ' and should arrive around ' + esc(P.eta) : ''}.`;
  if (doneCount()) return 'Work is under way.';
  if (P.start) return `Scheduled for ${esc(fmtWeekday(P.start))}${wallTime(P.start) ? ', around ' + esc(wallTime(P.start)) : ''}.`;
  return 'We’ll confirm a date with you soon.';
}
function jobCard() {
  const n = (P.tasks || []).length, d = doneCount(), hasRep = P.rep || num(P.pn) > 0;
  return `<div class="card p"><div class="row"><div class="lab">Your job</div>${isDone() ? '<div class="pill ok">Completed</div>' : started() ? '<div class="pill blue">In progress</div>' : ''}</div>
    <div style="font-size:20px;font-weight:700;overflow-wrap:anywhere">${esc(P.title || 'Plumbing service')}</div><div class="sub">${jobLine()}</div>
    ${n ? `<div><div class="row" style="font-size:13px;font-weight:600;margin-bottom:6px"><div>${d} of ${plural(n, 'task')} done</div><div style="color:var(--mut);font-weight:500">${P.upd ? 'Updated ' + esc(when(P.upd)) : ''}</div></div><div class="bar" role="img" aria-label="${d} of ${n} tasks done"><i style="width:${n ? d / n * 100 : 0}%"></i></div></div>` : ''}
    ${hasRep ? `<button class="btn sec" data-a="go" data-v="report">${P.rep === 'done' ? 'Completion Report' : P.rep === 'prog' ? 'Progress Report' : 'Job Photos'}${num(P.pn) && P.rep ? ' with Photos' : ''}</button>` : ''}</div>`;
}
function checklist() {
  const tasks = P.tasks || []; if (!tasks.length) return '';
  const next = tasks.findIndex(t => !t.d);
  return `<div><h2>Work checklist</h2><div class="card">${tasks.map((t, i) => `<div class="task${t.d ? '' : ' todo'}${flash.has(t.id) ? ' flash' : ''}"><div class="dot${t.d ? ' on' : ''}">${t.d ? CHECK : ''}</div>
    <div style="flex:1;min-width:0"><b>${esc(t.n)}</b><span class="s">${t.d ? 'Done' + (t.at ? ' ' + esc(when(t.at)) : '') : i === next && started() && !isDone() ? 'Up next' : 'To do'}</span></div>
    ${t.add && !t.d && sameDay(t.add) ? '<div class="tag">Added today</div>' : ''}</div>`).join('')}</div></div>`;
}
const rowsHTML = d => (d.rows || []).map(r => `<div class="ln"><span>${esc(r[0])}${r[1] ? `<small>${esc(r[1])}${r[2] ? ' at ' + esc(r[2]) : ''}</small>` : ''}</span><span>${esc(r[3])}</span></div>`).join('');
function paperwork() {
  const es = ests(), bs = bills(), docs = P.docs || [];
  if (!docs.length) return '';
  if (!bs.length && es.length === 1) { const d = es[0];
    return `<div><h2>Your estimate</h2><div class="card p tight"><div class="row"><div style="font-size:15px;font-weight:600">${esc(d.num || 'Estimate')}</div>${d.chg ? `<div class="pill warn">Updated ${esc(when(d.chg))}</div>` : ''}</div>
      <div class="rule">${rowsHTML(d)}</div><div class="rule" style="gap:4px"><div class="ln b"><span>Estimated total</span><span>${usd(d.total)}</span></div>${d.was && d.chg ? `<div class="sub" style="font-size:13px">Was ${usd(d.was)} before the update</div>` : ''}</div>
      <button class="btn sec" data-a="doc" data-id="${esc(d.id)}">View Estimate</button></div></div>`; }
  const state = d => d.q ? 'Estimate' : num(d.bal) <= 0.004 ? 'Paid' : num(d.paid) > 0.004 ? 'Partly paid' : 'Unpaid';
  return `<div><h2>Invoices and estimates</h2><div class="card">${docs.slice().reverse().map(d => `<button class="li" data-a="doc" data-id="${esc(d.id)}"><span><b>${esc(d.num || (d.q ? 'Estimate' : 'Invoice'))}</b><small>${esc(fmtDay(d.date))} &nbsp;|&nbsp; ${state(d)}</small></span><span class="amt">${usd(d.total)}</span></button>`).join('')}</div></div>`;
}
function footer() {
  const b = P.biz || {}, closes = X.closeAt && !isNaN(new Date(X.closeAt)) ? new Date(X.closeAt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  return `<div class="fine">This page updates by itself as work is completed. It is view only, so nothing here can be changed from this link. It shows only this job${closes ? `, and it closes ${esc(closes)}. Download anything you want to keep before then` : ' and closes 24 hours after the job is completed and paid'}. Questions? Call or text ${esc(nicePhone(b.phone || PHONE))}.${X.notify ? ` Update texts: ${X.notify === 'yes' ? 'on' : 'off'}. <button class="link" style="min-height:0;font-size:12px;display:inline" data-a="notify" data-v="${X.notify === 'yes' ? 'no' : 'yes'}">Turn ${X.notify === 'yes' ? 'off' : 'on'}</button>` : ''}</div>`;
}

/* ---------- screens ---------- */
function home() {
  return top() + stage() + `<div class="pad"><h1>Hello${P.name ? ', ' + esc(P.name) : ''}</h1>${reach()}${notifyCard()}${moneyCard()}${jobCard()}${checklist()}${paperwork()}
    ${!bills().length ? `<div class="card p tight"><div style="font-size:15px;font-weight:600">Payment</div><div class="sub" style="font-size:13px">Nothing is due yet. When your invoice is ready, a Make a Payment button appears here.</div><div class="btn off" aria-disabled="true">Payment opens with your invoice</div></div>` : ''}
    ${footer()}</div>`;
}
function docView() {
  const d = (P.docs || []).find(x => x.id === docId); if (!d) { view = 'home'; return home(); }
  const paid = !d.q && num(d.bal) <= 0.004, title = d.q ? 'ESTIMATE' : paid ? 'PAID RECEIPT' : 'INVOICE';
  return top() + `<div class="pad">${back('home', 'Back to my job')}<div class="paper"><div class="hd"><div class="row"><div class="t">${title}</div><div style="font-weight:700">${esc(d.num)}</div></div>
    <small>${esc(fmtDay(d.date))}${d.q ? (d.due ? ' &nbsp;|&nbsp; Valid until ' + esc(fmtDay(d.due)) : '') : paid ? (d.paidOn ? ' &nbsp;|&nbsp; Paid ' + esc(fmtDay(d.paidOn)) : '') : d.due ? ' &nbsp;|&nbsp; Due ' + esc(fmtDay(d.due)) : ''}</small></div>
    <div class="bd"><div><div class="lab" style="font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:var(--navy);font-weight:700">${d.q ? 'Prepared for' : 'Bill to'}</div><div style="font-size:15px;font-weight:600;margin-top:4px">${esc(P.full || P.name)}</div><div class="sub">${esc(P.title)}</div></div>
      <div class="rule">${rowsHTML(d) || '<div class="sub">No line items yet.</div>'}</div>
      <div class="rule">${(d.sums || []).map(s => `<div class="ln"><span>${esc(s[0])}</span><span>${esc(s[1])}</span></div>`).join('')}${(d.pays || []).map(s => `<div class="ln"><span>${esc(s[0])}</span><span>${esc(s[1])}</span></div>`).join('')}
        <div class="ln b"><span>${d.q ? 'Estimate total' : paid ? 'Paid in full' : 'Balance due'}</span><span>${usd(d.q || paid ? d.total : d.bal)}</span></div></div>
      ${(d.opts || []).length ? `<div class="rule"><div class="lab">Options</div>${d.opts.map(o => `<div class="ln"><span>${esc(o[0])}</span><span>${esc(o[1])}</span></div>`).join('')}</div>` : ''}
      ${d.terms ? `<div class="fine">${esc(d.terms)}</div>` : ''}</div></div>
    ${!d.q && !paid && !pending() ? `<button class="btn" data-a="pay" data-id="${esc(d.id)}">Make a Payment</button>` : ''}
    <button class="btn sec" data-a="pdf" data-k="doc">${ICON.down}Download PDF</button></div>`;
}
function payView() {
  const d = (P.docs || []).find(x => x.id === docId && !x.q && num(x.bal) > 0.004) || dueBill(); if (!d) { view = 'home'; return home(); }
  const card = https(d.card), fee = (P.cardFee || '').replace(/\.$/, '');
  const way = w => {
    if (w.k === 'Cash') return `<div class="way" style="cursor:default"><span><b>Cash</b><small>In person, with a receipt.</small></span></div>`;
    if (w.k === 'Check') return `<div class="way" style="cursor:default"><span><b>Check</b><small>Payable to ${esc(w.to)}.${w.mail ? ' Mail to ' + esc(w.mail) + '.' : ''} Write ${esc(d.num)} on the memo line.</small></span></div>`;
    const open = openWay === w.k;
    return `<button class="way" data-a="way" data-k="${esc(w.k)}" aria-expanded="${open}"><span><b>${esc(w.k)}</b><small>No fee. Send from ${w.k === 'Zelle' ? 'your bank app' : 'the ' + esc(w.k) + ' app'}.</small></span><span class="chev" aria-hidden="true">${open ? '&#8964;' : '&rsaquo;'}</span></button>
      ${open ? `<div class="sendbox"><div class="fine" style="font-size:13px">Send your payment to${w.as ? ` (shows as ${esc(w.as)})` : ''}</div>
        <div class="row"><div class="handle">${esc(w.to)}</div><button class="btn sec" style="width:auto;min-width:76px" data-a="copy" data-t="${esc(w.to)}">Copy</button></div>
        ${https(w.link) ? `<a class="btn sec" href="${esc(https(w.link))}" target="_blank" rel="noopener noreferrer">Open ${esc(w.k)}</a>` : ''}
        <label class="fine" for="amt" style="font-size:13px;font-weight:600">Amount you sent</label><input class="amt" id="amt" inputmode="decimal" autocomplete="off" value="${esc(num(d.bal).toFixed(2))}">
        <button class="btn" data-a="sent" data-k="${esc(w.k)}">I Sent My Payment</button>
        <div class="fine">Put ${esc(d.num)} in the note. Your page shows Payment pending until Rowland Plumbing confirms it arrived.</div></div>` : ''}`;
  };
  return top() + `<div class="pad">${back('home', 'Back to my job')}<div><h1>Make a payment</h1><div class="sub" style="margin-top:4px">Invoice ${esc(d.num)} &nbsp;|&nbsp; Balance ${usd(d.bal)}</div></div>
    <div class="card p tight"><h2 style="margin:0">Ways to pay</h2>
      ${card ? `<a class="way cardway" href="${esc(card)}" target="_blank" rel="noopener"><span><b>Pay ${usd(d.bal)} by Card</b><small>Secure checkout by Square.${fee ? ' ' + esc(fee) + '.' : ''} We never see your card number.</small></span><span class="chev" aria-hidden="true">&rsaquo;</span></a>` : ''}
      ${(P.ways || []).map(way).join('')}
      ${!card && !(P.ways || []).length ? `<div class="sub">Call or text ${esc(nicePhone((P.biz || {}).phone || PHONE))} to pay.</div>` : ''}</div>
    <div class="fine">Card payments mark the invoice paid right away. Other payments show as paid once Rowland Plumbing confirms them, usually the same day.</div></div>`;
}
function paidView() {
  const b = balance(), bs = bills(), last = bs[bs.length - 1], rev = https((P.biz || {}).review);
  return top() + `<div class="pad"><div class="card p center" style="padding:24px 18px"><svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label="Paid"><circle cx="28" cy="28" r="28" fill="#1b7a4a"/><path d="M16 29l8 8 16-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <h1>Payment received</h1><div class="sub" style="font-size:15px">Thank you${P.name ? ', ' + esc(P.name) : ''}. ${b <= 0.004 ? 'Your balance is paid in full.' : 'Your remaining balance is ' + usd(b) + '.'}</div>
    ${last ? `<button class="btn" data-a="doc" data-id="${esc(last.id)}">View ${b <= 0.004 ? 'Paid Receipt' : 'Invoice'}</button>` : ''}
    ${P.rep || num(P.pn) ? '<button class="btn sec" data-a="go" data-v="report">Job Report and Photos</button>' : ''}</div>
    ${rev ? `<div class="card p tight"><div style="font-size:16px;font-weight:700">How did we do?</div><div class="sub">A quick Google review helps a small family business like ours.</div><a class="btn sec" href="${esc(rev)}" target="_blank" rel="noopener noreferrer">Leave a Review</a></div>` : ''}
    <div class="card p tight"><h2 style="margin:0">Need something else?</h2>${reach()}</div>
    <button class="link" style="align-self:center" data-a="go" data-v="home">Back to my job</button></div>`;
}
function reportView() {
  const tasks = P.tasks || [], done = tasks.filter(t => t.d), open = tasks.filter(t => !t.d), fin = P.rep === 'done' || isDone();
  const tick = t => `<div style="display:flex;gap:10px;padding:5px 0;font-size:14px"><span style="color:var(--navy);font-weight:700">&#10003;</span><span style="overflow-wrap:anywhere">${esc(t.n)}</span></div>`;
  return top() + `<div class="pad">${back('home', 'Back to my job')}<div class="paper"><div class="hd"><div class="t">${fin ? 'COMPLETION REPORT' : 'PROGRESS REPORT'}</div><small>${esc(P.title)}${fin && P.doneOn ? ' &nbsp;|&nbsp; ' + esc(fmtDay(P.doneOn)) : ''}</small></div>
    <div class="bd"><div style="font-size:15px;font-weight:600">${esc(P.full || P.name)}</div>
      ${tasks.length ? `<div><h2>${fin ? 'Work completed' : 'Completed so far'}</h2>${done.map(tick).join('') || '<div class="sub">Nothing checked off yet.</div>'}</div>` : ''}
      ${!fin && open.length ? `<div><h2>Still to do</h2>${open.map(t => `<div style="display:flex;gap:10px;padding:5px 0;font-size:14px;color:var(--mut)"><span>&#9675;</span><span style="overflow-wrap:anywhere">${esc(t.n)}</span></div>`).join('')}</div>` : ''}
      ${P.photos ? `<div><h2>Job photos</h2>${PH.list ? (PH.list.length ? `<div class="photos">${PH.list.map((p, i) => `<div class="ph"><img src="${esc(p.data)}" alt="Job photo ${i + 1}" loading="lazy"><div>Photo ${i + 1}</div></div>`).join('')}</div>` : '<div class="sub">No photos to show right now.</div>') : '<div class="sub">Loading photos…</div>'}</div>` : ''}
      ${fin && (P.biz || {}).warranty ? `<div class="fine">${esc(P.biz.warranty)}</div>` : ''}<div class="sub" style="font-size:13px">Thank you for your business.</div></div></div>
    <button class="btn sec" data-a="pdf" data-k="report">${ICON.down}Download PDF</button></div>`;
}
function problem() {
  const call = `<a class="btn" href="tel:${tel(PHONE)}">Call ${PHONE}</a>`;
  const M = {
    none: ['This link isn’t active', 'It may have been replaced, turned off or mistyped. Please use the newest link we sent you, or give us a call.', call],
    closed: ['This page has closed', 'Your job is complete and paid, so this page has closed. Thank you for your business. If you need a copy of your receipt or report, call or text us and we’ll send it.', call],
    off: ['This page is unavailable right now', 'Please call or text us and we’ll help you directly.', call],
    slow: ['Please wait a few minutes', 'Too many tries came from this connection. Wait about ten minutes and open your link again, or give us a call.', call],
    net: ['Couldn’t load your job', 'Check your connection and try again.', '<button class="btn" data-a="retry">Try Again</button>']
  }[err] || [];
  return top() + `<div class="msg"><h1>${M[0]}</h1><div class="sub" style="font-size:15px">${M[1]}</div>${M[2]}</div>`;
}
const VIEWS = { home, doc: docView, pay: payView, paid: paidView, report: reportView };
function draw(keep) {
  const y = window.scrollY;
  $('#app').innerHTML = err || !P ? problem() : (VIEWS[view] || home)();
  window.scrollTo(0, keep ? y : 0); flash = new Set();
}
function go(v) { view = v; openWay = ''; if (v === 'report') photos(); draw(); }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); }

/* ---------- PDFs, made on this phone from what is on the screen. Nothing is uploaded or stored. ---------- */
let LOGO = null;
function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function logoData() {
  if (LOGO !== null) return LOGO;
  try { const b = await (await fetch('logo/rp-logo.png')).blob(); LOGO = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); } catch (e) { LOGO = ''; }
  return LOGO;
}
async function pdf(kind) {
  toast('Making your PDF…');
  try {
    if (!window.jspdf) await script('jspdf.umd.min.js');
    if (kind === 'report' && P.photos && !PH.list) await photos();
    const logo = await logoData(), b = P.biz || {}, doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
    const W = 612, H = 792, M = 48, NAVY = [29, 65, 125], INK = [20, 33, 58], MUT = [74, 86, 112];
    let y = M;
    const text = (t, x, yy, o = {}) => { doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.s || 10.5); doc.setTextColor(...(o.c || INK)); doc.text(String(t), x, yy, { align: o.a || 'left', maxWidth: o.w }); };
    const room = h => { if (y + h > H - 64) { doc.addPage(); y = M; } };
    const head = (title, right, sub) => {
      if (logo) doc.addImage(logo, 'PNG', M, y, 164, 42); else text(b.name || 'Rowland Plumbing', M, y + 26, { b: true, s: 18, c: NAVY });
      text([b.phone && nicePhone(b.phone), b.email].filter(Boolean).join('   '), W - M, y + 16, { a: 'right', s: 9.5, c: MUT });
      if (b.license) text('License ' + b.license, W - M, y + 30, { a: 'right', s: 9.5, c: MUT });
      y += 58; doc.setFillColor(...NAVY); doc.rect(M, y, W - 2 * M, 34, 'F');
      text(title, M + 12, y + 22, { b: true, s: 14, c: [255, 255, 255] }); if (right) text(right, W - M - 12, y + 22, { b: true, s: 12, c: [255, 255, 255], a: 'right' });
      y += 52; text(P.full || P.name || '', M, y, { b: true, s: 12 }); if (P.title) text(P.title, M, y + 15, { c: MUT });
      if (sub) text(sub, W - M, y, { a: 'right', c: MUT });
      y += 36;
    };
    const label = t => { room(30); text(t.toUpperCase(), M, y, { b: true, s: 9, c: NAVY }); y += 6; doc.setDrawColor(...NAVY); doc.setLineWidth(1); doc.line(M, y, W - M, y); y += 16; };
    const line = (l, r, o = {}) => { const rows = doc.setFont('helvetica', o.b ? 'bold' : 'normal').setFontSize(o.s || 10.5).splitTextToSize(String(l), W - 2 * M - 110); room(rows.length * 14 + (o.sub ? 12 : 0) + 4);
      rows.forEach((t, i) => text(t, M + (o.in || 0), y + i * 14, o)); if (r != null) text(r, W - M, y, { ...o, a: 'right' }); y += rows.length * 14; if (o.sub) { text(o.sub, M + (o.in || 0), y - 1, { s: 9, c: MUT }); y += 12; } y += 4; };
    let name = 'Rowland-Plumbing';
    if (kind === 'doc') {
      const d = (P.docs || []).find(x => x.id === docId); if (!d) return;
      const paid = !d.q && num(d.bal) <= 0.004;
      head(d.q ? 'ESTIMATE' : paid ? 'PAID RECEIPT' : 'INVOICE', d.num, [fmtDay(d.date), d.q ? (d.due ? 'Valid until ' + fmtDay(d.due) : '') : paid ? (d.paidOn ? 'Paid ' + fmtDay(d.paidOn) : '') : d.due ? 'Due ' + fmtDay(d.due) : ''].filter(Boolean).join('   '));
      label('Details'); (d.rows || []).forEach(r => line(r[0], r[3], { sub: r[1] ? r[1] + (r[2] ? ' at ' + r[2] : '') : '' }));
      y += 6; doc.setDrawColor(222, 227, 236); doc.line(W / 2, y, W - M, y); y += 16;
      (d.sums || []).concat(d.pays || []).forEach(s => { room(16); text(s[0], W / 2, y, { c: MUT }); text(s[1], W - M, y, { a: 'right' }); y += 16; });
      room(30); y += 4; doc.setFillColor(...NAVY); doc.rect(W / 2 - 8, y - 14, W / 2 - M + 8, 24, 'F');
      text(d.q ? 'Estimate total' : paid ? 'Paid in full' : 'Balance due', W / 2, y + 2, { b: true, c: [255, 255, 255] }); text(usd(d.q || paid ? d.total : d.bal), W - M - 8, y + 2, { b: true, c: [255, 255, 255], a: 'right' }); y += 34;
      if ((d.opts || []).length) { label('Options'); d.opts.forEach(o => line(o[0], o[1])); }
      if (d.terms) { y += 6; doc.setFont('helvetica', 'normal').setFontSize(9); doc.splitTextToSize(d.terms, W - 2 * M).forEach(t => { room(12); text(t, M, y, { s: 9, c: MUT }); y += 12; }); }
      name += '-' + (d.num || (d.q ? 'estimate' : 'invoice'));
    } else {
      const tasks = P.tasks || [], fin = P.rep === 'done' || isDone();
      head(fin ? 'COMPLETION REPORT' : 'PROGRESS REPORT', '', fin && P.doneOn ? 'Completed ' + fmtDay(P.doneOn) : 'As of ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
      if (tasks.length) { label(fin ? 'Work completed' : 'Completed so far'); tasks.filter(t => t.d).forEach(t => { room(20); doc.setDrawColor(...NAVY); doc.setLineWidth(1.5); doc.line(M + 1, y - 4, M + 4, y - 1); doc.line(M + 4, y - 1, M + 9, y - 8); line(t.n, null, { in: 16 }); }); }
      if (!fin && tasks.some(t => !t.d)) { y += 6; label('Still to do'); tasks.filter(t => !t.d).forEach(t => { room(20); doc.setDrawColor(...MUT); doc.setLineWidth(1); doc.circle(M + 5, y - 4, 3.5, 'S'); line(t.n, null, { in: 16, c: MUT }); }); }
      if (fin && b.warranty) { y += 6; label('Warranty'); doc.setFont('helvetica', 'normal').setFontSize(10); doc.splitTextToSize(b.warranty, W - 2 * M).forEach(t => { room(14); text(t, M, y, { s: 10 }); y += 14; }); }
      (PH.list || []).forEach((p, i) => { const w = 360, h = Math.min(300, w * (num(p.h) || 3) / (num(p.w) || 4)), ww = h * (num(p.w) || 4) / (num(p.h) || 3);
        if (i === 0) { doc.addPage(); y = M; label('Job photos'); } room(h + 34);
        const x = (W - ww) / 2; doc.setFillColor(...NAVY); doc.rect(x - 3, y - 3, ww + 6, h + 24, 'F');
        doc.addImage(p.data, /png/.test(p.data.slice(0, 20)) ? 'PNG' : 'JPEG', x, y, ww, h); text('Photo ' + (i + 1), W / 2, y + h + 14, { b: true, s: 10, c: [255, 255, 255], a: 'center' }); y += h + 40; });
      name += fin ? '-completion-report' : '-progress-report';
    }
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setDrawColor(222, 227, 236); doc.setLineWidth(0.5); doc.line(M, H - 44, W - M, H - 44); text([b.name || 'Rowland Plumbing', b.phone && nicePhone(b.phone)].filter(Boolean).join('   |   '), M, H - 30, { s: 9, c: MUT }); text(`Page ${i} of ${pages}`, W - M, H - 30, { s: 9, c: MUT, a: 'right' }); }
    doc.save(name.replace(/[^\w.-]+/g, '-') + '.pdf'); toast('PDF ready.');
  } catch (e) { toast('Couldn’t make the PDF here. Call or text us and we’ll send it.'); }
}

/* ---------- taps ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a;
  if (a === 'go') go(el.dataset.v);
  else if (a === 'doc') { docId = el.dataset.id; go('doc'); }
  else if (a === 'pay') { docId = el.dataset.id; go('pay'); }
  else if (a === 'way') { openWay = openWay === el.dataset.k ? '' : el.dataset.k; draw(true); }
  else if (a === 'retry') { err = ''; $('#app').innerHTML = top() + '<div class="msg"><div class="sub">Loading your job…</div></div>'; load(); }
  else if (a === 'pdf') pdf(el.dataset.k);
  else if (a === 'copy') { const t = el.dataset.t; try { await navigator.clipboard.writeText(t); toast('Copied ' + t); } catch (x) { toast('Press and hold the name to copy it.'); } }
  else if (a === 'notify') {
    const v = el.dataset.v; el.disabled = true;
    try { const r = await call('customer_say', { p: { notify: v } }); if (!r || !r.ok) throw 0; X = { ...X, notify: v }; draw(true); toast(v === 'yes' ? 'You’re set. We’ll text you for big updates.' : 'No problem. No update texts.'); }
    catch (x) { el.disabled = false; toast('Couldn’t save that just now. Please try again.'); }
  }
  else if (a === 'sent') {
    const amount = num(($('#amt') || {}).value.replace(/[^0-9.]/g, '')), how = el.dataset.k;
    if (!(amount > 0)) { toast('Enter the amount you sent.'); return; }
    el.disabled = true;
    try { const r = await call('customer_say', { p: { said: { how, amount } } }); if (!r || !r.ok) throw 0; X = { ...X, said: { how, amount: Math.min(amount, balance()), at: new Date().toISOString() } }; go('home'); toast('Thanks. Your payment shows as pending until Rowland Plumbing confirms it.'); load(true); }
    catch (x) { el.disabled = false; toast('Couldn’t send that just now. Please try again, or call us.'); }
  }
});
/* Fresh every 20 seconds while the page is on screen, and right away when the customer comes back to it (say, from paying). */
setInterval(() => { if (document.visibilityState === 'visible' && !err) load(true); }, POLL_MS);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (P || err === 'net')) load(true); });
window.addEventListener('hashchange', () => location.reload());
load();
})();
