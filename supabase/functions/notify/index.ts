// RP Management: phone notifications (Web Push).
// Called three ways:
//   1. By the app, signed in:  { kind: 'test' }, { kind: 'task', id }, { kind: 'done', id }
//   2. By the website request form, no sign-in:  { kind: 'request' } (alerts about new requests not yet alerted)
//   3. By the schedule (push.sql), with the x-cron-secret header:  { kind: 'tick' } every minute (the first run after 7:00 AM also sends the morning summary)
// Secrets it reads (Supabase, Edge Functions, Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  (required) the key pair; the public one is also in app.js
//   CRON_SECRET                          (required) the same value as in push.sql
//   VAPID_SUBJECT                        (optional) mailto: or https: contact for the push services
//   APP_TZ                               (optional) defaults to America/New_York (Longwood, FL)
// Deploy with "Verify JWT" turned OFF. The function checks the sign-in itself.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const TZ = Deno.env.get('APP_TZ') || 'America/New_York';
const env = (k: string) => (Deno.env.get(k) || '').trim();
const admin = () => createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

type Doc = Record<string, any>;
type Sub = { endpoint: string; member_id: string; sub: any; prefs: Record<string, boolean> };
type Msg = { title: string; body: string; tag?: string; url?: string };

// Local wall-clock time in the business's time zone, as "YYYY-MM-DDTHH:MM".
function localNow(add = 0) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(Date.now() + add)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
const usd = (n: number) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clock = (s: string) => { const [h, m] = s.slice(11, 16).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const first = (n: string) => String(n || '').trim().split(/\s+/)[0] || '';

async function docs(db: any, col: string): Promise<Doc[]> {
  const out: Doc[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('docs').select('path,data').eq('col', col).range(from, from + 999);
    if (error) throw new Error(`read ${col}: ${error.message}`);
    out.push(...(data || []).map((r: any) => ({ ...r.data, id: r.data?.id || r.path.split('/').pop() })));
    if (!data || data.length < 1000) return out;
  }
}
async function subsFor(db: any, memberIds?: string[]): Promise<Sub[]> {
  let q = db.from('push_subs').select('endpoint,member_id,sub,prefs,ua,updated_at').order('updated_at', { ascending: false });
  if (memberIds) q = q.in('member_id', memberIds);
  const { data, error } = await q;
  if (error) throw new Error(`read push_subs: ${error.message}`);
  // One alert per phone: if the same person has two saved entries from the same phone and browser, use only the newest.
  const seen = new Set<string>();
  return (data || []).filter((s: any) => { const k = s.member_id + '|' + (s.ua || s.endpoint); if (seen.has(k)) return false; seen.add(k); return true; });
}
let ready = false;
function setup() {
  if (ready) return;
  const pub = env('VAPID_PUBLIC_KEY'), priv = env('VAPID_PRIVATE_KEY');
  if (!pub || !priv) throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are missing in Supabase secrets');
  webpush.setVapidDetails(env('VAPID_SUBJECT') || 'https://solomonrowland.github.io/rowlandplumbing/', pub, priv);
  ready = true;
}
async function send(db: any, subs: Sub[], msg: Msg, pref?: string) {
  setup();
  let sent = 0;
  for (const s of subs) {
    if (pref && s.prefs && s.prefs[pref] === false) continue;
    try { await webpush.sendNotification(s.sub, JSON.stringify(msg), { TTL: 60 * 60 * 12 }); sent++; }
    catch (e: any) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) await db.from('push_subs').delete().eq('endpoint', s.endpoint);
      else console.log('push failed:', e?.statusCode, e?.body || e?.message);
    }
  }
  return sent;
}

