import { formatDate } from '../../lib/utils.js';

/** Kunlik faollik: yangi yodlangan + takrorlangan so'zlar (ustunli diagramma) */
export default function ActivityChart({ days = [], height = 150 }) {
  const totals = days.map((d) => (d.learned || 0) + (d.reviewed || 0));
  const max = Math.max(5, ...totals);
  const dense = days.length > 20;
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {days.map((d, i) => {
          const learnedH = ((d.learned || 0) / max) * 100;
          const reviewedH = ((d.reviewed || 0) / max) * 100;
          const isToday = i === days.length - 1;
          return (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end"
              title={`${formatDate(d.date)}: ${d.learned || 0} yodlandi, ${d.reviewed || 0} takrorlandi, ${d.tasks || 0} vazifa`}>
              <div className="flex w-full flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${Math.max(learnedH + reviewedH, 2)}%` }}>
                <div className="w-full bg-brand-400/50" style={{ height: `${reviewedH + learnedH ? (reviewedH / (reviewedH + learnedH)) * 100 : 100}%` }} />
                <div className="w-full bg-brand-400" style={{ height: `${(reviewedH + learnedH) ? (learnedH / (reviewedH + learnedH)) * 100 : 0}%` }} />
              </div>
              {isToday && <span className="absolute -bottom-5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-400" />}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-[11px] text-zinc-500">
        <span>{formatDate(days[0]?.date)}</span>
        {!dense && <span>{formatDate(days[Math.floor(days.length / 2)]?.date)}</span>}
        <span>Bugun</span>
      </div>
      <div className="mt-3 flex gap-4 text-xs text-zinc-400">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-400" /> Yodlandi</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-400/50" /> Takrorlandi</span>
      </div>
    </div>
  );
}
