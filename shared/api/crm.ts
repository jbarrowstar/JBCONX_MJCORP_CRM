/** Lead / follow-up / pipeline / campaign / Meta integration types and display config shared by the management and Pilot workspaces. */

export const LEAD_STATUSES = ['new', 'assigned', 'contacted', 'interested', 'meeting_scheduled', 'converted', 'lost'] as const;
export type LeadStatusValue = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatusValue, string> = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  interested: 'Interested',
  meeting_scheduled: 'Meeting scheduled',
  converted: 'Converted',
  lost: 'Lost',
};

export const LEAD_STATUS_STYLES: Record<LeadStatusValue, string> = {
  new: 'bg-slate-50 text-slate-700 border-slate-200 [--dot:theme(colors.slate.400)]',
  assigned: 'bg-brand-50 text-brand-700 border-brand-200 [--dot:theme(colors.brand.500)]',
  contacted: 'bg-sky-50 text-sky-700 border-sky-200 [--dot:theme(colors.sky.500)]',
  interested: 'bg-violet-50 text-violet-700 border-violet-200 [--dot:theme(colors.violet.500)]',
  meeting_scheduled: 'bg-amber-50 text-amber-800 border-amber-200 [--dot:theme(colors.amber.500)]',
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200 [--dot:theme(colors.emerald.500)]',
  lost: 'bg-rose-50 text-rose-700 border-rose-200 [--dot:theme(colors.rose.500)]',
};

export const PIPELINE_STAGES = [
  'new_lead',
  'unassigned',
  'assigned',
  'contacted',
  'interested',
  'follow_up',
  'meeting_scheduled',
  'site_visit',
  'documentation',
  'converted',
  'lost',
] as const;
export type PipelineStageValue = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STAGE_LABELS: Record<PipelineStageValue, string> = {
  new_lead: 'New Lead',
  unassigned: 'Unassigned',
  assigned: 'Assigned',
  contacted: 'Contacted',
  interested: 'Interested',
  follow_up: 'Follow-up',
  meeting_scheduled: 'Meeting Scheduled',
  site_visit: 'Site Visit',
  documentation: 'Documentation',
  converted: 'Converted',
  lost: 'Lost',
};

export const PIPELINE_STAGE_STYLES: Record<PipelineStageValue, string> = {
  new_lead: 'bg-slate-50 text-slate-700 border-slate-200',
  unassigned: 'bg-orange-50 text-orange-700 border-orange-200',
  assigned: 'bg-brand-50 text-brand-700 border-brand-200',
  contacted: 'bg-sky-50 text-sky-700 border-sky-200',
  interested: 'bg-violet-50 text-violet-700 border-violet-200',
  follow_up: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  meeting_scheduled: 'bg-amber-50 text-amber-800 border-amber-200',
  site_visit: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  documentation: 'bg-teal-50 text-teal-800 border-teal-200',
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const SOCIAL_PLATFORMS = [
  'facebook',
  'instagram',
  'google_ads',
  'website',
  'whatsapp',
  'referral',
  'direct_enquiry',
  'other',
] as const;
export type SocialPlatformValue = (typeof SOCIAL_PLATFORMS)[number];

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatformValue, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  google_ads: 'Google Ads',
  website: 'Website',
  whatsapp: 'WhatsApp',
  referral: 'Referral',
  direct_enquiry: 'Direct Enquiry',
  other: 'Other',
};

export const CLOSED_STATUSES: readonly LeadStatusValue[] = ['converted', 'lost'];

/** Statuses a Pilot (field_agent) may set (the backend enforces this too). */
export const AGENT_SETTABLE_STATUSES: readonly LeadStatusValue[] = ['contacted', 'interested', 'meeting_scheduled', 'converted', 'lost'];
/** Statuses managers/leaders may set manually (`new`/`assigned` come from assignment). */
export const STAFF_SETTABLE_STATUSES: readonly LeadStatusValue[] = ['contacted', 'interested', 'meeting_scheduled', 'converted', 'lost'];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type PriorityValue = (typeof PRIORITIES)[number];
export const PRIORITY_LABELS: Record<PriorityValue, string> = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };
export const PRIORITY_STYLES: Record<PriorityValue, string> = {
  low: 'text-slate-500',
  medium: 'text-sky-700',
  high: 'text-orange-700',
  urgent: 'text-red-700',
};

export const FOLLOWUP_TYPES = ['call', 'meeting', 'customer_visit', 'demo', 'documentation', 'other'] as const;
export type FollowUpTypeValue = (typeof FOLLOWUP_TYPES)[number];
export const FOLLOWUP_TYPE_LABELS: Record<FollowUpTypeValue, string> = {
  call: 'Call',
  meeting: 'Meeting',
  customer_visit: 'Customer visit',
  demo: 'Demo',
  documentation: 'Documentation',
  other: 'Other',
};

export type FollowUpDisplayStatus = 'pending' | 'overdue' | 'completed' | 'cancelled';

export const INTERESTED_SERVICES = [
  'Home & Building Construction',
  'Home Renovation & Remodeling',
  'Interior & Exterior Design',
  'Verified Professional Hiring',
  'AI Site & Project Management',
] as const;
export type InterestedServiceValue = (typeof INTERESTED_SERVICES)[number];

export interface Ref {
  id: string;
  name: string;
  employeeCode?: string;
  role?: string;
  campaignCode?: string;
  platform?: SocialPlatformValue;
}

