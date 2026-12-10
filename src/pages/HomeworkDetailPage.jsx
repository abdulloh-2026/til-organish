import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, RotateCcw, Send } from 'lucide-react';
import { homeworkService } from '../services/homeworkService.js';
import { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { HOMEWORK_TYPES } from '../config/languages.js';
import { cn, percentColor } from '../lib/utils.js';
import ProgressRing from '../components/ui/ProgressRing.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';

export default function HomeworkDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [hw, setHw] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    setHw(null); setError(''); setAnswers({});
    homeworkService.get(id).then(setHw).catch((e) => setError(getErrorMessage(e)));
  }, [id]);

  const answered = useMemo(() => hw ? hw.questions.filter((q) => (answers[q._id] || '').trim()).length : 0, [hw, answers]);

  const submit = async () => {
    setConfirm(false);
    setSubmitting(true);
    try {
      const done = await homeworkService.submit(id, hw.questions.map((q) => ({ questionId: q._id, answer: answers[q._id] || '' })));
      setHw(done);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const retry = async (onlyWrong) => {
    setRetrying(true);
    try {
      const copy = await homeworkService.retry(id, onlyWrong);
      navigate(`/homework/${copy._id}`);
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setRetrying(false); }
  };

  if (error) return <div className="mx-auto max-w-2xl"><ErrorState message={error} onRetry={() => navigate('/homework')} /></div>;
  if (!hw) return <div className="mx-auto max-w-2xl space-y-3"><Skeleton className="h-12" />{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>;

  const done = hw.status === 'completed';
  const details = done ? Object.fromEntries(hw.result.details.map((d) => [d.questionId, d])) : {};

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/homework" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> Vazifalar</Link>
      <div className="animate-fade-up">
        <p className="eyebrow">{HOMEWORK_TYPES[hw.type] || hw.type} · {hw.level}</p>
        <h1 className="page-title mt-1">{hw.title}</h1>
      </div>

      {done && (
        <div className="card flex flex-wrap items-center gap-6 p-6 animate-fade-up">
          <ProgressRing value={hw.result.percent} size={110} stroke={10} color={hw.result.percent >= 80 ? '#4fd1b0' : hw.result.percent >= 50 ? '#eea94d' : '#f0707f'} />
          <div className="flex-1">
            <div className={cn('text-3xl font-extrabold', percentColor(hw.result.percent))}>{hw.result.percent}%</div>
            <p className="text-sm text-zinc-400"><b className="text-mint-400">{hw.result.correct}</b> to‘g‘ri · <b className="text-rose-400">{hw.result.total - hw.result.correct}</b> noto‘g‘ri · jami {hw.result.total}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {hw.result.correct < hw.result.total && <button className="btn-primary btn-sm" disabled={retrying} onClick={() => retry(true)}><RotateCcw className="h-3.5 w-3.5" /> Faqat xatolarni qayta ishlash</button>}
              <button className="btn-secondary btn-sm" disabled={retrying} onClick={() => retry(false)}>Hammasini qayta</button>
              <Link to="/homework" className="btn-ghost btn-sm">Yangi vazifa</Link>
            </div>
          </div>
        </div>
      )}

      {!done && (
        <div className="sticky top-16 z-10 -mx-1 rounded-xl border border-white/[0.07] bg-ink-950/90 px-4 py-3 backdrop-blur">
          <div className="flex items-center justify-between text-xs text-zinc-400"><span>Javob berilgan: {answered}/{hw.questions.length}</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-brand-400 transition-all" style={{ width: `${(answered / hw.questions.length) * 100}%` }} /></div>
        </div>
      )}

      <ol className="space-y-4">
        {hw.questions.map((q, i) => {
          const d = details[q._id];
          return (
            <li key={q._id} className={cn('card p-5 animate-fade-up', d && (d.isCorrect ? 'border-mint-400/30' : 'border-rose-400/30'))}>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-xs font-bold">{i + 1}</span>
                <div className="flex-1 space-y-3">
                  <p className="whitespace-pre-wrap font-semibold leading-relaxed text-zinc-100">{q.prompt}</p>

                  {!done && q.type === 'choice' && (
                    <div className="grid gap-2">
                      {q.options.map((o) => (
                        <label key={o} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition', answers[q._id] === o ? 'border-brand-400/60 bg-brand-400/10' : 'border-white/10 hover:bg-white/[0.04]')}>
                          <input type="radio" name={q._id} className="accent-[#eea94d]" checked={answers[q._id] === o} onChange={() => setAnswers((a) => ({ ...a, [q._id]: o }))} /> {o}
                        </label>
                      ))}
                    </div>
                  )}
                  {!done && q.type === 'text' && <input className="input" value={answers[q._id] || ''} onChange={(e) => setAnswers((a) => ({ ...a, [q._id]: e.target.value }))} placeholder="Javobingiz…" maxLength={400} autoComplete="off" />}
                  {!done && q.type === 'sentence' && <textarea className="input min-h-[80px]" value={answers[q._id] || ''} onChange={(e) => setAnswers((a) => ({ ...a, [q._id]: e.target.value }))} placeholder="Gapingizni yozing…" maxLength={1000} />}

                  {done && d && (
                    <div className="space-y-2 text-sm">
                      <div className={cn('flex items-start gap-2', d.isCorrect ? 'text-mint-400' : 'text-rose-300')}>
                        {d.isCorrect ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                        <span>Sizning javobingiz: <b>{d.userAnswer || '— javob berilmagan —'}</b></span>
                      </div>
                      {!d.isCorrect && <div className="rounded-lg bg-mint-500/10 px-3 py-2 text-mint-400">To‘g‘ri javob: <b>{d.correctAnswer}</b></div>}
                      {d.feedback && <div className="rounded-lg bg-white/[0.04] px-3 py-2 text-zinc-300"><span className="text-xs font-bold uppercase tracking-wider text-brand-400">AI izohi · </span>{d.feedback}</div>}
                      {d.explanation && <p className="text-zinc-500">💡 {d.explanation}</p>}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {!done && (
        <button className="btn-primary w-full py-3.5" disabled={submitting || answered === 0} onClick={() => (answered < hw.questions.length ? setConfirm(true) : submit())}>
          {submitting ? <><Spinner className="h-4 w-4 text-ink-950" /> Tekshirilmoqda…</> : <><Send className="h-4 w-4" /> Topshirish</>}
        </button>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Topshirishni tasdiqlang"
        footer={<><button className="btn-secondary" onClick={() => setConfirm(false)}>Davom etaman</button><button className="btn-primary" onClick={submit}>Baribir topshirish</button></>}>
        <p className="text-sm text-zinc-300">{hw.questions.length - answered} ta savolga javob berilmagan. Ular noto‘g‘ri hisoblanadi.</p>
      </Modal>
    </div>
  );
}
