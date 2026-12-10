import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCheck, BookOpen, Flame, Target, Sparkles, ArrowUpRight, Layers, ClipboardCheck, ArrowRight, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { progressService } from '../services/progressService.js';
import { getErrorMessage } from '../services/api.js';
import { LANGUAGES, HOMEWORK_TYPES } from '../config/languages.js';
import { formatDate, greeting, percentColor } from '../lib/utils.js';
import StatCard from '../components/ui/StatCard.jsx';
import ProgressRing from '../components/ui/ProgressRing.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ActivityChart from '../components/charts/ActivityChart.jsx';

const QUICK = ['10 ta oson so‘z ber', 'Present Perfect ni tushuntir', 'Kundalik hayot bo‘yicha 15 ta lug‘at', 'Rasm yuborib mashq yechdirish'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState('');

  const load = useCallback(() => {
    setError('');
    progressService.get({ days: 14 }).then(setData).catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const askAI = (text) => navigate('/assistant', { state: { prompt: text } });
  const loading = !data && !error;
  const t = data?.today;
  const goalPct = t ? Math.min(100, Math.round(((t.learned + t.reviewed) / t.goal) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <p className="eyebrow">{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="page-title mt-1">{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {/* AI tezkor kirish */}
      <div className="card relative overflow-hidden p-5 sm:p-6">
        <div className="absolute -right-10 -top-16 h-52 w-52 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-400"><Sparkles className="h-4 w-4" /> AI Assistant</div>
          <h2 className="mt-1 text-xl font-extrabold">Bugun nimani o‘rganamiz?</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (prompt.trim()) askAI(prompt.trim()); }} className="mt-4 flex gap-2">
            <input className="input" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Masalan: Rus tilidagi падеж mavzusini tushuntir" maxLength={500} />
            <button className="btn-primary shrink-0" aria-label="Yuborish"><Send className="h-4 w-4" /><span className="hidden sm:inline">So‘rash</span></button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => askAI(q)} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-brand-400/40 hover:text-brand-300">{q}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={loading} icon={BookCheck} accent="text-mint-400" label="Yodlangan" value={data?.totals.learned} hint="jami so‘zlar" />
        <StatCard loading={loading} icon={BookOpen} accent="text-brand-400" label="Yodlanmagan" value={data?.totals.unlearned} hint="o‘rganishda" />
        <StatCard loading={loading} icon={Flame} accent="text-orange-400" label="Ketma-ket kunlar" value={data?.streak.current} hint={data ? `Eng yaxshi: ${data.streak.best} kun` : ''} />
        <div className="card flex items-center gap-4 p-5 animate-fade-up">
          {loading ? <Skeleton className="h-[72px] w-full" /> : (
            <>
              <ProgressRing value={goalPct} />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500"><Target className="h-3.5 w-3.5" /> Bugun</div>
                <div className="mt-1 text-xl font-extrabold">{t.learned + t.reviewed}<span className="text-sm font-semibold text-zinc-500"> / {t.goal}</span></div>
                <div className="text-xs text-zinc-500">{t.tasks} vazifa · {t.aiMessages} AI savol</div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <h2 className="mb-5 text-base font-bold">Oxirgi 14 kun faolligi</h2>
          {loading ? <Skeleton className="h-44 w-full" /> : <ActivityChart days={data.days} />}
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-bold">Bugungi vazifalar</h2>
          {loading ? (
            <div className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
          ) : data.todaysTasks.length === 0 ? (
            <EmptyState icon={Sparkles} title="Hammasi tayyor!" description="Bugungi vazifalar yo‘q. AI dan yangi uyga vazifa so‘rang yoki so‘z qo‘shing." />
          ) : (
            <ul className="space-y-2.5">
              {data.todaysTasks.slice(0, 5).map((task) => (
                <li key={task.id}>
                  <Link to={task.to} onClick={() => setLanguage(task.language)} className="card-hover flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-400/10 text-brand-400">
                      {task.kind === 'homework' ? <ClipboardCheck className="h-[18px] w-[18px]" /> : <Layers className="h-[18px] w-[18px]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{task.title}</div>
                      <div className="truncate text-xs text-zinc-500">{LANGUAGES[task.language]?.name} · {task.detail}</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-zinc-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-base font-bold">Tillar bo‘yicha statistika</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {loading
            ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-44" />)
            : data.languages.map((l) => {
                const meta = LANGUAGES[l.code];
                const pct = l.words ? Math.round((l.learned / l.words) * 100) : 0;
                return (
                  <Link key={l.code} to="/vocabulary" onClick={() => setLanguage(l.code)} className="card card-hover group p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} />{meta.name}</div>
                        <div className="mt-3 text-3xl font-extrabold">{l.words}<span className="ml-1 text-sm font-semibold text-zinc-500">so‘z</span></div>
                      </div>
                      <ProgressRing value={pct} size={60} stroke={6} color={meta.color} />
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-lg bg-white/[0.04] py-2"><div className="font-bold text-mint-400">{l.learned}</div><div className="text-zinc-500">yodlangan</div></div>
                      <div className="rounded-lg bg-white/[0.04] py-2"><div className="font-bold text-brand-400">{l.due}</div><div className="text-zinc-500">takrorga</div></div>
                      <div className="rounded-lg bg-white/[0.04] py-2"><div className={`font-bold ${l.homeworkCompleted ? percentColor(l.avgScore) : 'text-zinc-400'}`}>{l.homeworkCompleted ? `${l.avgScore}%` : '—'}</div><div className="text-zinc-500">vazifa</div></div>
                    </div>
                  </Link>
                );
              })}
        </div>
      </section>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold">Oxirgi mashqlar</h2>
          <Link to="/homework" className="flex items-center gap-1 text-xs font-semibold text-brand-400 hover:underline">Barchasi <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        {loading ? <Skeleton className="h-24" /> : data.recentHomework.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">Hali topshirilgan mashq yo‘q.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {data.recentHomework.map((h) => (
              <li key={h._id}>
                <Link to={`/homework/${h._id}`} className="flex items-center gap-4 py-3 transition hover:opacity-80">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{h.title}</div>
                    <div className="text-xs text-zinc-500">{LANGUAGES[h.language]?.name} · {HOMEWORK_TYPES[h.type] || h.type} · {formatDate(h.completedAt)}</div>
                  </div>
                  <div className={`text-lg font-extrabold ${percentColor(h.result?.percent ?? 0)}`}>{h.result?.percent ?? 0}%</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
