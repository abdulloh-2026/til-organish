import { useCallback, useEffect, useState } from 'react';
import { Plus, Sparkles, Search, Pencil, Trash2, Volume2, CheckCircle2, Circle, BookMarked, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { vocabularyService } from '../services/vocabularyService.js';
import { getErrorMessage } from '../services/api.js';
import { speak } from '../lib/chat.js';
import { cn } from '../lib/utils.js';
import WordFormModal from '../components/vocabulary/WordFormModal.jsx';
import AIVocabModal from '../components/vocabulary/AIVocabModal.jsx';
import Modal from '../components/ui/Modal.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';

const LIMIT = 24;

export default function VocabularyPage() {
  const { language, meta, level } = useLanguage();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [pos, setPos] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ open: false, item: null });
  const [aiOpen, setAiOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setSearch(q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setPage(1); setPos(''); }, [language]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await vocabularyService.list({ language, q: search || undefined, status, partOfSpeech: pos || undefined, sort, page, limit: LIMIT });
      setData(r);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [language, search, status, pos, sort, page]);
  useEffect(() => { load(); }, [load]);

  const saveWord = async (values) => {
    try {
      if (form.item?._id) await vocabularyService.update(form.item._id, values);
      else await vocabularyService.create({ ...values, language });
      toast.success(form.item ? 'So‘z yangilandi' : 'So‘z qo‘shildi');
      setForm({ open: false, item: null });
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const toggleLearned = async (w) => {
    try {
      const updated = await vocabularyService.update(w._id, { isLearned: !w.isLearned });
      setData((d) => ({ ...d, items: d.items.map((x) => (x._id === w._id ? updated : x)),
        counts: { ...d.counts, learned: d.counts.learned + (updated.isLearned ? 1 : -1), unlearned: d.counts.unlearned + (updated.isLearned ? -1 : 1) } }));
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const remove = async () => {
    try {
      await vocabularyService.remove(toDelete._id);
      toast.success('So‘z o‘chirildi');
      setToDelete(null);
      load();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const counts = data?.counts;
  const items = data?.items || [];
  const filtered = search || status !== 'all' || pos;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="eyebrow">{meta.name}</p>
          <h1 className="page-title mt-1">My Vocabulary</h1>
          {counts && <p className="mt-1 text-sm text-zinc-400">Jami {counts.total} ta · <span className="text-mint-400">{counts.learned} yodlangan</span> · {counts.unlearned} yodlanmagan</p>}
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setAiOpen(true)}><Sparkles className="h-4 w-4 text-brand-400" /> AI bilan</button>
          <button className="btn-primary" onClick={() => setForm({ open: true, item: null })}><Plus className="h-4 w-4" /> So‘z qo‘shish</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" /><input className="input pl-10" placeholder="So‘z, tarjima yoki misol bo‘yicha qidirish…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input lg:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="all">Hammasi</option><option value="learned">Yodlangan</option><option value="unlearned">Yodlanmagan</option></select>
        <select className="input lg:w-44" value={pos} onChange={(e) => { setPos(e.target.value); setPage(1); }}><option value="">Barcha turkumlar</option>{(data?.partsOfSpeech || []).map((p) => <option key={p}>{p}</option>)}</select>
        <select className="input lg:w-44" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Yangilari</option><option value="oldest">Eskilari</option><option value="alpha">Alifbo</option><option value="hard">Qiyinlari</option></select>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : loading && !data ? (
        <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={BookMarked} title={filtered ? 'Hech narsa topilmadi' : `${meta.name} lug‘ati hali bo‘sh`}
          description={filtered ? 'Qidiruv yoki filtrlarni o‘zgartirib ko‘ring.' : 'O‘zingiz so‘z qo‘shing yoki AI dan mavzu bo‘yicha lug‘at yaratib bering.'}
          action={!filtered && <div className="flex gap-2"><button className="btn-primary" onClick={() => setAiOpen(true)}><Sparkles className="h-4 w-4" /> AI bilan yaratish</button><button className="btn-secondary" onClick={() => setForm({ open: true, item: null })}>Qo‘lda qo‘shish</button></div>} />
      ) : (
        <>
          <ul className={cn('grid gap-3 md:grid-cols-2 transition', loading && 'opacity-60')}>
            {items.map((w) => (
              <li key={w._id} className="card card-hover group flex gap-3 p-4 animate-fade-up">
                <button onClick={() => toggleLearned(w)} className="mt-0.5 h-fit shrink-0 text-zinc-600 transition hover:text-mint-400" title={w.isLearned ? 'Yodlanmagan deb belgilash' : 'Yodlangan deb belgilash'} aria-label="Yodlanganlik holati">
                  {w.isLearned ? <CheckCircle2 className="h-6 w-6 text-mint-400" /> : <Circle className="h-6 w-6" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-lg font-extrabold text-zinc-50">{w.word}</span>
                    {w.pronunciation && <span className="text-xs text-zinc-500">[{w.pronunciation}]</span>}
                    {w.partOfSpeech && <span className="badge">{w.partOfSpeech}</span>}
                  </div>
                  <div className="text-sm text-zinc-300">{w.translation}</div>
                  {w.example && <div className="mt-2 border-l-2 border-white/10 pl-3 text-xs text-zinc-500"><div className="text-zinc-400">{w.example}</div>{w.exampleTranslation && <div>{w.exampleTranslation}</div>}</div>}
                  {(w.srs?.wrong > 0) && <div className="mt-2 text-[11px] text-rose-400/80">{w.srs.wrong} marta xato</div>}
                </div>
                <div className="flex shrink-0 flex-col gap-0.5 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                  <button className="btn-icon h-8 w-8" onClick={() => speak(w.word, meta.speech)} aria-label="Eshitish"><Volume2 className="h-4 w-4" /></button>
                  <button className="btn-icon h-8 w-8" onClick={() => setForm({ open: true, item: w })} aria-label="Tahrirlash"><Pencil className="h-4 w-4" /></button>
                  <button className="btn-icon h-8 w-8 hover:text-rose-400" onClick={() => setToDelete(w)} aria-label="O‘chirish"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /> Oldingi</button>
              <span className="text-sm text-zinc-400">{page} / {data.pages}</span>
              <button className="btn-secondary btn-sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Keyingi <ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </>
      )}

      <WordFormModal open={form.open} initial={form.item} languageName={meta.name} onClose={() => setForm({ open: false, item: null })} onSubmit={saveWord} />
      <AIVocabModal open={aiOpen} onClose={() => setAiOpen(false)} language={language} languageName={meta.name} defaultLevel={level} onSaved={() => { setAiOpen(false); load(); }} />
      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="So‘zni o‘chirish"
        footer={<><button className="btn-secondary" onClick={() => setToDelete(null)}>Bekor qilish</button><button className="btn-danger" onClick={remove}>O‘chirish</button></>}>
        <p className="text-sm text-zinc-300"><b>{toDelete?.word}</b> — {toDelete?.translation} so‘zi lug‘atdan o‘chiriladi.</p>
      </Modal>
    </div>
  );
}
