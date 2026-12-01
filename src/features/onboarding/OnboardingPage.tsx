import React, { useState } from 'react';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { 
  FileCheck2, 
  Search, 
  Filter, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertTriangle,
  Download 
} from 'lucide-react';
import { formatDate } from '@shared/utils';

interface OnboardingCustomer {
  id: string;
  customerId: string;
  leadCode: string;
  customerName: string;
  registrationDate: string;
  kycStatus: 'VERIFIED' | 'PENDING' | 'REJECTED';
  documentStatus: 'COMPLETE' | 'ACTION_REQUIRED';
  approvalStatus: 'APPROVED' | 'UNDER_REVIEW' | 'REJECTED';
  onboardingStatus: 'ONBOARDED' | 'IN_PROGRESS' | 'DOCS_PENDING';
}

const initialRegistrations: OnboardingCustomer[] = [
  {
    id: 'reg_1',
    customerId: 'CUST-901',
    leadCode: 'LID-8823',
    customerName: 'Marcus Aurelius Group',
    registrationDate: '2026-10-26',
    kycStatus: 'VERIFIED',
    documentStatus: 'COMPLETE',
    approvalStatus: 'APPROVED',
    onboardingStatus: 'ONBOARDED',
  },
  {
    id: 'reg_2',
    customerId: 'CUST-902',
    leadCode: 'LID-8821',
    customerName: 'Robert Vance - Vance Corp',
    registrationDate: '2026-11-04',
    kycStatus: 'VERIFIED',
    documentStatus: 'COMPLETE',
    approvalStatus: 'UNDER_REVIEW',
    onboardingStatus: 'IN_PROGRESS',
  },
  {
    id: 'reg_3',
    customerId: 'CUST-903',
    leadCode: 'LID-8822',
    customerName: 'Elena Rostova - NovaTech',
    registrationDate: '2026-11-05',
    kycStatus: 'PENDING',
    documentStatus: 'ACTION_REQUIRED',
    approvalStatus: 'UNDER_REVIEW',
    onboardingStatus: 'DOCS_PENDING',
  }
];

export const OnboardingPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [registrations, setRegistrations] = useState<OnboardingCustomer[]>(initialRegistrations);
  const [search, setSearch] = useState('');

  const handleApprove = (id: string) => {
    setRegistrations(registrations.map(r => r.id === id ? {
      ...r,
      approvalStatus: 'APPROVED',
      kycStatus: 'VERIFIED',
      onboardingStatus: 'ONBOARDED'
    } : r));
  };

  const filtered = registrations.filter(r => 
    r.customerName.toLowerCase().includes(search.toLowerCase()) ||
    r.customerId.toLowerCase().includes(search.toLowerCase()) ||
    r.leadCode.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Registration & Onboarding</h1>
          <p className="page-subtitle">Track client contract sign-offs, KYC document verifications, and onboarding workflows.</p>
        </div>
        <button
          onClick={() => dispatch(pushToast('info', 'Preview only: exporting registration records is not available yet (planned: Phase 8).'))}
          className="btn btn-secondary self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" /> Export Records
        </button>
      </div>

      {/* Filter and Search */}
      <div className="card p-3 sm:p-4 flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="control-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, customer ID, or lead code..."
            className="control w-full pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="table-scroll">
        <table className="data-table table-stack min-w-[880px]">
          <thead>
            <tr>
              <th>Customer & IDs</th>
              <th>Registration Date</th>
              <th>KYC Status</th>
              <th>Documents</th>
              <th>Compliance Approval</th>
              <th>Onboarding Lifecycle</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => (
              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                <td data-stack="head">
                  <div className="font-semibold text-slate-900">{item.customerName}</div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                    <span>{item.customerId}</span>
                    <span>•</span>
                    <span>{item.leadCode}</span>
                  </div>
                </td>
                <td data-label="Registered">{formatDate(item.registrationDate)}</td>
                <td data-label="KYC">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.kycStatus === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                    item.kycStatus === 'PENDING' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                    'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {item.kycStatus}
                  </span>
                </td>
                <td data-label="Documents">
                  <span className={`text-[11px] font-medium ${
                    item.documentStatus === 'COMPLETE' ? 'text-emerald-700' : 'text-amber-700'
                  }`}>
                    {item.documentStatus === 'COMPLETE' ? '✓ All Uploaded' : '⚠️ Missing Tax ID'}
                  </span>
                </td>
                <td data-label="Approval" className="font-semibold text-slate-800">{item.approvalStatus}</td>
                <td data-label="Lifecycle">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    item.onboardingStatus === 'ONBOARDED' ? 'bg-green-100 text-green-800' :
                    item.onboardingStatus === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {item.onboardingStatus}
                  </span>
                </td>
                <td data-label="Action" className="text-right">
                  {item.approvalStatus !== 'APPROVED' ? (
                    <button
                      onClick={() => handleApprove(item.id)}
                      className="btn btn-primary btn-sm"
                    >
                      Approve KYC
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Verified</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
};