export interface CustomerLocationDto {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  permanentAddress: string;
  city: string;
  state: string;
  postalCode: string | null;
  capturedAt: string;
  capturedBy: string | null;
  source: 'gps' | 'manual';
}

export interface LeadDto {
  id: string;
  leadCode: string;
  customerName: string;
  mobileNumber: string;
  email: string | null;
  address: string | null;
  city: string;
  state: string;
  leadSource: string;
  interestedService: string;
  status: LeadStatusValue;
  pipelineStage: PipelineStageValue;
  priority: PriorityValue;
  teamId: string | null;
  team: Ref | null;
  assignedAgentId: string | null;
  assignedAgent: Ref | null;
  createdBy: Ref | null;
  socialPlatform: SocialPlatformValue | null;
  campaignId: string | null;
  campaign: Ref | null;
  externalCampaignId: string | null;
  campaignName: string | null;
  adId: string | null;
  adName: string | null;
  formId: string | null;
  externalLeadId: string | null;
  externalCreatedAt: string | null;
  customerLocation: CustomerLocationDto | null;
  remarks: string | null;
  lostReason: string | null;
  nextFollowUpAt: string | null;
  isFollowUpOverdue: boolean;
  lastContactedAt: string | null;
  convertedAt: string | null;
  onboarding: { registrationStatus: string; documentStatus: string; onboardingStatus: string };
  createdAt: string;
  updatedAt: string;
}

export type CampaignStatusValue = 'draft' | 'active' | 'paused' | 'completed';

export interface CampaignDto {
  id: string;
  campaignCode: string;
  name: string;
  platform: SocialPlatformValue;
  externalCampaignId: string | null;
  status: CampaignStatusValue;
  budget: number | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  defaultTeamId: string | null;
  defaultTeam: Ref | null;
  defaultAgentId: string | null;
  defaultAgent: Ref | null;
  isActive: boolean;
  metrics: {
    totalLeads: number;
    contactedLeads: number;
    interestedLeads: number;
    convertedLeads: number;
    lostLeads: number;
    conversionRate: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface MetaIntegrationDto {
  id: string;
  provider: 'meta';
  enabled: boolean;
  appId: string;
  hasAppSecret: boolean;
  hasVerifyToken: boolean;
  hasPageAccessToken: boolean;
  pageId: string;
  pageName: string;
  instagramAccountId: string;
  graphApiVersion: string;
  formIds: string[];
  defaultTeamId: string | null;
  defaultLeadSource: string;
  autoAssign: boolean;
  connectionStatus: 'disconnected' | 'connected' | 'error';
  lastSyncedAt: string | null;
  lastWebhookAt: string | null;
  lastError: string | null;
  webhookPath: string;
  updatedAt: string;
}

export interface WebhookLogDto {
  id: string;
  provider: 'meta';
  eventType: 'leadgen' | 'sync' | 'verification' | 'test';
  platform: 'facebook' | 'instagram' | 'other';
  externalLeadId: string | null;
  formId: string | null;
  pageId: string | null;
  adId: string | null;
  campaignId: string | null;
  status: 'received' | 'processed' | 'duplicate' | 'ignored' | 'failed';
  lead: { id: string; leadCode: string; customerName: string } | null;
  payloadSummary: Record<string, unknown> | null;
  errorMessage: string | null;
  attempts: number;
  processedAt: string | null;
  createdAt: string;
}

export interface FollowUpDto {
  id: string;
  leadId: string;
  lead: { id: string; leadCode: string; customerName: string; mobileNumber: string; status: LeadStatusValue } | null;
  type: FollowUpTypeValue;
  dueAt: string;
  status: 'pending' | 'completed' | 'cancelled';
  displayStatus: FollowUpDisplayStatus;
  isOverdue: boolean;
  notes: string | null;
  outcomeNotes: string | null;
  cancelledReason: string | null;
  completedAt: string | null;
  completedBy: Ref | null;
  assignedAgentId: string | null;
  assignedAgent: Ref | null;
  teamId: string | null;
  createdBy: Ref | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivityDto {
  id: string;
  type: string;
  message: string | null;
  metadata: Record<string, unknown> | null;
  actor: Ref | null;
  createdAt: string;
}

export interface FollowUpSummary {
  pending: number;
  overdue: number;
  dueToday: number;
  completed: number;
}

export interface PublicSettings {
  organization: { name: string };
  attendance: { timezone: string };
  tracking?: { enabled: boolean; defaultIntervalSeconds: number };
  operational: { agentsCanCreateLeads: boolean; requireCheckInForVisits: boolean; leadSources: string[] };
}

export const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** <input type="datetime-local"> uses local time without a zone; the API needs a UTC ISO string. */
export const localInputToIso = (value: string): string => new Date(value).toISOString();

export const isoToLocalInput = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Default value for a "schedule" input: tomorrow, 10:00 local. */
export const tomorrowTenAmLocal = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return isoToLocalInput(d.toISOString());
};

export const ACTIVITY_LABELS: Record<string, string> = {
  created: 'Lead created',
  updated: 'Details updated',
  status_change: 'Status changed',
  assignment: 'Assignment',
  note: 'Note',
  visit: 'Customer visit',
  followup_created: 'Follow-up scheduled',
  followup_completed: 'Follow-up completed',
  followup_cancelled: 'Follow-up cancelled',
  onboarding_change: 'Onboarding update',
  document: 'Document',
  customer_location: 'Customer location saved',
};
