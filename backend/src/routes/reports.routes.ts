import { Request, Response, Router } from 'express';
import { db } from '../db/database';
import { authenticate } from '../middleware/auth';
import { getClientIp, logAudit } from '../services/audit.service';
import { ExpenseWithUsersRow } from '../types';
import { mapExpenseRow } from './expenses.routes';

const router = Router();

function escapeCsvField(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.use(authenticate);

// GET /api/reports/export?format=json|csv
router.get('/export', (req: Request, res: Response) => {
  const user = req.user!;
  const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';

  if (format !== 'json' && format !== 'csv') {
    res.status(400).json({ error: 'Formato inválido. Utilize format=json ou format=csv.' });
    return;
  }

  const baseQuery = `
    SELECT
      e.*,
      u.name AS user_name,
      u.email AS user_email,
      r.name AS reviewer_name
    FROM expenses e
    INNER JOIN users u ON u.id = e.user_id
    LEFT JOIN users r ON r.id = e.reviewed_by
    WHERE e.status = 'aprovado'
    ${user.role === 'gestor' ? '' : 'AND e.user_id = ?'}
    ORDER BY e.id DESC
  `;

  const rows = (
    user.role === 'gestor'
      ? db.prepare(baseQuery).all()
      : db.prepare(baseQuery).all(user.userId)
  ) as ExpenseWithUsersRow[];

  const expenses = rows.map(mapExpenseRow);
  const totalAmount = Math.round(
    expenses.reduce((sum, item) => sum + item.amount, 0) * 100
  ) / 100;

  const byCategory: Record<string, { count: number; total: number }> = {};
  for (const expense of expenses) {
    if (!byCategory[expense.category]) {
      byCategory[expense.category] = { count: 0, total: 0 };
    }
    byCategory[expense.category].count += 1;
    byCategory[expense.category].total =
      Math.round((byCategory[expense.category].total + expense.amount) * 100) / 100;
  }

  logAudit({
    userId: user.userId,
    action: 'REPORT_EXPORTED',
    entityType: 'report',
    entityId: format,
    details: {
      format,
      scope: user.role === 'gestor' ? 'all_approved' : 'own_approved',
      recordCount: expenses.length,
      totalAmount,
    },
    ipAddress: getClientIp(req),
  });

  if (format === 'csv') {
    const headers = [
      'ID',
      'Título',
      'Categoria',
      'Valor (BRL)',
      'Solicitante',
      'E-mail',
      'Status',
      'Status Pagamento',
      'ID Transação',
      'Aprovado Por',
      'Comprovante',
      'Criado Em',
    ];

    const lines = [
      headers.map(escapeCsvField).join(','),
      ...expenses.map((item) =>
        [
          item.id,
          item.title,
          item.category,
          item.amount.toFixed(2),
          item.userName,
          item.userEmail,
          item.status,
          item.paymentStatus,
          item.transactionId ?? '',
          item.reviewerName ?? '',
          item.receiptRef,
          item.createdAt,
        ]
          .map(escapeCsvField)
          .join(',')
      ),
    ];

    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="fintrack-despesas-aprovadas.csv"'
    );
    res.send(csvContent);
    return;
  }

  res.json({
    generatedAt: new Date().toISOString(),
    exportedBy: {
      id: user.userId,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    scope: user.role === 'gestor' ? 'all_approved' : 'own_approved',
    totalCount: expenses.length,
    totalAmount,
    byCategory,
    expenses,
  });
});

export default router;
