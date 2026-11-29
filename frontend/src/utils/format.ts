export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDateTime(isoOrSqliteDate: string | null | undefined): string {
  if (!isoOrSqliteDate) {
    return '—';
  }
  const normalized = isoOrSqliteDate.includes('T')
    ? isoOrSqliteDate
    : `${isoOrSqliteDate.replace(' ', 'T')}Z`;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrSqliteDate;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}