// Each morning: today's jobs for everyone, invoices and estimates for the owner and admin, tasks due today.
async function daily(db: any) {
  const day = localNow().slice(0, 10);
  const [jobs, invoices, todos, subs, members] = await Promise.all([docs(db, 'jobs'), docs(db, 'invoices'), docs(db, 'todos'), subsFor(db), db.from('members').select('member_id,is_owner,is_admin,status').then((r: any) => r.data || [])]);
  const staff = new Set(members.filter((m: any) => m.status === 'active' && (m.is_owner || m.is_admin)).map((m: any) => m.member_id));
  const jobById = new Map(jobs.map(j => [j.id, j]));
  const live = (j: Doc) => j.status !== 'cancelled' && j.status !== 'done' && j.start && String(j.start).slice(0, 10) <= day && String(j.end || j.start).slice(0, 10) >= day;
  const todaysJobs = jobs.filter(live).sort((a, b) => String(a.start).localeCompare(String(b.start)));
  const isQuote = (v: Doc) => v.status === 'quote';
  const custOf = (v: Doc) => (jobById.get(v.jobId) || {}).customer || 'a customer';
  const bal = (v: Doc) => Number(v.bal ?? 0);
  const dueToday = invoices.filter(v => !isQuote(v) && v.status === 'unpaid' && v.due === day);
  const overdue = invoices.filter(v => !isQuote(v) && v.status === 'unpaid' && v.due && v.due < day);
  const quotesEnding = invoices.filter(v => isQuote(v) && v.due === day);
  // Payroll runs every other Wednesday, counted from the date in Settings (Next payroll day). Crew is paid that Friday.
  const { data: setRow } = await db.from('docs').select('data').eq('path', 'meta/settings').maybeSingle();
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(setRow?.data?.payday || '') ? setRow.data.payday : '2026-12-09';
  const dayN = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const payrollToday = (((dayN(day) - dayN(anchor)) % 14) + 14) % 14 === 0;
  // Unpaid invoices sent a week ago or more, not reminded in the last week (the app stamps remindedOn when a reminder is texted).
  const weekAgo = new Date((dayN(day) - 7) * 864e5).toISOString().slice(0, 10);
  const nudge = invoices.filter(v => !isQuote(v) && v.status === 'unpaid' && bal(v) > 0.005 && String(v.sentOn || v.date || '9').slice(0, 10) <= weekAgo && (!v.remindedOn || v.remindedOn <= weekAgo));
  const fmtD = (n: number) => new Date(n * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  let sent = 0;
  const byMember = new Map<string, Sub[]>();
  subs.forEach(s => byMember.set(s.member_id, [...(byMember.get(s.member_id) || []), s]));
  for (const [mid, list] of byMember) {
    if (todaysJobs.length) {
      const names = todaysJobs.slice(0, 3).map(j => `${String(j.start).length > 10 ? clock(String(j.start)) + ' ' : ''}${j.title}${j.customer ? ' (' + j.customer + ')' : ''}`);
      sent += await send(db, list, { title: `${todaysJobs.length} job${todaysJobs.length === 1 ? '' : 's'} today`, body: names.join('\n') + (todaysJobs.length > 3 ? `\nand ${todaysJobs.length - 3} more` : ''), tag: 'jobs-' + day, url: './index.html#jobs' }, 'jobs');
    }
    const mine = todos.filter(t => !t.done && t.who === mid && t.due && String(t.due).slice(0, 10) === day);
    if (mine.length) sent += await send(db, list, { title: mine.length === 1 ? 'Task for today' : `${mine.length} tasks for today`, body: mine.slice(0, 4).map(t => (String(t.due).length > 10 ? clock(t.due) + ' ' : '') + t.title).join('\n'), tag: 'tasks-' + day, url: './index.html#home' }, 'tasks');
    if (!staff.has(mid)) continue;
    for (const v of dueToday.slice(0, 5)) sent += await send(db, list, { title: `Invoice #${v.num || ''} due today`, body: `${custOf(v)} owes ${usd(bal(v))}. Send a reminder?`, tag: 'inv-' + v.id, url: './index.html#invoices' }, 'invoices');
    if (overdue.length) sent += await send(db, list, { title: `${overdue.length} overdue invoice${overdue.length === 1 ? '' : 's'}`, body: `${usd(overdue.reduce((a, v) => a + bal(v), 0))} past due. Oldest: ${custOf(overdue.sort((a, b) => a.due.localeCompare(b.due))[0])}.`, tag: 'overdue-' + day, url: './index.html#invoices' }, 'invoices');
    if (nudge.length) sent += await send(db, list, { title: `Send payment reminder${nudge.length === 1 ? '' : 's'}`, body: `${nudge.length} unpaid invoice${nudge.length === 1 ? ' is' : 's are'} a week old or more: ${nudge.slice(0, 3).map(custOf).join(', ')}${nudge.length > 3 ? ' and more' : ''}. Tap to send reminders.`, tag: 'nudge-' + day, url: './index.html#home' }, 'invoices');
    if (payrollToday) sent += await send(db, list, { title: 'Run payroll today', body: `Pay period ${fmtD(dayN(day) - 14)} to ${fmtD(dayN(day) - 1)}. Crew gets paid Friday, ${fmtD(dayN(day) + 2)}.`, tag: 'payroll-' + day, url: './index.html#home' }, 'payroll');
    for (const v of quotesEnding.slice(0, 3)) sent += await send(db, list, { title: 'Estimate expires today', body: `${custOf(v)}: estimate ${v.num ? '#' + v.num : ''}. Follow up?`, tag: 'est-' + v.id, url: './index.html#invoices' }, 'estimates');
  }
  return sent;
}

// Every minute: tasks whose reminder time has come (up to an hour late, in case a run was missed).
async function tick(db: any) {
  const now = localNow(), since = localNow(-60 * 60 * 1000);
  // A task alerts only at its Reminder time. With the reminder turned off, it sends no alert (it still shows in the morning summary).
  // Tasks saved since Dec 2026 carry remindAt, the exact moment (set by the phone that made it, so any time zone works).
  // Older ones only have the wall-clock time, read in the business's time zone.
  const at = (t: Doc) => String(t.remind || ''), nowMs = Date.now();
  const due = (t: Doc) => { const ms = t.remindAt ? Date.parse(String(t.remindAt)) : NaN; return Number.isFinite(ms) ? ms <= nowMs && ms >= nowMs - 60 * 60 * 1000 : at(t).length > 10 && at(t) >= since && at(t) <= now; };
  const todos = (await docs(db, 'todos')).filter(t => !t.done && !t.reminded && t.who && t.remind && due(t));
  let sent = 0;
  for (const t of todos) {
    // Claim the task first, so two runs at once can never both send it. Only the run that claims it sends.
    const stamp = new Date().toISOString();
    const { data: won } = await db.from('docs').update({ data: { ...t, reminded: stamp } }).eq('path', `todos/${t.id}`).is('data->>reminded', null).select('path');
    if (!won || !won.length) continue;
    const subs = await subsFor(db, [t.who]);
    sent += await send(db, subs, { title: `Reminder: ${t.title}`, body: [t.remind && t.due ? 'Due ' + new Date(String(t.due).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }) + (String(t.due).length > 10 ? ' at ' + clock(t.due) : '') : '', t.place, t.cart ? 'Shopping cart attached' : '', t.note].filter(Boolean).join('\n') || 'Task reminder', tag: 'todo-' + t.id, url: './index.html#home' }, 'tasks');
  }
  return sent;
}

