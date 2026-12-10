// RP Management: "Get a Free Quote" from rowlandplumbing.com (Wix) lands in the app as a New Request.
// Wix Automations calls this when the form is sent: trigger "Form submitted", action "Send HTTP request",
// method POST, URL .../functions/v1/wix-quote?key=<WIX_KEY>, body "All automation data".
// It finds name, email, phone and city in whatever shape Wix sends, saves one New Request job,
// and asks the notify function to alert the owner and office.
// Secrets it reads:
//   WIX_KEY   (required) any long random text; the same text goes at the end of the URL in Wix
// Deploy with "Verify JWT" turned OFF (Wix can't sign in). The key in the URL is the lock.
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => (Deno.env.get(k) || '').trim();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const same = (a: string, b: string) => { if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// Flatten anything Wix sends into [key, value] pairs. Handles plain fields, nested objects,
// and lists of { label | name | key | fieldName, value } that some form payloads use.
function pairs(x: unknown, path = '', out: [string, string][] = []): [string, string][] {
  if (x == null) return out;
  if (Array.isArray(x)) { x.forEach((v, i) => pairs(v, path + '.' + i, out)); return out; }
  if (typeof x === 'object') {
    const o = x as Record<string, unknown>, lab = o.label ?? o.fieldName ?? o.name ?? o.key ?? o.title;
    if (typeof lab === 'string' && ('value' in o) && (typeof o.value !== 'object' || o.value === null)) out.push([lab, String(o.value ?? '')]);
    for (const [k, v] of Object.entries(o)) pairs(v, path ? path + '.' + k : k, out);
    return out;
  }
  out.push([path, String(x)]);
  return out;
}
const norm = (k: string) => k.toLowerCase().replace(/^.*[.:]/, '').replace(/[^a-z]/g, '');
// Skip things that describe the form or the site itself (like form.name = "Get a Free Quote").
const aboutForm = (k: string) => /(^|\.)(form|site|business|automation|trigger|meta|metadata|owner)(\.|$)/i.test(k.replace(/[^.]*$/, ''));
function pick(list: [string, string][], test: (k: string) => boolean) {
  const hit = list.find(([k, v]) => !aboutForm(k) && test(norm(k)) && v.trim()); return hit ? hit[1].trim() : '';
}

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ ok: true, hint: 'POST the Wix form here.' });
  const key = env('WIX_KEY');
  if (!key) return json({ error: 'WIX_KEY is missing in Supabase secrets' }, 500);
  if (!same(new URL(req.url).searchParams.get('key') || '', key)) return json({ error: 'not allowed' }, 403);

  const raw = await req.text();
  let body: unknown = {}; try { body = JSON.parse(raw); } catch { body = Object.fromEntries(new URLSearchParams(raw)); }
  const list = pairs(body);
  console.log('wix-quote fields:', list.map(([k]) => k).join(', ').slice(0, 1000));   // field names only, so no customer details sit in the logs

  const first = pick(list, k => k === 'firstname' || k === 'first'), last = pick(list, k => k === 'lastname' || k === 'last');
  const name = (pick(list, k => k === 'name' || k === 'fullname' || k === 'yourname' || k === 'contactname') || [first, last].filter(Boolean).join(' ')).slice(0, 80);
  const email = pick(list, k => k.includes('email')).toLowerCase().slice(0, 120);
  let phone = pick(list, k => k.includes('phone') || k === 'mobile' || k === 'tel').replace(/\D/g, '');
  if (phone.length === 11 && phone[0] === '1') phone = phone.slice(1);
  if (phone.length === 10) phone = `(${phone.slice(0, 3)}) ${phone.slice(3, 6)}-${phone.slice(6)}`;
  const city = pick(list, k => k === 'city' || k.includes('city') || k === 'town' || k.includes('location')).slice(0, 60);
  const note = pick(list, k => ['message', 'msg', 'comments', 'comment', 'details', 'description', 'howcanwehelp', 'whatdoyouneedhelpwith', 'whatdoyouneed', 'notes', 'note', 'service'].includes(k) || k.includes('help') || k.includes('describe')).slice(0, 2000);
  // Optional "Is this urgent?" or "Emergency?" field: yes, true, checked or urgent counts as urgent.
  const urg = pick(list, k => k.includes('urgent') || k.includes('emergency'));
  const urgent = /^(yes|y|true|1|on|checked|urgent|emergency)/i.test(urg);
  if (!name && !phone && !email) return json({ error: 'no name, phone or email found in what Wix sent' }, 422);

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  // Same person twice in a day (a double tap on Submit): keep the first one.
  if (phone || email) {
    const since = new Date(Date.now() - 864e5).toISOString();
    const { data: dup } = await db.from('docs').select('path').eq('col', 'jobs').eq('data->>source', 'web').eq(phone ? 'data->>phone' : 'data->>email', phone || email).gt('updated_at', since).limit(1);
    if (dup && dup.length) return json({ ok: true, duplicate: true });
  }
  const id = 'req' + crypto.randomUUID().replace(/-/g, '');
  const desc = note || 'Free quote request from the website.';
  const job = {
    id, ts: Date.now(), title: 'Free Quote Request', customer: name || 'Website visitor', phone, email, city, zip: '', address: city,
    desc, want: '', urgent, status: 'request', start: '', end: '', source: 'web', via: 'wix', unread: true,
    reqAt: new Date().toISOString().slice(0, 19) + 'Z', tasks: [], mats: [], crew: []
  };
  const { error } = await db.from('docs').insert({ path: 'jobs/' + id, col: 'jobs', data: job });
  if (error) return json({ error: 'could not save: ' + error.message }, 500);
  // Alert the owner and office now. If this misses, the every-minute check sends it.
  try { await fetch(env('SUPABASE_URL') + '/functions/v1/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'request' }) }); } catch { /* backup tick sends it */ }
  return json({ ok: true, id });
});
