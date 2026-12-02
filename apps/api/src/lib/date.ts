export function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDeadlineDate(dateStr: string, startTime: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, (hh || 18) - 2, mm || 0, 0);
  if (dt.getTime() < Date.now() + 30 * 60 * 1000) {
    return new Date(Date.now() + 4 * 60 * 60 * 1000);
  }
  return dt;
}