// New service requests from the website form: alert the owner and admins once per request.
// Called right after the form is sent ({ kind: 'request' }, no sign-in needed: it only alerts about requests
// already in the database that haven't been alerted yet) and again by the every-minute tick, as a backup.
async function requests(db: any) {
  const { data: rows } = await db.from('docs').select('path,data').eq('col', 'jobs').eq('data->>source', 'web').eq('data->>status', 'request').eq('data->>unread', 'true').is('data->>alerted', null).limit(20);
  if (!rows || !rows.length) return 0;
  const { data: members } = await db.from('members').select('member_id,is_owner,is_admin,status');
  const staff = (members || []).filter((m: any) => m.status === 'active' && (m.is_owner || m.is_admin)).map((m: any) => m.member_id);
  let sent = 0;
  for (const r of rows) {
    const j = r.data || {};
    // Claim it first, so two runs at once never both send it.
    const { data: won } = await db.from('docs').update({ data: { ...j, alerted: new Date().toISOString() } }).eq('path', r.path).is('data->>alerted', null).select('path');
    if (!won || !won.length || !staff.length) continue;
    const what = String(j.desc || j.title || '').replace(/\s+/g, ' ').slice(0, 110);
    sent += await send(db, await subsFor(db, staff), { title: `${j.urgent ? 'URGENT: ' : ''}${j.via === 'wix' ? 'Free quote request' : 'New request'} from ${j.customer || 'a customer'}`, body: [what, [j.phone, j.city || (j.zip ? 'ZIP ' + j.zip : '')].filter(Boolean).join(' · ')].filter(Boolean).join('\n'), tag: 'req-' + j.id, url: './index.html#jobs' }, 'requests');
  }
  return sent;
}

