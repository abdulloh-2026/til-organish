import { Link } from 'react-router-dom';
export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="text-7xl font-extrabold text-brand-400">404</div>
      <p className="mt-3 text-zinc-400">Bunday sahifa topilmadi.</p>
      <Link to="/dashboard" className="btn-primary mt-6">Dashboardga qaytish</Link>
    </div>
  );
}
