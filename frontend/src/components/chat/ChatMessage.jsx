import { memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, Copy, Check, AlertTriangle, RotateCw, ImageIcon } from 'lucide-react';
import VocabSuggestions from './VocabSuggestions.jsx';

const mdComponents = {
  table: ({ children }) => <div className="md-scroll"><table>{children}</table></div>,
  a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer noopener" className="text-brand-300 underline">{children}</a>,
};

function ChatMessage({ message, language, onRetry }) {
  const [copied, setCopied] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end animate-fade-up">
        <div className="max-w-[88%] space-y-2 sm:max-w-[75%]">
          {message.imageUrl ? (
            <img src={message.imageUrl} alt="Yuborilgan rasm" className="ml-auto max-h-72 rounded-2xl border border-white/10 object-contain" />
          ) : message.hasImage ? (
            <div className="ml-auto flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-400">
              <ImageIcon className="h-4 w-4" /> {message.imageName || 'Rasm yuborilgan'}
            </div>
          ) : null}
          {message.content && (
            <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gradient-to-b from-brand-400 to-brand-500 px-4 py-2.5 text-[15px] font-medium text-ink-950 shadow-glow">
              {message.content}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (message.error) {
    return (
      <div className="flex gap-3 animate-fade-up">
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400"><AlertTriangle className="h-4 w-4" /></div>
        <div className="rounded-2xl rounded-tl-md border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-100">
          <p>{message.error}</p>
          {onRetry && message.retryable !== false && (
            <button onClick={onRetry} className="btn-secondary btn-sm mt-3"><RotateCw className="h-3.5 w-3.5" /> Qayta yuborish</button>
          )}
        </div>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard ruxsati yo'q */ }
  };

  return (
    <div className="group flex gap-3 animate-fade-up">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 text-ink-950"><Sparkles className="h-4 w-4" /></div>
      <div className="min-w-0 max-w-full flex-1 sm:max-w-[85%]">
        <div className="rounded-2xl rounded-tl-md border border-white/[0.07] bg-ink-800/60 px-4 py-3.5">
          <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{message.content}</ReactMarkdown></div>
          {message.suggestions?.length > 0 && <VocabSuggestions words={message.suggestions} language={language} />}
        </div>
        <button onClick={copy} className="mt-1.5 flex items-center gap-1.5 px-1 text-xs text-zinc-600 opacity-0 transition hover:text-zinc-300 group-hover:opacity-100 focus:opacity-100">
          {copied ? <><Check className="h-3.5 w-3.5" /> Nusxalandi</> : <><Copy className="h-3.5 w-3.5" /> Nusxalash</>}
        </button>
      </div>
    </div>
  );
}

export default memo(ChatMessage);
