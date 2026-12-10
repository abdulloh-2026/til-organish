import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, ChevronLeft, ChevronRight, Check, X, Layers, RotateCcw, Zap, ListChecks, Target } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { vocabularyService } from '../services/vocabularyService.js';
import { getErrorMessage } from '../services/api.js';
import { speak } from '../lib/chat.js';
import { cn } from '../lib/utils.js';
import ProgressRing from '../components/ui/ProgressRing.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Spinner from '../components/ui/Spinner.jsx';

const MODES = [
  { id: 'smart', icon: Zap, title: 'Aqlli takrorlash', desc: 'Qiyin va muddati kelgan so‘zlar ko‘proq chiqadi' },
  { id: 'unlearned', icon: Target, title: 'Yodlanmaganlar', desc: 'Faqat hali yodlanmagan so‘zlar' },
  { id: 'all', icon: ListChecks, title: 'Hammasi', desc: 'Butun lug‘atdan aralash' },
];

export default function FlashcardsPage() {
  const { language, meta } = useLanguage();
  const toast = useToast();
  const [stage, setStage] = useState('setup');
  const [mode, setMode] = useState('smart');
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState({}); // id -> true/false
  const reviewed = useRef(new Set());

  const start = useCallback(async (preset) => {
    setLoading(true);
    setEmpty(false);
    try {
      let list = preset;
      if (!list) {
        const r = await vocabularyService.flashcards({ language, mode, limit });
        list = r.cards;
      }
      if (!list.length) { setEmpty(true); return; }
      reviewed.current = new Set();
      setCards(list); setIndex(0); setFlipped(false); setResults({}); setStage('running');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [language, mode, limit, toast]);

  useEffect(() => { setStage('setup'); setEmpty(false); }, [language]);

  const go = useCallback((i) => { setFlipped(false); setIndex(Math.max(0, Math.min(cards.length - 1, i))); }, [cards.length]);

  const answer = useCallback(async (known) => {
    const card = cards[index];
    if (!card) return;
    setResults((r) => ({ ...r, [card._id]: known }));
    if (!reviewed.current.has(card._id)) {
      reviewed.current.add(card._id);
      vocabularyService.review(card._id, known)
        .then((r) => r.newlyLearned && toast.success(`“${card.word}” yodlangan so‘zlarga qo‘shildi 🎉`))
        .catch((e) => toast.error(getErrorMessage(e)));
    }
    setTimeout(() => {
      if (index >= cards.length - 1) setStage('done');
      else go(index + 1);
    }, 220);
  }, [cards, index, go, toast]);

  // Klaviatura: Space = aylantirish, ←/→ = navigatsiya, 1 = bilmayman, 2 = bilaman
  useEffect(() => {
    if (stage !== 'running') return undefined;
    const onKey = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === '1') answer(false);
      else if (e.key === '2') answer(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, index, go, answer]);

  if (stage === 'setup') {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="animate-fade-up"><p className="eyebrow">{meta.name}</p><h1 className="page-title mt-1">Flashcards</h1><p className="mt-1 text-sm text-zinc-400">So‘zlarni yodlash uchun kartochkalar. “Bilmayman” deb belgilangan so‘zlar tezroq qayta chiqadi.</p></div>
        {empty ? (
          <EmptyState icon={Layers} title="Kartochka yo‘q" description="Bu rejim uchun so‘z topilmadi. Avval lug‘atga so‘z qo‘shing." action={<Link to="/vocabulary" className="btn-primary">Lug‘atga o‘tish</Link>} />
        ) : (
          <>
            <div className="space-y-3">
              {MODES.map(({ id, icon: Icon, title, desc }) => (
                <button key={id} onClick={() => setMode(id)} className={cn('card flex w-full items-center gap-4 p-4 text-left transition', mode === id ? 'border-brand-400/60 bg-brand-400/[0.06]' : 'card-hover')}>
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', mode === id ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.06] text-zinc-400')}><Icon className="h-5 w-5" /></span>
                  <span><span className="block font-bold">{title}</span><span className="text-sm text-zinc-500">{desc}</span></span>
                </button>
              ))}
            </div>
            <div><label className="label">Kartochkalar soni</label><div className="flex gap-2">{[10, 20, 30, 50].map((n) => <button key={n} onClick={() => setLimit(n)} className={cn('btn-sm flex-1 rounded-xl border py-2.5', limit === n ? 'border-brand-400/60 bg-brand-400/10 text-brand-300' : 'border-white/10 text-zinc-400')}>{n}</button>)}</div></div>
            <button className="btn-primary w-full py-3" onClick={() => start()} disabled={loading}>{loading ? <Spinner className="h-4 w-4 text-ink-950" /> : 'Boshlash'}</button>
          </>
        )}
      </div>
    );
  }

  if (stage === 'done') {
    const known = cards.filter((c) => results[c._id] === true).length;
    const unknown = cards.filter((c) => results[c._id] !== true);
    const pct = Math.round((known / cards.length) * 100);
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center animate-fade-up">
        <h1 className="page-title">Ajoyib ish! 🎉</h1>
        <div className="flex justify-center"><ProgressRing value={pct} size={140} stroke={11} color="#4fd1b0" /></div>
        <p className="text-zinc-400"><b className="text-mint-400">{known}</b> ta bildim · <b className="text-rose-400">{cards.length - known}</b> ta bilmadim</p>
        {unknown.length > 0 && (
          <div className="card p-4 text-left"><div className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">Takrorlash kerak</div>
            <ul className="space-y-1.5 text-sm">{unknown.map((c) => <li key={c._id}><b>{c.word}</b> <span className="text-zinc-500">— {c.translation}</span></li>)}</ul></div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {unknown.length > 0 && <button className="btn-primary" onClick={() => start(unknown)}><RotateCcw className="h-4 w-4" /> Bilmaganlarni qayta</button>}
          <button className="btn-secondary" onClick={() => setStage('setup')}>Yangi to‘plam</button>
          <Link to="/vocabulary" className="btn-ghost">Lug‘atga</Link>
        </div>
      </div>
    );
  }

  const card = cards[index];
  const res = results[card._id];
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center gap-3">
        <button className="btn-ghost btn-sm" onClick={() => setStage('setup')}><X className="h-4 w-4" /> Chiqish</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-brand-400 transition-all" style={{ width: `${((index + 1) / cards.length) * 100}%` }} /></div>
        <span className="text-sm font-semibold text-zinc-400">{index + 1}/{cards.length}</span>
      </div>

      <div className="[perspective:1400px]">
        <div onClick={() => setFlipped(!flipped)} role="button" tabIndex={0} aria-label="Kartani aylantirish"
          className="relative h-80 cursor-pointer transition-transform duration-500 [transform-style:preserve-3d] sm:h-96" style={{ transform: flipped ? 'rotateY(180deg)' : 'none' }}>
          <div className={cn('card absolute inset-0 flex flex-col items-center justify-center p-8 text-center [backface-visibility:hidden]', res === true && 'border-mint-400/40', res === false && 'border-rose-400/40')}>
            <span className="badge mb-6">{meta.name}</span>
            <div className="break-words text-4xl font-extrabold sm:text-5xl">{card.word}</div>
            {card.pronunciation && <div className="mt-3 text-zinc-500">[{card.pronunciation}]</div>}
            <button onClick={(e) => { e.stopPropagation(); speak(card.word, meta.speech); }} className="btn-icon mt-5 h-11 w-11 bg-white/[0.05]" aria-label="Eshitish"><Volume2 className="h-5 w-5" /></button>
            <p className="absolute bottom-5 text-xs text-zinc-600">Tarjimani ko‘rish uchun bosing (Space)</p>
          </div>
          <div className="card absolute inset-0 flex flex-col items-center justify-center bg-ink-800 p-8 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="text-3xl font-extrabold text-brand-300 sm:text-4xl">{card.translation}</div>
            {card.partOfSpeech && <span className="badge mt-3">{card.partOfSpeech}</span>}
            {card.example && <div className="mt-6 max-w-sm border-t border-white/10 pt-4 text-sm"><div className="text-zinc-300">{card.example}</div><div className="mt-1 text-zinc-500">{card.exampleTranslation}</div></div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2">
        <button className="btn-icon h-12 w-12 border border-white/10" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Oldingi"><ChevronLeft className="h-5 w-5" /></button>
        <button className="btn-danger h-12" onClick={() => answer(false)}><X className="h-5 w-5" /> Bilmayman</button>
        <button className="btn bg-mint-500/15 text-mint-400 hover:bg-mint-500/25 h-12" onClick={() => answer(true)}><Check className="h-5 w-5" /> Bilaman</button>
        <button className="btn-icon h-12 w-12 border border-white/10" onClick={() => go(index + 1)} disabled={index >= cards.length - 1} aria-label="Keyingi"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <p className="text-center text-[11px] text-zinc-600">Space — aylantirish · ← → — navigatsiya · 1 — bilmayman · 2 — bilaman</p>
    </div>
  );
}
