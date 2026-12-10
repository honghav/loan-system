import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class UpdateNotificationSettingDto {
  @ApiPropertyOptional({ example: '123456789' })
  @IsOptional()
  @IsString()
  chatId?: string | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 120 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  defaultReminderMinutes?: number;

  @ApiPropertyOptional({ example: 420, description: 'Timezone offset in minutes (e.g. 420 for UTC+7)' })
  @IsOptional()
  @IsInt()
  @Min(-720)
  @Max(840)
  timezoneOffsetMinutes?: number;
}

export class ConvertPlanToTaskDto {
  @ApiPropertyOptional({ description: 'Project ID to attach the created task to (defaults to plan.projectId)' })
  @IsOptional()
  @IsUUID()
  projectId?: string;
}

export class SendTestNotificationDto {
  @ApiPropertyOptional({ description: 'Optional override Chat ID for testing' })
  @IsOptional()
  @IsString()
  chatId?: string;
}
