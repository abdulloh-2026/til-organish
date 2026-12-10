import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ArrowUp, ImagePlus, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/** Boshqariladigan kiritish paneli: matn + rasm (tanlash, paste, preview, olib tashlash) */
const ChatComposer = forwardRef(function ChatComposer({ text, onText, file, preview, onFile, onRemoveFile, onSend, disabled, busy, placeholder }, ref) {
  const textarea = useRef(null);
  const input = useRef(null);

  useImperativeHandle(ref, () => ({ focus: () => textarea.current?.focus(), pickFile: () => input.current?.click() }));

  // avtomatik balandlik
  useEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const canSend = !disabled && !busy && (text.trim() || file);
  const submit = () => canSend && onSend();

  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) {
      e.preventDefault();
      onFile(item.getAsFile());
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-ink-800/80 p-2 shadow-soft transition focus-within:border-brand-400/50 focus-within:ring-2 focus-within:ring-brand-400/15">
      {preview && (
        <div className="relative m-1 mb-2 inline-block animate-fade-in">
          <img src={preview} alt="Tanlangan rasm" className="h-24 max-w-[220px] rounded-xl border border-white/10 object-cover" />
          <button onClick={onRemoveFile} className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink-950 text-zinc-200 ring-1 ring-white/20 hover:bg-rose-500" aria-label="Rasmni olib tashlash">
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="mt-1 max-w-[220px] truncate px-1 text-[11px] text-zinc-500">{file?.name}</div>
        </div>
      )}
      <div className="flex items-end gap-2">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <button onClick={() => input.current?.click()} disabled={busy} className="btn-icon h-10 w-10 shrink-0" title="Rasm yuborish (PNG, JPG, WEBP)" aria-label="Rasm biriktirish">
          <ImagePlus className="h-5 w-5" />
        </button>
        <textarea
          ref={textarea}
          rows={1}
          value={text}
          onChange={(e) => onText(e.target.value)}
          onPaste={onPaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
          }}
          maxLength={4000}
          placeholder={placeholder}
          className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[15px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
        />
        <button onClick={submit} disabled={!canSend} className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition', canSend ? 'bg-gradient-to-b from-brand-400 to-brand-500 text-ink-950 shadow-glow hover:from-brand-300' : 'bg-white/[0.06] text-zinc-600')} aria-label="Yuborish">
          <ArrowUp className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
});

export default ChatComposer;
