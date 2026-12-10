import { cn } from '../../lib/utils.js';
import Skeleton from './Skeleton.jsx';

export default function StatCard({ icon: Icon, label, value, hint, accent = 'text-brand-400', loading }) {
  return (
    <div className="card p-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</span>
        {Icon && <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05]', accent)}><Icon className="h-[18px] w-[18px]" /></span>}
      </div>
      {loading ? <Skeleton className="mt-3 h-9 w-20" /> : <div className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-50">{value}</div>}
      {hint && !loading && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
