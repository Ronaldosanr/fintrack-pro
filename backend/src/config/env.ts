import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const rawDbUrl = process.env.DATABASE_URL || './data/fintrack.db';
const normalizedDbPath = rawDbUrl.replace(/^file:/i, '');
const resolvedDbPath = path.isAbsolute(normalizedDbPath)
  ? normalizedDbPath
  : path.resolve(process.cwd(), normalizedDbPath);

export const env = {
  port: Number(process.env.PORT) || 3001,
  jwtSecret: process.env.JWT_SECRET || 'fintrack-pro-dev-secret-change-in-production',
  databasePath: resolvedDbPath,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
