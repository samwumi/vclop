import { CheckCircle2, Clock, XCircle, RefreshCw } from 'lucide-react';

interface DisbursementStatusProps {
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  size?: 'sm' | 'md';
}

const STATUS_CONFIG = {
  PENDING: {
    icon: Clock,
    bg: 'bg-yellow-50',
    text: 'text-yellow-700',
    border: 'border-yellow-200',
    label: 'Pending',
  },
  PROCESSING: {
    icon: RefreshCw,
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    label: 'Processing',
  },
  COMPLETED: {
    icon: CheckCircle2,
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-200',
    label: 'Completed',
  },
  FAILED: {
    icon: XCircle,
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    label: 'Failed',
  },
};

export default function DisbursementStatus({ status, size = 'md' }: DisbursementStatusProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  
  const sizeClasses = size === 'sm' 
    ? 'px-2 py-0.5 text-xs' 
    : 'px-2.5 py-1 text-sm';
  
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${config.border} ${sizeClasses}`}>
      <Icon className={`${iconSize} ${config.text}`} />
      <span className={`font-medium ${config.text}`}>
        {config.label}
      </span>
    </div>
  );
}
