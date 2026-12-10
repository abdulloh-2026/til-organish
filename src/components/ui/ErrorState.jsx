import { AlertTriangle, RotateCw } from 'lucide-react';
export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] px-6 py-10 text-center">
      <AlertTriangle className="mb-3 h-8 w-8 text-rose-400" />
      <p className="max-w-md text-sm text-zinc-300">{message || 'Ma’lumotni yuklab bo‘lmadi'}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary btn-sm mt-4"><RotateCw className="h-3.5 w-3.5" /> Qayta urinish</button>
      )}
    </div>
  );
}
