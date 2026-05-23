import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import apiRouter from './routes/index.js';
import { runMigrations } from './db/migrate.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Basic rate limiting on auth to slow down brute force.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
});
app.use('/api/auth', authLimiter);

// Health check (useful for Railway).
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api', apiRouter);

// Any unmatched /api route returns clean JSON instead of an HTML error page.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// ---- Serve the built React client in production ----
const clientDist = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // SPA fallback: anything not matching /api goes to index.html.
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) =>
    res.json({ message: 'TaskFlow API is running. Build the client to serve the UI.' })
  );
}

// ---- Central error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: err.message || 'Something went wrong.' });
});

// ---- Boot ----
const start = async () => {
  try {
    await runMigrations();
  } catch (err) {
    console.error('[boot] Migration failed:', err.message);
    // Keep running so health checks pass; DB-dependent routes will surface errors.
  }
  app.listen(PORT, () => {
    console.log(`[server] TaskFlow listening on port ${PORT}`);
  });
};

start();
