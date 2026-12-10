import { cn } from '../../lib/utils.js';
export default function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} />;
}
