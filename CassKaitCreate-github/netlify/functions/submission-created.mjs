// Runs automatically every time someone submits a Netlify form (cart order or custom idea).
// Counts the inquiry and keeps a short list of the latest ones for the admin dashboard.
import { connectLambda, getStore } from '@netlify/blobs';
import { updateDay } from '../lib/stats.mjs';

export const handler = async (event) => {
  connectLambda(event);
  let payload = {};
  try { payload = JSON.parse(event.body).payload || {}; } catch { return { statusCode: 200 }; }
  const form = payload.form_name || '';
  if (form !== 'cart-inquiry' && form !== 'inquiry') return { statusCode: 200 };
  const data = payload.data || {};
  const store = getStore({ name: 'stats', consistency: 'strong' });
  await updateDay(store, new Date(payload.created_at || Date.now()), (doc) => {
    doc.inquiries++;
    if (data.delivery) doc.delivery[String(data.delivery).slice(0, 60)] = (doc.delivery[String(data.delivery).slice(0, 60)] || 0) + 1;
    return true;
  });
  const recent = (await store.get('recent', { type: 'json' })) || [];
  recent.unshift({
    date: new Date(payload.created_at || Date.now()).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric' }),
    name: String(data.name || '').slice(0, 60),
    type: form === 'cart-inquiry' ? 'Cart order' : 'Custom idea',
    what: String(form === 'cart-inquiry' ? (data.items || '') : (data.idea || '')).replace(/\s+/g, ' ').slice(0, 140),
    delivery: String(data.delivery || '').replace('Local pickup in Ventura County', 'Pickup').replace('Ship to me', 'Ship')
  });
  await store.setJSON('recent', recent.slice(0, 50));
  return { statusCode: 200 };
};
