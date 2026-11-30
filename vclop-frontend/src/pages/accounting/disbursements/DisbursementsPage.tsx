import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  DollarSign, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  Filter,
  ArrowUpRight,
  XCircle 
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth.store';
import disbursementsService, { DisbursementTransaction } from '@/services/disbursements.service';

type StatusFilter = 'ALL' | 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
type EntityTypeFilter = 'ALL' | 'LOAN' | 'TRANSPORT' | 'EXPENSE' | 'STAFF_LOAN' | 'SALARY' | 'BONUS';

const STATUS_COLORS: Record<string, { bg: string; text: string; icon: any }> = {
  PENDING: { bg: 'bg-yellow-50', text: 'text-yellow-700', icon: Clock },
  PROCESSING: { bg: 'bg-blue-50', text: 'text-blue-700', icon: RefreshCw },
  COMPLETED: { bg: 'bg-green-50', text: 'text-green-700', icon: CheckCircle2 },
  FAILED: { bg: 'bg-red-50', text: 'text-red-700', icon: XCircle },
};

export default function DisbursementsPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [entityTypeFilter, setEntityTypeFilter] = useState<EntityTypeFilter>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const canRetry = hasPermission('DISBURSEMENTS:RETRY');

  // Fetch pending disbursements
  const { data: pendingDisbursements = [], isLoading: loadingPending } = useQuery({
    queryKey: ['disbursements', 'pending', entityTypeFilter],
    queryFn: () => disbursementsService.getPending(
      entityTypeFilter === 'ALL' ? undefined : entityTypeFilter
    ),
  });

  // Fetch failed disbursements
  const { data: failedDisbursements = [], isLoading: loadingFailed } = useQuery({
    queryKey: ['disbursements', 'failed', entityTypeFilter],
    queryFn: () => disbursementsService.getFailed(
      entityTypeFilter === 'ALL' ? undefined : entityTypeFilter
    ),
  });

  // Retry mutation
  const retryMutation = useMutation({
    mutationFn: (id: string) => disbursementsService.retry(id),
    onSuccess: () => {
      toast.success('Disbursement retry initiated');
      qc.invalidateQueries({ queryKey: ['disbursements'] });
    },
    onError: () => {
      toast.error('Failed to retry disbursement');
    },
  });

  // Combine and filter disbursements
  const allDisbursements = [...pendingDisbursements, ...failedDisbursements];
  
  const filteredDisbursements = allDisbursements.filter((d) => {
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    return true;
  });

  // Calculate stats
  const stats = {
    pending: pendingDisbursements.length,
    failed: failedDisbursements.length,
    pendingAmount: pendingDisbursements.reduce((sum, d) => sum + Number(d.amount), 0),
    failedAmount: failedDisbursements.reduce((sum, d) => sum + Number(d.amount), 0),
  };

  const isLoading = loadingPending || loadingFailed;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disbursement Management</h1>
          <p className="text-sm text-gray-500 mt-1">Monitor and manage automatic disbursements</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase">Pending</p>
              <p className="text-2xl font-bold text-yellow-600 mt-1">{stats.pending}</p>
              <p className="text-xs text-gray-600 mt-1">{formatCurrency(stats.pendingAmount)}</p>
            </div>
            <div className="p-3 bg-yellow-50 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase">Failed</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{stats.failed}</p>
              <p className="text-xs text-gray-600 mt-1">{formatCurrency(stats.failedAmount)}</p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.pendingAmount + stats.failedAmount)}
              </p>
              <p className="text-xs text-gray-600 mt-1">In queue</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase">Requires Action</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{stats.failed}</p>
              <p className="text-xs text-gray-600 mt-1">Review needed</p>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg">
              <RefreshCw className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="form-input text-sm"
          >
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>

          <select
            value={entityTypeFilter}
            onChange={(e) => setEntityTypeFilter(e.target.value as EntityTypeFilter)}
            className="form-input text-sm"
          >
            <option value="ALL">All Types</option>
            <option value="LOAN">Loan Disbursement</option>
            <option value="TRANSPORT">Transport</option>
            <option value="EXPENSE">Expense</option>
            <option value="STAFF_LOAN">Staff Loan</option>
            <option value="SALARY">Salary</option>
            <option value="BONUS">Bonus</option>
          </select>
        </div>
      </div>

      {/* Disbursements List */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading disbursements...</p>
          </div>
        ) : filteredDisbursements.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <p className="text-gray-900 font-medium">All Clear!</p>
            <p className="text-sm text-gray-500 mt-1">No disbursements require attention</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recipient</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Initiated</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Retries</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredDisbursements.map((disbursement) => {
                  const statusConfig = STATUS_COLORS[disbursement.status] || STATUS_COLORS.PENDING;
                  const StatusIcon = statusConfig.icon;
                  const isExpanded = expandedId === disbursement.id;

                  return (
                    <tr key={disbursement.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-900">
                            {disbursement.entityType}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {disbursement.recipientName || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {disbursement.recipientType} • {disbursement.entityId.slice(0, 8)}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(Number(disbursement.amount))}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${statusConfig.bg}`}>
                          <StatusIcon className={`w-3.5 h-3.5 ${statusConfig.text}`} />
                          <span className={`text-xs font-medium ${statusConfig.text}`}>
                            {disbursement.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">
                          {formatDate(disbursement.initiatedAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">
                          {(disbursement as any).retryCount || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : disbursement.id)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          >
                            {isExpanded ? 'Hide' : 'Details'}
                          </button>
                          {disbursement.status === 'FAILED' && canRetry && (
                            <button
                              onClick={() => retryMutation.mutate(disbursement.id)}
                              disabled={retryMutation.isPending}
                              className="btn-sm btn-primary"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Retry
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expanded Details */}
      {expandedId && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">Failure Details</h3>
          {(() => {
            const d = filteredDisbursements.find((x) => x.id === expandedId);
            return d?.failureReason ? (
              <p className="text-sm text-gray-700">{d.failureReason}</p>
            ) : (
              <p className="text-sm text-gray-500">No failure details available</p>
            );
          })()}
        </div>
      )}
    </div>
  );
}
