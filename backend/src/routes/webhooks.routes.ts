import { Request, Response, Router } from 'express';
import { db } from '../db/database';
import { getClientIp, logAudit } from '../services/audit.service';
import { ExpenseWithUsersRow, PaymentStatus } from '../types';
import { mapExpenseRow } from './expenses.routes';

const router = Router();

const PAYMENT_STATUS_MAP: Record<string, PaymentStatus> = {
  pago: 'pago',
  paid: 'pago',
  completed: 'pago',
  processando: 'processando',
  processing: 'processando',
  falhou: 'falhou',
  failed: 'falhou',
};

/**
 * POST /api/webhooks/payment-callback
 * Simula o recebimento de confirmação de pagamento vinda de um gateway externo.
 * Payload esperado: { expenseId, transactionId, status }
 */
router.post('/payment-callback', (req: Request, res: Response) => {
  const { expenseId, transactionId, status } = req.body as {
    expenseId?: number | string;
    transactionId?: string;
    status?: string;
  };

  const parsedExpenseId = Number(expenseId);
  if (!Number.isInteger(parsedExpenseId) || parsedExpenseId <= 0) {
    res.status(400).json({ error: 'Campo expenseId inválido ou ausente.' });
    return;
  }

  if (!transactionId || !transactionId.trim()) {
    res.status(400).json({ error: 'Campo transactionId é obrigatório.' });
    return;
  }

  const normalizedStatus = status ? PAYMENT_STATUS_MAP[status.trim().toLowerCase()] : undefined;
  if (!normalizedStatus) {
    res.status(400).json({
      error: 'Status de pagamento inválido. Utilize: pago (paid), processando (processing) ou falhou (failed).',
    });
    return;
  }

  const existing = db
    .prepare<[number], { id: number; status: string; payment_status: string }>(
      'SELECT id, status, payment_status FROM expenses WHERE id = ?'
    )
    .get(parsedExpenseId);

  if (!existing) {
    res.status(404).json({ error: 'Despesa referenciada no webhook não encontrada.' });
    return;
  }

  if (existing.status !== 'aprovado') {
    res.status(409).json({
      error: 'Pagamento só pode ser confirmado para despesas com status aprovado.',
    });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE expenses
    SET payment_status = ?, transaction_id = ?, updated_at = ?
    WHERE id = ?
  `).run(normalizedStatus, transactionId.trim(), now, parsedExpenseId);

  const updatedRow = db
    .prepare(`
      SELECT
        e.*,
        u.name AS user_name,
        u.email AS user_email,
        r.name AS reviewer_name
      FROM expenses e
      INNER JOIN users u ON u.id = e.user_id
      LEFT JOIN users r ON r.id = e.reviewed_by
      WHERE e.id = ?
    `)
    .get(parsedExpenseId) as ExpenseWithUsersRow;

  const signatureHeader = req.headers['x-webhook-signature'];

  logAudit({
    userId: null,
    action: 'WEBHOOK_PAYMENT_RECEIVED',
    entityType: 'webhook',
    entityId: parsedExpenseId,
    details: {
      expenseId: parsedExpenseId,
      transactionId: transactionId.trim(),
      paymentStatus: normalizedStatus,
      signaturePresent: Boolean(signatureHeader),
    },
    ipAddress: getClientIp(req),
  });

  res.json({
    received: true,
    message: 'Callback de pagamento processado com sucesso.',
    expense: mapExpenseRow(updatedRow),
  });
});

export default router;
