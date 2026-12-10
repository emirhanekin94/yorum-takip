const API_URL = '/api/data';

export async function fetchAppData() {
  const res = await fetch(API_URL, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Veri alınamadı (${res.status})`);
  }
  return res.json();
}

export async function saveAppData(data) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Veri kaydedilemedi (${res.status})`);
  }
  return res.json();
}
