import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Plan } from './entities/plan.entity';
import { PlanLog } from './entities/plan-log.entity';
import { PlanNotificationSetting } from './entities/plan-notification-setting.entity';
import { Task } from '../tasks/entities/task.entity';
import { PlanController } from './plan.controller';
import { PlanService } from './plan.service';
import { PlanTelegramService } from './plan-telegram.service';
import { ProjectModule } from '../projects/project.module';
import { ActivityModule } from '../activities/activity.module';
import { TaskModule } from '../tasks/task.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [Plan, PlanLog, PlanNotificationSetting, Task],
      'v2Connection',
    ),
    ProjectModule,
    ActivityModule,
    TaskModule,
  ],
  controllers: [PlanController],
  providers: [PlanService, PlanTelegramService],
  exports: [PlanService, PlanTelegramService],
})
export class PlanModule {}
