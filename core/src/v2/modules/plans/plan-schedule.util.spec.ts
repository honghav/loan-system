import {
  doesPlanOccurOnDate,
  timesOverlap,
  timeToMinutes,
} from './plan-schedule.util';
import { Plan } from './entities/plan.entity';
import { PlanType } from '../../common/enums/plan-type.enum';
import { PlanRecurrence } from '../../common/enums/plan-recurrence.enum';
import { PlanCategory } from '../../common/enums/plan-category.enum';
import { PlanStatus } from '../../common/enums/plan-status.enum';
import { TaskPriority } from '../../common/enums/task-priority.enum';

function makePlan(overrides: Partial<Plan>): Plan {
  return {
    id: '1',
    title: 'Test Plan',
    planType: PlanType.UPCOMING,
    category: PlanCategory.STUDY,
    priority: TaskPriority.MEDIUM,
    startDate: '2026-12-07',
    endDate: '2026-12-07',
    startTime: '19:00',
    endTime: '21:00',
    isAllDay: false,
    recurrenceRule: PlanRecurrence.NONE,
    recurrenceDays: null,
    recurrenceEndDate: null,
    status: PlanStatus.UPCOMING,
    reminderMinutes: 15,
    telegramAlertEnabled: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('plan-schedule.util', () => {
  it('matches FIXED WEEKLY recurrence on specified days', () => {
    const study = makePlan({
      planType: PlanType.FIXED,
      recurrenceRule: PlanRecurrence.WEEKLY,
      recurrenceDays: ['MON', 'WED', 'FRI'],
      startDate: '2026-12-07', // Monday
    });

    expect(doesPlanOccurOnDate(study, '2026-12-07')).toBe(true); // Mon
    expect(doesPlanOccurOnDate(study, '2026-12-08')).toBe(false); // Tue
    expect(doesPlanOccurOnDate(study, '2026-12-09')).toBe(true); // Wed
    expect(doesPlanOccurOnDate(study, '2026-12-11')).toBe(true); // Fri
    expect(doesPlanOccurOnDate(study, '2026-12-06')).toBe(false); // before startDate
  });

  it('matches UPCOMING multi-day plan range', () => {
    const trip = makePlan({
      planType: PlanType.UPCOMING,
      startDate: '2026-12-10',
      endDate: '2026-12-12',
    });

    expect(doesPlanOccurOnDate(trip, '2026-12-09')).toBe(false);
    expect(doesPlanOccurOnDate(trip, '2026-12-10')).toBe(true);
    expect(doesPlanOccurOnDate(trip, '2026-12-11')).toBe(true);
    expect(doesPlanOccurOnDate(trip, '2026-12-12')).toBe(true);
    expect(doesPlanOccurOnDate(trip, '2026-12-13')).toBe(false);
  });

  it('detects overlapping time windows and parses minutes', () => {
    expect(timeToMinutes('19:15')).toBe(19 * 60 + 15);
    expect(timesOverlap('19:00', '21:00', '20:30', '21:30')).toBe(true);
    expect(timesOverlap('19:00', '21:00', '21:00', '22:00')).toBe(false);
  });
});
