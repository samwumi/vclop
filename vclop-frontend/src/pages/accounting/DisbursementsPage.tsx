import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Banknote, RefreshCw, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { ModulePage } from '@/components/ui/ModulePage';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/auth.store';
import { formatDate } from '@/lib/utils';
import { disbursementService } from '@/services/disbursement.service';
import type { DisbursementTransaction } from '@/services/disbursement.service';

const STATUS_VARIANT: Record<string, 'green' | 'red' | 'yellow' | 'blue' | 'gray'> = {
  PENDING: 'yellow',
  PROCESSING: 'blue',
  SUCCESS: 'green',
  FAILED: 'red',
};

const ENTITY_TYPE_LABELS: Record<string, string> = {
  LOAN: 'Loan',
  TRANSPORT: 'Transport',
  EXPENSE: 'Expense',
  STAFF_LOAN: 'Staff Loan',
  SALARY: 'Salary',
  BONUS: 'Bonus',
  OTHER: 'Other',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SUCCESS', label: 'Success' },
  { value: 'FAILED', label: 'Failed' },
];

const ENTITY_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'LOAN', label: 'Loan' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'EXPENSE', label: 'Expense' },
  { value: 'STAFF_LOAN', label: 'Staff Loan' },
  { value: 'SALARY', label: 'Salary' },
  { value: 'BONUS', label: 'Bonus' },
  { value: 'OTHER', label: 'Other' },
];

export function DisbursementsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const { hasPermission } = useAuthStore();
  const qc = useQueryClient();

  const { data: disbursements = [], isLoading } = useQuery({
    queryKey: ['disbursements', statusFilter, entityTypeFilter],
    queryFn: () => disbursementService.list(statusFilter || undefined, entityTypeFilter || undefined),
    placeholderData: (prev: DisbursementTransaction[] | undefined) => prev,
  });

  const retryMutation = useMutation({
    mutationFn: disbursementService.retry,
    onSuccess: () => {
      toast.success('Disbursement retry initiated');
      qc.invalidateQueries({ queryKey: ['disbursements'] });
    },
    onError: (e: { response?: { data?: { message?: string } } }) => {
      const message = e?.response?.data?.message || 'Failed to retry disbursement';
      toast.error(message);
    },
  });

  const syncMutation = useMutation({
    mutationFn: disbursementService.sync,
    onSuccess: () => {
      toast.success('Disbursement status synced');
      qc.invalidateQueries({ queryKey: ['disbursements'] });
    },
    onError: (e: { response?: { data?: { message?: string } } }) => {
      const message = e?.response?.data?.message || 'Failed to sync disbursement';
      toast.error(message);
    },
  });

  const canRetry = hasPermission('DISBURSEMENTS:RETRY') || hasPermission('system:admin');

  // Ensure disbursements is always an array
  const disbursementsArray = Array.isArray(disbursements) ? disbursements : [];

  const filtered = disbursementsArray.filter((d: DisbursementTransaction) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      d.recipientName.toLowerCase().includes(s) ||
      d.purpose.toLowerCase().includes(s) ||
      d.accountNumber.includes(s) ||
      d.bankName.toLowerCase().includes(s) ||
      (d.paystackTransferCode && d.paystackTransferCode.toLowerCase().includes(s))
    );
  });

  return (
    <ModulePage
      title="Disbursements"
      subtitle="Paystack automatic disbursements for loans, transport, expenses, and salaries"
      icon={Banknote}
      search={search}
      onSearchChange={setSearch}
      columns={[
        { key: 'recipient', label: 'Recipient' },
        { key: 'type', label: 'Type', width: '100px' },
        { key: 'amount', label: 'Amount', width: '120px' },
        { key: 'bank', label: 'Bank Details' },
        { key: 'status', label: 'Status', width: '120px' },
        { key: 'transfer', label: 'Transfer Code', width: '140px' },
        { key: 'date', label: 'Date', width: '110px' },
        { key: 'actions', label: '', width: '100px' },
      ]}
      isLoading={isLoading}
      isEmpty={!isLoading && filtered.length === 0}
      emptyIcon={Banknote}
      emptyTitle="No disbursements"
      emptyDescription="Automatic disbursements will appear here when triggered."
      filters={
        <div className="flex gap-2">
          <select
            className="form-input h-9 text-sm w-40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            className="form-input h-9 text-sm w-40"
            value={entityTypeFilter}
            onChange={(e) => setEntityTypeFilter(e.target.value)}
          >
            {ENTITY_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      }
      rows={
        <>
          {filtered.map((d: DisbursementTransaction) => (
            <tr key={d.id}>
              <td>
                <div className="text-sm font-medium text-gray-800">{d.recipientName}</div>
                <div className="text-xs text-gray-500">{d.purpose}</div>
              </td>
              <td>
                <span className="text-xs text-gray-600">{ENTITY_TYPE_LABELS[d.entityType]}</span>
              </td>
              <td className="text-sm font-semibold text-gray-800">
                ₦{Number(d.amount).toLocaleString()}
              </td>
              <td>
                <div className="text-xs text-gray-800">{d.bankName}</div>
                <div className="text-xs text-gray-500">{d.accountNumber}</div>
              </td>
              <td>
                <Badge variant={STATUS_VARIANT[d.status]}>{d.status}</Badge>
                {d.status === 'FAILED' && d.failureReason && (
                  <div className="text-xs text-red-600 mt-1 max-w-[120px] truncate" title={d.failureReason}>
                    {d.failureReason}
                  </div>
                )}
                {d.retryCount > 0 && (
                  <div className="text-xs text-gray-400 mt-1">
                    Retries: {d.retryCount}
                  </div>
                )}
              </td>
              <td>
                {d.paystackTransferCode ? (
                  <span className="text-xs font-mono text-gray-600">{d.paystackTransferCode}</span>
                ) : (
                  <span className="text-xs text-gray-400">—</span>
                )}
              </td>
              <td className="text-xs text-gray-500">{formatDate(d.createdAt)}</td>
              <td>
                <div className="flex gap-1">
                  {canRetry && d.status === 'FAILED' && (
                    <button
                      onClick={() => retryMutation.mutate(d.id)}
                      disabled={retryMutation.isPending}
                      className="btn-secondary btn-sm gap-1 disabled:opacity-50"
                      title="Retry disbursement"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                  )}
                  {canRetry && d.status === 'PROCESSING' && d.paystackTransferCode && (
                    <button
                      onClick={() => syncMutation.mutate(d.id)}
                      disabled={syncMutation.isPending}
                      className="btn-primary btn-sm gap-1 disabled:opacity-50"
                      title="Sync status from Paystack"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Sync
                    </button>
                  )}
                  {d.status === 'SUCCESS' && (
                    <CheckCircle2 className="w-4 h-4 text-green-500 mx-auto" />
                  )}
                  {d.status === 'PENDING' && (
                    <Clock className="w-4 h-4 text-yellow-500 mx-auto" />
                  )}
                  {d.status === 'PROCESSING' && !d.paystackTransferCode && (
                    <Clock className="w-4 h-4 text-blue-500 mx-auto animate-pulse" />
                  )}
                </div>
              </td>
            </tr>
          ))}
        </>
      }
    />
  );
}
