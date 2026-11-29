import { Download, Filter, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ExpenseDetailModal } from '../components/ExpenseDetailModal';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { ExpensesTable } from '../components/ExpensesTable';
import { SummaryCards } from '../components/SummaryCards';
import { useAuth } from '../contexts/AuthContext';
import { api, extractErrorMessage } from '../services/api';
import { CreateExpensePayload, Expense, ExpenseStatus, ExpenseSummary } from '../types';

const EMPTY_SUMMARY: ExpenseSummary = {
  totalRequested: 0,
  totalApproved: 0,
  totalPending: 0,
  totalRejected: 0,
  approvedCount: 0,
  pendingCount: 0,
  rejectedCount: 0,
  totalCount: 0,
};

export function DashboardPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary>(EMPTY_SUMMARY);
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [loading, setLoading] = useState<boolean>(true);
  const [busyExpenseId, setBusyExpenseId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter !== 'todos' ? { status: statusFilter } : undefined;
      const { data } = await api.get<{ expenses: Expense[]; summary: ExpenseSummary }>(
        '/expenses',
        { params }
      );
      setExpenses(data.expenses);
      setSummary(data.summary);
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const handleCreateExpense = async (payload: CreateExpensePayload) => {
    try {
      await api.post('/expenses', payload);
      setFeedback({ type: 'success', message: 'Solicitação de reembolso criada com sucesso!' });
      await loadExpenses();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const handleSelectExpense = async (id: number) => {
    try {
      const { data } = await api.get<{ expense: Expense }>(`/expenses/${id}`);
      setSelectedExpense(data.expense);
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleUpdateStatus = async (id: number, status: ExpenseStatus) => {
    setBusyExpenseId(id);
    setFeedback(null);
    try {
      await api.patch(`/expenses/${id}/status`, { status });
      setFeedback({
        type: 'success',
        message: `Despesa #${id} atualizada para "${status}".`,
      });
      await loadExpenses();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setBusyExpenseId(null);
    }
  };

  const handleSimulateWebhook = async (id: number) => {
    setBusyExpenseId(id);
    setFeedback(null);
    const transactionId = `TXN-GW-${Date.now()}`;
    try {
      await api.post('/webhooks/payment-callback', {
        expenseId: id,
        transactionId,
        status: 'pago',
      });
      setFeedback({
        type: 'success',
        message: `Webhook de pagamento recebido para despesa #${id} (${transactionId}).`,
      });
      await loadExpenses();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setBusyExpenseId(null);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setFeedback(null);
    try {
      const response = await api.get('/reports/export', {
        params: { format },
        responseType: 'blob',
      });

      const blob = new Blob([response.data], {
        type: format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        format === 'csv'
          ? 'fintrack-despesas-aprovadas.csv'
          : 'fintrack-despesas-aprovadas.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setFeedback({
        type: 'success',
        message: `Relatório de despesas aprovadas exportado em ${format.toUpperCase()}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  if (!user) return null;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Financeiro
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.role === 'gestor'
              ? 'Visão consolidada de todas as solicitações de reembolso da organização.'
              : 'Acompanhe e solicite seus reembolsos corporativos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={() => void handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Nova Despesa
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-4 text-xs font-semibold underline"
          >
            Fechar
          </button>
        </div>
      )}

      <SummaryCards summary={summary} />

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">Filtrar por status:</span>
            <div className="flex flex-wrap gap-1.5">
              {(['todos', 'pendente', 'aprovado', 'rejeitado'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadExpenses()}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
            Carregando solicitações de reembolso...
          </div>
        ) : (
          <ExpensesTable
            expenses={expenses}
            userRole={user.role}
            busyExpenseId={busyExpenseId}
            onSelectExpense={(id) => void handleSelectExpense(id)}
            onUpdateStatus={(id, status) => void handleUpdateStatus(id, status)}
            onSimulateWebhook={(id) => void handleSimulateWebhook(id)}
          />
        )}
      </section>

      <ExpenseFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleCreateExpense}
      />

      <ExpenseDetailModal
        expense={selectedExpense}
        onClose={() => setSelectedExpense(null)}
      />
    </main>
  );
}
