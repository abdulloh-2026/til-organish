import { useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Spinner from '../ui/Spinner.jsx';
import { aiService } from '../../services/aiService.js';
import { vocabularyService } from '../../services/vocabularyService.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { LEVELS } from '../../config/languages.js';

const TOPICS = ['IT', 'Kundalik hayot', 'Sayohat', 'Ish va kasblar', 'Oziq-ovqat', 'Oila', 'Sog‘liq'];

export default function AIVocabModal({ open, onClose, language, languageName, defaultLevel, onSaved }) {
  const toast = useToast();
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(10);
  const [level, setLevel] = useState(defaultLevel);
  const [excludeExisting, setExclude] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(new Set());

  const reset = () => { setResult(null); setSelected(new Set()); };
  const close = () => { reset(); onClose(); };

  const generate = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const r = await aiService.vocabulary({ language, count: Number(count), level, topic: topic.trim() || undefined, excludeExisting });
      setResult(r);
      setSelected(new Set(r.words.map((w, i) => (w.isDuplicate ? -1 : i)).filter((i) => i >= 0)));
      if (r.warning) toast.info(r.warning);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    const words = result.words.filter((_, i) => selected.has(i)).map(({ isDuplicate, ...w }) => w);
    if (!words.length) return toast.info('So‘z tanlang');
    setSaving(true);
    try {
      const r = await vocabularyService.bulkCreate(language, words);
      toast.success(`${r.added} ta so‘z qo‘shildi${r.skipped ? `, ${r.skipped} tasi takror` : ''}`);
      reset();
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={close} wide title={`AI bilan lug‘at yaratish — ${languageName}`}
      footer={result ? <><button className="btn-secondary" onClick={reset}>Orqaga</button><button className="btn-primary" onClick={save} disabled={saving || !selected.size}>{saving ? 'Saqlanmoqda…' : `Tanlanganlarni saqlash (${selected.size})`}</button></> : null}>
      {!result ? (
        <form onSubmit={generate} className="space-y-5">
          <div>
            <label className="label">Mavzu (ixtiyoriy)</label>
            <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="masalan: aeroportda, restoranda, dasturlash…" maxLength={200} />
            <div className="mt-2 flex flex-wrap gap-2">{TOPICS.map((t) => <button type="button" key={t} onClick={() => setTopic(t)} className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300 hover:border-brand-400/40 hover:text-brand-300">{t}</button>)}</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">So‘zlar soni (1–100)</label><input type="number" min={1} max={100} className="input" value={count} onChange={(e) => setCount(e.target.value)} required /></div>
            <div><label className="label">Daraja</label><select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-zinc-300"><input type="checkbox" className="h-4 w-4 accent-[#eea94d]" checked={excludeExisting} onChange={(e) => setExclude(e.target.checked)} /> Lug‘atimda bor so‘zlarni chiqarma</label>
          <button className="btn-primary w-full" disabled={loading}>{loading ? <><Spinner className="h-4 w-4 text-ink-950" /> AI yaratmoqda…</> : <><Sparkles className="h-4 w-4" /> Yaratish</>}</button>
        </form>
      ) : (
        <div>
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-semibold">{result.words.length} ta so‘z</span>
            <button className="text-xs font-semibold text-brand-400" onClick={() => setSelected(selected.size ? new Set() : new Set(result.words.map((w, i) => (w.isDuplicate ? -1 : i)).filter((i) => i >= 0)))}>{selected.size ? 'Tanlovni bekor qilish' : 'Hammasini tanlash'}</button>
          </div>
          <ul className="space-y-1.5">
            {result.words.map((w, i) => (
              <li key={`${w.word}-${i}`}>
                <label className={`flex items-start gap-3 rounded-xl border border-white/[0.06] p-3 ${w.isDuplicate ? 'opacity-50' : 'cursor-pointer hover:bg-white/[0.04]'}`}>
                  <input type="checkbox" disabled={w.isDuplicate} checked={selected.has(i)} className="mt-1 h-4 w-4 accent-[#eea94d]"
                    onChange={() => setSelected((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })} />
                  <div className="min-w-0">
                    <div><b className="text-zinc-50">{w.word}</b> <span className="text-xs text-zinc-500">{w.pronunciation}</span> — {w.translation} {w.partOfSpeech && <span className="badge ml-1">{w.partOfSpeech}</span>}{w.isDuplicate && <span className="badge ml-1 text-amber-300"><Check className="h-3 w-3" /> bor</span>}</div>
                    {w.example && <div className="mt-0.5 text-xs text-zinc-500">{w.example} — {w.exampleTranslation}</div>}
                  </div>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
