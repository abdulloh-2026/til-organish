import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ClipboardCheck, Trash2, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { aiService } from '../services/aiService.js';
import { homeworkService } from '../services/homeworkService.js';
import { getErrorMessage } from '../services/api.js';
import { HOMEWORK_TYPES, LEVELS } from '../config/languages.js';
import { cn, formatDate, percentColor } from '../lib/utils.js';
import Spinner from '../components/ui/Spinner.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Modal from '../components/ui/Modal.jsx';

export default function HomeworkPage() {
  const { language, meta, level } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const [source, setSource] = useState('myVocabulary');
  const [type, setType] = useState('mixed');
  const [count, setCount] = useState(10);
  const [lvl, setLvl] = useState(level);
  const [topic, setTopic] = useState('');
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState('');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => setLvl(level), [level]);

  const load = useCallback(() => {
    setError('');
    homeworkService.list({ language, status: filter || undefined }).then(setItems).catch((e) => setError(getErrorMessage(e)));
  }, [language, filter]);
  useEffect(() => { setItems(null); load(); }, [load]);

  const generate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const r = await aiService.homework({ language, type, count: Number(count), level: lvl, source, topic: topic.trim() || undefined, onlyUnlearned });
      if (r.warning) toast.info(r.warning);
      navigate(`/homework/${r.homework._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const remove = async () => {
    try { await homeworkService.remove(toDelete._id); setToDelete(null); toast.success('O‘chirildi'); load(); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <form onSubmit={generate} className="card sticky top-24 space-y-4 p-5 animate-fade-up">
          <div><p className="eyebrow">{meta.name}</p><h1 className="mt-1 flex items-center gap-2 text-xl font-extrabold"><Sparkles className="h-5 w-5 text-brand-400" /> Yangi uyga vazifa</h1></div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-ink-800/70 p-1">
            {[['myVocabulary', 'Mening lug‘atimdan'], ['topic', 'Mavzu bo‘yicha']].map(([id, label]) => (
              <button type="button" key={id} onClick={() => setSource(id)} className={cn('rounded-lg py-2 text-sm font-semibold transition', source === id ? 'bg-brand-400 text-ink-950' : 'text-zinc-400 hover:text-zinc-100')}>{label}</button>
            ))}
          </div>

          {source === 'topic' ? (
            <div><label className="label">Mavzu *</label><input className="input" required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Present Perfect, падежи, sayohat…" maxLength={200} /></div>
          ) : (
            <label className="flex items-center gap-2.5 text-sm text-zinc-300"><input type="checkbox" className="h-4 w-4 accent-[#eea94d]" checked={onlyUnlearned} onChange={(e) => setOnlyUnlearned(e.target.checked)} /> Faqat yodlanmagan so‘zlar</label>
          )}

          <div><label className="label">Mashq turi</label><select className="input" value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(HOMEWORK_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Savollar soni</label><select className="input" value={count} onChange={(e) => setCount(e.target.value)}>{[5, 10, 15, 20, 30].map((n) => <option key={n}>{n}</option>)}</select></div>
            <div><label className="label">Daraja</label><select className="input" value={lvl} onChange={(e) => setLvl(e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
          </div>
          <button className="btn-primary w-full py-3" disabled={generating}>{generating ? <><Spinner className="h-4 w-4 text-ink-950" /> AI vazifa tuzmoqda…</> : 'Vazifa yaratish'}</button>
          {generating && <p className="text-center text-xs text-zinc-500">Savollar tekshirilmoqda, bu 20–60 soniya olishi mumkin.</p>}
        </form>
      </div>

      <div className="space-y-4 lg:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Vazifalar</h2>
          <div className="inline-flex rounded-xl border border-white/10 bg-ink-800/70 p-1 text-sm">
            {[['', 'Hammasi'], ['pending', 'Kutilayotgan'], ['completed', 'Topshirilgan']].map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)} className={cn('rounded-lg px-3 py-1.5 font-semibold transition', filter === id ? 'bg-white/10 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200')}>{label}</button>
            ))}
          </div>
        </div>

        {error ? <ErrorState message={error} onRetry={load} /> : !items ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Hali vazifa yo‘q" description="Chapdagi shakldan AI ga o‘zingizga mos vazifa tuzdiring." />
        ) : (
          <ul className="space-y-3">
            {items.map((h) => (
              <li key={h._id} className="card card-hover group flex items-center gap-4 p-4 animate-fade-up">
                <Link to={`/homework/${h._id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold', h.status === 'completed' ? `bg-white/[0.05] ${percentColor(h.result?.percent ?? 0)}` : 'bg-brand-400/10 text-brand-400')}>
                    {h.status === 'completed' ? `${h.result?.percent ?? 0}%` : <ClipboardCheck className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{h.title}</div>
                    <div className="truncate text-xs text-zinc-500">{HOMEWORK_TYPES[h.type] || h.type} · {h.questionCount} savol · {formatDate(h.completedAt || h.createdAt)}</div>
                  </div>
                  <span className={cn('badge hidden sm:inline-flex', h.status === 'pending' && 'border-brand-400/30 text-brand-300')}>{h.status === 'pending' ? 'Bajarilmagan' : `${h.result?.correct}/${h.result?.total}`}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-600" />
                </Link>
                <button onClick={() => setToDelete(h)} className="btn-icon hover:text-rose-400" aria-label="O‘chirish"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Vazifani o‘chirish"
        footer={<><button className="btn-secondary" onClick={() => setToDelete(null)}>Bekor qilish</button><button className="btn-danger" onClick={remove}>O‘chirish</button></>}>
        <p className="text-sm text-zinc-300">“{toDelete?.title}” va uning natijasi o‘chiriladi.</p>
      </Modal>
    </div>
  );
}
