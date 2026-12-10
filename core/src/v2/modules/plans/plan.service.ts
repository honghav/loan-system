import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Not, Repository } from 'typeorm';
import { Plan } from './entities/plan.entity';
import { PlanLog } from './entities/plan-log.entity';
import { Task } from '../tasks/entities/task.entity';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PlanQueryDto } from './dto/plan-query.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CheckInPlanDto } from './dto/check-in-plan.dto';
import { ProjectService } from '../projects/project.service';
import { ActivityService } from '../activities/activity.service';
import { TaskService } from '../tasks/task.service';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { PlanType } from '../../common/enums/plan-type.enum';
import { PlanStatus } from '../../common/enums/plan-status.enum';
import { PlanRecurrence } from '../../common/enums/plan-recurrence.enum';
import { PlanLogStatus } from '../../common/enums/plan-log-status.enum';
import { PlanCategory } from '../../common/enums/plan-category.enum';
import { ActivityAction } from '../../common/enums/activity-action.enum';
import { TaskStatus } from '../../common/enums/task-status.enum';
import {
  CATEGORY_DEFAULT_COLORS,
  addDaysDateStr,
  doesPlanOccurOnDate,
  enumerateDateRange,
  getLocalNowParts,
  timeToMinutes,
  timesOverlap,
} from './plan-schedule.util';

export interface PlanCalendarOccurrence {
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
  log?: PlanLog | null;
}

export interface CalendarTaskItem {
  id: string;
  projectId: string;
  projectName?: string | null;
  title: string;
  status: TaskStatus;
  priority: string;
  dueDate: string;
  occurrenceDate: string;
}

export interface PlanStatsResponse {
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

@Injectable()
export class PlanService {
  constructor(
    @InjectRepository(Plan, 'v2Connection')
    private readonly planRepo: Repository<Plan>,
    @InjectRepository(PlanLog, 'v2Connection')
    private readonly planLogRepo: Repository<PlanLog>,
    @InjectRepository(Task, 'v2Connection')
    private readonly taskRepo: Repository<Task>,
    private readonly projectService: ProjectService,
    private readonly activityService: ActivityService,
    private readonly taskService: TaskService,
  ) {}

  async create(dto: CreatePlanDto): Promise<{ plan: Plan; conflicts: Plan[] }> {
    if (dto.projectId) {
      await this.projectService.findEntityOnly(dto.projectId);
    }

    const planType = dto.planType ?? PlanType.UPCOMING;
    let recurrenceRule = dto.recurrenceRule ?? PlanRecurrence.NONE;
    if (planType === PlanType.FIXED && recurrenceRule === PlanRecurrence.NONE) {
      recurrenceRule = PlanRecurrence.WEEKLY;
    }

    const category = dto.category ?? PlanCategory.STUDY;
    const plan = this.planRepo.create({
      ...dto,
      planType,
      category,
      recurrenceRule,
      color: dto.color || CATEGORY_DEFAULT_COLORS[category] || '#8083ff',
      endDate: dto.endDate || dto.startDate,
      reminderMinutes: dto.reminderMinutes ?? 15,
      telegramAlertEnabled: dto.telegramAlertEnabled ?? true,
    });

    const conflicts = await this.findConflictingPlans(plan);
    const saved = await this.planRepo.save(plan);

    if (saved.projectId) {
      await this.activityService.logActivity({
        projectId: saved.projectId,
        action: ActivityAction.PLAN_CREATED,
        description: `Plan "${saved.title}" (${saved.planType} / ${saved.category}) scheduled starting ${saved.startDate}`,
      });
    }

    const full = await this.findOne(saved.id);
    return { plan: full, conflicts };
  }

  async findAll(query: PlanQueryDto): Promise<PaginatedResponseDto<Plan>> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.planRepo
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.project', 'project')
      .leftJoinAndSelect('plan.logs', 'logs');

    if (query.search) {
      qb.andWhere(
        '(LOWER(plan.title) LIKE LOWER(:search) OR LOWER(plan.description) LIKE LOWER(:search))',
        { search: `%${query.search}%` },
      );
    }

    if (query.planType) {
      qb.andWhere('plan.planType = :planType', { planType: query.planType });
    }

    if (query.category) {
      qb.andWhere('plan.category = :category', { category: query.category });
    }

