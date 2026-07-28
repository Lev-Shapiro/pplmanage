export function formatDueBadge(dueOn: string, locale: string) {
  const [year, month, day] = dueOn.split('-').map(Number);
  // Date.UTC keeps the plain YYYY-MM-DD value from shifting a day under `new Date(dueOn)`.
  const date = new Date(Date.UTC(year, month - 1, day));
  const shortMonth = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(date);
  return `${day} ${shortMonth}`;
}

export function formatLongDateTime(iso: string, locale: string) {
  const date = new Date(iso);
  const datePart = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  const timePart = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date);
  return `${datePart} ${timePart}`;
}
