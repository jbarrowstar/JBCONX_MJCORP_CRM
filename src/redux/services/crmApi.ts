import { unwrap, unwrapPaged } from '@shared/api/types';
import type { ApiSuccess, Paged } from '@shared/api/types';
import type {
  CampaignDto, CampaignStatusValue, FollowUpDto, FollowUpSummary, FollowUpTypeValue, LeadActivityDto, LeadDto,
  LeadStatusValue, MetaIntegrationDto, PipelineStageValue, PriorityValue, PublicSettings, SocialPlatformValue, WebhookLogDto,
} from '@shared/api/crm';
import { baseApi } from './baseApi';

export interface LeadQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string; // comma separated
  pipelineStage?: PipelineStageValue;
  priority?: PriorityValue;
  teamId?: string;
  assignedAgentId?: string;
  unassigned?: boolean;
  leadSource?: string;
  socialPlatform?: SocialPlatformValue;
  campaignId?: string;
  createdFrom?: string;
  createdTo?: string;
  followUp?: 'overdue' | 'today' | 'upcoming' | 'none';
  sort?: 'createdAt' | 'updatedAt' | 'customerName' | 'nextFollowUpAt' | 'leadCode';
  order?: 'asc' | 'desc';
}

export interface CreateLeadInput {
  customerName: string;
  mobileNumber: string;
  email?: string;
  address?: string;
  city: string;
  state: string;
  leadSource: string;
  interestedService: string;
  priority?: PriorityValue;
  teamId?: string;
  assignedAgentId?: string;
  remarks?: string;
  nextFollowUpAt?: string;
  allowDuplicate?: boolean;
  socialPlatform?: SocialPlatformValue;
  campaignId?: string;
  campaignName?: string;
}

export type UpdateLeadInput = Partial<{
  customerName: string;
  mobileNumber: string;
  email: string | null;
  address: string | null;
  city: string;
  state: string;
  leadSource: string;
  interestedService: string;
  priority: PriorityValue;
  remarks: string | null;
  socialPlatform: SocialPlatformValue | null;
  campaignId: string | null;
  campaignName: string | null;
}>;

export interface PipelineBoardResult {
  total: number;
  stages: Record<PipelineStageValue, { count: number; items: LeadDto[] }>;
}

export interface ExcelImportSummary {
  totalRows: number;
  importedCount: number;
  duplicateCount: number;
  failedCount: number;
  imported: { row: number; leadId: string; leadCode: string; customerName: string }[];
  errors: { row: number; customerName: string; mobileNumber: string; type: 'validation' | 'duplicate' | 'scope'; reason: string }[];
}

