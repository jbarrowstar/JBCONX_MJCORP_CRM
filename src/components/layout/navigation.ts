import type React from 'react';
import {
  LayoutDashboard, Users, KanbanSquare, Megaphone, UserCheck, Network, MapPin, Clock, CalendarCheck, CheckSquare, FileCheck2,
  BarChart3, Settings, Share2, User,
} from 'lucide-react';
import type { UserRole } from '@shared/types';
import { AGENT_BASE, MANAGEMENT_BASE } from '@shared/auth/roles';

export interface NavItem {
  name: string;
  /** label used where space is tight (phone bottom navigation) */
  shortName?: string;
  path: string;
  icon: React.ElementType;
  roles: UserRole[];
  /** true once the screen reads real backend data */
  live: boolean;
  /** planned phase for screens that are still previews */
  phase?: string;
  /** sidebar section the item is listed under */
  group: NavGroup;
  /** shown in the phone bottom navigation bar */
  bottomNav?: boolean;
}

export type NavGroup = 'Overview' | 'Sales' | 'Field force' | 'Administration' | 'My work';
export const NAV_GROUPS: NavGroup[] = ['My work', 'Overview', 'Sales', 'Field force', 'Administration'];

const MGMT: UserRole[] = ['super_admin', 'marketing_manager', 'team_leader'];
const PILOT: UserRole[] = ['field_agent'];
const A = MANAGEMENT_BASE;
const P = AGENT_BASE;

/**
 * The one navigation model of the application. Every screen is listed once with the roles that may open it;
 * the sidebar, the phone bottom bar and the header breadcrumb all read from here, filtered by the signed-in role.
 * Route guards in routes/index.tsx enforce the same roles (and the backend re-checks every request).
 */
export const NAV_ITEMS: NavItem[] = [
  // ── Management workspace (Super Admin, Marketing Manager, Team Leader)
  { name: 'Dashboard', shortName: 'Home', path: `${A}/dashboard`, icon: LayoutDashboard, roles: MGMT, live: true, group: 'Overview', bottomNav: true },
  { name: 'Lead Management', shortName: 'Leads', path: `${A}/leads`, icon: Users, roles: MGMT, live: true, group: 'Sales', bottomNav: true },
  { name: 'Lead Pipeline', path: `${A}/pipeline`, icon: KanbanSquare, roles: MGMT, live: true, group: 'Sales' },
  { name: 'Campaigns', path: `${A}/campaigns`, icon: Megaphone, roles: MGMT, live: true, group: 'Sales' },
  { name: 'Staff Management', path: `${A}/staff`, icon: UserCheck, roles: MGMT, live: true, group: 'Field force' },
  { name: 'Team Management', path: `${A}/teams`, icon: Network, roles: MGMT, live: true, group: 'Field force' },
  { name: 'Pilot Tracking', path: `${A}/tracking`, icon: MapPin, roles: MGMT, live: true, group: 'Field force' },
  { name: 'Visits & Attendance', path: `${A}/attendance`, icon: Clock, roles: MGMT, live: true, group: 'Field force' },
  { name: 'Follow-ups & Tasks', shortName: 'Follow-ups', path: `${A}/followups`, icon: CheckSquare, roles: MGMT, live: true, group: 'Sales', bottomNav: true },
  { name: 'Customer Visits', shortName: 'Visits', path: `${A}/visits`, icon: CalendarCheck, roles: MGMT, live: true, group: 'Sales', bottomNav: true },
  { name: 'Registration & Onboarding', path: `${A}/onboarding`, icon: FileCheck2, roles: MGMT, live: false, phase: 'Phase 8', group: 'Administration' },
  { name: 'Reports & Analytics', path: `${A}/reports`, icon: BarChart3, roles: MGMT, live: true, group: 'Overview' },
  { name: 'Social Integrations', path: `${A}/integrations`, icon: Share2, roles: ['super_admin', 'marketing_manager'], live: true, group: 'Administration' },
  { name: 'Settings', path: `${A}/settings`, icon: Settings, roles: ['super_admin', 'marketing_manager'], live: false, phase: 'Phase 9', group: 'Administration' },

  // ── Pilot (field agent) workspace — mobile-first
  { name: 'Home', shortName: 'Home', path: `${P}/dashboard`, icon: LayoutDashboard, roles: PILOT, live: true, group: 'My work', bottomNav: true },
  { name: 'My leads', shortName: 'Leads', path: `${P}/leads`, icon: Users, roles: PILOT, live: true, group: 'My work', bottomNav: true },
  { name: 'Attendance', shortName: 'Attendance', path: `${P}/attendance`, icon: Clock, roles: PILOT, live: true, group: 'My work', bottomNav: true },
  { name: 'Customer visits', shortName: 'Visits', path: `${P}/visits`, icon: CalendarCheck, roles: PILOT, live: true, group: 'My work', bottomNav: true },
  { name: 'My profile', shortName: 'Profile', path: `${P}/profile`, icon: User, roles: PILOT, live: true, group: 'My work', bottomNav: true },
];

export const navItemsFor = (role: UserRole | undefined | null): NavItem[] =>
  role ? NAV_ITEMS.filter((i) => i.roles.includes(role)) : [];

export const navItemFor = (pathname: string): NavItem | undefined =>
  NAV_ITEMS.find((i) => pathname === i.path || pathname.startsWith(i.path + '/'));
