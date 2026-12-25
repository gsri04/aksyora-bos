import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { listModules } from './modules/catalog.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigin, methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'aksyora-api',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  });
});

// Read-only catalogue. Workspace activation and authorization are intentionally
// not exposed until the database-backed membership checks are implemented.
app.get('/api/modules', (_req, res) => {
  res.status(200).json({ data: listModules(), meta: { count: listModules().length } });
});

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested API route does not exist.' } });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err?.message || 'Unknown error');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' } });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`AKSYORA API listening on port ${port}`);
});
