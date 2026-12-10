import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('plan_notification_settings')
export class PlanNotificationSetting {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'chat_id', type: 'varchar', length: 100, nullable: true })
  chatId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'telegram_username', type: 'varchar', length: 100, nullable: true })
  telegramUsername?: string | null;

  @ApiProperty({ default: true })
  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled!: boolean;

  @ApiProperty({ default: 15 })
  @Column({ name: 'default_reminder_minutes', type: 'int', default: 15 })
  defaultReminderMinutes!: number;

  @ApiProperty({ default: 420, description: 'Local timezone offset in minutes (default 420 = UTC+7)' })
  @Column({ name: 'timezone_offset_minutes', type: 'int', default: 420 })
  timezoneOffsetMinutes!: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
