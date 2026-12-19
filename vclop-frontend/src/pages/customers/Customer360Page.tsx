import { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User, Phone, MapPin, CreditCard, ShieldCheck,
  Clock, FileText, Landmark, Edit, AlertTriangle, Wallet, Navigation, Building2, RefreshCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { customersService } from '@/services/customers.service';
import { virtualAccountsService } from '@/services/virtual-accounts.service';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { PageLoader } from '@/components/ui/LoadingScreen';
import { useAuthStore } from '@/stores/auth.store';
import { formatDate } from '@/lib/utils';
import { CustomerDocumentsTab } from './tabs/CustomerDocumentsTab';
import { CustomerTimelineTab } from './tabs/CustomerTimelineTab';
import { CustomerLoansTab } from './tabs/CustomerLoansTab';
import { CustomerAdditionalDetailsTab } from './tabs/CustomerAdditionalDetailsTab';
import { CustomerFieldVerificationTab } from './tabs/CustomerFieldVerificationTab';
import { getCustomerAvatar } from '@/lib/avatar';
import type { Customer, Customer360, CustomerStatus } from '@/types/domain.types';

const STATUS_BADGE: Record<string, { label: string; variant: 'green' | 'red' | 'yellow' | 'blue' | 'gray' }> = {
  PROSPECT:      { label: 'Prospect',      variant: 'gray' },
  REGISTERED:    { label: 'Registered',    variant: 'blue' },
  KYC_PENDING:   { label: 'KYC Pending',   variant: 'yellow' },
  KYC_VERIFIED:  { label: 'KYC Verified',  variant: 'blue' },
  ELIGIBLE:      { label: 'Eligible',      variant: 'green' },
  INELIGIBLE:    { label: 'Ineligible',    variant: 'red' },
  BLACKLISTED:   { label: 'Blacklisted',   variant: 'red' },
};

// KYC step order used to render the progress bar
const KYC_STEPS: CustomerStatus[] = ['REGISTERED', 'KYC_PENDING', 'KYC_VERIFIED', 'ELIGIBLE'];
const KYC_ORDER: Record<string, number> = {
  REGISTERED: 1, KYC_PENDING: 2, KYC_VERIFIED: 3, ELIGIBLE: 4,
  INELIGIBLE: 3, BLACKLISTED: 3,
};

export function Customer360Page() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { hasPermission } = useAuthStore();
  const qc = useQueryClient();

  const isCompliance =
    hasPermission('loan_applications:compliance_review') ||
    hasPermission('customers:manage');
  const isIC      = hasPermission('loan_applications:internal_control_approve');
  const isAdmin   = hasPermission('system:admin');
  
  // Verification tab visibility: CO can log, IC+ can only view
  const canLogVerification = isCompliance || isAdmin;  // CO and Admin can use the form
  const canViewVerification = canLogVerification || isIC;  // IC can view read-only

  const TABS = [
    { id: 'overview',     label: 'Overview',           icon: User,        show: true },
    { id: 'details',      label: 'Additional Details', icon: FileText,    show: true },
    { id: 'documents',    label: 'Documents',          icon: FileText,    show: true },
    { id: 'verification', label: 'Field Verification', icon: Navigation,  show: canViewVerification },
    { id: 'loans',        label: 'Loans',              icon: Landmark,    show: true },
    { id: 'timeline',     label: 'Timeline',           icon: Clock,       show: true },
  ].filter((t) => t.show);

  const initialTab = searchParams.get('tab') ?? 'overview';
  const validTabs  = TABS.map((t) => t.id);
  const [activeTab, setActiveTab] = useState(validTabs.includes(initialTab) ? initialTab : 'overview');

  const { data, isLoading } = useQuery({
    queryKey: ['customer360', id],
    queryFn:  () => customersService.get(id!),
    enabled:  !!id,
  });

  const statusMutation = useMutation({
    mutationFn: (status: CustomerStatus) => customersService.updateStatus(id!, status),
    onSuccess:  () => { toast.success('Status updated'); qc.invalidateQueries({ queryKey: ['customer360', id] }); },
    onError:    () => toast.error('Failed to update status'),
  });

  const syncPaystackMutation = useMutation({
    mutationFn: () => virtualAccountsService.syncCustomerToPaystack(id!),
    onSuccess:  (data) => { 
      toast.success(data.message || 'Customer synced to Paystack successfully'); 
    },
    onError:    (error: any) => {
      const msg = error.response?.data?.message || 'Failed to sync customer to Paystack';
      toast.error(msg);
    },
  });

  const uploadPhotoMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('photo', file);
      return customersService.uploadPhoto(id!, formData);
    },
    onSuccess: () => {
      toast.success('Photo uploaded successfully');
      qc.invalidateQueries({ queryKey: ['customer360', id] });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Failed to upload photo';
      toast.error(msg);
    },
  });

  const handlePhotoUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Photo must be less than 5MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    uploadPhotoMutation.mutate(file);
  };

  if (isLoading) return <PageLoader />;
  if (!data) return null;

  const c           = data.profile as Customer;
  const s           = STATUS_BADGE[c.status] ?? { label: c.status, variant: 'gray' as const };
  const missingDocs = data.documents.filter((d) => d.status !== 'VERIFIED').length;
  const isLoanOfficer =
    hasPermission('loan_applications:create') &&
    !hasPermission('loan_applications:compliance_review') &&
    !hasPermission('loan_applications:internal_control_approve') &&
    !hasPermission('loan_applications:disburse_head') &&
    !hasPermission('system:admin');

  // Only loan officers can apply for a loan from the customer profile.
  // REGISTERED/KYC_PENDING customers are eligible to apply — compliance
  // marks them KYC_VERIFIED and ELIGIBLE during their review.
  const canApplyLoan =
    isLoanOfficer &&
    (c.status === 'REGISTERED' || c.status === 'KYC_PENDING' || c.status === 'KYC_VERIFIED' || c.status === 'ELIGIBLE');

  return (
    <div>
      <Breadcrumbs />

      {/* ── Header card ──────────────────────────────────────────────── */}
      <div className="card mb-5">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row items-start gap-4">

            {/* Avatar */}
            <div className="relative">
              <img 
                src={getCustomerAvatar(c.firstName, c.lastName, c.photoPath)} 
                alt={`${c.firstName} ${c.lastName}`}
                className="w-16 h-16 rounded-2xl flex-shrink-0 bg-gray-100 object-cover"
              />
              {hasPermission('customers:update') && (
                <label 
                  htmlFor="customer-photo-upload" 
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-brand-600 text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-brand-700 transition-colors"
                  title="Upload photo"
                >
                  <input
                    type="file"
                    id="customer-photo-upload"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handlePhotoUpload(file);
                    }}
                  />
                  <span className="text-xs">📷</span>
                </label>
              )}
            </div>

            {/* Name + contact + KYC progress */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-gray-900">
                  {c.firstName} {c.middleName ? c.middleName + ' ' : ''}{c.lastName}
                </h1>
                <Badge variant={s.variant}>{s.label}</Badge>
              </div>
              <p className="text-sm text-gray-500 font-mono">{c.customerNumber}</p>
              <div className="flex flex-wrap gap-4 mt-2">
                <span className="flex items-center gap-1 text-xs text-gray-600">
                  <Phone className="w-3 h-3" /> {c.phone}
                </span>
                {c.email && <span className="text-xs text-gray-600">{c.email}</span>}
              </div>

              {/* KYC step progress */}
              <div className="flex items-center gap-1 mt-3 flex-wrap">
                {KYC_STEPS.map((st, i) => {
                  const current = KYC_ORDER[c.status] ?? 0;
                  const step    = KYC_ORDER[st] ?? 0;
                  const done    = current > step;
                  const active  = current === step;
                  return (
                    <div key={st} className="flex items-center gap-1">
                      <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        done   ? 'kyc-step-done' :
                        active ? 'kyc-step-active' :
                                 'kyc-step-pending'
                      }`}>
                        {done && '✓ '}{STATUS_BADGE[st]?.label ?? st}
                      </span>
                      {i < KYC_STEPS.length - 1 && <span className="text-gray-300 text-xs">→</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Profile completion + CTA buttons */}
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              <div className="text-right">
                <p className="text-xs text-gray-500 mb-0.5">Profile Completion</p>
                <p className="text-xl font-bold text-brand-600">{c.profileCompletion}%</p>
              </div>
              <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-brand-500 rounded-full" style={{ width: `${c.profileCompletion}%` }} />
              </div>
              <div className="flex gap-2 flex-wrap justify-end">
                {canApplyLoan && (
                  <button
                    onClick={() => navigate(`/loans/new?customerId=${id}`)}
                    className="btn-primary btn-sm gap-1.5"
                  >
                    <Landmark className="w-3.5 h-3.5" /> Apply for Loan
                  </button>
                )}
                {hasPermission('customers:update') && (
                  <>
                    <button 
                      onClick={() => syncPaystackMutation.mutate()} 
                      disabled={syncPaystackMutation.isPending}
                      className="btn-secondary btn-sm gap-1.5"
                    >
                      <RefreshCcw className={`w-3.5 h-3.5 ${syncPaystackMutation.isPending ? 'animate-spin' : ''}`} /> 
                      {syncPaystackMutation.isPending ? 'Syncing...' : 'Sync to Paystack'}
                    </button>
                    <button onClick={() => navigate(`/customers/${id}/edit`)} className="btn-secondary btn-sm gap-1.5">
                      <Edit className="w-3.5 h-3.5" /> Edit
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Alerts */}
          {missingDocs > 0 && (
            <div className="mt-3 banner-warning flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">
                <strong>{missingDocs} document(s)</strong> still pending / rejected.{' '}
                <button className="underline" onClick={() => setActiveTab('documents')}>Review</button>
              </p>
            </div>
          )}

          {/* Compliance nudge to do field visit before marking eligible */}
          {canLogVerification && c.status === 'KYC_PENDING' && (
            <div className="mt-3 banner-info flex items-start gap-2">
              <Navigation className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-700">
                Log a field visit with GPS &amp; photos, then mark the customer{' '}
                <strong>KYC Verified</strong> and finally <strong>Eligible</strong>.{' '}
                <button className="underline font-medium" onClick={() => setActiveTab('verification')}>
                  Go to Field Verification →
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div className="border-t border-gray-200 px-6">
          <div className="flex gap-1 -mb-px overflow-x-auto">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-3 text-sm border-b-2 transition-colors whitespace-nowrap
                  ${activeTab === tab.id
                    ? 'border-brand-600 text-brand-700 font-medium'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.id === 'verification' && c.status === 'KYC_PENDING' && (
                  <span className="ml-1 w-2 h-2 rounded-full bg-amber-400 inline-block" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab bodies ───────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <CustomerOverviewTab
          customer={c}
          data={data}
          onStatusChange={(status) => statusMutation.mutate(status)}
        />
      )}
      {activeTab === 'documents' && <CustomerDocumentsTab customerId={id!} />}
      {activeTab === 'details' && (
        <CustomerAdditionalDetailsTab
          customerId={id!}
          existingValues={data.formData?.values ?? null}
          profile={data.profile as Customer360['profile']}
        />
      )}
      {activeTab === 'verification' && canViewVerification && (
        <CustomerFieldVerificationTab customerId={id!} canLog={canLogVerification} />
      )}
      {activeTab === 'loans'    && <CustomerLoansTab customerId={id!} />}
      {activeTab === 'timeline' && <CustomerTimelineTab entries={data.timeline} />}
    </div>
  );
}

// ── Overview tab ─────────────────────────────────────────────────────────────

function CustomerOverviewTab({
  customer: c,
  data,
  onStatusChange,
}: {
  customer: Customer;
  data: Customer360;
  onStatusChange: (s: CustomerStatus) => void;
}) {
  const { hasPermission } = useAuthStore();
  const navigate = useNavigate();

  const isCompliance =
    hasPermission('loan_applications:compliance_review') ||
    hasPermission('customers:manage') ||
    hasPermission('system:admin');

  // Loan officers: can only flag as KYC_PENDING
  // Compliance / admin: full KYC progression
  const officerStatuses: CustomerStatus[]    = ['KYC_PENDING'];
  const complianceStatuses: CustomerStatus[] = ['KYC_PENDING', 'KYC_VERIFIED', 'ELIGIBLE', 'INELIGIBLE', 'BLACKLISTED'];
  const availableStatuses = isCompliance ? complianceStatuses : officerStatuses;

  const Field = ({ label, value }: { label: string; value?: string | null }) => (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm text-gray-800 font-medium mt-0.5">{value ?? '—'}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

      {/* Identity */}
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700">Identity</h3>
        </div>
        <div className="card-body grid grid-cols-2 gap-4">
          <Field label="Type"          value={c.type === 'BUSINESS' ? 'Business' : 'Individual'} />
          <Field label="Business Name" value={c.businessName} />
          <Field label="Gender"        value={c.gender} />
          <Field label="Date of Birth" value={c.dateOfBirth ? formatDate(c.dateOfBirth) : null} />
          <Field label="Registered"    value={formatDate(c.createdAt)} />
        </div>
      </div>

      {/* Address */}
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <MapPin className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700">Address & Location</h3>
        </div>
        <div className="card-body grid grid-cols-1 gap-4">
          <Field label="Residential Address" value={c.residentialAddress} />
          <Field label="Business Address"    value={c.businessAddress} />
          <Field label="GPS"                 value={c.gpsLat && c.gpsLng ? `${c.gpsLat}, ${c.gpsLng}` : null} />
        </div>
      </div>

      {/* Branch & Officers */}
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <Building2 className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700">Branch & Officers</h3>
        </div>
        <div className="card-body grid grid-cols-1 gap-4">
          <Field 
            label="Branch/Location" 
            value={data.branch ? `${data.branch.name}${data.branch.city ? `, ${data.branch.city}` : ''}` : '—'} 
          />
          <Field 
            label="Loan Officer(s)" 
            value={data.loanOfficers && data.loanOfficers.length > 0 
              ? data.loanOfficers.map((lo: any) => `${lo.firstName} ${lo.lastName}`).join(', ') 
              : '—'} 
          />
          <Field 
            label="Compliance Officer(s)" 
            value={data.complianceOfficers && data.complianceOfficers.length > 0 
              ? data.complianceOfficers.map((co: any) => `${co.firstName} ${co.lastName}`).join(', ') 
              : '—'} 
          />
        </div>
      </div>

      {/* Government IDs */}
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700">Government IDs</h3>
        </div>
        <div className="card-body grid grid-cols-2 gap-4">
          <Field label="BVN"        value={c.bvn} />
          <Field label="NIN"        value={c.nin} />
          <Field label="Alt. Phone" value={c.alternatePhone} />
        </div>
      </div>

      {/* KYC & Eligibility */}
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700">KYC & Eligibility</h3>
        </div>
        <div className="card-body space-y-3">
          {isCompliance ? (
            <div className="text-xs text-gray-500 space-y-1 p-2.5 rounded-lg bg-blue-50 border border-blue-100">
              <p className="font-medium text-blue-800">Compliance workflow:</p>
              <p>1. Customer registers (Loan Officer)</p>
              <p>2. Loan Officer marks <strong>KYC Pending</strong> or applies for loan</p>
              <p>3. Compliance does field visit, captures GPS &amp; photos</p>
              <p>4. Compliance marks <strong>KYC Verified</strong>, then <strong>Eligible</strong></p>
              <p>5. AcctHead disburses approved loan</p>
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              Mark <strong>KYC Pending</strong> to flag for compliance review.
              Compliance Officers complete verification and set Eligible.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {availableStatuses.map((status) => (
              <button
                key={status}
                disabled={c.status === status}
                onClick={() => onStatusChange(status)}
                className={`btn-sm ${c.status === status ? 'btn-primary' : 'btn-secondary'} disabled:opacity-60 disabled:cursor-default`}
              >
                {STATUS_BADGE[status]?.label ?? status}
                {c.status === status && ' ✓'}
              </button>
            ))}
          </div>

          {!isCompliance && c.status === 'KYC_PENDING' && (
            <p className="text-xs text-amber-600">
              ✓ Flagged for compliance review — awaiting field verification.
            </p>
          )}

          {/* Apply for Loan — only show for loan officers, not compliance/IC */}
          {hasPermission('loan_applications:create') &&
            !hasPermission('loan_applications:compliance_review') &&
            !hasPermission('loan_applications:internal_control_approve') &&
            !hasPermission('system:admin') &&
            (c.status === 'REGISTERED' || c.status === 'KYC_PENDING' || c.status === 'KYC_VERIFIED' || c.status === 'ELIGIBLE') && (
            <button
              onClick={() => navigate(`/loans/new?customerId=${c.id}`)}
              className="btn-primary btn-sm gap-1.5 w-full mt-1"
            >
              <Landmark className="w-3.5 h-3.5" /> Apply for Loan
            </button>
          )}
        </div>
      </div>

      <CustomerVirtualAccountsCard customerId={c.id} />
    </div>
  );
}

// ── Virtual accounts mini-card ────────────────────────────────────────────────

function CustomerVirtualAccountsCard({ customerId }: { customerId: string }) {
  const navigate = useNavigate();
  const { data: accounts } = useQuery({
    queryKey: ['virtual-accounts', 'by-customer', customerId],
    queryFn:  () => virtualAccountsService.list(customerId),
  });

  if (!accounts?.length) return null;

  return (
    <div className="card lg:col-span-2">
      <div className="card-header flex items-center gap-2">
        <Wallet className="w-4 h-4 text-gray-400" />
        <h3 className="text-sm font-semibold text-gray-700">Virtual Accounts</h3>
      </div>
      <div className="card-body space-y-2">
        {accounts.map((va) => (
          <button
            key={va.id}
            onClick={() => navigate(`/loans/${va.loan?.loanApplicationId}`)}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-gray-300 text-left"
          >
            <div>
              <p className="text-sm font-mono font-semibold text-gray-800">{va.accountNumber}</p>
              <p className="text-xs text-gray-500">{va.bankName} · {va.loan?.loanNumber ?? 'Loan'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={va.provider === 'LOCAL' ? 'gray' : 'blue'}>{va.provider}</Badge>
              <Badge variant={va.status === 'ACTIVE' ? 'green' : 'gray'}>{va.status}</Badge>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
