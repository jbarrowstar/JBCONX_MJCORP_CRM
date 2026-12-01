import type { UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  marketing_manager: 'Marketing Manager',
  team_leader: 'Team Leader',
  field_agent: 'Pilot',
};

/** Every role the unified CRM frontend accepts. */
export const ALL_ROLES: readonly UserRole[] = ['super_admin', 'marketing_manager', 'team_leader', 'field_agent'];

/** Management roles: they work in the management workspace (/admin/*). */
export const MANAGEMENT_ROLES: readonly UserRole[] = ['super_admin', 'marketing_manager', 'team_leader'];

/** @deprecated kept for existing imports; same as MANAGEMENT_ROLES. */
export const ADMIN_WEB_ROLES = MANAGEMENT_ROLES;

export const isKnownRole = (role: UserRole | string | undefined | null): role is UserRole =>
  !!role && (ALL_ROLES as readonly string[]).includes(role);

export const isManagementRole = (role: UserRole | undefined | null): boolean =>
  !!role && MANAGEMENT_ROLES.includes(role);

/** @deprecated kept for existing imports; same as isManagementRole. */
export const isAdminWebRole = isManagementRole;

export const isFieldAgentRole = (role: UserRole | undefined | null): boolean => role === 'field_agent';

/** Route prefix of each workspace inside the single application. */
export const MANAGEMENT_BASE = '/admin';
export const AGENT_BASE = '/agent';

/** Where a signed-in user lands: management roles on the admin dashboard, Pilots on their field dashboard. */
export const homePathFor = (role: UserRole | undefined | null): string =>
  isFieldAgentRole(role) ? `${AGENT_BASE}/dashboard` : `${MANAGEMENT_BASE}/dashboard`;

/** True when `path` belongs to the workspace of `role` (used to honour "return to" links after sign-in). */
export const pathAllowedFor = (role: UserRole, path: string): boolean => {
  const base = isFieldAgentRole(role) ? AGENT_BASE : MANAGEMENT_BASE;
  return path === base || path.startsWith(`${base}/`);
};

/**
 * UI mirrors of the backend hierarchy rules (the backend remains the authority and re-checks everything).
 */
export const creatableRoles = (actor: UserRole): UserRole[] =>
  actor === 'super_admin'
    ? ['marketing_manager', 'team_leader', 'field_agent']
    : actor === 'marketing_manager'
      ? ['team_leader', 'field_agent']
      : [];

export const canManageRole = (actor: UserRole, target: UserRole): boolean => {
  if (actor === 'super_admin') return true;
  if (actor === 'marketing_manager') return target === 'team_leader' || target === 'field_agent';
  return false;
};

export const canWriteTeams = (actor: UserRole): boolean => actor === 'super_admin' || actor === 'marketing_manager';
