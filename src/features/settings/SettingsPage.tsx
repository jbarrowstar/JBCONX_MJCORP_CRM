import React, { useState } from 'react';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { 
  Settings, 
  Shield, 
  Globe, 
  Bell, 
  Layers, 
  Key, 
  Save 
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [companyName, setCompanyName] = useState('JBConX Marketing Group');
  const [crmEmail, setCrmEmail] = useState('support@jbconx.com');
  const [enableGPSStrictCheck, setEnableGPSStrictCheck] = useState(true);
  const [leadAutoAssignment, setLeadAutoAssignment] = useState(true);
  const [minVisitDurationMinutes, setMinVisitDurationMinutes] = useState(15);
  const [notificationDigest, setNotificationDigest] = useState('INSTANT');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    // Preview screen: there is no settings endpoint for these values yet, so nothing is saved (and we say so).
    dispatch(pushToast('info', 'Preview only: these settings are not saved yet (planned: Phase 9).'));
  };

  return (
    <div className="page max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="page-title">System Settings</h1>
        <p className="page-subtitle">Configure global CRM business parameters, field tracking rules, and security controls.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Brand Profile */}
        <div className="card card-pad sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Globe className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Organization & Branding</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Company / Entity Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="control w-full"
              />
            </div>
            <div>
              <label className="label">System Dispatch Email</label>
              <input
                type="email"
                value={crmEmail}
                onChange={(e) => setCrmEmail(e.target.value)}
                className="control w-full"
              />
            </div>
          </div>
        </div>

        {/* Field Tracking & Security Policies */}
        <div className="card card-pad sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Shield className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Field Operations & Geofencing Rules</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-800">Strict GPS Radius Enforcement</p>
                <p className="text-[11px] text-slate-500">Require mobile Pilots to be within 200m of customer address to verify visits.</p>
              </div>
              <input
                type="checkbox"
                checked={enableGPSStrictCheck}
                onChange={(e) => setEnableGPSStrictCheck(e.target.checked)}
                className="checkbox mt-0.5 flex-shrink-0"
              />
            </div>

            <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100">
              <div>
                <p className="text-xs font-bold text-slate-800">Automated Lead Assignment Algorithm</p>
                <p className="text-[11px] text-slate-500">Auto-route inbound web and cold leads to the nearest regional squad Pilot.</p>
              </div>
              <input
                type="checkbox"
                checked={leadAutoAssignment}
                onChange={(e) => setLeadAutoAssignment(e.target.checked)}
                className="checkbox mt-0.5 flex-shrink-0"
              />
            </div>

            <div className="pt-3 border-t border-slate-100">
              <label className="label">
                Minimum Visit Duration (Minutes)
              </label>
              <input
                type="number"
                min="5"
                max="120"
                value={minVisitDurationMinutes}
                onChange={(e) => setMinVisitDurationMinutes(Number(e.target.value))}
                className="control w-32"
              />
            </div>
          </div>
        </div>

        {/* Save button bar */}
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            className="btn btn-primary"
          >
            <Save className="w-4 h-4" /> Save System Settings
          </button>
        </div>
      </form>
    </div>
  );
};

