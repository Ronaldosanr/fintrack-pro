import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { initDatabase } from './db/database';
import { seedDatabase } from './db/seed';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import auditRoutes from './routes/audit.routes';
import authRoutes from './routes/auth.routes';
import expensesRoutes from './routes/expenses.routes';
import reportsRoutes from './routes/reports.routes';
import webhooksRoutes from './routes/webhooks.routes';

initDatabase();
seedDatabase();

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FinTrack Pro API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/webhooks', webhooksRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`[FinTrack Pro API] Servidor rodando em http://localhost:${env.port}`);
  console.log(`[FinTrack Pro API] Banco SQLite: ${env.databasePath}`);
});
