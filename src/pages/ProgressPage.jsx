import { useCallback, useEffect, useState } from 'react';
import { BookCheck, Flame, ClipboardCheck, Trophy, Layers } from 'lucide-react';
import { progressService } from '../services/progressService.js';
import { getErrorMessage } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LANGUAGES, LANGUAGE_LIST, HOMEWORK_TYPES } from '../config/languages.js';
import { cn, formatDate, percentColor } from '../lib/utils.js';
import StatCard from '../components/ui/StatCard.jsx';
import ActivityChart from '../components/charts/ActivityChart.jsx';
import ProgressRing from '../components/ui/ProgressRing.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';

export default function ProgressPage() {
  const { language: current } = useLanguage();
  const [scope, setScope] = useState('');
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { setScope(current); }, [current]);

  const load = useCallback(() => {
    setError(''); setData(null);
    progressService.get({ language: scope || undefined, days }).then(setData).catch((e) => setError(getErrorMessage(e)));
  }, [scope, days]);
  useEffect(load, [load]);

  const loading = !data && !error;
  const pct = data?.totals.words ? Math.round((data.totals.learned / data.totals.words) * 100) : 0;
  const periodSum = (f) => (data ? data.days.reduce((s, d) => s + (d[f] || 0), 0) : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div><p className="eyebrow">Statistika</p><h1 className="page-title mt-1">Progress</h1></div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-ink-800/70 p-1 text-sm">
            {[['', 'Hammasi'], ...LANGUAGE_LIST.map((l) => [l.code, l.short])].map(([id, label]) => (
              <button key={id} onClick={() => setScope(id)} className={cn('rounded-lg px-3 py-1.5 font-semibold transition', scope === id ? 'bg-white/10 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200')}>{label}</button>
            ))}
          </div>
          <select className="input w-auto py-2" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={14}>14 kun</option><option value={30}>30 kun</option><option value={90}>90 kun</option></select>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={loading} icon={BookCheck} accent="text-mint-400" label="Yodlangan so‘zlar" value={data && `${data.totals.learned}/${data.totals.words}`} hint={data && `${pct}% lug‘at yodlangan`} />
        <StatCard loading={loading} icon={Flame} accent="text-orange-400" label="Joriy seriya" value={data && `${data.streak.current} kun`} hint={data && `Rekord: ${data.streak.best} kun`} />
        <StatCard loading={loading} icon={ClipboardCheck} label="Topshirilgan vazifa" value={data?.totals.homeworkCompleted} hint={data && data.totals.homeworkCompleted ? `O‘rtacha ball: ${data.totals.avgScore}%` : 'Hali yo‘q'} />
        <StatCard loading={loading} icon={Layers} accent="text-sky-400" label={`${days} kunda takrorlangan`} value={data && periodSum('reviewed')} hint={data && `${periodSum('learned')} ta yangi yodlangan`} />
      </div>

      <section className="card p-5">
        <h2 className="mb-5 text-base font-bold">Faollik ({days} kun)</h2>
        {loading ? <Skeleton className="h-44" /> : <ActivityChart days={data.days} height={170} />}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-base font-bold">Tillar bo‘yicha</h2>
          {loading ? <Skeleton className="h-40" /> : (
            <ul className="space-y-4">
              {data.languages.filter((l) => !scope || l.code === scope).map((l) => {
                const m = LANGUAGES[l.code];
                const p = l.words ? Math.round((l.learned / l.words) * 100) : 0;
                return (
                  <li key={l.code} className="flex items-center gap-4">
                    <ProgressRing value={p} size={64} stroke={6} color={m.color} />
                    <div className="flex-1 text-sm">
                      <div className="font-bold">{m.name}</div>
                      <div className="text-xs text-zinc-500">{l.learned} yodlangan · {l.unlearned} yodlanmagan · {l.due} takrorga tayyor</div>
                      <div className="text-xs text-zinc-500">{l.homeworkCompleted} vazifa{l.homeworkCompleted ? ` · o‘rtacha ${l.avgScore}%` : ''}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold"><Trophy className="h-4 w-4 text-brand-400" /> Oxirgi natijalar</h2>
          {loading ? <Skeleton className="h-40" /> : data.recentHomework.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">Hali topshirilgan vazifa yo‘q.</p> : (
            <ul className="space-y-3">
              {data.recentHomework.map((h) => (
                <li key={h._id}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="truncate font-semibold">{h.title}</span><span className={cn('font-extrabold', percentColor(h.result?.percent ?? 0))}>{h.result?.percent ?? 0}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className={cn('h-full rounded-full', (h.result?.percent ?? 0) >= 80 ? 'bg-mint-400' : (h.result?.percent ?? 0) >= 50 ? 'bg-brand-400' : 'bg-rose-400')} style={{ width: `${h.result?.percent ?? 0}%` }} /></div>
                  <div className="mt-1 text-[11px] text-zinc-600">{HOMEWORK_TYPES[h.type] || h.type} · {formatDate(h.completedAt)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
