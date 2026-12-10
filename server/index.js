import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createDefaultData, DATA_SCHEMA_VERSION, enrichDataDefaults } from './defaultData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT_DIR, 'tasks.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = process.env.PORT || 3001;

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

let writeChain = Promise.resolve();

async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    const initial = createDefaultData();
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readData() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || (parsed.schemaVersion || 0) < DATA_SCHEMA_VERSION) {
    const upgraded = createDefaultData();
    await writeData(upgraded);
    return upgraded;
  }
  const enriched = enrichDataDefaults(parsed);
  if (enriched !== parsed) {
    await writeData(enriched);
    return enriched;
  }
  return parsed;
}

async function writeData(payload) {
  const dataToSave = {
    schemaVersion: payload.schemaVersion || DATA_SCHEMA_VERSION,
    operators: Array.isArray(payload.operators) ? payload.operators : [],
    devices: Array.isArray(payload.devices) ? payload.devices : [],
    accounts: Array.isArray(payload.accounts) ? payload.accounts : [],
    locations: Array.isArray(payload.locations) ? payload.locations : [],
    tasks: Array.isArray(payload.tasks) ? payload.tasks : [],
    qualityChecklist: Array.isArray(payload.qualityChecklist) ? payload.qualityChecklist : [],
    updatedAt: new Date().toISOString(),
  };

  const jsonStr = JSON.stringify(dataToSave, null, 2);

  writeChain = writeChain.then(async () => {
    const tempFile = `${DATA_FILE}.${Date.now()}.tmp`;
    try {
      await fs.writeFile(tempFile, jsonStr, 'utf8');
      await fs.rename(tempFile, DATA_FILE);
    } catch {
      await fs.writeFile(DATA_FILE, jsonStr, 'utf8');
      try {
        await fs.unlink(tempFile);
      } catch {
        // ignore cleanup error
      }
    }
  });

  await writeChain;
  return dataToSave;
}

app.get('/api/data', async (_req, res) => {
  try {
    const data = await readData();
    res.json(data);
  } catch (err) {
    console.error('[GET /api/data] Error:', err);
    res.status(500).json({ error: 'Veriler okunamadı.', details: err.message });
  }
});

app.post('/api/data', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Geçersiz veri formatı.' });
    }
    const saved = await writeData(body);
    res.json(saved);
  } catch (err) {
    console.error('[POST /api/data] Error:', err);
    res.status(500).json({ error: 'Veriler kaydedilemedi.', details: err.message });
  }
});

if (fsSync.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

ensureDataFile()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ Saha Planlayıcı API hazır: http://localhost:${PORT}`);
      console.log(`📁 Veri dosyası: ${DATA_FILE}`);
    });
  })
  .catch((err) => {
    console.error('Sunucu başlatılamadı:', err);
    process.exit(1);
  });
