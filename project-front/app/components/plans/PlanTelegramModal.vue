<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
  >
    <div class="w-full max-w-lg bg-[#141b2b] border border-[#232a3a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 my-8">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-[#232a3a] pb-4">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-[#4cd7f6]/20 flex items-center justify-center text-[#4cd7f6]">
            <span class="material-symbols-outlined">send</span>
          </div>
          <div>
            <h3 class="text-base font-bold text-white">Telegram 15-Min Plan Alerts</h3>
            <p class="text-[11px] text-[#908fa0]">
              Automatic reminders sent before Fixed & Upcoming plans
            </p>
          </div>
        </div>
        <button
          type="button"
          class="text-[#908fa0] hover:text-white transition-colors"
          @click="$emit('close')"
        >
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <!-- Connection Status Banner -->
      <div
        class="p-3.5 rounded-xl border text-xs space-y-2"
        :class="
          form.chatId
            ? 'bg-[#4edea3]/10 border-[#4edea3]/30 text-[#dce2f7]'
            : 'bg-amber-950/30 border-amber-500/30 text-amber-200'
        "
      >
        <div class="flex items-center justify-between">
          <span class="font-bold flex items-center gap-1.5">
            <span
              class="w-2 h-2 rounded-full"
              :class="form.chatId ? 'bg-[#4edea3]' : 'bg-amber-400 animate-pulse'"
            ></span>
            {{ form.chatId ? 'Telegram Chat Linked' : 'Waiting for Telegram /start' }}
          </span>
          <span v-if="setting?.telegramUsername" class="font-mono text-[11px] text-[#4edea3]">
            @{{ setting.telegramUsername }}
          </span>
        </div>

        <p class="text-[11px] opacity-90">
          Open your bot
          <a
            v-if="setting?.botUsername"
            :href="`https://t.me/${setting.botUsername}`"
            target="_blank"
            class="text-[#4cd7f6] underline font-semibold"
          >
            @{{ setting.botUsername }}
          </a>
          <span v-else class="font-semibold">in Telegram</span>
          and send <code class="px-1.5 py-0.5 rounded bg-[#070e1d] text-[#c0c1ff]">/start</code> to link automatically, then refresh—or paste your Chat ID below.
        </p>
      </div>

      <!-- Settings Form -->
      <form class="space-y-4" @submit.prevent="handleSave">
        <div>
          <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Telegram Chat ID</label>
          <input
            v-model="form.chatId"
            type="text"
            placeholder="Auto-filled after sending /start to bot"
            class="w-full h-10 px-3 bg-[#070e1d] text-white placeholder-[#908fa0] text-xs font-mono rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Default Reminder</label>
            <select
              v-model.number="form.defaultReminderMinutes"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
            >
              <option :value="5">5 minutes before</option>
              <option :value="15">15 minutes before</option>
              <option :value="30">30 minutes before</option>
              <option :value="60">1 hour before</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Timezone</label>
            <select
              v-model.number="form.timezoneOffsetMinutes"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
            >
              <option :value="420">UTC+7 (Phnom Penh / Bangkok)</option>
              <option :value="480">UTC+8 (Singapore / Beijing)</option>
              <option :value="540">UTC+9 (Tokyo / Seoul)</option>
              <option :value="0">UTC+0</option>
            </select>
          </div>
        </div>

        <label class="flex items-center justify-between p-3 rounded-xl bg-[#070e1d] border border-[#232a3a] cursor-pointer">
          <span class="text-xs font-semibold text-white">Enable Automatic Telegram Alerts</span>
          <input v-model="form.isEnabled" type="checkbox" class="rounded accent-[#4edea3]" />
        </label>

        <div v-if="feedbackMsg" class="p-2.5 rounded-lg text-xs" :class="feedbackError ? 'bg-red-950/50 text-red-300' : 'bg-[#4edea3]/10 text-[#4edea3]'">
          {{ feedbackMsg }}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#232a3a]">
          <button
            type="button"
            :disabled="testing"
            class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#191f2f] text-[#4cd7f6] border border-[#4cd7f6]/40 hover:bg-[#4cd7f6]/10 text-xs font-semibold transition-all disabled:opacity-50"
            @click="handleTest"
          >
            <span class="material-symbols-outlined text-[15px]">notifications_active</span>
            <span>{{ testing ? 'Sending...' : 'Send Test Alert' }}</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="px-3 py-2 text-xs font-medium text-[#c7c4d7] hover:text-white"
              @click="$emit('refresh')"
            >
              Refresh Status
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="px-4 py-2 rounded-xl bg-[#8083ff] text-white text-xs font-semibold hover:bg-[#c0c1ff] hover:text-[#0d0096] transition-all disabled:opacity-50"
            >
              {{ saving ? 'Saving...' : 'Save Settings' }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type {
  PlanNotificationSettingDto,
  UpdateNotificationSettingDto,
} from '~/model_dto/plan.dto';

const props = defineProps<{
  open: boolean;
  setting: PlanNotificationSettingDto | null;
  saving?: boolean;
  testing?: boolean;
  feedbackMsg?: string;
  feedbackError?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  refresh: [];
  save: [dto: UpdateNotificationSettingDto];
  test: [chatId?: string];
}>();

const form = ref({
  chatId: '',
  isEnabled: true,
  defaultReminderMinutes: 15,
  timezoneOffsetMinutes: 420,
});

watch(
  () => props.setting,
  (s) => {
    if (!s) return;
    form.value = {
      chatId: s.chatId || '',
      isEnabled: s.isEnabled,
      defaultReminderMinutes: s.defaultReminderMinutes || 15,
      timezoneOffsetMinutes: s.timezoneOffsetMinutes ?? 420,
    };
  },
  { immediate: true },
);

const handleSave = () => {
  emit('save', {
    chatId: form.value.chatId.trim() || null,
    isEnabled: form.value.isEnabled,
    defaultReminderMinutes: form.value.defaultReminderMinutes,
    timezoneOffsetMinutes: form.value.timezoneOffsetMinutes,
  });
};

const handleTest = () => {
  emit('test', form.value.chatId.trim() || undefined);
};
</script>
