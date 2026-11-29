import { Check, Eye, FileText, Send, X } from 'lucide-react';
import { Expense, ExpenseStatus, UserRole } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface ExpensesTableProps {
  expenses: Expense[];
  userRole: UserRole;
  busyExpenseId: number | null;
  onSelectExpense: (id: number) => void;
  onUpdateStatus: (id: number, status: ExpenseStatus) => void;
  onSimulateWebhook: (id: number) => void;
}

const STATUS_BADGE: Record<ExpenseStatus, string> = {
  pendente: 'bg-amber-100 text-amber-800',
  aprovado: 'bg-emerald-100 text-emerald-800',
  rejeitado: 'bg-rose-100 text-rose-800',
};

const PAYMENT_LABEL: Record<Expense['paymentStatus'], { label: string; style: string }> = {
  nao_iniciado: { label: 'Não iniciado', style: 'bg-slate-100 text-slate-600' },
  processando: { label: 'Processando', style: 'bg-sky-100 text-sky-700' },
  pago: { label: 'Pago', style: 'bg-emerald-100 text-emerald-700' },
  falhou: { label: 'Falhou', style: 'bg-rose-100 text-rose-700' },
};

export function ExpensesTable({
  expenses,
  userRole,
  busyExpenseId,
  onSelectExpense,
  onUpdateStatus,
  onSimulateWebhook,
}: ExpensesTableProps) {
  if (expenses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          Nenhuma despesa encontrada
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Crie uma nova solicitação de reembolso ou ajuste os filtros selecionados.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Despesa</th>
              {userRole === 'gestor' && <th className="px-4 py-3.5">Solicitante</th>}
              <th className="px-4 py-3.5">Categoria</th>
              <th className="px-4 py-3.5">Valor</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Pagamento</th>
              <th className="px-4 py-3.5">Data</th>
              <th className="px-4 py-3.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {expenses.map((expense) => {
              const isBusy = busyExpenseId === expense.id;
              const paymentInfo = PAYMENT_LABEL[expense.paymentStatus];

              return (
                <tr key={expense.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-900">{expense.title}</div>
                    {expense.receiptRef && (
                      <div className="mt-0.5 text-xs text-slate-500">
                        Comprovante: {expense.receiptRef}
                      </div>
                    )}
                  </td>

                  {userRole === 'gestor' && (
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">{expense.userName}</div>
                      <div className="text-xs text-slate-500">{expense.userEmail}</div>
                    </td>
                  )}

                  <td className="px-4 py-3.5">
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                      {expense.category}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                    {formatCurrency(expense.amount)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[expense.status]}`}
                    >
                      {expense.status}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${paymentInfo.style}`}
                    >
                      {paymentInfo.label}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(expense.createdAt)}
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectExpense(expense.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        title="Ver detalhes"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detalhes
                      </button>

                      {userRole === 'gestor' && expense.status !== 'aprovado' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(expense.id, 'aprovado')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          title="Aprovar despesa"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aprovar
                        </button>
                      )}

                      {userRole === 'gestor' && expense.status !== 'rejeitado' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(expense.id, 'rejeitado')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          title="Rejeitar despesa"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rejeitar
                        </button>
                      )}

                      {userRole === 'gestor' &&
                        expense.status === 'aprovado' &&
                        expense.paymentStatus !== 'pago' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onSimulateWebhook(expense.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                            title="Simular callback de pagamento do gateway externo"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Webhook Pago
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
