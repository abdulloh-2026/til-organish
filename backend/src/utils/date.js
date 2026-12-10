/** Foydalanuvchi vaqt mintaqasi bo'yicha 'YYYY-MM-DD'. offsetMin = new Date().getTimezoneOffset() */
export function dayKey(offsetMin = 0, date = new Date()) {
  const local = new Date(date.getTime() - offsetMin * 60_000);
  return local.toISOString().slice(0, 10);
}
export function addDays(key, n) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