    if (query.status) {
      qb.andWhere('plan.status = :status', { status: query.status });
    }

    if (query.projectId) {
      qb.andWhere('plan.projectId = :projectId', { projectId: query.projectId });
    }

    if (query.fromDate) {
      qb.andWhere(
        '(plan.planType = :fixedType OR plan.endDate >= :fromDate OR plan.startDate >= :fromDate)',
        { fixedType: PlanType.FIXED, fromDate: query.fromDate },
      );
    }

    if (query.toDate) {
      qb.andWhere('plan.startDate <= :toDate', { toDate: query.toDate });
    }

    qb.orderBy('plan.startDate', 'ASC')
      .addOrderBy('plan.startTime', 'ASC')
      .skip(skip)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return new PaginatedResponseDto(data, total, page, limit);
  }

  async getCalendarFeed(query: CalendarQueryDto): Promise<{
    occurrences: PlanCalendarOccurrence[];
    tasks: CalendarTaskItem[];
  }> {
    const dates = enumerateDateRange(query.fromDate, query.toDate, 93);
    if (dates.length === 0) {
      return { occurrences: [], tasks: [] };
    }

    const qb = this.planRepo
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.project', 'project')
      .where('plan.startDate <= :toDate', { toDate: query.toDate })
      .andWhere('plan.status != :cancelled', { cancelled: PlanStatus.CANCELLED });

    if (query.planType) {
      qb.andWhere('plan.planType = :planType', { planType: query.planType });
    }
    if (query.category) {
      qb.andWhere('plan.category = :category', { category: query.category });
    }
    if (query.projectId) {
      qb.andWhere('plan.projectId = :projectId', { projectId: query.projectId });
    }

    const plans = await qb.getMany();
    const planIds = plans.map((p) => p.id);

    const logsMap = new Map<string, PlanLog>();
    if (planIds.length > 0) {
      const logs = await this.planLogRepo.find({
        where: {
          planId: In(planIds),
          occurrenceDate: Between(query.fromDate, query.toDate),
        },
      });
      for (const log of logs) {
        logsMap.set(`${log.planId}_${log.occurrenceDate}`, log);
      }
    }

    const occurrences: PlanCalendarOccurrence[] = [];
    for (const dateStr of dates) {
      for (const plan of plans) {
        if (!doesPlanOccurOnDate(plan, dateStr)) continue;
        const log = logsMap.get(`${plan.id}_${dateStr}`) || null;
        occurrences.push({
          occurrenceKey: `${plan.id}_${dateStr}`,
          occurrenceDate: dateStr,
          planId: plan.id,
          projectId: plan.projectId ?? null,
          projectName: plan.project?.name ?? null,
          title: plan.title,
          description: plan.description ?? null,
          planType: plan.planType,
          category: plan.category,
          priority: plan.priority,
          color: plan.color || CATEGORY_DEFAULT_COLORS[plan.category] || '#8083ff',
          startTime: plan.startTime ?? null,
          endTime: plan.endTime ?? null,
          isAllDay: plan.isAllDay,
          recurrenceRule: plan.recurrenceRule,
          recurrenceDays: plan.recurrenceDays ?? null,
          status: plan.status,
          reminderMinutes: plan.reminderMinutes,
          telegramAlertEnabled: plan.telegramAlertEnabled,
          log,
        });
      }
    }

    occurrences.sort((a, b) => {
      if (a.occurrenceDate !== b.occurrenceDate) {
        return a.occurrenceDate.localeCompare(b.occurrenceDate);
      }
      if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
      return (a.startTime || '00:00').localeCompare(b.startTime || '00:00');
    });

    let tasks: CalendarTaskItem[] = [];
    if (query.includeTasks !== false) {
      const fromDt = new Date(`${query.fromDate}T00:00:00.000Z`);
      const toDt = new Date(`${query.toDate}T23:59:59.999Z`);
      const taskQb = this.taskRepo
        .createQueryBuilder('task')
        .leftJoinAndSelect('task.project', 'project')
        .where('task.dueDate IS NOT NULL')
        .andWhere('task.dueDate BETWEEN :fromDt AND :toDt', { fromDt, toDt });

      if (query.projectId) {
        taskQb.andWhere('task.projectId = :projectId', { projectId: query.projectId });
      }

      const rawTasks = await taskQb.orderBy('task.dueDate', 'ASC').getMany();
      tasks = rawTasks.map((t) => ({
        id: t.id,
        projectId: t.projectId,
        projectName: t.project?.name ?? null,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate!.toISOString(),
        occurrenceDate: t.dueDate!.toISOString().slice(0, 10),
      }));
    }

    return { occurrences, tasks };
  }

