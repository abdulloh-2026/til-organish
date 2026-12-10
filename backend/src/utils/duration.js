const UNITS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
/** '15m' | '30d' | '12h' | '45s' -> millisekund */
export function parseDuration(value) {
  const m = /^(\d+)\s*([smhd])$/.exec(String(value).trim());
  if (!m) throw new Error(`Noto'g'ri davomiylik: "${value}" (masalan: 15m, 30d)`);
  return Number(m[1]) * UNITS[m[2]];
}
