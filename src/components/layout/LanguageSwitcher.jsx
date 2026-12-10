import { useLanguage } from '../../context/LanguageContext.jsx';
import { LANGUAGE_LIST } from '../../config/languages.js';
import { cn } from '../../lib/utils.js';

export default function LanguageSwitcher({ compact = false, className }) {
  const { language, setLanguage } = useLanguage();
  return (
    <div className={cn('inline-flex rounded-xl border border-white/[0.08] bg-ink-800/70 p-1', className)} role="tablist" aria-label="Til tanlash">
      {LANGUAGE_LIST.map((l) => {
        const active = l.code === language;
        return (
          <button
            key={l.code}
            role="tab"
            aria-selected={active}
            onClick={() => setLanguage(l.code)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition',
              active ? 'bg-white/10 text-zinc-50 shadow-sm' : 'text-zinc-500 hover:text-zinc-200'
            )}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: l.color, boxShadow: active ? `0 0 10px ${l.color}` : 'none' }} />
            {compact ? l.short : l.name.replace(' tili', '')}
          </button>
        );
      })}
    </div>
  );
}
