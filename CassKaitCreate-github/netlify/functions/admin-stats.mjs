// Returns the dashboard numbers. Only works for the signed-in admin account (checked against Netlify Identity).
import { getStore } from '@netlify/blobs';
import { ADMIN_EMAIL, blankDay, buildReport, dayKey } from '../lib/stats.mjs';

export default async (req) => {
  const auth = req.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return Response.json({ error: 'Sign in required' }, { status: 401 });
  const origin = new URL(req.url).origin;
  const who = await fetch(origin + '/.netlify/identity/user', { headers: { authorization: auth } });
  if (!who.ok) return Response.json({ error: 'Sign in required' }, { status: 401 });
  const user = await who.json();
  if ((user.email || '').toLowerCase() !== ADMIN_EMAIL) return Response.json({ error: 'Admins only' }, { status: 403 });

  const days = Math.max(1, Math.min(365, parseInt(new URL(req.url).searchParams.get('days') || '30', 10) || 30));
  const store = getStore({ name: 'stats', consistency: 'strong' });
  const now = Date.now();
  const dates = [], prevDates = [];
  for (let i = days - 1; i >= 0; i--) dates.push(dayKey(new Date(now - i * 864e5)));
  for (let i = 2 * days - 1; i >= days; i--) prevDates.push(dayKey(new Date(now - i * 864e5)));
  const load = (d) => store.get('day:' + d, { type: 'json' }).then((x) => Object.assign(blankDay(), x || {}));
  const [cur, prev, recent] = await Promise.all([Promise.all(dates.map(load)), Promise.all(prevDates.map(load)), store.get('recent', { type: 'json' })]);
  return Response.json(buildReport(cur, prev, dates, recent), { headers: { 'cache-control': 'no-store' } });
};

export const config = { path: '/api/admin-stats' };
