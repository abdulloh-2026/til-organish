import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar, { Brand, NAV_ITEMS } from './Sidebar.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { cn } from '../../lib/utils.js';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const fullBleed = pathname.startsWith('/assistant');
  const current = NAV_ITEMS.find((n) => pathname.startsWith(n.to));

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/[0.06] bg-ink-950/80 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in border-r border-white/10 bg-ink-900">
            <Sidebar onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-ink-950/75 px-4 backdrop-blur-xl sm:px-6">
          <button onClick={() => setOpen(true)} className="btn-icon lg:hidden" aria-label="Menyu"><Menu className="h-5 w-5" /></button>
          <div className="lg:hidden"><Brand /></div>
          <div className="hidden items-center gap-2 text-sm font-semibold text-zinc-400 lg:flex">
            {current && <current.icon className="h-4 w-4 text-brand-400" />}
            {current?.label}
          </div>
          <div className="ml-auto"><LanguageSwitcher compact className="sm:hidden" /><LanguageSwitcher className="hidden sm:inline-flex" /></div>
        </header>

        <main className={cn(fullBleed ? 'h-[calc(100dvh-4rem)]' : 'mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8')}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
