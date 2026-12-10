import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { Telegraf } from 'telegraf';
import { Plan } from './entities/plan.entity';
import { PlanNotificationSetting } from './entities/plan-notification-setting.entity';
import { PlanStatus } from '../../common/enums/plan-status.enum';
import { PlanCategory } from '../../common/enums/plan-category.enum';
import { UpdateNotificationSettingDto } from './dto/notification-setting.dto';
import {
  addDaysDateStr,
  doesPlanOccurOnDate,
  getLocalNowParts,
  timeToMinutes,
} from './plan-schedule.util';

const CATEGORY_LABELS: Record<string, string> = {
  STUDY: '📚 Study',
  RESEARCH: '🔬 Research',
  PROJECT: '📁 Project',
  MEETING: '🤝 Meeting',
  PERSONAL: '✨ Personal',
};

@Injectable()
export class PlanTelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PlanTelegramService.name);
  private bot: Telegraf | null = null;
  private botUsername: string | null = null;
  private schedulerTimer: NodeJS.Timeout | null = null;
  private isChecking = false;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Plan, 'v2Connection')
    private readonly planRepo: Repository<Plan>,
    @InjectRepository(PlanNotificationSetting, 'v2Connection')
    private readonly settingRepo: Repository<PlanNotificationSetting>,
  ) {}

  async onModuleInit() {
    const token = this.configService.get<string>('TELEGRAM_PLAN_BOT_TOKEN');
    if (!token || token === 'your_plan_telegram_bot_token') {
      this.logger.warn(
        'TELEGRAM_PLAN_BOT_TOKEN is not configured. Plan Telegram alerts disabled.',
      );
      return;
    }

    try {
      this.bot = new Telegraf(token);
      this.setupCommands();

      try {
        const me = await this.bot.telegram.getMe();
        this.botUsername = me.username || null;
        this.logger.log(`Plan Telegram Bot ready: @${this.botUsername}`);
      } catch (err: any) {
        this.logger.warn(`Could not fetch Plan bot profile: ${err?.message}`);
      }

      this.bot.launch().catch((err) => {
        this.logger.error(`Failed to launch Plan Telegram bot polling: ${err?.message}`);
      });

      // Check upcoming plan alerts every 30 seconds
      this.schedulerTimer = setInterval(() => {
        this.checkAndSendUpcomingAlerts().catch((err) =>
          this.logger.error(`Alert scheduler error: ${err?.message}`),
        );
      }, 30_000);

      // Run initial check shortly after boot
      setTimeout(() => {
        this.checkAndSendUpcomingAlerts().catch(() => {});
      }, 5_000);
    } catch (err: any) {
      this.logger.error(`Error initializing Plan Telegram Bot: ${err?.message}`);
    }
  }

  onModuleDestroy() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.bot) {
      try {
        this.bot.stop('SIGINT');
      } catch {
        // ignore if not launched
      }
    }
  }

  private setupCommands() {
    if (!this.bot) return;

    const linkHandler = async (ctx: any) => {
      const chatId = String(ctx.chat?.id || '');
      const username = ctx.from?.username || ctx.from?.first_name || 'User';
      if (!chatId) return;

      const setting = await this.getOrCreateSetting();
      setting.chatId = chatId;
      setting.telegramUsername = username;
      setting.isEnabled = true;
      await this.settingRepo.save(setting);

      await ctx.reply(
        `✅ *Connected to PPM Plan Scheduler!*\n\n` +
          `• Chat ID: \`${chatId}\`\n` +
          `• Default Alert: *${setting.defaultReminderMinutes} minutes before* start\n\n` +
          `Commands:\n` +
          `/today - View today's scheduled plans\n` +
          `/status - Check alert status\n` +
          `/stop - Pause notifications\n` +
          `/resume - Resume notifications`,
        { parse_mode: 'Markdown' },
      );
    };

    this.bot.start(linkHandler);
    this.bot.command('connect', linkHandler);

    this.bot.command('status', async (ctx) => {
      const setting = await this.getOrCreateSetting();
      await ctx.reply(
        `🔔 *Plan Alert Status*\n\n` +
          `• Connected Chat ID: \`${setting.chatId || 'Not linked'}\`\n` +
          `• Alerts Enabled: *${setting.isEnabled ? 'Yes' : 'Paused'}*\n` +
          `• Default Reminder: *${setting.defaultReminderMinutes} min before*\n` +
          `• Timezone Offset: *UTC${setting.timezoneOffsetMinutes >= 0 ? '+' : ''}${(setting.timezoneOffsetMinutes / 60).toFixed(1).replace('.0', '')}*`,
        { parse_mode: 'Markdown' },
      );
    });

    this.bot.command('stop', async (ctx) => {
      const setting = await this.getOrCreateSetting();
      setting.isEnabled = false;
      await this.settingRepo.save(setting);
      await ctx.reply('⏸️ Plan Telegram alerts paused. Send /resume anytime to re-enable.');
    });

    this.bot.command('resume', async (ctx) => {
      const setting = await this.getOrCreateSetting();
      setting.isEnabled = true;
      await this.settingRepo.save(setting);
      await ctx.reply('▶️ Plan Telegram alerts resumed!');
    });

    this.bot.command('today', async (ctx) => {
      const setting = await this.getOrCreateSetting();
      const { dateStr } = getLocalNowParts(setting.timezoneOffsetMinutes);
      const plans = await this.planRepo.find({
        where: {
          status: Not(In([PlanStatus.CANCELLED, PlanStatus.COMPLETED])),
        },
        order: { startTime: 'ASC' },
      });

      const todays = plans.filter((p) => doesPlanOccurOnDate(p, dateStr));
      if (todays.length === 0) {
        await ctx.reply(`📅 No scheduled plans for today (${dateStr}).`);
        return;
      }

      const lines = todays.map((p) => {
        const cat = CATEGORY_LABELS[p.category] || p.category;
        const timeRange = p.isAllDay
          ? 'All Day'
          : `${p.startTime || '--:--'}${p.endTime ? ` - ${p.endTime}` : ''}`;
        return `• *${timeRange}* | ${cat} — *${p.title}* (${p.planType})`;
      });

      await ctx.reply(
        `📅 *Today's Plans (${dateStr})*\n\n${lines.join('\n')}`,
        { parse_mode: 'Markdown' },
      );
    });
  }

  async getOrCreateSetting(): Promise<PlanNotificationSetting> {
    let setting = await this.settingRepo.findOne({ where: {} });
    if (!setting) {
      const fallbackChatId =
        this.configService.get<string>('TELEGRAM_PLAN_CHAT_ID') || null;
      setting = this.settingRepo.create({
        chatId: fallbackChatId,
        isEnabled: true,
        defaultReminderMinutes: 15,
        timezoneOffsetMinutes: 420,
      });
      setting = await this.settingRepo.save(setting);
    }
    return setting;
  }

  async getSettings() {
    const setting = await this.getOrCreateSetting();
    return {
      ...setting,
      botConfigured: !!this.bot,
      botUsername: this.botUsername,
    };
  }

  async updateSettings(dto: UpdateNotificationSettingDto) {
    const setting = await this.getOrCreateSetting();
    Object.assign(setting, dto);
    const saved = await this.settingRepo.save(setting);
    return {
      ...saved,
      botConfigured: !!this.bot,
      botUsername: this.botUsername,
    };
  }

  async sendTestNotification(overrideChatId?: string): Promise<{
    sent: boolean;
    message: string;
  }> {
    if (!this.bot) {
      throw new BadRequestException(
        'Plan Telegram bot token is not configured on the backend.',
      );
    }

    const setting = await this.getOrCreateSetting();
    const targetChatId = overrideChatId?.trim() || setting.chatId;
    if (!targetChatId) {
      throw new BadRequestException(
        `No Telegram Chat ID linked yet. Open @${this.botUsername || 'your_bot'} in Telegram and send /start first, or paste your Chat ID.`,
      );
    }

    await this.bot.telegram.sendMessage(
      targetChatId,
      `🔔 *Test Alert — PPM Plan Scheduler*\n\n` +
        `Your Telegram bot is connected and ready!\n` +
        `You will receive reminders *${setting.defaultReminderMinutes} minutes before* your Fixed Study/Research blocks and Upcoming Plans.`,
      { parse_mode: 'Markdown' },
    );

    return {
      sent: true,
      message: `Test notification sent to chat ${targetChatId}.`,
    };
  }

  async checkAndSendUpcomingAlerts(): Promise<number> {
    if (this.isChecking || !this.bot) return 0;
    this.isChecking = true;

    let sentCount = 0;
    try {
      const setting = await this.getOrCreateSetting();
      if (!setting.isEnabled || !setting.chatId) {
        return 0;
      }

      const { dateStr: today, minutesOfDay: nowMinutes } = getLocalNowParts(
        setting.timezoneOffsetMinutes,
      );
      const tomorrow = addDaysDateStr(today, 1);

      const activePlans = await this.planRepo.find({
        where: {
          telegramAlertEnabled: true,
          status: Not(In([PlanStatus.COMPLETED, PlanStatus.CANCELLED])),
        },
        relations: { project: true },
      });

      for (const plan of activePlans) {
        if (plan.isAllDay || !plan.startTime) continue;

        const reminderWindow =
          plan.reminderMinutes > 0
            ? plan.reminderMinutes
            : setting.defaultReminderMinutes;
        if (reminderWindow <= 0) continue;

        const startMinutes = timeToMinutes(plan.startTime);
        if (startMinutes === null) continue;

        const candidateDates = [today];
        // Handle late-night alerts for plans starting right after midnight
        if (nowMinutes + reminderWindow >= 1440) {
          candidateDates.push(tomorrow);
        }

        for (const targetDate of candidateDates) {
          if (!doesPlanOccurOnDate(plan, targetDate)) continue;

          const effectiveStartMinutes =
            targetDate === tomorrow ? startMinutes + 1440 : startMinutes;
          const diffMinutes = effectiveStartMinutes - nowMinutes;

          if (diffMinutes >= 0 && diffMinutes <= reminderWindow) {
            const occurrenceKey = `${targetDate}T${plan.startTime}`;
            if (plan.lastNotifiedFor === occurrenceKey) continue;

            const catLabel =
              CATEGORY_LABELS[plan.category] ||
              (plan.category === PlanCategory.STUDY ? '📚 Study' : plan.category);
            const timeRange = plan.endTime
              ? `${plan.startTime} – ${plan.endTime}`
              : plan.startTime;
            const startsInText =
              diffMinutes === 0 ? 'Starting now!' : `Starts in ${diffMinutes} min`;

            const textLines = [
              `⏰ *Plan Reminder (${startsInText})*`,
              ``,
              `*${this.escapeMarkdown(plan.title)}*`,
              `• Category: ${catLabel} (${plan.planType})`,
              `• Date: \`${targetDate}\``,
              `• Time: \`${timeRange}\``,
            ];

            if (plan.project?.name) {
              textLines.push(`• Project: ${this.escapeMarkdown(plan.project.name)}`);
            }
            if (plan.description) {
              textLines.push(`• Notes: ${this.escapeMarkdown(plan.description)}`);
            }

            try {
              await this.bot.telegram.sendMessage(
                setting.chatId,
                textLines.join('\n'),
                { parse_mode: 'Markdown' },
              );
              plan.lastNotifiedFor = occurrenceKey;
              await this.planRepo.save(plan);
              sentCount++;
              this.logger.log(
                `Sent Telegram 15m alert for plan "${plan.title}" (${occurrenceKey})`,
              );
            } catch (sendErr: any) {
              this.logger.error(
                `Failed to send Telegram alert for plan ${plan.id}: ${sendErr?.message}`,
              );
            }
          }
        }
      }
    } finally {
      this.isChecking = false;
    }

    return sentCount;
  }

  private escapeMarkdown(input: string): string {
    return input.replace(/([_*`\[])/g, '\\$1');
  }
}
