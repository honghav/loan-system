import { Plan } from './entities/plan.entity';
import { PlanRecurrence } from '../../common/enums/plan-recurrence.enum';
import { PlanType } from '../../common/enums/plan-type.enum';

const WEEKDAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export const CATEGORY_DEFAULT_COLORS: Record<string, string> = {
  STUDY: '#8083ff',
  RESEARCH: '#4cd7f6',
  PROJECT: '#4edea3',
  MEETING: '#f59e0b',
  PERSONAL: '#c084fc',
};

export function parseDateOnlyUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateOnlyUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysDateStr(dateStr: string, days: number): string {
  const dt = parseDateOnlyUtc(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatDateOnlyUtc(dt);
}

export function enumerateDateRange(fromDate: string, toDate: string, maxDays = 93): string[] {
  const dates: string[] = [];
  let cursor = parseDateOnlyUtc(fromDate);
  const end = parseDateOnlyUtc(toDate);
  let count = 0;
  while (cursor <= end && count < maxDays) {
    dates.push(formatDateOnlyUtc(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    count++;
  }
  return dates;
}

export function getLocalNowParts(timezoneOffsetMinutes: number): {
  dateStr: string;
  minutesOfDay: number;
  timeStr: string;
} {
  const shifted = new Date(Date.now() + timezoneOffsetMinutes * 60_000);
  const dateStr = formatDateOnlyUtc(shifted);
  const hours = shifted.getUTCHours();
  const mins = shifted.getUTCMinutes();
  return {
    dateStr,
    minutesOfDay: hours * 60 + mins,
    timeStr: `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
  };
}

export function timeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function doesPlanOccurOnDate(plan: Plan, dateStr: string): boolean {
  if (dateStr < plan.startDate) return false;
  if (plan.recurrenceEndDate && dateStr > plan.recurrenceEndDate) return false;

  if (
    plan.planType === PlanType.UPCOMING ||
    plan.recurrenceRule === PlanRecurrence.NONE
  ) {
    const end = plan.endDate && plan.endDate >= plan.startDate ? plan.endDate : plan.startDate;
    return dateStr >= plan.startDate && dateStr <= end;
  }

  const targetDate = parseDateOnlyUtc(dateStr);
  const startDate = parseDateOnlyUtc(plan.startDate);
  const dayCode = WEEKDAY_CODES[targetDate.getUTCDay()];

  switch (plan.recurrenceRule) {
    case PlanRecurrence.DAILY:
      return true;
    case PlanRecurrence.WEEKDAYS:
      return dayCode !== 'SAT' && dayCode !== 'SUN';
    case PlanRecurrence.WEEKLY: {
      if (plan.recurrenceDays && plan.recurrenceDays.length > 0) {
        return plan.recurrenceDays.map((d) => d.toUpperCase()).includes(dayCode);
      }
      return targetDate.getUTCDay() === startDate.getUTCDay();
    }
    case PlanRecurrence.MONTHLY:
      return targetDate.getUTCDate() === startDate.getUTCDate();
    default:
      return dateStr === plan.startDate;
  }
}

export function timesOverlap(
  aStart?: string | null,
  aEnd?: string | null,
  bStart?: string | null,
  bEnd?: string | null,
): boolean {
  const s1 = timeToMinutes(aStart);
  const e1 = timeToMinutes(aEnd) ?? (s1 !== null ? s1 + 60 : null);
  const s2 = timeToMinutes(bStart);
  const e2 = timeToMinutes(bEnd) ?? (s2 !== null ? s2 + 60 : null);
  if (s1 === null || e1 === null || s2 === null || e2 === null) return false;
  return s1 < e2 && s2 < e1;
}
