// Shared helpers for the Cass&Kait Create stats backend.
// Data is stored as one summary document per day ("day:YYYY-MM-DD", Pacific time) in the "stats" Blobs store,
// plus a short "recent" list of the latest form inquiries for the admin dashboard.

export const ADMIN_EMAIL = 'cassidyrpk@gmail.com';
const MAX_KEYS = 300;

export function dayKey(date) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const g = (t) => p.find((x) => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}

export function blankDay() {
  return { visits: 0, pageviews: 0, durTotal: 0, addToCarts: 0, inquiries: 0, emailLeads: 0, quizCompletes: 0, signups: 0,
    visitors: {}, pages: {}, items: {}, who: {}, occasion: {}, sources: {}, cities: {}, devices: {}, delivery: {} };
}

const clean = (v, n = 80) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
function bump(map, key, by = 1) {
  key = clean(key);
  if (!key) return;
  if (!(key in map) && Object.keys(map).length >= MAX_KEYS) key = 'Other';
  map[key] = (map[key] || 0) + by;
}

// Apply one tracking event from the browser to a day document. Returns true if anything changed.
export function applyEvent(doc, ev, geo) {
  if (!ev || typeof ev !== 'object') return false;
  switch (ev.t) {
    case 'pv':
      doc.pageviews++;
      bump(doc.pages, ev.page || 'Other');
      if (ev.vid) doc.visitors[clean(ev.vid, 40)] = 1;
      if (ev.newVisit) {
        doc.visits++;
        bump(doc.sources, ev.source || 'Direct');
        bump(doc.devices, ev.device || 'Computer');
        if (geo && geo.city) bump(doc.cities, geo.city);
      }
      return true;
    case 'dur': {
      const s = Math.max(0, Math.min(1800, Math.round(Number(ev.sec) || 0)));
      doc.durTotal += s;
      return s > 0;
    }
    case 'add': doc.addToCarts++; bump(doc.items, ev.name || 'Unknown'); return true;
    case 'quiz': doc.quizCompletes++; bump(doc.who, ev.who || 'Not answered'); bump(doc.occasion, ev.occasion || 'Not answered'); return true;
    case 'signup': doc.signups++; return true;
    case 'lead': doc.emailLeads++; if (ev.delivery) bump(doc.delivery, ev.delivery); return true;
    default: return false;
  }
}

export async function updateDay(store, date, fn) {
  const key = 'day:' + dayKey(date);
  const doc = Object.assign(blankDay(), (await store.get(key, { type: 'json' })) || {});
  if (fn(doc)) await store.setJSON(key, doc);
  return doc;
}

function addMaps(into, from) { for (const k in from || {}) into[k] = (into[k] || 0) + from[k]; }
const top = (map, n = 6) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n);

export function summarize(days) {
  const t = blankDay();
  for (const d of days) {
    for (const k of ['visits', 'pageviews', 'durTotal', 'addToCarts', 'inquiries', 'emailLeads', 'quizCompletes', 'signups']) t[k] += d[k] || 0;
    for (const k of ['visitors', 'pages', 'items', 'who', 'occasion', 'sources', 'cities', 'devices', 'delivery']) addMaps(t[k], d[k]);
  }
  const visitors = Object.keys(t.visitors).length;
  return {
    t, kpis: {
      visitors, visits: t.visits, pageviews: t.pageviews,
      avgTimeSec: t.visits ? Math.round(t.durTotal / t.visits) : 0,
      addToCarts: t.addToCarts, inquiries: t.inquiries + t.emailLeads,
      quizCompletes: t.quizCompletes, signups: t.signups
    }
  };
}

export function buildReport(curDays, prevDays, dates, recent) {
  const cur = summarize(curDays), prev = summarize(prevDays);
  const change = {};
  for (const k in cur.kpis) {
    const a = cur.kpis[k], b = prev.kpis[k];
    change[k] = b ? Math.round(100 * (a - b) / b) : null;
  }
  return {
    live: true,
    kpis: cur.kpis, change,
    daily: curDays.map((d, i) => ({ date: dates[i], visits: d.visits || 0, inquiries: (d.inquiries || 0) + (d.emailLeads || 0) })),
    items: top(cur.t.items), pages: top(cur.t.pages), who: top(cur.t.who, 5), occasion: top(cur.t.occasion, 5),
    sources: top(cur.t.sources), cities: top(cur.t.cities), devices: top(cur.t.devices, 3), delivery: top(cur.t.delivery, 2),
    recent: (recent || []).slice(0, 10)
  };
}
