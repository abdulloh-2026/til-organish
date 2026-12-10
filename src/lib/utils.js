export const cn = (...c) => c.filter(Boolean).join(' ');

export function formatDate(d, opts = { day: 'numeric', month: 'short' }) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('uz-UZ', opts);
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Xayrli tun';
  if (h < 12) return 'Xayrli tong';
  if (h < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

export const percentColor = (p) => (p >= 80 ? 'text-mint-400' : p >= 50 ? 'text-brand-400' : 'text-rose-400');
