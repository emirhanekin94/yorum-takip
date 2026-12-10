import { createDefaultData, DATA_SCHEMA_VERSION, enrichDataDefaults } from '../server/defaultData.js';

const KV_KEY = 'tasks_data';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: JSON_HEADERS,
  });
}

async function handleApiData(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  const kv = env.TASKS_KV || env.KV;

  if (!kv) {
    return jsonResponse(
      {
        error:
          'Cloudflare KV bağlı değil. Settings > Bindings kısmından TASKS_KV ekleyin.',
      },
      500
    );
  }

  if (request.method === 'GET') {
    try {
      let data = await kv.get(KV_KEY, 'json');
      if (!data || (data.schemaVersion || 0) < DATA_SCHEMA_VERSION) {
        data = createDefaultData();
        await kv.put(KV_KEY, JSON.stringify(data));
      } else {
        const enriched = enrichDataDefaults(data);
        if (enriched !== data) {
          data = enriched;
          await kv.put(KV_KEY, JSON.stringify(data));
        }
      }
      return jsonResponse(data, 200);
    } catch (err) {
      return jsonResponse(
        { error: 'Veriler okunamadı.', details: err?.message || String(err) },
        500
      );
    }
  }

  if (request.method === 'POST') {
    try {
      const payload = await request.json();
      if (!payload || typeof payload !== 'object') {
        return jsonResponse({ error: 'Geçersiz veri formatı.' }, 400);
      }

      const dataToSave = {
        schemaVersion: payload.schemaVersion || DATA_SCHEMA_VERSION,
        operators: Array.isArray(payload.operators) ? payload.operators : [],
        devices: Array.isArray(payload.devices) ? payload.devices : [],
        accounts: Array.isArray(payload.accounts) ? payload.accounts : [],
        locations: Array.isArray(payload.locations) ? payload.locations : [],
        tasks: Array.isArray(payload.tasks) ? payload.tasks : [],
        qualityChecklist: Array.isArray(payload.qualityChecklist)
          ? payload.qualityChecklist
          : [],
        updatedAt: new Date().toISOString(),
      };

      await kv.put(KV_KEY, JSON.stringify(dataToSave));
      return jsonResponse(dataToSave, 200);
    } catch (err) {
      return jsonResponse(
        { error: 'Veriler kaydedilemedi.', details: err?.message || String(err) },
        500
      );
    }
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/data') {
      return handleApiData(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
