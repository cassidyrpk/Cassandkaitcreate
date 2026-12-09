// Receives small anonymous tracking beacons from the website (page views, time on page, cart adds, quiz results).
import { getStore } from '@netlify/blobs';
import { applyEvent, updateDay } from '../lib/stats.mjs';

export default async (req, context) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const text = await req.text();
  if (text.length > 4000) return new Response('Too large', { status: 413 });
  let events;
  try { events = JSON.parse(text); } catch { return new Response('Bad request', { status: 400 }); }
  if (!Array.isArray(events)) events = [events];
  events = events.slice(0, 10);
  const geo = context.geo || {};
  const city = geo.city ? geo.city + (geo.subdivision && geo.subdivision.code ? ', ' + geo.subdivision.code : '') : '';
  const store = getStore({ name: 'stats', consistency: 'strong' });
  await updateDay(store, new Date(), (doc) => events.map((ev) => applyEvent(doc, ev, { city })).some(Boolean));
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/track' };