  async findOne(id: string): Promise<Plan> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: { project: true, logs: true },
      order: { logs: { occurrenceDate: 'DESC' } },
    });

    if (!plan) {
      throw new NotFoundException(`Plan with ID "${id}" not found`);
    }
    return plan;
  }

  async update(
    id: string,
    dto: UpdatePlanDto,
  ): Promise<{ plan: Plan; conflicts: Plan[] }> {
    const plan = await this.findOne(id);
    const oldStatus = plan.status;

    if (dto.projectId) {
      await this.projectService.findEntityOnly(dto.projectId);
    }

    Object.assign(plan, dto);
    if (!dto.color && dto.category) {
      plan.color = CATEGORY_DEFAULT_COLORS[dto.category] || plan.color;
    }

    const conflicts = await this.findConflictingPlans(plan, id);
    const saved = await this.planRepo.save(plan);

    if (saved.projectId) {
      const action =
        dto.status === PlanStatus.COMPLETED && oldStatus !== PlanStatus.COMPLETED
          ? ActivityAction.PLAN_COMPLETED
          : ActivityAction.PLAN_UPDATED;
      await this.activityService.logActivity({
        projectId: saved.projectId,
        action,
        description: `Plan "${saved.title}" was updated (${saved.status})`,
      });
    }

    const full = await this.findOne(saved.id);
    return { plan: full, conflicts };
  }

  async remove(id: string): Promise<{ message: string }> {
    const plan = await this.findOne(id);
    await this.planRepo.remove(plan);

    if (plan.projectId) {
      await this.activityService.logActivity({
        projectId: plan.projectId,
        action: ActivityAction.PLAN_DELETED,
        description: `Plan "${plan.title}" was deleted`,
      });
    }

    return { message: `Plan "${id}" successfully deleted` };
  }

  async checkIn(planId: string, dto: CheckInPlanDto): Promise<PlanLog> {
    const plan = await this.findOne(planId);

    let log = await this.planLogRepo.findOne({
      where: { planId, occurrenceDate: dto.occurrenceDate },
    });

    const computedMinutes =
      dto.actualMinutes ?? this.computePlannedDurationMinutes(plan);

    if (log) {
      log.status = dto.status ?? PlanLogStatus.COMPLETED;
      log.actualMinutes = computedMinutes;
      log.notes = dto.notes ?? log.notes;
      log.completedAt = new Date();
    } else {
      log = this.planLogRepo.create({
        planId,
        occurrenceDate: dto.occurrenceDate,
        status: dto.status ?? PlanLogStatus.COMPLETED,
        actualMinutes: computedMinutes,
        notes: dto.notes ?? null,
        completedAt: new Date(),
      });
    }

    const savedLog = await this.planLogRepo.save(log);

    // If one-time UPCOMING plan is checked in as COMPLETED, mark plan COMPLETED too
    if (
      plan.planType === PlanType.UPCOMING &&
      savedLog.status === PlanLogStatus.COMPLETED &&
      plan.status !== PlanStatus.COMPLETED
    ) {
      plan.status = PlanStatus.COMPLETED;
      await this.planRepo.save(plan);
    }

    if (plan.projectId) {
      await this.activityService.logActivity({
        projectId: plan.projectId,
        action: ActivityAction.PLAN_COMPLETED,
        description: `Plan "${plan.title}" check-in (${savedLog.status}) on ${dto.occurrenceDate}`,
      });
    }

    return savedLog;
  }

  async convertToTask(planId: string, overrideProjectId?: string) {
    const plan = await this.findOne(planId);
    const targetProjectId = overrideProjectId || plan.projectId;
    if (!targetProjectId) {
      throw new BadRequestException(
        'A Project ID is required to convert a Plan into a Kanban Task.',
      );
    }

    const dueIso = plan.startTime
      ? `${plan.startDate}T${plan.startTime}:00`
      : `${plan.startDate}T17:00:00`;

    return await this.taskService.create(targetProjectId, {
      title: plan.title,
      description: plan.description || undefined,
      priority: plan.priority,
      status: TaskStatus.TODO,
      dueDate: new Date(dueIso),
    });
  }

  async getStats(timezoneOffsetMinutes = 420): Promise<PlanStatsResponse> {
    const { dateStr: today } = getLocalNowParts(timezoneOffsetMinutes);
    const weekStart = addDaysDateStr(today, -6);

    const plans = await this.planRepo.find();
    const fixedPlansCount = plans.filter((p) => p.planType === PlanType.FIXED).length;
    const upcomingPlansCount = plans.filter(
      (p) => p.planType === PlanType.UPCOMING && p.status !== PlanStatus.COMPLETED && p.status !== PlanStatus.CANCELLED,
    ).length;
    const completedPlansCount = plans.filter(
      (p) => p.status === PlanStatus.COMPLETED,
    ).length;

    const todayPlans = plans.filter(
      (p) =>
        p.status !== PlanStatus.CANCELLED && doesPlanOccurOnDate(p, today),
    );

    const allLogs = await this.planLogRepo.find({
      relations: { plan: true },
      order: { occurrenceDate: 'DESC' },
    });

    const completedLogs = allLogs.filter((l) => l.status === PlanLogStatus.COMPLETED);
    const todayCompletedSet = new Set(
      completedLogs
        .filter((l) => l.occurrenceDate === today)
        .map((l) => l.planId),
    );

    const weeklyLogs = completedLogs.filter(
      (l) => l.occurrenceDate >= weekStart && l.occurrenceDate <= today,
    );

    const isStudyOrResearch = (log: PlanLog) =>
      log.plan?.category === PlanCategory.STUDY ||
      log.plan?.category === PlanCategory.RESEARCH;

    const weeklyStudyResearchMinutes = weeklyLogs
      .filter(isStudyOrResearch)
      .reduce((acc, l) => acc + (l.actualMinutes || 0), 0);

    const totalStudyResearchMinutes = completedLogs
      .filter(isStudyOrResearch)
      .reduce((acc, l) => acc + (l.actualMinutes || 0), 0);

    // Daily streak of consecutive days (ending today or yesterday) with >=1 completed check-in
    const completedDates = new Set(completedLogs.map((l) => l.occurrenceDate));
    let streak = 0;
    let cursor = completedDates.has(today) ? today : addDaysDateStr(today, -1);
    while (completedDates.has(cursor)) {
      streak++;
      cursor = addDaysDateStr(cursor, -1);
    }

    return {
      totalPlans: plans.length,
      fixedPlansCount,
      upcomingPlansCount,
      completedPlansCount,
      todayScheduledCount: todayPlans.length,
      todayCompletedCount: todayPlans.filter((p) => todayCompletedSet.has(p.id)).length,
      weeklyCheckInsCount: weeklyLogs.length,
      weeklyStudyResearchMinutes,
      totalStudyResearchMinutes,
      currentStreakDays: streak,
    };
  }

  private computePlannedDurationMinutes(plan: Plan): number {
    const start = timeToMinutes(plan.startTime);
    const end = timeToMinutes(plan.endTime);
    if (start !== null && end !== null && end > start) {
      return end - start;
    }
    return 60;
  }

  private async findConflictingPlans(
    candidate: Plan,
    excludeId?: string,
  ): Promise<Plan[]> {
    if (candidate.isAllDay || !candidate.startTime) return [];

    const existing = await this.planRepo.find({
      where: {
        status: Not(In([PlanStatus.CANCELLED, PlanStatus.COMPLETED])),
      },
    });

    return existing.filter((other) => {
      if (excludeId && other.id === excludeId) return false;
      if (other.isAllDay || !other.startTime) return false;
      if (!timesOverlap(candidate.startTime, candidate.endTime, other.startTime, other.endTime)) {
        return false;
      }
      // Check overlap on candidate's startDate (or if both fixed, check next 7 days)
      if (
        candidate.planType === PlanType.FIXED ||
        other.planType === PlanType.FIXED
      ) {
        const probeDates = enumerateDateRange(
          candidate.startDate,
          addDaysDateStr(candidate.startDate, 6),
          7,
        );
        return probeDates.some(
          (d) => doesPlanOccurOnDate(candidate, d) && doesPlanOccurOnDate(other, d),
        );
      }
      return doesPlanOccurOnDate(other, candidate.startDate);
    });
  }
}
