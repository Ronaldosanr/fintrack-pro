import { CreditCard, FileText, User, X } from 'lucide-react';
import { Expense } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface ExpenseDetailModalProps {
  expense: Expense | null;
  onClose: () => void;
}

export function ExpenseDetailModal({ expense, onClose }: ExpenseDetailModalProps) {
  if (!expense) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Despesa #{expense.id}
            </span>
            <h2 className="text-lg font-semibold text-slate-900">{expense.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 text-sm">
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-500">Valor Solicitado</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {formatCurrency(expense.amount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Categoria</p>
              <p className="mt-1 font-medium text-slate-800">{expense.category}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status de Aprovação</p>
              <p className="mt-1 font-semibold capitalize text-slate-800">{expense.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status do Pagamento</p>
              <p className="mt-1 font-semibold text-slate-800">
                {expense.paymentStatus.replace('_', ' ')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-slate-700">
              <User className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Solicitante:</strong> {expense.userName} ({expense.userEmail})
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-700">
              <FileText className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Comprovante:</strong> {expense.receiptRef || 'Não informado'}
              </span>
            </div>

            {expense.transactionId && (
              <div className="flex items-center gap-2 text-slate-700">
                <CreditCard className="h-4 w-4 text-slate-400" />
                <span>
                  <strong>ID da Transação (Webhook):</strong>{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                    {expense.transactionId}
                  </code>
                </span>
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Descrição
            </p>
            <p className="mt-1 rounded-lg border border-slate-200 bg-white p-3 text-slate-700">
              {expense.description || 'Nenhuma descrição adicional informada.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <div>
              <span className="block font-medium text-slate-600">Criado em</span>
              {formatDateTime(expense.createdAt)}
            </div>
            <div>
              <span className="block font-medium text-slate-600">Revisado por / em</span>
              {expense.reviewerName
                ? `${expense.reviewerName} (${formatDateTime(expense.reviewedAt)})`
                : 'Ainda não revisado'}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
