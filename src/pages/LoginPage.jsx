import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Sparkles, ImageIcon, BookMarked, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { Brand } from '../components/layout/Sidebar.jsx';
import Spinner from '../components/ui/Spinner.jsx';

const FEATURES = [
  { icon: Sparkles, title: 'Shaxsiy AI o‘qituvchi', text: 'Mavzu tushuntirish, gap tekshirish, suhbat — tanlangan tilda.' },
  { icon: ImageIcon, title: 'Rasm orqali o‘rganing', text: 'Kitob sahifasi yoki mashq rasmini yuboring — AI o‘qiydi va yechadi.' },
  { icon: BookMarked, title: 'Shaxsiy lug‘at va flashcards', text: 'Qiyin so‘zlar ko‘proq takrorlanadi.' },
  { icon: ClipboardCheck, title: 'Lug‘atingizdan uyga vazifa', text: 'Natijalar saqlanadi, xatolar tushuntiriladi.' },
];

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!loading && user) return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />;

  const onSuccess = async (res) => {
    setBusy(true);
    try {
      await login(res.credential);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Kirishda xato yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] p-12 lg:flex">
        <div className="absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl" />
        <Brand />
        <div className="relative max-w-lg animate-fade-up">
          <p className="eyebrow">Rus · Ingliz · Nemis</p>
          <h1 className="mt-3 text-5xl font-extrabold leading-[1.05]">Tilni o‘rganishning eng aqlli yo‘li — <span className="text-brand-400">sizning AI ustozingiz</span>.</h1>
          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-brand-400"><Icon className="h-5 w-5" /></span>
                <div><div className="font-bold text-zinc-100">{title}</div><div className="text-sm text-zinc-400">{text}</div></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-zinc-600">© Lingua — shaxsiy AI til o‘qituvchi</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="card w-full max-w-md animate-fade-up p-8 shadow-soft">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h2 className="text-2xl font-extrabold">Xush kelibsiz</h2>
          <p className="mt-2 text-sm text-zinc-400">Davom etish uchun Google hisobingiz bilan kiring. Alohida parol kerak emas.</p>

          <div className="mt-8 flex min-h-[44px] justify-center">
            {!clientId ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                <b>VITE_GOOGLE_CLIENT_ID</b> kiritilmagan. <code>frontend/.env</code> faylini yarating va README dagi “Google OAuth sozlash” bo‘limiga qarang.
              </div>
            ) : busy ? (
              <Spinner className="h-7 w-7" />
            ) : (
              <GoogleLogin onSuccess={onSuccess} onError={() => toast.error('Google orqali kirish bekor qilindi yoki xato bo‘ldi')} theme="filled_black" shape="pill" size="large" text="continue_with" locale="uz" />
            )}
          </div>

          <div className="mt-8 flex items-start gap-2.5 rounded-xl bg-white/[0.04] p-3.5 text-xs text-zinc-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint-400" />
            Ma’lumotlaringiz faqat sizga tegishli. Sessiya xavfsiz HttpOnly cookie orqali saqlanadi.
          </div>
        </div>
      </section>
    </div>
  );
}
