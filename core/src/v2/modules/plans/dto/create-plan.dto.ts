import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PlanType } from '../../../common/enums/plan-type.enum';
import { PlanCategory } from '../../../common/enums/plan-category.enum';
import { PlanStatus } from '../../../common/enums/plan-status.enum';
import { PlanRecurrence } from '../../../common/enums/plan-recurrence.enum';
import { TaskPriority } from '../../../common/enums/task-priority.enum';

export class CreatePlanDto {
  @ApiPropertyOptional({ description: 'Optional parent Project UUID' })
  @IsOptional()
  @IsUUID()
  projectId?: string | null;

  @ApiProperty({ example: 'System Design & NestJS Deep Dive' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: 'Study distributed caching & message queues' })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ enum: PlanType, default: PlanType.UPCOMING })
  @IsOptional()
  @IsEnum(PlanType)
  planType?: PlanType = PlanType.UPCOMING;

  @ApiPropertyOptional({ enum: PlanCategory, default: PlanCategory.STUDY })
  @IsOptional()
  @IsEnum(PlanCategory)
  category?: PlanCategory = PlanCategory.STUDY;

  @ApiPropertyOptional({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority = TaskPriority.MEDIUM;

  @ApiPropertyOptional({ example: '#8083ff' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  color?: string | null;

  @ApiProperty({ example: '2026-12-10', description: 'YYYY-MM-DD' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate!: string;

  @ApiPropertyOptional({ example: '2026-12-10', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string | null;

  @ApiPropertyOptional({ example: '19:00', description: 'HH:mm' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'startTime must be HH:mm' })
  startTime?: string | null;

  @ApiPropertyOptional({ example: '21:00', description: 'HH:mm' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'endTime must be HH:mm' })
  endTime?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isAllDay?: boolean = false;

  @ApiPropertyOptional({ enum: PlanRecurrence, default: PlanRecurrence.NONE })
  @IsOptional()
  @IsEnum(PlanRecurrence)
  recurrenceRule?: PlanRecurrence = PlanRecurrence.NONE;

  @ApiPropertyOptional({ example: ['MON', 'WED', 'FRI'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  recurrenceDays?: string[] | null;

  @ApiPropertyOptional({ example: '2027-03-31', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'recurrenceEndDate must be YYYY-MM-DD' })
  recurrenceEndDate?: string | null;

  @ApiPropertyOptional({ enum: PlanStatus, default: PlanStatus.UPCOMING })
  @IsOptional()
  @IsEnum(PlanStatus)
  status?: PlanStatus = PlanStatus.UPCOMING;

  @ApiPropertyOptional({ default: 15, minimum: 0, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  reminderMinutes?: number = 15;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  telegramAlertEnabled?: boolean = true;
}
