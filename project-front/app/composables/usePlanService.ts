import type {
  CalendarFeedResponseDto,
  CalendarQueryDto,
  CheckInPlanDto,
  CreatePlanDto,
  PlanDto,
  PlanLogDto,
  PlanNotificationSettingDto,
  PlanQueryDto,
  PlanStatsDto,
  UpdateNotificationSettingDto,
  UpdatePlanDto,
} from '~/model_dto/plan.dto';
import type { ApiResponseDto, PaginatedResponseDto } from '~/model_dto/api.dto';
import type { TaskDto } from '~/model_dto/task.dto';

export function usePlanService() {
  const { apiFetch } = useV2Api();

  const getPlans = async (
    query: PlanQueryDto = {},
  ): Promise<PaginatedResponseDto<PlanDto>> => {
    return await apiFetch<PaginatedResponseDto<PlanDto>>('/plans', {
      method: 'GET',
      params: query,
    });
  };

  const getCalendarFeed = async (
    query: CalendarQueryDto,
  ): Promise<CalendarFeedResponseDto> => {
    const res = await apiFetch<ApiResponseDto<CalendarFeedResponseDto>>(
      '/plans/calendar',
      {
        method: 'GET',
        params: query,
      },
    );
    return res.data;
  };

  const getPlanStats = async (tzOffset?: number): Promise<PlanStatsDto> => {
    const offset = tzOffset ?? -new Date().getTimezoneOffset();
    const res = await apiFetch<ApiResponseDto<PlanStatsDto>>('/plans/stats', {
      method: 'GET',
      params: { tzOffset: offset },
    });
    return res.data;
  };

  const getPlanById = async (id: string): Promise<PlanDto> => {
    const res = await apiFetch<ApiResponseDto<PlanDto>>(`/plans/${id}`, {
      method: 'GET',
    });
    return res.data;
  };

  const createPlan = async (
    dto: CreatePlanDto,
  ): Promise<{ data: PlanDto; conflicts: PlanDto[] }> => {
    return await apiFetch<{ data: PlanDto; conflicts: PlanDto[] }>('/plans', {
      method: 'POST',
      body: dto,
    });
  };

  const updatePlan = async (
    id: string,
    dto: UpdatePlanDto,
  ): Promise<{ data: PlanDto; conflicts: PlanDto[] }> => {
    return await apiFetch<{ data: PlanDto; conflicts: PlanDto[] }>(
      `/plans/${id}`,
      {
        method: 'PATCH',
        body: dto,
      },
    );
  };

  const deletePlan = async (id: string): Promise<{ message: string }> => {
    return await apiFetch<{ message: string }>(`/plans/${id}`, {
      method: 'DELETE',
    });
  };

  const checkInPlan = async (
    id: string,
    dto: CheckInPlanDto,
  ): Promise<PlanLogDto> => {
    const res = await apiFetch<ApiResponseDto<PlanLogDto>>(
      `/plans/${id}/check-in`,
      {
        method: 'POST',
        body: dto,
      },
    );
    return res.data;
  };

  const convertToTask = async (
    id: string,
    projectId?: string,
  ): Promise<TaskDto> => {
    const res = await apiFetch<ApiResponseDto<TaskDto>>(
      `/plans/${id}/convert-to-task`,
      {
        method: 'POST',
        body: projectId ? { projectId } : {},
      },
    );
    return res.data;
  };

  const getNotificationSettings =
    async (): Promise<PlanNotificationSettingDto> => {
      const res = await apiFetch<ApiResponseDto<PlanNotificationSettingDto>>(
        '/plans/notifications/settings',
        { method: 'GET' },
      );
      return res.data;
    };

  const updateNotificationSettings = async (
    dto: UpdateNotificationSettingDto,
  ): Promise<PlanNotificationSettingDto> => {
    const res = await apiFetch<ApiResponseDto<PlanNotificationSettingDto>>(
      '/plans/notifications/settings',
      {
        method: 'PATCH',
        body: dto,
      },
    );
    return res.data;
  };

  const sendTestNotification = async (
    chatId?: string,
  ): Promise<{ sent: boolean; message: string }> => {
    const res = await apiFetch<
      ApiResponseDto<{ sent: boolean; message: string }>
    >('/plans/notifications/test', {
      method: 'POST',
      body: chatId ? { chatId } : {},
    });
    return res.data;
  };

  return {
    getPlans,
    getCalendarFeed,
    getPlanStats,
    getPlanById,
    createPlan,
    updatePlan,
    deletePlan,
    checkInPlan,
    convertToTask,
    getNotificationSettings,
    updateNotificationSettings,
    sendTestNotification,
  };
}

export default usePlanService;
