import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { PlanLogStatus } from '../../../common/enums/plan-log-status.enum';

export class CheckInPlanDto {
  @ApiProperty({ example: '2026-12-10', description: 'YYYY-MM-DD occurrence date' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'occurrenceDate must be YYYY-MM-DD' })
  occurrenceDate!: string;

  @ApiPropertyOptional({ enum: PlanLogStatus, default: PlanLogStatus.COMPLETED })
  @IsOptional()
  @IsEnum(PlanLogStatus)
  status?: PlanLogStatus = PlanLogStatus.COMPLETED;

  @ApiPropertyOptional({ example: 90, minimum: 0, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  actualMinutes?: number;

  @ApiPropertyOptional({ example: 'Finished chapter 4 & implemented demo' })
  @IsOptional()
  @IsString()
  notes?: string;
}
