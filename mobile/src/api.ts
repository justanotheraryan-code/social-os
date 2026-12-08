// Shared client for S(#)CIAL OS v2 Backend (works locally or against hosted URL)
export const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export async function fetchVenueState() {
  const res = await fetch(`${API_BASE}/api/state`);
  if (!res.ok) throw new Error('Unable to reach S(#)CIAL backend');
  return res.json();
}

export async function placeTableRound(
  tableId: string,
  items: Array<{ menuId: string; qty: number; variant?: string; priceDelta?: number }>,
  orderedBy: string
) {
  const res = await fetch(`${API_BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tableId, items, orderedBy })
  });
  return res.json();
}

export async function nudgeOrderItem(itemId: string) {
  const res = await fetch(`${API_BASE}/api/orders/items/${encodeURIComponent(itemId)}/nudge`, {
    method: 'POST'
  });
  return res.json();
}

export async function joinTableSession(tableId: string, name: string) {
  const res = await fetch(`${API_BASE}/api/tables/${encodeURIComponent(tableId)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  return res.json();
}

export async function joinEntryQrQueue(payload: {
  guestName: string;
  phone: string;
  partySize: number;
  zonePreference: string;
  loyaltyTier?: string;
}) {
  const res = await fetch(`${API_BASE}/api/waitlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, reservationType: 'Entry QR Scan' })
  });
  return res.json();
}

export async function sendServicePing(tableId: string, type: string, note: string) {
  const res = await fetch(`${API_BASE}/api/tables/${encodeURIComponent(tableId)}/ping`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, note })
  });
  return res.json();
}

export async function lockTableBill(tableId: string) {
  const res = await fetch(`${API_BASE}/api/bills/${encodeURIComponent(tableId)}/lock`, { method: 'POST' });
  return res.json();
}

export async function reopenTableBill(tableId: string) {
  const res = await fetch(`${API_BASE}/api/bills/${encodeURIComponent(tableId)}/reopen`, { method: 'POST' });
  return res.json();
}

export async function settleTableBill(tableId: string, splitMode: string, serviceChargeOptIn: boolean) {
  const res = await fetch(`${API_BASE}/api/bills/${encodeURIComponent(tableId)}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method: 'UPI · Native App', splitMode, serviceChargeOptIn })
  });
  return res.json();
}
