import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Plan } from './plan.entity';
import { PlanLogStatus } from '../../../common/enums/plan-log-status.enum';

@Entity('plan_logs')
@Unique(['planId', 'occurrenceDate'])
export class PlanLog {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty()
  @Index()
  @Column({ name: 'plan_id', type: 'uuid' })
  planId!: string;

  @ManyToOne(() => Plan, (plan) => plan.logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'plan_id' })
  plan?: Plan;

  @ApiProperty({ example: '2026-12-10' })
  @Index()
  @Column({ name: 'occurrence_date', type: 'varchar', length: 10 })
  occurrenceDate!: string;

  @ApiProperty({ enum: PlanLogStatus, default: PlanLogStatus.COMPLETED })
  @Column({
    name: 'status',
    type: 'enum',
    enum: PlanLogStatus,
    default: PlanLogStatus.COMPLETED,
  })
  status!: PlanLogStatus;

  @ApiPropertyOptional({ example: 90, nullable: true })
  @Column({ name: 'actual_minutes', type: 'int', nullable: true })
  actualMinutes?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'notes', type: 'text', nullable: true })
  notes?: string | null;

  @ApiProperty()
  @Column({ name: 'completed_at', type: 'timestamptz' })
  completedAt!: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
