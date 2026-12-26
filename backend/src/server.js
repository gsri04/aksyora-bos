import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { listModules } from './modules/catalog.js';
import { register, login, authenticate, logout } from './auth/auth.js';
import hrRoutes from './hr/routes.js';
import hrOperationsRoutes from './hr/operations.js';
import marketingRoutes from './marketing/routes.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigin, methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '20kb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } }
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'aksyora-api',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/modules', (_req, res) => {
  const data = listModules();
  res.status(200).json({ data, meta: { count: data.length } });
});

app.post('/api/auth/register', authLimiter, register);
app.post('/api/auth/login', authLimiter, login);
app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ data: { user: { id: req.auth.userId, email: req.auth.email, displayName: req.auth.displayName }, workspace: { id: req.auth.workspaceId }, membershipId: req.auth.membershipId, role: req.auth.role } });
});
app.post('/api/auth/logout', authenticate, logout);
app.use('/api/hr', hrRoutes);
app.use('/api/hr', hrOperationsRoutes);
app.use('/api/marketing', marketingRoutes);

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
