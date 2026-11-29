export type UserRole = 'colaborador' | 'gestor';

export type ExpenseStatus = 'pendente' | 'aprovado' | 'rejeitado';

export type PaymentStatus = 'nao_iniciado' | 'processando' | 'pago' | 'falhou';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Expense {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  title: string;
  category: string;
  amount: number;
  description: string;
  receiptRef: string;
  status: ExpenseStatus;
  paymentStatus: PaymentStatus;
  transactionId: string | null;
  reviewedBy: number | null;
  reviewerName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSummary {
  totalRequested: number;
  totalApproved: number;
  totalPending: number;
  totalRejected: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalCount: number;
}

export interface AuditLog {
  id: number;
  userId: number | null;
  userEmail: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CreateExpensePayload {
  title: string;
  category: string;
  amount: number;
  description: string;
  receiptRef: string;
}
