import { useEffect, useState } from 'react';
import { LogOut, Save, Trash2, Cpu, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { aiService } from '../services/aiService.js';
import { getErrorMessage } from '../services/api.js';
import { LANGUAGE_LIST, LEVELS } from '../config/languages.js';
import Modal from '../components/ui/Modal.jsx';

export default function SettingsPage() {
  const { user, saveSettings, logout } = useAuth();
  const { language, meta, setLanguage } = useLanguage();
  const toast = useToast();
  const [defaultLanguage, setDefaultLanguage] = useState(user.settings.defaultLanguage);
  const [dailyGoal, setDailyGoal] = useState(user.settings.dailyGoal);
  const [levels, setLevels] = useState(() => Object.fromEntries(LANGUAGE_LIST.map((l) => [l.code, user.settings.levels?.[l.code] || 'A1'])));
  const [saving, setSaving] = useState(false);
  const [ai, setAi] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => { aiService.status().then(setAi).catch(() => setAi(null)); }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings({ defaultLanguage, dailyGoal: Number(dailyGoal), levels });
      toast.success('Sozlamalar saqlandi');
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setSaving(false); }
  };

  const clearChat = async () => {
    try { await aiService.clearHistory(language); setConfirmClear(false); toast.success(`${meta.name} suhbati tozalandi`); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="animate-fade-up"><p className="eyebrow">Hisob</p><h1 className="page-title mt-1">Settings</h1></div>

      <section className="card flex items-center gap-4 p-5">
        {user.avatar ? <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full" /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-400/20 text-xl font-bold text-brand-400">{user.name[0]}</div>}
        <div className="min-w-0"><div className="truncate text-lg font-bold">{user.name}</div><div className="truncate text-sm text-zinc-500">{user.email}</div><div className="text-xs text-zinc-600">Google orqali kirilgan</div></div>
      </section>

      <form onSubmit={save} className="card space-y-5 p-5">
        <h2 className="text-base font-bold">O‘rganish sozlamalari</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Asosiy til</label><select className="input" value={defaultLanguage} onChange={(e) => { setDefaultLanguage(e.target.value); }}>{LANGUAGE_LIST.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select></div>
          <div><label className="label">Kunlik maqsad (so‘z)</label><input type="number" min={1} max={200} className="input" value={dailyGoal} onChange={(e) => setDailyGoal(e.target.value)} required /></div>
        </div>
        <div>
          <label className="label">Bilim darajasi (AI javoblarini moslashtirish uchun)</label>
          <div className="grid gap-3 sm:grid-cols-3">
            {LANGUAGE_LIST.map((l) => (
              <div key={l.code} className="rounded-xl border border-white/[0.07] p-3">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: l.color }} />{l.name}</div>
                <select className="input py-2" value={levels[l.code]} onChange={(e) => setLevels((s) => ({ ...s, [l.code]: e.target.value }))}>{LEVELS.map((v) => <option key={v}>{v}</option>)}</select>
              </div>
            ))}
          </div>
        </div>
        <button className="btn-primary" disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saqlanmoqda…' : 'Saqlash'}</button>
      </form>

      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Cpu className="h-4 w-4 text-brand-400" /> AI holati</h2>
        {!ai ? <p className="text-sm text-zinc-500">Holatni olib bo‘lmadi.</p> : ai.configured ? (
          <p className="flex items-center gap-2 text-sm text-mint-400"><CheckCircle2 className="h-4 w-4" /> Ulangan · model: <code className="rounded bg-white/[0.07] px-1.5 py-0.5 text-zinc-200">{ai.model}</code> · ikkinchi tekshiruv: {ai.secondCheck ? 'yoqilgan' : 'o‘chirilgan'}</p>
        ) : (
          <p className="flex items-start gap-2 text-sm text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> AI_API_KEY / AI_MODEL backend/.env da kiritilmagan. README ga qarang.</p>
        )}
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-base font-bold">Hisob amallari</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => setConfirmClear(true)}><Trash2 className="h-4 w-4" /> {meta.name} suhbatini tozalash</button>
          <button className="btn-danger" onClick={logout}><LogOut className="h-4 w-4" /> Chiqish</button>
        </div>
      </section>

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Suhbatni tozalash"
        footer={<><button className="btn-secondary" onClick={() => setConfirmClear(false)}>Bekor qilish</button><button className="btn-danger" onClick={clearChat}>Tozalash</button></>}>
        <p className="text-sm text-zinc-300">{meta.name} bo‘yicha AI suhbat tarixi o‘chiriladi.</p>
      </Modal>
    </div>
  );
}
