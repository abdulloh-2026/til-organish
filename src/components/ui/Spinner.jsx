import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';
export default function Spinner({ className }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-brand-400', className)} />;
}
