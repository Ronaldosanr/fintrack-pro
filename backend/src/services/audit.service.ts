import { Request } from 'express';
import { db } from '../db/database';
import { AuditLogDTO, AuditLogRow } from '../types';

interface LogAuditParams {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function logAudit(params: LogAuditParams): void {
  const stmt = db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    params.userId ?? null,
    params.action,
    params.entityType,
    params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
    params.details ? JSON.stringify(params.details) : null,
    params.ipAddress ?? null
  );
}

export function listAuditLogs(limit = 100): AuditLogDTO[] {
  const safeLimit = Math.min(Math.max(limit, 1), 500);

  const rows = db
    .prepare<[number], AuditLogRow>(`
      SELECT
        a.id,
        a.user_id,
        u.email AS user_email,
        u.name AS user_name,
        a.action,
        a.entity_type,
        a.entity_id,
        a.details,
        a.ip_address,
        a.created_at
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC
      LIMIT ?
    `)
    .all(safeLimit);

  return rows.map((row) => {
    let parsedDetails: Record<string, unknown> | null = null;
    if (row.details) {
      try {
        parsedDetails = JSON.parse(row.details) as Record<string, unknown>;
      } catch {
        parsedDetails = { raw: row.details };
      }
    }

    return {
      id: row.id,
      userId: row.user_id,
      userEmail: row.user_email,
      userName: row.user_name,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      details: parsedDetails,
      ipAddress: row.ip_address,
      createdAt: row.created_at,
    };
  });
}
