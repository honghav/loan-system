import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getV2DatabaseConfig } from './config/database.v2.config';
import { ProjectModule } from './modules/projects/project.module';
import { FeatureModule } from './modules/features/feature.module';
import { TaskModule } from './modules/tasks/task.module';
import { DocumentModule } from './modules/document/document.module';
import { ActivityModule } from './modules/activities/activity.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { PlanModule } from './modules/plans/plan.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: 'v2Connection',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) =>
        getV2DatabaseConfig(configService),
      inject: [ConfigService],
    }),
    ProjectModule,
    FeatureModule,
    TaskModule,
    DocumentModule,
    ActivityModule,
    DashboardModule,
    PlanModule,
  ],
})
export class V2Module {}
