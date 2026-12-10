import { useState } from 'react';
import { BookmarkPlus, Check, ChevronDown } from 'lucide-react';
import { vocabularyService } from '../../services/vocabularyService.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { cn } from '../../lib/utils.js';

/** AI taklif qilgan so'zlar: tanlab, shaxsiy lug'atga saqlash */
export default function VocabSuggestions({ words, language }) {
  const toast = useToast();
  const [selected, setSelected] = useState(() => new Set(words.map((_, i) => i)));
  const [open, setOpen] = useState(words.length <= 8);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const toggle = (i) => setSelected((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const allSelected = selected.size === words.length;

  const save = async () => {
    const chosen = words.filter((_, i) => selected.has(i)).map(({ word, translation, pronunciation, partOfSpeech, example, exampleTranslation }) => ({ word, translation, pronunciation, partOfSpeech, example, exampleTranslation }));
    if (!chosen.length) return toast.info('Avval so‘zlarni tanlang');
    setSaving(true);
    try {
      const r = await vocabularyService.bulkCreate(language, chosen);
      setSaved(true);
      toast.success(`${r.added} ta so‘z lug‘atga qo‘shildi${r.skipped ? `, ${r.skipped} tasi allaqachon bor edi` : ''}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-brand-400/20 bg-brand-400/[0.04]">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-brand-300">
        <span className="flex items-center gap-2"><BookmarkPlus className="h-4 w-4" /> Lug‘atga saqlash ({words.length} ta so‘z)</span>
        <ChevronDown className={cn('h-4 w-4 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-white/[0.06] px-4 pb-4">
          <div className="flex items-center justify-between py-3">
            <button onClick={() => setSelected(allSelected ? new Set() : new Set(words.map((_, i) => i)))} className="text-xs font-semibold text-zinc-400 hover:text-zinc-100">
              {allSelected ? 'Tanlovni bekor qilish' : 'Barchasini tanlash'}
            </button>
            <span className="text-xs text-zinc-500">{selected.size} ta tanlandi</span>
          </div>
          <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
            {words.map((w, i) => (
              <li key={`${w.word}-${i}`}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
                  <input type="checkbox" checked={selected.has(i)} onChange={() => toggle(i)} className="h-4 w-4 accent-[#eea94d]" />
                  <span className="font-bold text-zinc-100">{w.word}</span>
                  <span className="truncate text-sm text-zinc-400">— {w.translation}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="border-t border-white/[0.06] p-3">
        <button onClick={save} disabled={saving || saved} className={cn('btn-sm w-full', saved ? 'btn-secondary text-mint-400' : 'btn-primary')}>
          {saved ? <><Check className="h-4 w-4" /> Saqlandi</> : saving ? 'Saqlanmoqda…' : `Tanlanganlarni saqlash (${selected.size})`}
        </button>
      </div>
    </div>
  );
}
