import { CheckCircle2, Clock, DollarSign, XCircle } from 'lucide-react';
import { ExpenseSummary } from '../types';
import { formatCurrency } from '../utils/format';

interface SummaryCardsProps {
  summary: ExpenseSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const cards = [
    {
      label: 'Total Solicitado',
      value: formatCurrency(summary.totalRequested),
      subtext: `${summary.totalCount} solicitação(ões)`,
      icon: DollarSign,
      iconBg: 'bg-indigo-100 text-indigo-600',
    },
    {
      label: 'Total Aprovado',
      value: formatCurrency(summary.totalApproved),
      subtext: `${summary.approvedCount} aprovada(s)`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-100 text-emerald-600',
    },
    {
      label: 'Total Pendente',
      value: formatCurrency(summary.totalPending),
      subtext: `${summary.pendingCount} aguardando revisão`,
      icon: Clock,
      iconBg: 'bg-amber-100 text-amber-600',
    },
    {
      label: 'Total Rejeitado',
      value: formatCurrency(summary.totalRejected),
      subtext: `${summary.rejectedCount} rejeitada(s)`,
      icon: XCircle,
      iconBg: 'bg-rose-100 text-rose-600',
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
          </div>
        );
      })}
    </section>
  );
}
