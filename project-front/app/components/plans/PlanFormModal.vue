<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
  >
    <div class="w-full max-w-2xl bg-[#141b2b] border border-[#232a3a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 my-8">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-[#232a3a] pb-4">
        <div class="flex items-center gap-2.5">
          <span class="material-symbols-outlined text-[#c0c1ff]">
            {{ editingPlan ? 'edit_calendar' : 'event_available' }}
          </span>
          <div>
            <h3 class="text-base sm:text-lg font-bold text-white">
              {{ editingPlan ? 'Edit Plan' : 'Create New Plan' }}
            </h3>
            <p class="text-[11px] text-[#908fa0]">
              Schedule a fixed Study/Research routine or an upcoming milestone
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

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <!-- Plan Type Switcher (FIXED vs UPCOMING) -->
        <div class="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070e1d] border border-[#232a3a]">
          <button
            type="button"
            class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all"
            :class="
              form.planType === PlanType.FIXED
                ? 'bg-[#8083ff] text-white shadow'
                : 'text-[#908fa0] hover:text-white'
            "
            @click="selectPlanType(PlanType.FIXED)"
          >
            <span class="material-symbols-outlined text-[16px]">repeat</span>
            <span>Fixed Routine (Study / Research)</span>
          </button>
          <button
            type="button"
            class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all"
            :class="
              form.planType === PlanType.UPCOMING
                ? 'bg-[#4cd7f6] text-[#070e1d] shadow'
                : 'text-[#908fa0] hover:text-white'
            "
            @click="selectPlanType(PlanType.UPCOMING)"
          >
            <span class="material-symbols-outlined text-[16px]">upcoming</span>
            <span>Upcoming Event / Plan</span>
          </button>
        </div>

        <!-- Title -->
        <div>
          <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Plan Title *</label>
          <input
            v-model="form.title"
            required
            type="text"
            placeholder="e.g. System Design Study or Research NestJS Microservices"
            class="w-full h-10 px-3 bg-[#070e1d] text-white placeholder-[#908fa0] text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
          />
        </div>

        <!-- Category & Color -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1.5">Category</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="cat in categories"
                :key="cat.value"
                type="button"
                class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all flex items-center gap-1.5"
                :class="
                  form.category === cat.value
                    ? 'text-white border-white/50 shadow'
                    : 'bg-[#070e1d] text-[#908fa0] border-[#232a3a] hover:text-white'
                "
                :style="form.category === cat.value ? { backgroundColor: cat.color + '33', borderColor: cat.color } : {}"
                @click="selectCategory(cat.value, cat.color)"
              >
                <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: cat.color }"></span>
                <span>{{ cat.label }}</span>
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1.5">Calendar Color</label>
            <div class="flex items-center gap-2 pt-1">
              <button
                v-for="c in colorPalette"
                :key="c"
                type="button"
                class="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
                :class="form.color === c ? 'border-white scale-110' : 'border-transparent'"
                :style="{ backgroundColor: c }"
                @click="form.color = c"
              ></button>
            </div>
          </div>
        </div>

        <!-- Date & Time -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">
              {{ form.planType === PlanType.FIXED ? 'Start From Date *' : 'Start Date *' }}
            </label>
            <input
              v-model="form.startDate"
              required
              type="date"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
            />
          </div>

          <div v-if="form.planType === PlanType.UPCOMING">
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">End Date</label>
            <input
              v-model="form.endDate"
              type="date"
              :min="form.startDate"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
            />
          </div>

          <div v-else>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Repeat Until (Optional)</label>
            <input
              v-model="form.recurrenceEndDate"
              type="date"
              :min="form.startDate"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
            />
          </div>
        </div>

        <!-- Time & All Day -->
        <div class="space-y-3 p-3.5 rounded-xl bg-[#070e1d] border border-[#232a3a]">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-[#c7c4d7] flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[16px] text-[#4cd7f6]">schedule</span>
              Time Window
            </span>
            <label class="flex items-center gap-2 text-xs text-[#c7c4d7] cursor-pointer">
              <input v-model="form.isAllDay" type="checkbox" class="rounded accent-[#8083ff]" />
              <span>All Day</span>
            </label>
          </div>

          <div v-if="!form.isAllDay" class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] text-[#908fa0] mb-1">Start Time</label>
              <input
                v-model="form.startTime"
                type="time"
                class="w-full h-9 px-3 bg-[#141b2b] text-white text-xs rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
              />
            </div>
            <div>
              <label class="block text-[11px] text-[#908fa0] mb-1">End Time</label>
              <input
                v-model="form.endTime"
                type="time"
                class="w-full h-9 px-3 bg-[#141b2b] text-white text-xs rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
              />
            </div>
          </div>
        </div>

        <!-- Recurrence Options (for FIXED) -->
        <div
          v-if="form.planType === PlanType.FIXED"
          class="space-y-3 p-3.5 rounded-xl bg-[#070e1d] border border-[#8083ff]/30"
        >
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label class="block text-[11px] font-semibold text-[#c7c4d7] mb-1">Repeat Schedule</label>
              <select
                v-model="form.recurrenceRule"
                class="w-full h-9 px-3 bg-[#141b2b] text-white text-xs rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#8083ff]"
              >
                <option :value="PlanRecurrence.DAILY">Every Day</option>
                <option :value="PlanRecurrence.WEEKDAYS">Weekdays (Mon–Fri)</option>
                <option :value="PlanRecurrence.WEEKLY">Specific Days of Week</option>
                <option :value="PlanRecurrence.MONTHLY">Monthly (Same Day)</option>
              </select>
            </div>
            <div v-if="form.recurrenceRule === PlanRecurrence.WEEKLY">
              <label class="block text-[11px] font-semibold text-[#c7c4d7] mb-1">Select Days</label>
              <div class="flex flex-wrap gap-1">
                <button
                  v-for="day in weekDays"
                  :key="day"
                  type="button"
                  class="px-2 py-1 rounded text-[10px] font-bold border transition-all"
                  :class="
                    form.recurrenceDays.includes(day)
                      ? 'bg-[#8083ff] text-white border-[#8083ff]'
                      : 'bg-[#141b2b] text-[#908fa0] border-[#232a3a] hover:text-white'
                  "
                  @click="toggleRecurrenceDay(day)"
                >
                  {{ day }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Optional Project, Priority & Telegram 15m Alert -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Linked Project</label>
            <select
              v-model="form.projectId"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
            >
              <option value="">Personal (No Project)</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Priority</label>
            <select
              v-model="form.priority"
              class="w-full h-10 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
            >
              <option :value="TaskPriority.LOW">Low</option>
              <option :value="TaskPriority.MEDIUM">Medium</option>
              <option :value="TaskPriority.HIGH">High</option>
              <option :value="TaskPriority.URGENT">Urgent</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Telegram Alert</label>
            <div class="flex items-center gap-2 h-10 px-3 bg-[#070e1d] rounded-xl border border-[#232a3a]">
              <input
                v-model="form.telegramAlertEnabled"
                type="checkbox"
                class="rounded accent-[#4edea3]"
              />
              <select
                v-model.number="form.reminderMinutes"
                :disabled="!form.telegramAlertEnabled"
                class="bg-transparent text-white text-xs focus:outline-none flex-1 disabled:opacity-40"
              >
                <option :value="5" class="bg-[#141b2b]">5 min before</option>
                <option :value="15" class="bg-[#141b2b]">15 min before</option>
                <option :value="30" class="bg-[#141b2b]">30 min before</option>
                <option :value="60" class="bg-[#141b2b]">1 hour before</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Description / Notes -->
        <div>
          <label class="block text-xs font-semibold text-[#c7c4d7] mb-1">Notes / Agenda</label>
          <textarea
            v-model="form.description"
            rows="2"
            placeholder="Topics to study, research links, or agenda details..."
            class="w-full p-3 bg-[#070e1d] text-white placeholder-[#908fa0] text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#c0c1ff]"
          ></textarea>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#232a3a]">
          <button
            type="button"
            class="px-4 py-2 text-xs font-medium text-[#c7c4d7] hover:text-white transition-colors"
            @click="$emit('close')"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8083ff] to-[#4cd7f6] text-white text-xs font-semibold hover:opacity-95 transition-all disabled:opacity-50"
          >
            {{ submitting ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  PlanCategory,
  PlanRecurrence,
  PlanStatus,
  PlanType,
  type CreatePlanDto,
  type PlanDto,
} from '~/model_dto/plan.dto';
import type { ProjectDto } from '~/model_dto/project.dto';
import { TaskPriority } from '~/model_dto/task.dto';

const props = defineProps<{
  open: boolean;
  editingPlan?: PlanDto | null;
  initialDate?: string;
  initialStartTime?: string;
  projects: ProjectDto[];
  submitting?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreatePlanDto];
}>();

const categories = [
  { value: PlanCategory.STUDY, label: 'Study', color: '#8083ff' },
  { value: PlanCategory.RESEARCH, label: 'Research', color: '#4cd7f6' },
  { value: PlanCategory.PROJECT, label: 'Project', color: '#4edea3' },
  { value: PlanCategory.MEETING, label: 'Meeting', color: '#f59e0b' },
  { value: PlanCategory.PERSONAL, label: 'Personal', color: '#c084fc' },
];

const colorPalette = ['#8083ff', '#4cd7f6', '#4edea3', '#f59e0b', '#c084fc', '#fb7185'];
const weekDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const getDefaultEndTime = (start: string) => {
  const [hStr, mStr] = start.split(':');
  const h = (Number(hStr) + 1) % 24;
  return `${String(h).padStart(2, '0')}:${mStr || '00'}`;
};

const form = ref({
  title: '',
  description: '',
  planType: PlanType.UPCOMING,
  category: PlanCategory.STUDY,
  priority: TaskPriority.MEDIUM,
  color: '#8083ff',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  startTime: '19:00',
  endTime: '20:00',
  isAllDay: false,
  recurrenceRule: PlanRecurrence.NONE,
  recurrenceDays: ['MON', 'WED', 'FRI'] as string[],
  recurrenceEndDate: '',
  projectId: '',
  reminderMinutes: 15,
  telegramAlertEnabled: true,
});

watch(
  () => [props.open, props.editingPlan, props.initialDate, props.initialStartTime],
  () => {
    if (!props.open) return;

    if (props.editingPlan) {
      const p = props.editingPlan;
      form.value = {
        title: p.title,
        description: p.description || '',
        planType: p.planType,
        category: p.category,
        priority: p.priority,
        color: p.color || '#8083ff',
        startDate: p.startDate,
        endDate: p.endDate || p.startDate,
        startTime: p.startTime || '19:00',
        endTime: p.endTime || '20:00',
        isAllDay: p.isAllDay,
        recurrenceRule: p.recurrenceRule,
        recurrenceDays: p.recurrenceDays?.length ? [...p.recurrenceDays] : ['MON', 'WED', 'FRI'],
        recurrenceEndDate: p.recurrenceEndDate || '',
        projectId: p.projectId || '',
        reminderMinutes: p.reminderMinutes ?? 15,
        telegramAlertEnabled: p.telegramAlertEnabled ?? true,
      };
    } else {
      const baseDate = props.initialDate || new Date().toISOString().slice(0, 10);
      const baseStart = props.initialStartTime || '19:00';
      form.value = {
        title: '',
        description: '',
        planType: PlanType.UPCOMING,
        category: PlanCategory.STUDY,
        priority: TaskPriority.MEDIUM,
        color: '#8083ff',
        startDate: baseDate,
        endDate: baseDate,
        startTime: baseStart,
        endTime: getDefaultEndTime(baseStart),
        isAllDay: false,
        recurrenceRule: PlanRecurrence.NONE,
        recurrenceDays: ['MON', 'WED', 'FRI'],
        recurrenceEndDate: '',
        projectId: '',
        reminderMinutes: 15,
        telegramAlertEnabled: true,
      };
    }
  },
  { immediate: true },
);

const selectPlanType = (type: PlanType) => {
  form.value.planType = type;
  if (type === PlanType.FIXED) {
    if (form.value.recurrenceRule === PlanRecurrence.NONE) {
      form.value.recurrenceRule = PlanRecurrence.WEEKLY;
    }
  } else {
    form.value.recurrenceRule = PlanRecurrence.NONE;
  }
};

const selectCategory = (cat: PlanCategory, color: string) => {
  form.value.category = cat;
  form.value.color = color;
};

const toggleRecurrenceDay = (day: string) => {
  const idx = form.value.recurrenceDays.indexOf(day);
  if (idx >= 0) {
    if (form.value.recurrenceDays.length > 1) {
      form.value.recurrenceDays.splice(idx, 1);
    }
  } else {
    form.value.recurrenceDays.push(day);
  }
};

const handleSubmit = () => {
  if (!form.value.title.trim()) return;
  const payload: CreatePlanDto = {
    title: form.value.title.trim(),
    description: form.value.description.trim() || null,
    planType: form.value.planType,
    category: form.value.category,
    priority: form.value.priority,
    color: form.value.color,
    startDate: form.value.startDate,
    endDate:
      form.value.planType === PlanType.UPCOMING
        ? form.value.endDate || form.value.startDate
        : form.value.startDate,
    startTime: form.value.isAllDay ? null : form.value.startTime,
    endTime: form.value.isAllDay ? null : form.value.endTime,
    isAllDay: form.value.isAllDay,
    recurrenceRule:
      form.value.planType === PlanType.FIXED
        ? form.value.recurrenceRule
        : PlanRecurrence.NONE,
    recurrenceDays:
      form.value.planType === PlanType.FIXED &&
      form.value.recurrenceRule === PlanRecurrence.WEEKLY
        ? form.value.recurrenceDays
        : null,
    recurrenceEndDate:
      form.value.planType === PlanType.FIXED && form.value.recurrenceEndDate
        ? form.value.recurrenceEndDate
        : null,
    projectId: form.value.projectId || null,
    status: props.editingPlan?.status || PlanStatus.UPCOMING,
    reminderMinutes: form.value.reminderMinutes,
    telegramAlertEnabled: form.value.telegramAlertEnabled,
  };
  emit('submit', payload);
};
</script>