export interface CampaignQuery {
  page?: number;
  limit?: number;
  search?: string;
  platform?: SocialPlatformValue;
  status?: CampaignStatusValue;
  isActive?: boolean;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface CreateCampaignInput {
  name: string;
  platform: SocialPlatformValue;
  externalCampaignId?: string;
  status?: CampaignStatusValue;
  budget?: number;
  startDate?: string;
  endDate?: string;
  description?: string;
  defaultTeamId?: string;
  defaultAgentId?: string;
}

export type UpdateCampaignInput = Partial<{
  name: string;
  platform: SocialPlatformValue;
  externalCampaignId: string | null;
  status: CampaignStatusValue;
  budget: number | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  defaultTeamId: string | null;
  defaultAgentId: string | null;
  isActive: boolean;
}>;

export interface CustomerLocationInput {
  latitude: number;
  longitude: number;
  accuracy?: number;
  permanentAddress: string;
  city: string;
  state: string;
  postalCode?: string;
  source: 'gps' | 'manual';
}

export interface WebhookLogQuery {
  page?: number;
  limit?: number;
  status?: 'received' | 'processed' | 'duplicate' | 'ignored' | 'failed';
  platform?: 'facebook' | 'instagram' | 'other';
  eventType?: 'leadgen' | 'sync' | 'verification' | 'test';
}

export interface FollowUpQuery {
  page?: number;
  limit?: number;
  status?: 'pending' | 'overdue' | 'completed' | 'cancelled';
  type?: FollowUpTypeValue;
  leadId?: string;
  assignedAgentId?: string;
  order?: 'asc' | 'desc';
}

export interface BulkAssignResult {
  assigned: string[];
  failed: { id: string; reason: string }[];
}

export const crmApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ---- leads
    listLeads: build.query<Paged<LeadDto>, LeadQuery | void>({
      query: (params) => ({ url: '/leads', params: params ?? undefined }),
      transformResponse: (r: ApiSuccess<LeadDto[]>) => unwrapPaged(r),
      providesTags: ['Lead'],
    }),
    getLead: build.query<LeadDto, string>({
      query: (id) => `/leads/${id}`,
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      providesTags: ['Lead'],
    }),
    createLead: build.mutation<LeadDto, CreateLeadInput>({
      query: (body) => ({ url: '/leads', method: 'POST', body }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Followup', 'Team'],
    }),
    updateLead: build.mutation<LeadDto, { id: string; changes: UpdateLeadInput }>({
      query: ({ id, changes }) => ({ url: `/leads/${id}`, method: 'PATCH', body: changes }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity'],
    }),
    changeLeadStatus: build.mutation<LeadDto, { id: string; status: LeadStatusValue; remarks?: string; lostReason?: string }>({
      query: ({ id, ...body }) => ({ url: `/leads/${id}/status`, method: 'PATCH', body }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity', 'Followup', 'Team'],
    }),
    assignLead: build.mutation<LeadDto, { id: string; assignedAgentId?: string | null; teamId?: string | null; remarks?: string }>({
      query: ({ id, ...body }) => ({ url: `/leads/${id}/assign`, method: 'POST', body }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity', 'Followup', 'Team'],
    }),
    bulkAssignLeads: build.mutation<BulkAssignResult, { leadIds: string[]; assignedAgentId?: string | null; teamId?: string | null }>({
      query: (body) => ({ url: '/leads/bulk-assign', method: 'POST', body }),
      transformResponse: (r: ApiSuccess<BulkAssignResult>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity', 'Followup', 'Team'],
    }),
    listLeadActivities: build.query<Paged<LeadActivityDto>, { id: string; page?: number; limit?: number }>({
      query: ({ id, ...params }) => ({ url: `/leads/${id}/activities`, params }),
      transformResponse: (r: ApiSuccess<LeadActivityDto[]>) => unwrapPaged(r),
      providesTags: ['Activity'],
    }),
    addLeadNote: build.mutation<null, { id: string; message: string }>({
      query: ({ id, message }) => ({ url: `/leads/${id}/activities`, method: 'POST', body: { message } }),
      transformResponse: (r: ApiSuccess<null>) => unwrap(r),
      invalidatesTags: ['Activity'],
    }),

    // ---- follow-ups
    listFollowUps: build.query<Paged<FollowUpDto>, FollowUpQuery | void>({
      query: (params) => ({ url: '/followups', params: params ?? undefined }),
      transformResponse: (r: ApiSuccess<FollowUpDto[]>) => unwrapPaged(r),
      providesTags: ['Followup'],
    }),
    followUpSummary: build.query<FollowUpSummary, void>({
      query: () => '/followups/summary',
      transformResponse: (r: ApiSuccess<FollowUpSummary>) => unwrap(r),
      providesTags: ['Followup'],
    }),
    createFollowUp: build.mutation<FollowUpDto, { leadId: string; type: FollowUpTypeValue; dueAt: string; notes?: string; assignedAgentId?: string }>({
      query: (body) => ({ url: '/followups', method: 'POST', body }),
      transformResponse: (r: ApiSuccess<FollowUpDto>) => unwrap(r),
      invalidatesTags: ['Followup', 'Lead', 'Activity'],
    }),
    updateFollowUp: build.mutation<FollowUpDto, { id: string; changes: { type?: FollowUpTypeValue; dueAt?: string; notes?: string | null } }>({
      query: ({ id, changes }) => ({ url: `/followups/${id}`, method: 'PATCH', body: changes }),
      transformResponse: (r: ApiSuccess<FollowUpDto>) => unwrap(r),
      invalidatesTags: ['Followup', 'Lead'],
    }),
    completeFollowUp: build.mutation<FollowUpDto, { id: string; outcomeNotes?: string }>({
      query: ({ id, ...body }) => ({ url: `/followups/${id}/complete`, method: 'POST', body }),
      transformResponse: (r: ApiSuccess<FollowUpDto>) => unwrap(r),
      invalidatesTags: ['Followup', 'Lead', 'Activity'],
    }),
    cancelFollowUp: build.mutation<FollowUpDto, { id: string; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/followups/${id}/cancel`, method: 'POST', body }),
      transformResponse: (r: ApiSuccess<FollowUpDto>) => unwrap(r),
      invalidatesTags: ['Followup', 'Lead', 'Activity'],
    }),

    // ---- settings (read-only subset every user may read)
    getPublicSettings: build.query<PublicSettings, void>({
      query: () => '/settings',
      transformResponse: (r: ApiSuccess<PublicSettings>) => unwrap(r),
      providesTags: ['Settings'],
    }),

    // ---- pipeline, customer location & Excel import
    getPipelineBoard: build.query<PipelineBoardResult, (LeadQuery & { limit?: number }) | void>({
      query: (params) => ({ url: '/leads/pipeline', params: params ?? undefined }),
      transformResponse: (r: ApiSuccess<PipelineBoardResult>) => unwrap(r),
      providesTags: ['Lead', 'Campaign'],
    }),
    movePipelineStage: build.mutation<LeadDto, {
      id: string;
      stage: PipelineStageValue;
      remarks?: string;
      lostReason?: string;
      nextFollowUpAt?: string;
      assignedAgentId?: string | null;
      teamId?: string | null;
    }>({
      query: ({ id, ...body }) => ({ url: `/leads/${id}/pipeline-stage`, method: 'PATCH', body }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity', 'Followup', 'Team', 'Campaign'],
    }),
    saveCustomerLocation: build.mutation<LeadDto, { id: string } & CustomerLocationInput>({
      query: ({ id, ...body }) => ({ url: `/leads/${id}/location`, method: 'PUT', body }),
      transformResponse: (r: ApiSuccess<LeadDto>) => unwrap(r),
      invalidatesTags: ['Lead', 'Activity'],
    }),
    importLeadsExcel: build.mutation<ExcelImportSummary, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file, file.name);
        return { url: '/leads/import/excel', method: 'POST', body };
      },
      transformResponse: (r: ApiSuccess<ExcelImportSummary>) => unwrap(r),
      invalidatesTags: ['Lead', 'Team', 'Campaign'],
    }),

    // ---- campaigns
    listCampaigns: build.query<Paged<CampaignDto>, CampaignQuery | void>({
      query: (params) => ({ url: '/campaigns', params: params ?? undefined }),
      transformResponse: (r: ApiSuccess<CampaignDto[]>) => unwrapPaged(r),
      providesTags: ['Campaign'],
    }),
    createCampaign: build.mutation<CampaignDto, CreateCampaignInput>({
      query: (body) => ({ url: '/campaigns', method: 'POST', body }),
      transformResponse: (r: ApiSuccess<CampaignDto>) => unwrap(r),
      invalidatesTags: ['Campaign'],
    }),
    updateCampaign: build.mutation<CampaignDto, { id: string; changes: UpdateCampaignInput }>({
      query: ({ id, changes }) => ({ url: `/campaigns/${id}`, method: 'PATCH', body: changes }),
      transformResponse: (r: ApiSuccess<CampaignDto>) => unwrap(r),
      invalidatesTags: ['Campaign', 'Lead'],
    }),
    deleteCampaign: build.mutation<null, string>({
      query: (id) => ({ url: `/campaigns/${id}`, method: 'DELETE' }),
      transformResponse: (r: ApiSuccess<null>) => unwrap(r),
      invalidatesTags: ['Campaign', 'Lead'],
    }),

    // ---- Meta & Social integrations
    getMetaIntegration: build.query<MetaIntegrationDto, void>({
      query: () => '/integrations/meta',
      transformResponse: (r: ApiSuccess<MetaIntegrationDto>) => unwrap(r),
      providesTags: ['Integration'],
    }),
    updateMetaIntegration: build.mutation<MetaIntegrationDto, Record<string, unknown>>({
      query: (body) => ({ url: '/integrations/meta', method: 'PUT', body }),
      transformResponse: (r: ApiSuccess<MetaIntegrationDto>) => unwrap(r),
      invalidatesTags: ['Integration'],
    }),
    testMetaConnection: build.mutation<MetaIntegrationDto, void>({
      query: () => ({ url: '/integrations/meta/test', method: 'POST' }),
      transformResponse: (r: ApiSuccess<MetaIntegrationDto>) => unwrap(r),
      invalidatesTags: ['Integration'],
    }),
    syncMetaForms: build.mutation<
      { formIds: string[]; fetched: number; created: number; duplicates: number; failed: number; config: MetaIntegrationDto },
      { formIds?: string[] } | void
    >({
      query: (body) => ({ url: '/integrations/meta/sync', method: 'POST', body: body ?? {} }),
      transformResponse: (r: ApiSuccess<{ formIds: string[]; fetched: number; created: number; duplicates: number; failed: number; config: MetaIntegrationDto }>) => unwrap(r),
      invalidatesTags: ['Integration', 'Lead', 'Campaign'],
    }),
    listWebhookLogs: build.query<Paged<WebhookLogDto>, WebhookLogQuery | void>({
      query: (params) => ({ url: '/integrations/meta/logs', params: params ?? undefined }),
      transformResponse: (r: ApiSuccess<WebhookLogDto[]>) => unwrapPaged(r),
      providesTags: ['Integration'],
    }),
  }),
});

export const {
  useListLeadsQuery, useGetLeadQuery, useCreateLeadMutation, useUpdateLeadMutation, useChangeLeadStatusMutation,
  useAssignLeadMutation, useBulkAssignLeadsMutation, useListLeadActivitiesQuery, useAddLeadNoteMutation,
  useListFollowUpsQuery, useFollowUpSummaryQuery, useCreateFollowUpMutation, useUpdateFollowUpMutation,
  useCompleteFollowUpMutation, useCancelFollowUpMutation, useGetPublicSettingsQuery,
  useGetPipelineBoardQuery, useMovePipelineStageMutation, useSaveCustomerLocationMutation, useImportLeadsExcelMutation,
  useListCampaignsQuery, useCreateCampaignMutation, useUpdateCampaignMutation, useDeleteCampaignMutation,
  useGetMetaIntegrationQuery, useUpdateMetaIntegrationMutation, useTestMetaConnectionMutation,
  useSyncMetaFormsMutation, useListWebhookLogsQuery,
} = crmApi;