// The morning summary goes out once a day, on the first run after 7:00 AM Eastern (before 8).
// The day is claimed in one database step, so two runs at once can never both send it.
async function morningDue(db: any) {
  const n = localNow(), day = n.slice(0, 10), hm = n.slice(11, 16);
  if (hm < '07:00' || hm >= '08:00') return false;
  await db.from('docs').upsert({ path: 'meta/notify-state', col: 'meta', data: { day: '' } }, { onConflict: 'path', ignoreDuplicates: true });
  const { data } = await db.from('docs').update({ data: { day } }).eq('path', 'meta/notify-state').neq('data->>day', day).select('path');
  return !!(data && data.length);
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { ...CORS, 'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || CORS['Access-Control-Allow-Headers'] } });
  if (req.method === 'GET') {
    // Save to iPhone Contacts: the app sends a contact card here and gets it back as a real .vcf file,
    // which an iPhone opens with Create New Contact. Only a contact card is ever returned.
    const vc = new URL(req.url).searchParams.get('vc');
    if (vc) {
      let text = '';
      try { text = new TextDecoder().decode(Uint8Array.from(atob(vc.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (_) { /* bad input */ }
      if (!/^BEGIN:VCARD\r?\n[\s\S]*END:VCARD\s*$/.test(text) || text.length > 4000 || /<|>/.test(text)) return new Response('Not a contact card', { status: 400, headers: CORS });
      const fn = ((text.match(/^FN:(.*)$/m) || [])[1] || 'contact').replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-') || 'contact';
      return new Response(text, { headers: { ...CORS, 'Content-Type': 'text/vcard; charset=utf-8', 'Content-Disposition': `inline; filename="${fn}.vcf"`, 'Cache-Control': 'no-store' } });
    }
    const miss = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'CRON_SECRET'].filter(k => !env(k));
    return new Response(`RP Management notify is running.\n${miss.length ? 'MISSING secrets: ' + miss.join(', ') : 'Secrets: all set.'}\nTime here: ${localNow()} (${TZ})`, { headers: CORS });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const db = admin();
    const cron = req.headers.get('x-cron-secret') || '';
    if (body.kind === 'daily' || body.kind === 'tick') {
      if (!env('CRON_SECRET') || cron !== env('CRON_SECRET')) return json({ error: 'not allowed' }, 403);
      if (body.kind === 'daily') return json(body.force ? { ok: true, sent: await daily(db) } : { ok: true, skipped: 'the morning summary is sent by the every-minute tick' });
      return json({ ok: true, sent: await tick(db) + await requests(db) + (await morningDue(db) ? await daily(db) : 0) });
    }
    if (body.kind === 'request') return json({ ok: true, sent: await requests(db) });
    // Everything else comes from a signed-in team member.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u, error: uErr } = await db.auth.getUser(token);
    if (uErr || !u?.user) return json({ error: 'Please sign in again.' }, 401);
    const { data: me } = await db.from('members').select('member_id,name,status').eq('user_id', u.user.id).maybeSingle();
    if (!me || me.status !== 'active') return json({ error: 'Only team members can send notifications.' }, 403);
    if (body.kind === 'test') {
      const n = await send(db, await subsFor(db, [me.member_id]), { title: 'Notifications are on', body: 'RP Management will send alerts to this phone.', tag: 'test', url: './index.html#home' });
      return json({ ok: true, sent: n });
    }
    if (body.kind === 'task' || body.kind === 'done') {
      const { data: row } = await db.from('docs').select('data').eq('path', `todos/${String(body.id || '')}`).maybeSingle();
      const t = row?.data; if (!t) return json({ error: 'Task not found' }, 404);
      if (body.kind === 'task') {
        if (t.by !== me.member_id) return json({ error: 'Only the person who made the task can send it.' }, 403);
        const when = t.due ? ` ${String(t.due).length > 10 ? 'at ' + clock(t.due) + ' ' : ''}on ${new Date(String(t.due).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}` : '';
        const n = await send(db, await subsFor(db, [t.who]), { title: `New task from ${first(t.byName || me.name)}`, body: `${t.title}${when}${t.place ? '\n' + t.place : ''}`, tag: 'todo-' + t.id, url: './index.html#home' }, 'tasks');
        return json({ ok: true, sent: n });
      }
      if (t.who !== me.member_id && !t.done) return json({ ok: true, sent: 0 });
      const n = await send(db, await subsFor(db, [t.by]), { title: `${first(t.doneByName || me.name)} finished a task`, body: t.title, tag: 'done-' + t.id, url: './index.html#home' }, 'tasks');
      return json({ ok: true, sent: n });
    }
    return json({ error: 'Unknown request' }, 400);
  } catch (e) {
    console.log('notify failed:', (e as Error).message);
    return json({ error: (e as Error).message }, 500);
  }
});
