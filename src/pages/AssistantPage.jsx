import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, Trash2, ImageUp, BookText, Languages, MessagesSquare, PencilLine, ScanText, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { aiService } from '../services/aiService.js';
import { getErrorCode, getErrorMessage } from '../services/api.js';
import { validateImage, uid } from '../lib/chat.js';
import { cn } from '../lib/utils.js';
import ChatMessage from '../components/chat/ChatMessage.jsx';
import ChatComposer from '../components/chat/ChatComposer.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';

const MODES = [
  { id: 'general', label: 'Ustoz', hint: 'Tushuntirish, mashq, lug‘at' },
  { id: 'conversation', label: 'Suhbat', hint: 'Tanlangan tilda suhbat, xatolarni tuzatadi' },
];

function Typing() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 text-ink-950"><Sparkles className="h-4 w-4" /></div>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-white/[0.07] bg-ink-800/60 px-4 py-4">
        {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-dots rounded-full bg-brand-400" style={{ animationDelay: `${i * 0.18}s` }} />)}
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const { language, meta, level } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState('general');
  const [useMyVocabulary, setUseMyVocabulary] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const composer = useRef(null);
  const bottom = useRef(null);
  const lastSent = useRef(null);
  const dragDepth = useRef(0);
  const autoPrompt = useRef(null);

  // AI holati (kalit kiritilganmi)
  useEffect(() => { aiService.status().then(setAiStatus).catch(() => setAiStatus(null)); }, []);

  // Til o'zgarganda tarix qayta yuklanadi
  useEffect(() => {
    let alive = true;
    setLoadingHistory(true);
    setMessages([]);
    aiService.history(language)
      .then((h) => alive && setMessages(h.map((m) => ({ ...m, id: m._id || uid() }))))
      .catch((e) => alive && toast.error(getErrorMessage(e)))
      .finally(() => alive && setLoadingHistory(false));
    return () => { alive = false; };
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, sending]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const attach = useCallback((f) => {
    const err = validateImage(f);
    if (err) return toast.error(err);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    composer.current?.focus();
  }, [toast]);

  const removeFile = () => { setFile(null); setPreview(null); };

  const send = useCallback(async (payload) => {
    const { text: t, file: f } = payload;
    lastSent.current = payload;
    setMessages((m) => [...m, { id: uid(), role: 'user', content: t, hasImage: Boolean(f), imageName: f?.name, imageUrl: f ? URL.createObjectURL(f) : null }]);
    setSending(true);
    try {
      const res = f
        ? await aiService.image({ file: f, language, message: t, mode, useMyVocabulary })
        : await aiService.chat({ language, message: t, mode, useMyVocabulary });
      setMessages((m) => [...m, { id: uid(), ...res.message }]);
    } catch (e) {
      const code = getErrorCode(e);
      setMessages((m) => [...m, { id: uid(), role: 'assistant', error: getErrorMessage(e), retryable: !['AI_NOT_CONFIGURED', 'EMPTY_VOCABULARY'].includes(code) }]);
    } finally {
      setSending(false);
    }
  }, [language, mode, useMyVocabulary]);

  const submit = () => {
    if (sending) return;
    const payload = { text: text.trim(), file };
    if (!payload.text && !payload.file) return;
    setText('');
    removeFile();
    send(payload);
  };

  const retry = () => {
    const p = lastSent.current;
    if (!p) return;
    // oxirgi xato xabari va uning foydalanuvchi xabarini olib tashlaymiz, keyin qayta yuboramiz
    setMessages((m) => m.slice(0, -2));
    send(p);
  };

  // Dashboarddan kelgan savolni avtomatik yuborish
  useEffect(() => {
    const p = location.state?.prompt;
    if (!p || loadingHistory || autoPrompt.current === p) return;
    autoPrompt.current = p;
    navigate('/assistant', { replace: true, state: null });
    send({ text: p, file: null });
  }, [location.state, loadingHistory, navigate, send]);

  const clearChat = async () => {
    try {
      await aiService.clearHistory(language);
      setMessages([]);
      setConfirmClear(false);
      toast.success('Suhbat tozalandi');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  // Drag & drop
  const onDragEnter = (e) => { if ([...e.dataTransfer.types].includes('Files')) { dragDepth.current++; setDragging(true); } };
  const onDragLeave = () => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); };
  const onDrop = (e) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) attach(f);
  };

  const quick = [
    { icon: BookText, title: '20 ta oson so‘z', desc: 'Aniq sonli lug‘at', run: () => send({ text: 'Menga 20 ta oson so‘z ber', file: null }) },
    { icon: Languages, title: 'Mavzuni tushuntir', desc: 'Sodda va misollar bilan', run: () => { setText('Quyidagi mavzuni sodda qilib, misollar bilan tushuntir: '); composer.current?.focus(); } },
    { icon: ScanText, title: 'Rasmdagi mashqni yech', desc: 'Kitob/daftar rasmini yuboring', run: () => { setText('Shu mashqni ishlab ber va har bir javobni tushuntir.'); composer.current?.pickFile(); } },
    { icon: ImageUp, title: 'Rasmdagi so‘zlarni tarjima qil', desc: 'Notanish so‘zlarni ajratadi', run: () => { setText('Shu rasmdagi notanish so‘zlarni ajratib, tarjimasini ber.'); composer.current?.pickFile(); } },
    { icon: PencilLine, title: 'Gapimni tekshir', desc: 'Xatolarni tuzatadi', run: () => { setText('Quyidagi gapimni tekshir va xatolarimni tushuntir: '); composer.current?.focus(); } },
    { icon: MessagesSquare, title: 'Suhbat boshlaymiz', desc: `${meta.name} da gaplashamiz`, run: () => { setMode('conversation'); setText('Salom! Keling, suhbatlashamiz.'); composer.current?.focus(); } },
  ];

  const notConfigured = aiStatus && !aiStatus.configured;

  return (
    <div className="relative flex h-full flex-col" onDragEnter={onDragEnter} onDragLeave={onDragLeave} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      {dragging && (
        <div className="absolute inset-3 z-30 flex animate-fade-in flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand-400 bg-ink-950/90 backdrop-blur-sm">
          <ImageUp className="h-12 w-12 text-brand-400" />
          <p className="mt-3 text-lg font-bold">Rasmni shu yerga tashlang</p>
          <p className="text-sm text-zinc-500">PNG, JPG, WEBP</p>
        </div>
      )}

      {/* Boshqaruv paneli */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <div className="inline-flex rounded-xl border border-white/[0.08] bg-ink-800/70 p-1" role="tablist">
          {MODES.map((m) => (
            <button key={m.id} role="tab" aria-selected={mode === m.id} title={m.hint} onClick={() => setMode(m.id)}
              className={cn('rounded-lg px-3.5 py-1.5 text-sm font-semibold transition', mode === m.id ? 'bg-brand-400 text-ink-950' : 'text-zinc-400 hover:text-zinc-100')}>
              {m.label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300" title="AI javoblarida shaxsiy lug‘atingizdagi so‘zlardan foydalanadi">
          <button type="button" role="switch" aria-checked={useMyVocabulary} onClick={() => setUseMyVocabulary((v) => !v)} className="toggle" />
          Mening lug‘atim
        </label>
        <span className="badge ml-auto hidden sm:inline-flex">{meta.name} · {level}</span>
        <button onClick={() => setConfirmClear(true)} disabled={!messages.length} className="btn-icon" title="Suhbatni tozalash" aria-label="Suhbatni tozalash"><Trash2 className="h-[18px] w-[18px]" /></button>
      </div>

      {notConfigured && (
        <div className="mx-4 mt-3 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 sm:mx-6">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>AI hali sozlanmagan: <b>backend/.env</b> ichida <code>AI_API_KEY</code> va <code>AI_MODEL</code> ni kiriting (README → “AI API key”). Shundan so‘ng AI ishlaydi.</span>
        </div>
      )}

      {/* Xabarlar */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {loadingHistory ? (
            <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>
          ) : messages.length === 0 ? (
            <div className="animate-fade-up py-6 sm:py-12">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-300 to-brand-600 text-ink-950 shadow-glow"><Sparkles className="h-8 w-8" /></div>
              <h1 className="text-center text-2xl font-extrabold sm:text-3xl">{meta.name} bo‘yicha shaxsiy ustozingiz</h1>
              <p className="mx-auto mt-2 max-w-md text-center text-sm text-zinc-400">Savol bering, rasm yuboring yoki quyidagilardan birini tanlang.</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {quick.map(({ icon: Icon, title, desc, run }) => (
                  <button key={title} onClick={run} disabled={notConfigured} className="card card-hover flex items-center gap-3.5 p-4 text-left disabled:opacity-50">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/10 text-brand-400"><Icon className="h-5 w-5" /></span>
                    <span><span className="block text-sm font-bold text-zinc-100">{title}</span><span className="text-xs text-zinc-500">{desc}</span></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => <ChatMessage key={m.id} message={m} language={language} onRetry={i === messages.length - 1 ? retry : undefined} />)
          )}
          {sending && <Typing />}
          <div ref={bottom} />
        </div>
      </div>

      {/* Kiritish */}
      <div className="px-4 pb-4 sm:px-6 sm:pb-5">
        <div className="mx-auto max-w-3xl">
          <ChatComposer
            ref={composer}
            text={text} onText={setText}
            file={file} preview={preview} onFile={attach} onRemoveFile={removeFile}
            onSend={submit} busy={sending} disabled={notConfigured}
            placeholder={file ? 'Rasm haqida nima qilishni yozing (ixtiyoriy)…' : mode === 'conversation' ? `${meta.native} tilida yozing…` : 'Savol yozing yoki rasm yuboring…'}
          />
          <p className="mt-2 text-center text-[11px] text-zinc-600">Enter — yuborish · Shift+Enter — yangi qator · Rasmni sudrab tashlash yoki Ctrl+V bilan qo‘yish mumkin</p>
        </div>
      </div>

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Suhbatni tozalash"
        footer={<><button className="btn-secondary" onClick={() => setConfirmClear(false)}>Bekor qilish</button><button className="btn-danger" onClick={clearChat}>Tozalash</button></>}>
        <p className="text-sm text-zinc-300">{meta.name} bo‘yicha barcha suhbat tarixi o‘chiriladi. Lug‘at va mashqlar o‘chmaydi.</p>
      </Modal>
    </div>
  );
}
