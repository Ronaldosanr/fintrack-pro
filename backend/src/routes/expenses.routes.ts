import { Request, Response, Router } from 'express';
import { db } from '../db/database';
import { authenticate, requireRole } from '../middleware/auth';
import { getClientIp, logAudit } from '../services/audit.service';
import { ExpenseDTO, ExpenseStatus, ExpenseWithUsersRow } from '../types';

const router = Router();

const VALID_STATUSES: ExpenseStatus[] = ['pendente', 'aprovado', 'rejeitado'];

const BASE_EXPENSE_SELECT = `
  SELECT
    e.*,
    u.name AS user_name,
    u.email AS user_email,
    r.name AS reviewer_name
  FROM expenses e
  INNER JOIN users u ON u.id = e.user_id
  LEFT JOIN users r ON r.id = e.reviewed_by
`;

export function mapExpenseRow(row: ExpenseWithUsersRow): ExpenseDTO {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    title: row.title,
    category: row.category,
    amount: row.amount,
    description: row.description ?? '',
    receiptRef: row.receipt_ref ?? '',
    status: row.status,
    paymentStatus: row.payment_status,
    transactionId: row.transaction_id,
    reviewedBy: row.reviewed_by,
    reviewerName: row.reviewer_name,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

router.use(authenticate);

// GET /api/expenses — colaborador vê apenas as suas; gestor vê todas
router.get('/', (req: Request, res: Response) => {
  const user = req.user!;
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : undefined;
  const categoryFilter = typeof req.query.category === 'string' ? req.query.category : undefined;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (user.role !== 'gestor') {
    conditions.push('e.user_id = ?');
    params.push(user.userId);
  }

  if (statusFilter && VALID_STATUSES.includes(statusFilter as ExpenseStatus)) {
    conditions.push('e.status = ?');
    params.push(statusFilter);
  }

  if (categoryFilter && categoryFilter.trim().length > 0) {
    conditions.push('e.category = ?');
    params.push(categoryFilter.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `${BASE_EXPENSE_SELECT} ${whereClause} ORDER BY e.id DESC`;

  const rows = db.prepare(query).all(...params) as ExpenseWithUsersRow[];
  const expenses = rows.map(mapExpenseRow);

  const summary = expenses.reduce(
    (acc, item) => {
      acc.totalRequested += item.amount;
      if (item.status === 'aprovado') {
        acc.totalApproved += item.amount;
        acc.approvedCount += 1;
      } else if (item.status === 'pendente') {
        acc.totalPending += item.amount;
        acc.pendingCount += 1;
      } else if (item.status === 'rejeitado') {
        acc.totalRejected += item.amount;
        acc.rejectedCount += 1;
      }
      return acc;
    },
    {
      totalRequested: 0,
      totalApproved: 0,
      totalPending: 0,
      totalRejected: 0,
      approvedCount: 0,
      pendingCount: 0,
      rejectedCount: 0,
      totalCount: expenses.length,
    }
  );

  res.json({ expenses, summary });
});

// POST /api/expenses — cria uma nova solicitação de reembolso
router.post('/', (req: Request, res: Response) => {
  const user = req.user!;
  const { title, category, amount, description, receiptRef } = req.body as {
    title?: string;
    category?: string;
    amount?: number | string;
    description?: string;
    receiptRef?: string;
  };

  if (!title || !title.trim()) {
    res.status(400).json({ error: 'O título da despesa é obrigatório.' });
    return;
  }

  if (!category || !category.trim()) {
    res.status(400).json({ error: 'A categoria da despesa é obrigatória.' });
    return;
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    res.status(400).json({ error: 'Informe um valor numérico maior que zero.' });
    return;
  }

  const insertResult = db
    .prepare(`
      INSERT INTO expenses (user_id, title, category, amount, description, receipt_ref)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(
      user.userId,
      title.trim(),
      category.trim(),
      Math.round(numericAmount * 100) / 100,
      description?.trim() ?? '',
      receiptRef?.trim() ?? ''
    );

  const createdRow = db
    .prepare(`${BASE_EXPENSE_SELECT} WHERE e.id = ?`)
    .get(insertResult.lastInsertRowid) as ExpenseWithUsersRow | undefined;

  if (!createdRow) {
    res.status(500).json({ error: 'Erro ao recuperar despesa recém-criada.' });
    return;
  }

  const expense = mapExpenseRow(createdRow);

  logAudit({
    userId: user.userId,
    action: 'EXPENSE_CREATED',
    entityType: 'expense',
    entityId: expense.id,
    details: {
      title: expense.title,
      category: expense.category,
      amount: expense.amount,
    },
    ipAddress: getClientIp(req),
  });

  res.status(201).json({ expense });
});

// GET /api/expenses/:id — busca detalhes de uma despesa específica
router.get('/:id', (req: Request, res: Response) => {
  const user = req.user!;
  const expenseId = Number(req.params.id);

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    res.status(400).json({ error: 'ID de despesa inválido.' });
    return;
  }

  const row = db
    .prepare(`${BASE_EXPENSE_SELECT} WHERE e.id = ?`)
    .get(expenseId) as ExpenseWithUsersRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Despesa não encontrada.' });
    return;
  }

  if (user.role !== 'gestor' && row.user_id !== user.userId) {
    res.status(403).json({ error: 'Você não tem permissão para visualizar esta despesa.' });
    return;
  }

  res.json({ expense: mapExpenseRow(row) });
});

// PATCH /api/expenses/:id/status — gestor aprova ou rejeita uma despesa
router.patch('/:id/status', requireRole('gestor'), (req: Request, res: Response) => {
  const user = req.user!;
  const expenseId = Number(req.params.id);
  const { status } = req.body as { status?: ExpenseStatus };

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    res.status(400).json({ error: 'ID de despesa inválido.' });
    return;
  }

  if (!status || !VALID_STATUSES.includes(status)) {
    res.status(400).json({
      error: `Status inválido. Valores aceitos: ${VALID_STATUSES.join(', ')}.`,
    });
    return;
  }

  const existing = db
    .prepare<[number], { id: number; status: ExpenseStatus; title: string; amount: number }>(
      'SELECT id, status, title, amount FROM expenses WHERE id = ?'
    )
    .get(expenseId);

  if (!existing) {
    res.status(404).json({ error: 'Despesa não encontrada.' });
    return;
  }

  const now = new Date().toISOString();

  db.prepare(`
    UPDATE expenses
    SET status = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
    WHERE id = ?
  `).run(status, user.userId, now, now, expenseId);

  const updatedRow = db
    .prepare(`${BASE_EXPENSE_SELECT} WHERE e.id = ?`)
    .get(expenseId) as ExpenseWithUsersRow;

  const action =
    status === 'aprovado'
      ? 'EXPENSE_APPROVED'
      : status === 'rejeitado'
        ? 'EXPENSE_REJECTED'
        : 'EXPENSE_STATUS_UPDATED';

  logAudit({
    userId: user.userId,
    action,
    entityType: 'expense',
    entityId: expenseId,
    details: {
      previousStatus: existing.status,
      newStatus: status,
      title: existing.title,
      amount: existing.amount,
    },
    ipAddress: getClientIp(req),
  });

  res.json({ expense: mapExpenseRow(updatedRow) });
});

export default router;
