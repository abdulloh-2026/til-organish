import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Sparkles, BookMarked, Layers, ClipboardCheck, LineChart, Settings, LogOut, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { cn } from '../../lib/utils.js';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles, highlight: true },
  { to: '/vocabulary', label: 'My Vocabulary', icon: BookMarked },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/homework', label: 'Homework', icon: ClipboardCheck },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 shadow-glow">
        <svg viewBox="0 0 64 64" className="h-6 w-6"><path d="M20 14v30h22" fill="none" stroke="#07080c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="45" cy="19" r="5" fill="#07080c" /></svg>
      </div>
      <div className="leading-tight">
        <div className="text-lg font-extrabold tracking-tight text-zinc-50">Lingua</div>
        <div className="text-[11px] font-medium text-zinc-500">AI til o‘qituvchi</div>
      </div>
    </div>
  );
}

export default function Sidebar({ onNavigate, onClose }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="flex items-center justify-between px-2">
        <Brand />
        {onClose && <button onClick={onClose} className="btn-icon lg:hidden" aria-label="Menyuni yopish"><X className="h-5 w-5" /></button>}
      </div>

      <nav className="mt-8 flex-1 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, highlight }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
                isActive ? 'bg-white/[0.07] text-zinc-50' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-400 transition', isActive ? 'opacity-100' : 'opacity-0')} />
                <Icon className={cn('h-[18px] w-[18px]', isActive || highlight ? 'text-brand-400' : '')} />
                {label}
                {highlight && !isActive && <span className="ml-auto rounded-md bg-brand-400/15 px-1.5 py-0.5 text-[10px] font-bold text-brand-400">AI</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="card mt-4 flex items-center gap-3 p-3">
        {user?.avatar ? (
          <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-400/20 font-bold text-brand-400">{user?.name?.[0]}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-zinc-100">{user?.name}</div>
          <div className="truncate text-xs text-zinc-500">{user?.email}</div>
        </div>
        <button onClick={logout} className="btn-icon" title="Chiqish" aria-label="Chiqish"><LogOut className="h-[18px] w-[18px]" /></button>
      </div>
    </div>
  );
}
