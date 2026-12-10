import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { PlanService } from './plan.service';
import { PlanTelegramService } from './plan-telegram.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PlanQueryDto } from './dto/plan-query.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CheckInPlanDto } from './dto/check-in-plan.dto';
import {
  ConvertPlanToTaskDto,
  SendTestNotificationDto,
  UpdateNotificationSettingDto,
} from './dto/notification-setting.dto';
import { Plan } from './entities/plan.entity';
import { PlanLog } from './entities/plan-log.entity';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';

@ApiTags('Plans')
@Controller('api/v2/plans')
export class PlanController {
  constructor(
    private readonly planService: PlanService,
    private readonly planTelegramService: PlanTelegramService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new fixed or upcoming plan' })
  @ApiCreatedResponse({ description: 'Plan created successfully.' })
  @ApiBadRequestResponse({ description: 'Invalid payload.' })
  async create(
    @Body() dto: CreatePlanDto,
  ): Promise<{ data: Plan; conflicts: Plan[] }> {
    const { plan, conflicts } = await this.planService.create(dto);
    return { data: plan, conflicts };
  }

  @Get()
  @ApiOperation({ summary: 'Get paginated list of plans (List Data view)' })
  @ApiOkResponse({ description: 'Paginated list of plans.' })
  async findAll(@Query() query: PlanQueryDto): Promise<PaginatedResponseDto<Plan>> {
    return await this.planService.findAll(query);
  }

  @Get('calendar')
  @ApiOperation({
    summary:
      'Get expanded calendar occurrences (Fixed + Upcoming) and optional Project Tasks within date range',
  })
  async getCalendarFeed(@Query() query: CalendarQueryDto) {
    const data = await this.planService.getCalendarFeed(query);
    return { data };
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get study/research hours, check-in streaks, and plan overview stats',
  })
  async getStats(@Query('tzOffset') tzOffset?: string) {
    const offset = tzOffset !== undefined ? Number(tzOffset) : 420;
    const data = await this.planService.getStats(
      Number.isNaN(offset) ? 420 : offset,
    );
    return { data };
  }

  @Get('notifications/settings')
  @ApiOperation({ summary: 'Get Telegram plan notification bot settings' })
  async getNotificationSettings() {
    const data = await this.planTelegramService.getSettings();
    return { data };
  }

  @Patch('notifications/settings')
  @ApiOperation({ summary: 'Update Telegram plan notification settings' })
  async updateNotificationSettings(@Body() dto: UpdateNotificationSettingDto) {
    const data = await this.planTelegramService.updateSettings(dto);
    return { data };
  }

  @Post('notifications/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a test Telegram alert to connected chat' })
  async sendTestNotification(@Body() body: SendTestNotificationDto) {
    const data = await this.planTelegramService.sendTestNotification(body?.chatId);
    return { data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single plan details with check-in logs' })
  @ApiNotFoundResponse({ description: 'Plan not found.' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<{ data: Plan }> {
    const data = await this.planService.findOne(id);
    return { data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update plan details' })
  @ApiNotFoundResponse({ description: 'Plan not found.' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlanDto,
  ): Promise<{ data: Plan; conflicts: Plan[] }> {
    const { plan, conflicts } = await this.planService.update(id, dto);
    return { data: plan, conflicts };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a plan by ID' })
  @ApiNotFoundResponse({ description: 'Plan not found.' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    return await this.planService.remove(id);
  }

  @Post(':id/check-in')
  @ApiOperation({
    summary: 'Record per-day check-in (COMPLETED / SKIPPED) for a plan occurrence',
  })
  async checkIn(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckInPlanDto,
  ): Promise<{ data: PlanLog }> {
    const data = await this.planService.checkIn(id, dto);
    return { data };
  }

  @Post(':id/convert-to-task')
  @ApiOperation({ summary: 'Convert a plan into a Kanban Task under a project' })
  async convertToTask(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConvertPlanToTaskDto,
  ) {
    const data = await this.planService.convertToTask(id, dto?.projectId);
    return { data };
  }
}
