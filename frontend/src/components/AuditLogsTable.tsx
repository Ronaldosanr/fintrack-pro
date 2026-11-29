import { ShieldAlert } from 'lucide-react';
import { AuditLog } from '../types';
import { formatDateTime } from '../utils/format';

interface AuditLogsTableProps {
  logs: AuditLog[];
}

export function AuditLogsTable({ logs }: AuditLogsTableProps) {
  if (logs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center">
        <ShieldAlert className="mx-auto h-9 w-9 text-slate-300" />
        <p className="mt-2 text-sm text-slate-500">Nenhum evento de auditoria registrado.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Data / Hora</th>
              <th className="px-4 py-3">Ação</th>
              <th className="px-4 py-3">Entidade</th>
              <th className="px-4 py-3">Ator</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Detalhes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                  {formatDateTime(log.createdAt)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                  {log.entityType}
                  {log.entityId ? ` #${log.entityId}` : ''}
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">
                  {log.userName ? (
                    <div>
                      <span className="font-medium">{log.userName}</span>
                      <span className="block text-slate-400">{log.userEmail}</span>
                    </div>
                  ) : (
                    <span className="italic text-slate-400">Sistema / Externo</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                  {log.ipAddress || '—'}
                </td>
                <td className="max-w-md px-4 py-3 font-mono text-xs text-slate-600 break-all">
                  {log.details ? JSON.stringify(log.details) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
