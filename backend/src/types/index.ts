export type UserRole = 'colaborador' | 'gestor';

export type ExpenseStatus = 'pendente' | 'aprovado' | 'rejeitado';

export type PaymentStatus = 'nao_iniciado' | 'processando' | 'pago' | 'falhou';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ExpenseRow {
  id: number;
  user_id: number;
  title: string;
  category: string;
  amount: number;
  description: string | null;
  receipt_ref: string | null;
  status: ExpenseStatus;
  payment_status: PaymentStatus;
  transaction_id: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseWithUsersRow extends ExpenseRow {
  user_name: string;
  user_email: string;
  reviewer_name: string | null;
}

export interface ExpenseDTO {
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

export interface AuditLogRow {
  id: number;
  user_id: number | null;
  user_email: string | null;
  user_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface AuditLogDTO {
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

export interface JwtUserPayload {
  userId: number;
  email: string;
  name: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
