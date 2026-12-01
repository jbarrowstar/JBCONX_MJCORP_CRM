import React, { lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AGENT_BASE, MANAGEMENT_BASE, homePathFor, isFieldAgentRole, pathAllowedFor } from '@shared/auth/roles';
import type { UserRole } from '@shared/types';
import { useAppSelector } from '../redux/hooks';

import { LoginPage } from '../features/auth/LoginPage';
import { RequireRole } from '../features/auth/RequireRole';
import { AppShell } from '../components/layout/AppShell';

/**
 * Screens are code-split per page: a Pilot's phone never downloads management screens (and vice versa).
 * The AppShell renders them inside a Suspense boundary.
 */
const lazyPage = <K extends string>(load: () => Promise<Record<K, React.ComponentType<any>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

// Management workspace
const AdminDashboardPage = lazyPage(() => import('../features/dashboard/AdminDashboardPage'), 'AdminDashboardPage');
const LeadManagementPage = lazyPage(() => import('../features/leads/LeadManagementPage'), 'LeadManagementPage');
const LeadPipelinePage = lazyPage(() => import('../features/leads/LeadPipelinePage'), 'LeadPipelinePage');
const CampaignsPage = lazyPage(() => import('../features/campaigns/CampaignsPage'), 'CampaignsPage');
const IntegrationsPage = lazyPage(() => import('../features/integrations/IntegrationsPage'), 'IntegrationsPage');
const StaffManagementPage = lazyPage(() => import('../features/staff/StaffManagementPage'), 'StaffManagementPage');
const TeamManagementPage = lazyPage(() => import('../features/teams/TeamManagementPage'), 'TeamManagementPage');
const FieldTrackingPage = lazyPage(() => import('../features/tracking/FieldTrackingPage'), 'FieldTrackingPage');
const AttendancePage = lazyPage(() => import('../features/attendance/AttendancePage'), 'AttendancePage');
const CustomerVisitsPage = lazyPage(() => import('../features/visits/CustomerVisitsPage'), 'CustomerVisitsPage');
const FollowupsPage = lazyPage(() => import('../features/followups/FollowupsPage'), 'FollowupsPage');
const OnboardingPage = lazyPage(() => import('../features/onboarding/OnboardingPage'), 'OnboardingPage');
const ReportsPage = lazyPage(() => import('../features/reports/ReportsPage'), 'ReportsPage');
const SettingsPage = lazyPage(() => import('../features/settings/SettingsPage'), 'SettingsPage');

// Pilot (field agent) workspace
const AgentDashboardPage = lazyPage(() => import('../features/agent/dashboard/AgentDashboardPage'), 'AgentDashboardPage');
const AgentLeadsPage = lazyPage(() => import('../features/agent/leads/AgentLeadsPage'), 'AgentLeadsPage');
const AgentAttendancePage = lazyPage(() => import('../features/agent/attendance/AgentAttendancePage'), 'AgentAttendancePage');
const AgentVisitsPage = lazyPage(() => import('../features/agent/visits/AgentVisitsPage'), 'AgentVisitsPage');
const AgentProfilePage = lazyPage(() => import('../features/agent/profile/AgentProfilePage'), 'AgentProfilePage');

const MANAGEMENT: UserRole[] = ['super_admin', 'marketing_manager', 'team_leader'];
const PILOT: UserRole[] = ['field_agent'];

/** /login: signed-in users go to the page they asked for (when it belongs to their workspace) or to their home. */
const LoginRoute: React.FC = () => {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === 'authenticated' && user) {
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && pathAllowedFor(user.role, from.split('?')[0]) ? from : homePathFor(user.role);
    return <Navigate to={target} replace />;
  }
  return <LoginPage />;
};

/**
 * Old Pilot-app URLs (/dashboard, /leads, /attendance, /visits, /profile) keep working: Pilots go to the same screen
 * in their workspace, management users to the matching management screen (or their dashboard).
 */
const LegacyRedirect: React.FC<{ screen: 'dashboard' | 'leads' | 'attendance' | 'visits' | 'profile' }> = ({ screen }) => {
  const { user, status } = useAppSelector((s) => s.auth);
  const { search } = useLocation();
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace />;
  if (isFieldAgentRole(user.role)) return <Navigate to={`${AGENT_BASE}/${screen}${search}`} replace />;
  return <Navigate to={screen === 'profile' ? homePathFor(user.role) : `${MANAGEMENT_BASE}/${screen}${search}`} replace />;
};

const Fallback: React.FC = () => {
  const { user, status } = useAppSelector((s) => s.auth);
  return <Navigate to={status === 'authenticated' && user ? homePathFor(user.role) : '/login'} replace />;
};

/**
 * The single route table of the application.
 *   /login     one sign-in for every role
 *   /admin/*   management workspace (Super Admin, Marketing Manager, Team Leader)
 *   /agent/*   Pilot workspace (Field Agent), mobile-first
 * Both workspaces render inside the same responsive, role-aware AppShell.
 */
export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginRoute />} />

    <Route element={<RequireRole roles={[...MANAGEMENT, ...PILOT]} children={<AppShell />} />}>
      {/* Management workspace */}
      <Route path={MANAGEMENT_BASE} element={<RequireRole roles={MANAGEMENT} />}>
        <Route index element={<Navigate to={`${MANAGEMENT_BASE}/dashboard`} replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="leads" element={<LeadManagementPage />} />
        <Route path="pipeline" element={<LeadPipelinePage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="staff" element={<StaffManagementPage />} />
        <Route path="agents" element={<Navigate to={`${MANAGEMENT_BASE}/staff`} replace />} />
        <Route path="teams" element={<TeamManagementPage />} />
        <Route path="tracking" element={<FieldTrackingPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="visits" element={<CustomerVisitsPage />} />
        <Route path="followups" element={<FollowupsPage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="integrations"
          element={
            <RequireRole roles={['super_admin', 'marketing_manager']}>
              <IntegrationsPage />
            </RequireRole>
          }
        />
        <Route
          path="settings"
          element={
            <RequireRole roles={['super_admin', 'marketing_manager']}>
              <SettingsPage />
            </RequireRole>
          }
        />
      </Route>

      {/* Pilot workspace */}
      <Route path={AGENT_BASE} element={<RequireRole roles={PILOT} />}>
        <Route index element={<Navigate to={`${AGENT_BASE}/dashboard`} replace />} />
        <Route path="dashboard" element={<AgentDashboardPage />} />
        <Route path="leads" element={<AgentLeadsPage />} />
        <Route path="attendance" element={<AgentAttendancePage />} />
        <Route path="visits" element={<AgentVisitsPage />} />
        <Route path="profile" element={<AgentProfilePage />} />
      </Route>
    </Route>

    {/* Former Pilot-app URLs */}
    {(['dashboard', 'leads', 'attendance', 'visits', 'profile'] as const).map((screen) => (
      <Route key={screen} path={`/${screen}`} element={<LegacyRedirect screen={screen} />} />
    ))}

    <Route path="*" element={<Fallback />} />
  </Routes>
);
