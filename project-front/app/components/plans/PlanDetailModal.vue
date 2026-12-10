<template>
  <div
    v-if="open && occurrence"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
  >
    <div class="w-full max-w-lg bg-[#141b2b] border border-[#232a3a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 my-8">
      <!-- Header -->
      <div class="flex items-start justify-between gap-3 border-b border-[#232a3a] pb-4">
        <div class="flex items-start gap-3 min-w-0">
          <div
            class="w-3.5 h-3.5 rounded-full mt-1.5 shrink-0"
            :style="{ backgroundColor: occurrence.color }"
          ></div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap mb-1">
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                :class="
                  occurrence.planType === PlanType.FIXED
                    ? 'bg-[#8083ff]/20 text-[#c0c1ff]'
                    : 'bg-[#4cd7f6]/20 text-[#4cd7f6]'
                "
              >
                {{ occurrence.planType }}
              </span>
              <span class="px-2 py-0.5 rounded-full bg-[#191f2f] text-[#c7c4d7] text-[10px] font-semibold">
                {{ occurrence.category }}
              </span>
              <span
                v-if="occurrence.log?.status === 'COMPLETED'"
                class="px-2 py-0.5 rounded-full bg-[#4edea3]/20 text-[#4edea3] text-[10px] font-bold"
              >
                ✓ Checked In
              </span>
            </div>
            <h3 class="text-base sm:text-lg font-bold text-white break-words">
              {{ occurrence.title }}
            </h3>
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

      <!-- Details -->
      <div class="space-y-2.5 text-xs text-[#c7c4d7]">
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-[16px] text-[#908fa0]">calendar_today</span>
          <span>
            {{ occurrence.occurrenceDate }}
            <span v-if="!occurrence.isAllDay && occurrence.startTime" class="text-white font-mono ml-1">
              ({{ occurrence.startTime }}{{ occurrence.endTime ? ` – ${occurrence.endTime}` : '' }})
            </span>
            <span v-else class="text-[#908fa0] ml-1">(All day)</span>
          </span>
        </div>

        <div v-if="occurrence.planType === PlanType.FIXED" class="flex items-center gap-2">
          <span class="material-symbols-outlined text-[16px] text-[#908fa0]">repeat</span>
          <span>
            Repeats {{ occurrence.recurrenceRule }}
            <span v-if="occurrence.recurrenceDays?.length" class="text-[#c0c1ff] font-medium">
              ({{ occurrence.recurrenceDays.join(', ') }})
            </span>
          </span>
        </div>

        <div v-if="occurrence.projectName" class="flex items-center gap-2">
          <span class="material-symbols-outlined text-[16px] text-[#908fa0]">folder</span>
          <span>Project: <strong class="text-white">{{ occurrence.projectName }}</strong></span>
        </div>

        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-[16px] text-[#4edea3]">notifications_active</span>
          <span>
            Telegram Alert:
            <strong class="text-white">
              {{ occurrence.telegramAlertEnabled ? `${occurrence.reminderMinutes} min before` : 'Disabled' }}
            </strong>
          </span>
        </div>

        <p v-if="occurrence.description" class="p-3 rounded-xl bg-[#070e1d] border border-[#232a3a] text-[#c7c4d7] whitespace-pre-wrap">
          {{ occurrence.description }}
        </p>
      </div>

      <!-- Daily Study/Research Check-in Box -->
      <div class="p-4 rounded-xl bg-[#070e1d] border border-[#232a3a] space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-white flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[16px] text-[#4edea3]">task_alt</span>
            Daily Check-In ({{ occurrence.occurrenceDate }})
          </span>
          <span v-if="occurrence.log" class="text-[11px] text-[#4edea3] font-mono">
            Logged: {{ occurrence.log.actualMinutes || 0 }}m
          </span>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] text-[#908fa0] mb-1">Actual Minutes</label>
            <input
              v-model.number="actualMinutes"
              type="number"
              min="0"
              max="1440"
              class="w-full h-9 px-3 bg-[#141b2b] text-white text-xs rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#4edea3]"
            />
          </div>
          <div>
            <label class="block text-[11px] text-[#908fa0] mb-1">Session Notes</label>
            <input
              v-model="notes"
              type="text"
              placeholder="What did you finish?"
              class="w-full h-9 px-3 bg-[#141b2b] text-white text-xs rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#4edea3]"
            />
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="busy"
            class="flex-1 h-9 rounded-lg bg-[#4edea3] text-[#070e1d] font-bold text-xs hover:opacity-90 transition-all disabled:opacity-50"
            @click="submitCheckIn(PlanLogStatus.COMPLETED)"
          >
            Mark Completed
          </button>
          <button
            type="button"
            :disabled="busy"
            class="px-3 h-9 rounded-lg bg-[#191f2f] text-[#c7c4d7] border border-[#232a3a] hover:text-white text-xs font-medium transition-all disabled:opacity-50"
            @click="submitCheckIn(PlanLogStatus.SKIPPED)"
          >
            Skip Day
          </button>
        </div>
      </div>

      <!-- Actions Footer -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#232a3a]">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950/50 text-red-400 border border-red-800/40 hover:bg-red-900 hover:text-white text-xs font-medium transition-colors"
            @click="$emit('delete', occurrence.planId)"
          >
            <span class="material-symbols-outlined text-[15px]">delete</span>
            <span>Delete</span>
          </button>
          <button
            v-if="occurrence.projectId"
            type="button"
            class="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#191f2f] text-[#4cd7f6] border border-[#4cd7f6]/30 hover:bg-[#4cd7f6]/10 text-xs font-medium transition-colors"
            @click="$emit('convertToTask', occurrence.planId, occurrence.projectId)"
          >
            <span class="material-symbols-outlined text-[15px]">view_kanban</span>
            <span>To Kanban Task</span>
          </button>
        </div>

        <button
          type="button"
          class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8083ff] text-white text-xs font-semibold hover:bg-[#c0c1ff] hover:text-[#0d0096] transition-all"
          @click="$emit('edit', occurrence.planId)"
        >
          <span class="material-symbols-outlined text-[15px]">edit</span>
          <span>Edit Plan</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  PlanLogStatus,
  PlanType,
  type CheckInPlanDto,
  type PlanOccurrenceDto,
} from '~/model_dto/plan.dto';

const props = defineProps<{
  open: boolean;
  occurrence: PlanOccurrenceDto | null;
  busy?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  edit: [planId: string];
  delete: [planId: string];
  checkIn: [planId: string, dto: CheckInPlanDto];
  convertToTask: [planId: string, projectId: string];
}>();

const actualMinutes = ref(60);
const notes = ref('');

const computeDuration = (occ: PlanOccurrenceDto | null) => {
  if (!occ?.startTime || !occ?.endTime) return 60;
  const [sh, sm] = occ.startTime.split(':').map(Number);
  const [eh, em] = occ.endTime.split(':').map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 60;
};

watch(
  () => props.occurrence,
  (occ) => {
    if (!occ) return;
    actualMinutes.value = occ.log?.actualMinutes ?? computeDuration(occ);
    notes.value = occ.log?.notes || '';
  },
  { immediate: true },
);

const submitCheckIn = (status: PlanLogStatus) => {
  if (!props.occurrence) return;
  emit('checkIn', props.occurrence.planId, {
    occurrenceDate: props.occurrence.occurrenceDate,
    status,
    actualMinutes: actualMinutes.value,
    notes: notes.value || undefined,
  });
};
</script>
