import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { PlanType } from '../../../common/enums/plan-type.enum';
import { PlanCategory } from '../../../common/enums/plan-category.enum';
import { PlanStatus } from '../../../common/enums/plan-status.enum';
import { PlanRecurrence } from '../../../common/enums/plan-recurrence.enum';
import { TaskPriority } from '../../../common/enums/task-priority.enum';
import { PlanLog } from './plan-log.entity';

@Entity('plans')
export class Plan {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiPropertyOptional({ nullable: true })
  @Index()
  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  projectId?: string | null;

  @ManyToOne(() => Project, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'project_id' })
  project?: Project | null;

  @ApiProperty({ example: 'System Design Study Session' })
  @Column({ name: 'title', type: 'varchar', length: 255 })
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string | null;

  @ApiProperty({ enum: PlanType, default: PlanType.UPCOMING })
  @Index()
  @Column({
    name: 'plan_type',
    type: 'enum',
    enum: PlanType,
    default: PlanType.UPCOMING,
  })
  planType!: PlanType;

  @ApiProperty({ enum: PlanCategory, default: PlanCategory.STUDY })
  @Index()
  @Column({
    name: 'category',
    type: 'enum',
    enum: PlanCategory,
    default: PlanCategory.STUDY,
  })
  category!: PlanCategory;

  @ApiProperty({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @Column({
    name: 'priority',
    type: 'enum',
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
  })
  priority!: TaskPriority;

  @ApiPropertyOptional({ example: '#8083ff', nullable: true })
  @Column({ name: 'color', type: 'varchar', length: 30, nullable: true })
  color?: string | null;

  @ApiProperty({ example: '2026-12-10' })
  @Index()
  @Column({ name: 'start_date', type: 'varchar', length: 10 })
  startDate!: string;

  @ApiPropertyOptional({ example: '2026-12-10', nullable: true })
  @Column({ name: 'end_date', type: 'varchar', length: 10, nullable: true })
  endDate?: string | null;

  @ApiPropertyOptional({ example: '19:00', nullable: true })
  @Column({ name: 'start_time', type: 'varchar', length: 5, nullable: true })
  startTime?: string | null;

  @ApiPropertyOptional({ example: '21:00', nullable: true })
  @Column({ name: 'end_time', type: 'varchar', length: 5, nullable: true })
  endTime?: string | null;

  @ApiProperty({ default: false })
  @Column({ name: 'is_all_day', type: 'boolean', default: false })
  isAllDay!: boolean;

  @ApiProperty({ enum: PlanRecurrence, default: PlanRecurrence.NONE })
  @Column({
    name: 'recurrence_rule',
    type: 'enum',
    enum: PlanRecurrence,
    default: PlanRecurrence.NONE,
  })
  recurrenceRule!: PlanRecurrence;

  @ApiPropertyOptional({ example: ['MON', 'WED', 'FRI'], nullable: true })
  @Column({ name: 'recurrence_days', type: 'simple-array', nullable: true })
  recurrenceDays?: string[] | null;

  @ApiPropertyOptional({ example: '2027-03-31', nullable: true })
  @Column({ name: 'recurrence_end_date', type: 'varchar', length: 10, nullable: true })
  recurrenceEndDate?: string | null;

  @ApiProperty({ enum: PlanStatus, default: PlanStatus.UPCOMING })
  @Index()
  @Column({
    name: 'status',
    type: 'enum',
    enum: PlanStatus,
    default: PlanStatus.UPCOMING,
  })
  status!: PlanStatus;

  @ApiProperty({ default: 15, description: 'Minutes before start to send Telegram alert' })
  @Column({ name: 'reminder_minutes', type: 'int', default: 15 })
  reminderMinutes!: number;

  @ApiProperty({ default: true })
  @Column({ name: 'telegram_alert_enabled', type: 'boolean', default: true })
  telegramAlertEnabled!: boolean;

  @Column({ name: 'last_notified_for', type: 'varchar', length: 40, nullable: true })
  lastNotifiedFor?: string | null;

  @OneToMany(() => PlanLog, (log) => log.plan)
  logs?: PlanLog[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
