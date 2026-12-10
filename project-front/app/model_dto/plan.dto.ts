import type { ProjectDto } from './project.dto';
import type { TaskPriority, TaskStatus } from './task.dto';

export enum PlanType {
  FIXED = 'FIXED',
  UPCOMING = 'UPCOMING',
}

export enum PlanCategory {
  STUDY = 'STUDY',
  RESEARCH = 'RESEARCH',
  PROJECT = 'PROJECT',
  MEETING = 'MEETING',
  PERSONAL = 'PERSONAL',
}

export enum PlanStatus {
  UPCOMING = 'UPCOMING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PlanRecurrence {
  NONE = 'NONE',
  DAILY = 'DAILY',
  WEEKDAYS = 'WEEKDAYS',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

export enum PlanLogStatus {
  COMPLETED = 'COMPLETED',
  SKIPPED = 'SKIPPED',
}

export interface PlanLogDto {
  id: string;
  planId: string;
  occurrenceDate: string;
  status: PlanLogStatus;
  actualMinutes?: number | null;
  notes?: string | null;
  completedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanDto {
  id: string;
  projectId?: string | null;
  project?: ProjectDto | null;
  title: string;
  description?: string | null;
  planType: PlanType;
  category: PlanCategory;
  priority: TaskPriority;
  color?: string | null;
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  isAllDay: boolean;
  recurrenceRule: PlanRecurrence;
  recurrenceDays?: string[] | null;
  recurrenceEndDate?: string | null;
  status: PlanStatus;
  reminderMinutes: number;
  telegramAlertEnabled: boolean;
  logs?: PlanLogDto[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanOccurrenceDto {
  occurrenceKey: string;
  occurrenceDate: string;
  planId: string;
  projectId?: string | null;
  projectName?: string | null;
  title: string;
  description?: string | null;
  planType: PlanType;
  category: PlanCategory;
  priority: string;
  color: string;
  startTime?: string | null;
  endTime?: string | null;
  isAllDay: boolean;
  recurrenceRule: PlanRecurrence;
  recurrenceDays?: string[] | null;
  status: PlanStatus;
  reminderMinutes: number;
  telegramAlertEnabled: boolean;
  log?: PlanLogDto | null;
}

export interface CalendarTaskItemDto {
  id: string;
  projectId: string;
  projectName?: string | null;
  title: string;
  status: TaskStatus;
  priority: string;
  dueDate: string;
  occurrenceDate: string;
}

export interface CalendarFeedResponseDto {
  occurrences: PlanOccurrenceDto[];
  tasks: CalendarTaskItemDto[];
}

export interface PlanStatsDto {
  totalPlans: number;
  fixedPlansCount: number;
  upcomingPlansCount: number;
  completedPlansCount: number;
  todayScheduledCount: number;
  todayCompletedCount: number;
  weeklyCheckInsCount: number;
  weeklyStudyResearchMinutes: number;
  totalStudyResearchMinutes: number;
  currentStreakDays: number;
}

export interface PlanNotificationSettingDto {
  id: string;
  chatId?: string | null;
  telegramUsername?: string | null;
  isEnabled: boolean;
  defaultReminderMinutes: number;
  timezoneOffsetMinutes: number;
  botConfigured?: boolean;
  botUsername?: string | null;
  updatedAt: string;
}

export interface CreatePlanDto {
  projectId?: string | null;
  title: string;
  description?: string | null;
  planType?: PlanType;
  category?: PlanCategory;
  priority?: TaskPriority;
  color?: string | null;
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  isAllDay?: boolean;
  recurrenceRule?: PlanRecurrence;
  recurrenceDays?: string[] | null;
  recurrenceEndDate?: string | null;
  status?: PlanStatus;
  reminderMinutes?: number;
  telegramAlertEnabled?: boolean;
}

export type UpdatePlanDto = Partial<CreatePlanDto>;

export interface PlanQueryDto {
  search?: string;
  planType?: PlanType;
  category?: PlanCategory;
  status?: PlanStatus;
  projectId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface CalendarQueryDto {
  fromDate: string;
  toDate: string;
  includeTasks?: boolean;
  planType?: PlanType;
  category?: PlanCategory;
  projectId?: string;
}

export interface CheckInPlanDto {
  occurrenceDate: string;
  status?: PlanLogStatus;
  actualMinutes?: number;
  notes?: string;
}

export interface UpdateNotificationSettingDto {
  chatId?: string | null;
  isEnabled?: boolean;
  defaultReminderMinutes?: number;
  timezoneOffsetMinutes?: number;
}
