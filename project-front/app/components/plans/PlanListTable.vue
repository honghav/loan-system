<template>
  <div class="space-y-4">
    <!-- Filter Bar -->
    <div class="p-3.5 rounded-2xl bg-[#141b2b] border border-[#232a3a] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <div class="relative lg:col-span-2">
        <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#908fa0] text-[17px]">search</span>
        <input
          v-model="filters.search"
          type="text"
          placeholder="Search plans, study topics, research notes..."
          class="w-full h-9 pl-9 pr-3 bg-[#070e1d] text-white placeholder-[#908fa0] text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
          @input="$emit('filterChange', filters)"
        />
      </div>

      <select
        v-model="filters.planType"
        class="h-9 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
        @change="$emit('filterChange', filters)"
      >
        <option value="">All Types (Fixed + Upcoming)</option>
        <option :value="PlanType.FIXED">Fixed Routine</option>
        <option :value="PlanType.UPCOMING">Upcoming Plan</option>
      </select>

      <select
        v-model="filters.category"
        class="h-9 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
        @change="$emit('filterChange', filters)"
      >
        <option value="">All Categories</option>
        <option :value="PlanCategory.STUDY">Study</option>
        <option :value="PlanCategory.RESEARCH">Research</option>
        <option :value="PlanCategory.PROJECT">Project</option>
        <option :value="PlanCategory.MEETING">Meeting</option>
        <option :value="PlanCategory.PERSONAL">Personal</option>
      </select>

      <select
        v-model="filters.status"
        class="h-9 px-3 bg-[#070e1d] text-white text-xs rounded-xl border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
        @change="$emit('filterChange', filters)"
      >
        <option value="">All Statuses</option>
        <option :value="PlanStatus.UPCOMING">Upcoming</option>
        <option :value="PlanStatus.IN_PROGRESS">In Progress</option>
        <option :value="PlanStatus.COMPLETED">Completed</option>
        <option :value="PlanStatus.CANCELLED">Cancelled</option>
      </select>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="p-10 text-center text-xs text-[#908fa0]">
      Loading plan list data...
    </div>

    <!-- Empty -->
    <div
      v-else-if="!plans.length"
      class="p-10 text-center rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-3"
    >
      <span class="material-symbols-outlined text-4xl text-[#908fa0]">event_note</span>
      <p class="text-xs text-[#c7c4d7]">No plans match your current filters.</p>
      <button
        type="button"
        class="px-4 py-2 rounded-xl bg-[#8083ff] text-white text-xs font-semibold hover:bg-[#c0c1ff] hover:text-[#0d0096]"
        @click="$emit('create')"
      >
        Create First Plan
      </button>
    </div>

    <!-- Desktop Data Table -->
    <div v-else class="hidden md:block overflow-x-auto rounded-2xl bg-[#141b2b] border border-[#232a3a] shadow-xl">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-[#232a3a] text-[11px] uppercase tracking-wider text-[#908fa0] bg-[#0c1322]/60">
            <th class="py-3 px-4 font-semibold">Plan / Topic</th>
            <th class="py-3 px-3 font-semibold">Type & Category</th>
            <th class="py-3 px-3 font-semibold">Schedule</th>
            <th class="py-3 px-3 font-semibold">Countdown / Repeat</th>
            <th class="py-3 px-3 font-semibold">Telegram</th>
            <th class="py-3 px-3 font-semibold">Status</th>
            <th class="py-3 px-4 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#232a3a]/60">
          <tr
            v-for="plan in plans"
            :key="plan.id"
            class="hover:bg-[#191f2f]/70 transition-colors"
          >
            <td class="py-3 px-4 max-w-[260px]">
              <div class="flex items-start gap-2.5">
                <span
                  class="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                  :style="{ backgroundColor: plan.color || '#8083ff' }"
                ></span>
                <div class="min-w-0">
                  <div class="font-semibold text-white truncate">{{ plan.title }}</div>
                  <div v-if="plan.project?.name" class="text-[11px] text-[#4cd7f6] truncate">
                    {{ plan.project.name }}
                  </div>
                  <div v-else-if="plan.description" class="text-[11px] text-[#908fa0] truncate">
                    {{ plan.description }}
                  </div>
                </div>
              </div>
            </td>

            <td class="py-3 px-3 whitespace-nowrap">
              <div class="flex flex-col gap-1 items-start">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  :class="
                    plan.planType === PlanType.FIXED
                      ? 'bg-[#8083ff]/20 text-[#c0c1ff]'
                      : 'bg-[#4cd7f6]/20 text-[#4cd7f6]'
                  "
                >
                  {{ plan.planType }}
                </span>
                <span class="text-[11px] text-[#c7c4d7]">{{ plan.category }}</span>
              </div>
            </td>

            <td class="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-[#dce2f7]">
              <div>{{ plan.startDate }}</div>
              <div class="text-[#908fa0]">
                {{ plan.isAllDay ? 'All Day' : `${plan.startTime || '--:--'}${plan.endTime ? ' - ' + plan.endTime : ''}` }}
              </div>
            </td>

            <td class="py-3 px-3 whitespace-nowrap">
              <span
                v-if="plan.planType === PlanType.FIXED"
                class="px-2 py-0.5 rounded-lg bg-[#191f2f] border border-[#232a3a] text-[#c0c1ff] text-[11px]"
              >
                {{ formatRepeatLabel(plan) }}
              </span>
              <span
                v-else
                class="px-2 py-0.5 rounded-lg text-[11px] font-semibold"
                :class="getCountdownBadge(plan).cls"
              >
                {{ getCountdownBadge(plan).text }}
              </span>
            </td>

            <td class="py-3 px-3 whitespace-nowrap">
              <span
                v-if="plan.telegramAlertEnabled"
                class="inline-flex items-center gap-1 text-[11px] text-[#4edea3]"
              >
                <span class="material-symbols-outlined text-[14px]">notifications_active</span>
                {{ plan.reminderMinutes }}m
              </span>
              <span v-else class="text-[11px] text-[#908fa0]">Off</span>
            </td>

            <td class="py-3 px-3 whitespace-nowrap">
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                :class="getStatusBadge(plan.status)"
              >
                {{ plan.status }}
              </span>
            </td>

            <td class="py-3 px-4 whitespace-nowrap text-right">
              <div class="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  title="Check-in today"
                  class="p-1.5 rounded-lg bg-[#4edea3]/15 text-[#4edea3] hover:bg-[#4edea3] hover:text-[#070e1d] transition-colors"
                  @click="$emit('quickCheckIn', plan)"
                >
                  <span class="material-symbols-outlined text-[16px]">task_alt</span>
                </button>
                <button
                  type="button"
                  title="Edit plan"
                  class="p-1.5 rounded-lg bg-[#191f2f] text-[#c7c4d7] hover:text-white border border-[#232a3a]"
                  @click="$emit('edit', plan)"
                >
                  <span class="material-symbols-outlined text-[16px]">edit</span>
                </button>
                <button
                  type="button"
                  title="Delete plan"
                  class="p-1.5 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900 hover:text-white border border-red-800/40"
                  @click="$emit('delete', plan.id)"
                >
                  <span class="material-symbols-outlined text-[16px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile Cards -->
    <div v-if="plans.length" class="md:hidden space-y-3">
      <div
        v-for="plan in plans"
        :key="plan.id"
        class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-2.5"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span
              class="w-2.5 h-2.5 rounded-full shrink-0"
              :style="{ backgroundColor: plan.color || '#8083ff' }"
            ></span>
            <h4 class="text-sm font-bold text-white truncate">{{ plan.title }}</h4>
          </div>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" :class="getStatusBadge(plan.status)">
            {{ plan.status }}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-[11px] text-[#c7c4d7]">
          <span class="px-2 py-0.5 rounded bg-[#191f2f]">{{ plan.planType }} • {{ plan.category }}</span>
          <span class="font-mono">{{ plan.startDate }} {{ plan.isAllDay ? 'All Day' : plan.startTime }}</span>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#232a3a]">
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-[#4edea3]/15 text-[#4edea3] text-xs font-semibold"
            @click="$emit('quickCheckIn', plan)"
          >
            Check-In
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-[#191f2f] text-white text-xs"
            @click="$emit('edit', plan)"
          >
            Edit
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg bg-red-950/50 text-red-400 text-xs"
            @click="$emit('delete', plan.id)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div
      v-if="meta && meta.totalPages > 1"
      class="flex items-center justify-between px-2 text-xs text-[#908fa0]"
    >
      <span>Page {{ meta.page }} of {{ meta.totalPages }} ({{ meta.total }} items)</span>
      <div class="flex items-center gap-2">
        <button
          type="button"
          :disabled="meta.page <= 1"
          class="px-3 py-1.5 rounded-lg bg-[#141b2b] border border-[#232a3a] text-white disabled:opacity-40"
          @click="$emit('pageChange', meta.page - 1)"
        >
          Prev
        </button>
        <button
          type="button"
          :disabled="meta.page >= meta.totalPages"
          class="px-3 py-1.5 rounded-lg bg-[#141b2b] border border-[#232a3a] text-white disabled:opacity-40"
          @click="$emit('pageChange', meta.page + 1)"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import {
  PlanCategory,
  PlanRecurrence,
  PlanStatus,
  PlanType,
  type PlanDto,
} from '~/model_dto/plan.dto';
import type { MetaDto } from '~/model_dto/api.dto';

defineProps<{
  plans: PlanDto[];
  meta?: MetaDto | null;
  loading?: boolean;
}>();

defineEmits<{
  filterChange: [filters: { search: string; planType: string; category: string; status: string }];
  pageChange: [page: number];
  create: [];
  edit: [plan: PlanDto];
  delete: [id: string];
  quickCheckIn: [plan: PlanDto];
}>();

const filters = reactive({
  search: '',
  planType: '',
  category: '',
  status: '',
});

const formatRepeatLabel = (plan: PlanDto) => {
  if (plan.recurrenceRule === PlanRecurrence.WEEKLY && plan.recurrenceDays?.length) {
    return `Every ${plan.recurrenceDays.join(', ')}`;
  }
  return plan.recurrenceRule;
};

const getCountdownBadge = (plan: PlanDto) => {
  if (plan.status === PlanStatus.COMPLETED) {
    return { text: 'Completed', cls: 'bg-[#4edea3]/15 text-[#4edea3]' };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  const diffMs =
    new Date(`${plan.startDate}T00:00:00`).getTime() -
    new Date(`${todayStr}T00:00:00`).getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays === 0) return { text: 'Today', cls: 'bg-[#4cd7f6]/20 text-[#4cd7f6]' };
  if (diffDays === 1) return { text: 'Tomorrow', cls: 'bg-[#8083ff]/20 text-[#c0c1ff]' };
  if (diffDays > 1) return { text: `In ${diffDays} days`, cls: 'bg-[#191f2f] text-[#c7c4d7]' };
  return { text: `${Math.abs(diffDays)}d ago`, cls: 'bg-red-950/50 text-red-400' };
};

const getStatusBadge = (status: PlanStatus) => {
  switch (status) {
    case PlanStatus.COMPLETED:
      return 'bg-[#4edea3]/20 text-[#4edea3]';
    case PlanStatus.IN_PROGRESS:
      return 'bg-[#4cd7f6]/20 text-[#4cd7f6]';
    case PlanStatus.CANCELLED:
      return 'bg-red-950/50 text-red-400';
    default:
      return 'bg-[#8083ff]/20 text-[#c0c1ff]';
  }
};
</script>
