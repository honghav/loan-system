<template>
  <div class="space-y-5">
    <!-- Top Google-Calendar-Style Toolbar -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#232a3a]">
      <!-- Left: Navigation & Date Title -->
      <div class="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          class="flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#8083ff] to-[#4cd7f6] text-white font-semibold text-xs shadow-md hover:opacity-95 active:scale-95 transition-all"
          @click="openCreateModal()"
        >
          <span class="material-symbols-outlined text-[17px]">add</span>
          <span>Create Plan</span>
        </button>

        <button
          type="button"
          class="h-9 px-3.5 rounded-xl bg-[#141b2b] border border-[#232a3a] text-white hover:border-[#4cd7f6] text-xs font-semibold transition-colors"
          @click="goToday"
        >
          Today
        </button>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="w-8 h-8 rounded-lg bg-[#141b2b] border border-[#232a3a] flex items-center justify-center text-[#c7c4d7] hover:text-white"
            @click="navigatePeriod(-1)"
          >
            <span class="material-symbols-outlined text-[18px]">chevron_left</span>
          </button>
          <button
            type="button"
            class="w-8 h-8 rounded-lg bg-[#141b2b] border border-[#232a3a] flex items-center justify-center text-[#c7c4d7] hover:text-white"
            @click="navigatePeriod(1)"
          >
            <span class="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>

        <h1 class="text-lg sm:text-xl font-bold text-white tracking-tight ml-1">
          {{ headerPeriodLabel }}
        </h1>
      </div>

      <!-- Right: Streak/Hours, Telegram Alerts & 4-View Switcher -->
      <div class="flex flex-wrap items-center gap-2.5">
        <!-- Study / Research Streak & Hours Pill -->
        <div
          v-if="stats"
          class="flex items-center gap-2.5 h-9 px-3 rounded-xl bg-[#141b2b] border border-[#232a3a] text-[11px]"
          title="Weekly Study & Research hours and daily check-in streak"
        >
          <span class="text-[#f59e0b] font-bold flex items-center gap-1">
            <span class="material-symbols-outlined text-[15px]">local_fire_department</span>
            {{ stats.currentStreakDays }}d streak
          </span>
          <span class="text-[#232a3a]">|</span>
          <span class="text-[#4cd7f6] font-mono font-semibold">
            {{ formatHours(stats.weeklyStudyResearchMinutes) }}h / wk
          </span>
        </div>

        <!-- Telegram 15m Alert Button -->
        <button
          type="button"
          class="flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all"
          :class="
            telegramSetting?.chatId && telegramSetting?.isEnabled
              ? 'bg-[#4edea3]/10 border-[#4edea3]/40 text-[#4edea3] hover:bg-[#4edea3]/20'
              : 'bg-[#141b2b] border-[#232a3a] text-[#c7c4d7] hover:border-[#4cd7f6] hover:text-white'
          "
          @click="isTelegramModalOpen = true"
        >
          <span class="material-symbols-outlined text-[16px]">
            {{ telegramSetting?.chatId ? 'notifications_active' : 'notification_add' }}
          </span>
          <span class="hidden sm:inline">
            {{ telegramSetting?.chatId ? 'Telegram 15m On' : 'Link Telegram' }}
          </span>
        </button>

        <!-- View Mode Switcher: Month / Week / Day / List Data -->
        <div class="flex items-center p-1 rounded-xl bg-[#141b2b] border border-[#232a3a]">
          <button
            v-for="mode in viewModes"
            :key="mode.id"
            type="button"
            class="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1"
            :class="
              viewMode === mode.id
                ? 'bg-[#8083ff] text-white shadow'
                : 'text-[#908fa0] hover:text-white'
            "
            @click="viewMode = mode.id"
          >
            <span class="material-symbols-outlined text-[15px] hidden sm:inline">{{ mode.icon }}</span>
            <span>{{ mode.label }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Conflict / Toast Notification Banner -->
    <div
      v-if="bannerMsg"
      class="p-3 rounded-xl border text-xs flex items-center justify-between gap-3"
      :class="
        bannerWarning
          ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
          : 'bg-[#4edea3]/10 border-[#4edea3]/30 text-[#4edea3]'
      "
    >
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-[17px]">
          {{ bannerWarning ? 'warning' : 'check_circle' }}
        </span>
        <span>{{ bannerMsg }}</span>
      </div>
      <button type="button" class="text-white/70 hover:text-white" @click="bannerMsg = ''">
        <span class="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>

    <!-- Main Layout: Google Calendar Left Sidebar + Calendar/List Canvas -->
    <div class="flex flex-col lg:flex-row gap-5 items-start">
      <!-- Left Sidebar: Mini Calendar + Filters -->
      <aside class="w-full lg:w-64 shrink-0 space-y-4">
        <!-- Mini Month Calendar -->
        <div class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-3 shadow-xl">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-white">{{ miniMonthLabel }}</span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="w-6 h-6 rounded hover:bg-[#191f2f] flex items-center justify-center text-[#908fa0] hover:text-white"
                @click="shiftMiniMonth(-1)"
              >
                <span class="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              <button
                type="button"
                class="w-6 h-6 rounded hover:bg-[#191f2f] flex items-center justify-center text-[#908fa0] hover:text-white"
                @click="shiftMiniMonth(1)"
              >
                <span class="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-7 text-center text-[10px] font-semibold text-[#908fa0]">
            <span v-for="d in ['S', 'M', 'T', 'W', 'T', 'F', 'S']" :key="d">{{ d }}</span>
          </div>

          <div class="grid grid-cols-7 gap-0.5 text-center text-[11px]">
            <button
              v-for="cell in miniCalendarCells"
              :key="cell.dateStr"
              type="button"
              class="h-7 w-7 mx-auto rounded-full flex items-center justify-center transition-all"
              :class="[
                cell.dateStr === selectedDateStr
                  ? 'bg-[#8083ff] text-white font-bold shadow'
                  : cell.dateStr === todayStr
                    ? 'border border-[#4cd7f6] text-[#4cd7f6] font-bold'
                    : cell.inMonth
                      ? 'text-[#dce2f7] hover:bg-[#191f2f]'
                      : 'text-[#908fa0]/40 hover:bg-[#191f2f]/50',
              ]"
              @click="selectDateFromMini(cell.dateStr)"
            >
              {{ cell.day }}
            </button>
          </div>
        </div>

        <!-- Today Progress Summary -->
        <div
          v-if="stats"
          class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-2.5 shadow-xl"
        >
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-white">Today's Progress</span>
            <span class="font-mono text-[#4edea3] font-semibold">
              {{ stats.todayCompletedCount }}/{{ stats.todayScheduledCount }}
            </span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-[#2e3545] overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-[#8083ff] to-[#4edea3] rounded-full transition-all"
              :style="{
                width: `${
                  stats.todayScheduledCount
                    ? Math.round((stats.todayCompletedCount / stats.todayScheduledCount) * 100)
                    : 0
                }%`,
              }"
            ></div>
          </div>
          <div class="flex items-center justify-between text-[11px] text-[#908fa0]">
            <span>{{ stats.fixedPlansCount }} Fixed</span>
            <span>{{ stats.upcomingPlansCount }} Upcoming</span>
          </div>
        </div>

        <!-- Plan Type & Category Filters -->
        <div class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-4 shadow-xl">
          <div class="space-y-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-[#908fa0]">Plan Types</span>
            <label class="flex items-center gap-2 text-xs text-[#dce2f7] cursor-pointer">
              <input v-model="enabledTypes.FIXED" type="checkbox" class="rounded accent-[#8083ff]" />
              <span>Fixed (Study / Research)</span>
            </label>
            <label class="flex items-center gap-2 text-xs text-[#dce2f7] cursor-pointer">
              <input v-model="enabledTypes.UPCOMING" type="checkbox" class="rounded accent-[#4cd7f6]" />
              <span>Upcoming Plans</span>
            </label>
          </div>

          <div class="space-y-2 pt-2 border-t border-[#232a3a]">
            <span class="text-[10px] font-bold uppercase tracking-wider text-[#908fa0]">Categories</span>
            <label
              v-for="cat in categoryList"
              :key="cat.value"
              class="flex items-center gap-2 text-xs text-[#dce2f7] cursor-pointer"
            >
              <input
                v-model="enabledCategories[cat.value]"
                type="checkbox"
                class="rounded"
                :style="{ accentColor: cat.color }"
              />
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: cat.color }"></span>
              <span>{{ cat.label }}</span>
            </label>
          </div>

          <!-- Project Tasks Overlay Toggle -->
          <div class="space-y-2.5 pt-2 border-t border-[#232a3a]">
            <label class="flex items-center justify-between text-xs text-[#dce2f7] cursor-pointer">
              <span class="flex items-center gap-1.5 font-medium">
                <span class="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
                Project Tasks (Due)
              </span>
              <input
                v-model="showProjectTasks"
                type="checkbox"
                class="rounded accent-amber-400"
                @change="loadCalendarFeed"
              />
            </label>

            <select
              v-model="filterProjectId"
              class="w-full h-8 px-2.5 bg-[#070e1d] text-white text-[11px] rounded-lg border border-[#232a3a] focus:outline-none focus:border-[#4cd7f6]"
              @change="onProjectFilterChange"
            >
              <option value="">All Projects</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
        </div>
      </aside>

      <!-- Main Calendar / List Content -->
      <section class="flex-1 min-w-0 w-full">
        <!-- 1. MONTH VIEW -->
        <div
          v-if="viewMode === 'month'"
          class="rounded-2xl bg-[#141b2b] border border-[#232a3a] overflow-hidden shadow-2xl"
        >
          <div class="grid grid-cols-7 border-b border-[#232a3a] bg-[#0c1322]/70">
            <div
              v-for="d in ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']"
              :key="d"
              class="py-2.5 text-center text-[10px] font-bold tracking-wider text-[#908fa0]"
            >
              {{ d }}
            </div>
          </div>

          <div class="grid grid-cols-7 auto-rows-[minmax(105px,auto)] sm:auto-rows-[minmax(122px,auto)] divide-x divide-y divide-[#232a3a]/70">
            <div
              v-for="cell in monthGridCells"
              :key="cell.dateStr"
              class="p-1.5 sm:p-2 flex flex-col gap-1 transition-colors cursor-pointer group"
              :class="[
                cell.inMonth ? 'bg-[#141b2b]' : 'bg-[#0c1322]/50 opacity-55',
                cell.dateStr === selectedDateStr ? 'ring-1 ring-inset ring-[#8083ff]/60' : '',
                'hover:bg-[#191f2f]/80',
              ]"
              @click="openCreateModal(cell.dateStr)"
            >
              <div class="flex items-center justify-between">
                <span
                  class="w-6 h-6 rounded-full text-[11px] flex items-center justify-center font-semibold"
                  :class="
                    cell.dateStr === todayStr
                      ? 'bg-[#4cd7f6] text-[#070e1d] font-bold'
                      : 'text-[#dce2f7]'
                  "
                >
                  {{ cell.day }}
                </span>
                <span class="opacity-0 group-hover:opacity-100 material-symbols-outlined text-[14px] text-[#908fa0]">
                  add
                </span>
              </div>

              <!-- Event Chips (Plans) -->
              <div class="space-y-1 overflow-hidden">
                <button
                  v-for="occ in getVisibleMonthOccurrences(cell.dateStr).slice(0, 3)"
                  :key="occ.occurrenceKey"
                  type="button"
                  class="w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium truncate flex items-center gap-1 transition-opacity hover:opacity-90"
                  :style="{
                    backgroundColor: occ.color + '29',
                    borderLeft: `3px solid ${occ.color}`,
                    color: '#f1f5f9',
                  }"
                  :class="{ 'line-through opacity-60': occ.log?.status === 'COMPLETED' }"
                  @click.stop="openDetailModal(occ)"
                >
                  <span v-if="occ.planType === PlanType.FIXED" class="material-symbols-outlined text-[11px] shrink-0">repeat</span>
                  <span v-if="!occ.isAllDay && occ.startTime" class="font-mono opacity-80 shrink-0">{{ occ.startTime }}</span>
                  <span class="truncate">{{ occ.title }}</span>
                </button>

                <!-- Project Tasks Due Chips -->
                <NuxtLink
                  v-for="task in getDayTasks(cell.dateStr).slice(0, 2)"
                  :key="task.id"
                  :to="`/kanban?projectId=${task.projectId}`"
                  class="block w-full text-left px-1.5 py-0.5 rounded text-[10px] font-medium truncate bg-amber-500/15 border-l-2 border-amber-400 text-amber-200 hover:bg-amber-500/25"
                  @click.stop
                >
                  ✓ {{ task.title }}
                </NuxtLink>

                <button
                  v-if="getVisibleMonthOccurrences(cell.dateStr).length > 3"
                  type="button"
                  class="text-[10px] text-[#c0c1ff] hover:underline px-1"
                  @click.stop="jumpToDayView(cell.dateStr)"
                >
                  +{{ getVisibleMonthOccurrences(cell.dateStr).length - 3 }} more
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. WEEK VIEW (Google Calendar Time-Grid) -->
        <div
          v-else-if="viewMode === 'week'"
          class="rounded-2xl bg-[#141b2b] border border-[#232a3a] overflow-hidden shadow-2xl"
        >
          <!-- Week Header -->
          <div class="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[#232a3a] bg-[#0c1322]/80">
            <div class="py-3 text-center text-[10px] text-[#908fa0] font-mono">TIME</div>
            <button
              v-for="day in weekDaysList"
              :key="day.dateStr"
              type="button"
              class="py-2.5 text-center border-l border-[#232a3a]/60 hover:bg-[#191f2f]"
              @click="jumpToDayView(day.dateStr)"
            >
              <div class="text-[10px] uppercase font-bold text-[#908fa0]">{{ day.shortDay }}</div>
              <div
                class="w-7 h-7 mx-auto mt-0.5 rounded-full flex items-center justify-center text-xs font-bold"
                :class="
                  day.dateStr === todayStr
                    ? 'bg-[#4cd7f6] text-[#070e1d]'
                    : 'text-white'
                "
              >
                {{ day.dayNum }}
              </div>
            </button>
          </div>

          <!-- All-day & Due Tasks Strip -->
          <div class="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[#232a3a] bg-[#0c1322]/40 min-h-[34px]">
            <div class="px-1 py-1.5 text-[9px] text-center text-[#908fa0] font-semibold">ALL DAY</div>
            <div
              v-for="day in weekDaysList"
              :key="`allday-${day.dateStr}`"
              class="p-1 border-l border-[#232a3a]/60 space-y-1"
            >
              <button
                v-for="occ in getAllDayOccurrences(day.dateStr)"
                :key="occ.occurrenceKey"
                type="button"
                class="w-full text-left px-1.5 py-0.5 rounded text-[10px] truncate text-white font-medium"
                :style="{ backgroundColor: occ.color + '44', borderLeft: `2px solid ${occ.color}` }"
                @click="openDetailModal(occ)"
              >
                {{ occ.title }}
              </button>
              <NuxtLink
                v-for="task in getDayTasks(day.dateStr)"
                :key="task.id"
                :to="`/kanban?projectId=${task.projectId}`"
                class="block px-1.5 py-0.5 rounded text-[10px] truncate bg-amber-500/20 text-amber-200 border-l-2 border-amber-400"
              >
                Task: {{ task.title }}
              </NuxtLink>
            </div>
          </div>

          <!-- Scrollable Hourly Time Grid (05:00 - 23:00) -->
          <div class="overflow-y-auto max-h-[640px] relative">
            <div class="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] relative">
              <!-- Hours Column -->
              <div class="divide-y divide-[#232a3a]/50">
                <div
                  v-for="hour in gridHours"
                  :key="hour"
                  class="h-12 pr-2 pt-1 text-right text-[10px] font-mono text-[#908fa0]"
                >
                  {{ formatHourLabel(hour) }}
                </div>
              </div>

              <!-- 7 Day Columns -->
              <div
                v-for="day in weekDaysList"
                :key="`col-${day.dateStr}`"
                class="relative border-l border-[#232a3a]/60"
              >
                <!-- Clickable Hour Slots -->
                <div
                  v-for="hour in gridHours"
                  :key="`${day.dateStr}-${hour}`"
                  class="h-12 border-b border-[#232a3a]/40 hover:bg-[#8083ff]/10 cursor-pointer transition-colors"
                  @click="openCreateModal(day.dateStr, `${String(hour).padStart(2, '0')}:00`)"
                ></div>

                <!-- Live Current Time Line -->
                <div
                  v-if="day.dateStr === todayStr && currentTimeTopPx !== null"
                  class="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                  :style="{ top: `${currentTimeTopPx}px` }"
                >
                  <span class="w-2 h-2 rounded-full bg-rose-500 -ml-1"></span>
                  <div class="flex-1 h-[2px] bg-rose-500"></div>
                </div>

                <!-- Positioned Timed Plan Blocks -->
                <button
                  v-for="occ in getTimedOccurrences(day.dateStr)"
                  :key="occ.occurrenceKey"
                  type="button"
                  class="absolute left-1 right-1 z-10 rounded-lg px-2 py-1 text-left overflow-hidden shadow-md hover:brightness-110 transition-all"
                  :style="getTimeBlockStyle(occ)"
                  @click.stop="openDetailModal(occ)"
                >
                  <div class="flex items-center justify-between gap-1 text-[10px] font-bold text-white truncate">
                    <span class="truncate">{{ occ.title }}</span>
                    <span v-if="occ.log?.status === 'COMPLETED'" class="text-[#4edea3]">✓</span>
                  </div>
                  <div class="text-[9px] font-mono text-white/80 truncate">
                    {{ occ.startTime }}–{{ occ.endTime || '' }}
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. DAY VIEW -->
        <div
          v-else-if="viewMode === 'day'"
          class="grid grid-cols-1 xl:grid-cols-3 gap-5"
        >
          <!-- Day Hourly Schedule -->
          <div class="xl:col-span-2 rounded-2xl bg-[#141b2b] border border-[#232a3a] overflow-hidden shadow-2xl">
            <div class="px-4 py-3 border-b border-[#232a3a] bg-[#0c1322]/70 flex items-center justify-between">
              <span class="text-xs font-bold text-white">{{ selectedDateStr }} Schedule</span>
              <button
                type="button"
                class="text-xs text-[#4cd7f6] hover:underline font-semibold"
                @click="openCreateModal(selectedDateStr)"
              >
                + Add to this day
              </button>
            </div>

            <div class="overflow-y-auto max-h-[640px] relative">
              <div class="grid grid-cols-[64px_1fr] relative">
                <div class="divide-y divide-[#232a3a]/50">
                  <div
                    v-for="hour in gridHours"
                    :key="hour"
                    class="h-12 pr-2 pt-1 text-right text-[10px] font-mono text-[#908fa0]"
                  >
                    {{ formatHourLabel(hour) }}
                  </div>
                </div>

                <div class="relative border-l border-[#232a3a]/60">
                  <div
                    v-for="hour in gridHours"
                    :key="`day-${hour}`"
                    class="h-12 border-b border-[#232a3a]/40 hover:bg-[#8083ff]/10 cursor-pointer"
                    @click="openCreateModal(selectedDateStr, `${String(hour).padStart(2, '0')}:00`)"
                  ></div>

                  <div
                    v-if="selectedDateStr === todayStr && currentTimeTopPx !== null"
                    class="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                    :style="{ top: `${currentTimeTopPx}px` }"
                  >
                    <span class="w-2.5 h-2.5 rounded-full bg-rose-500 -ml-1"></span>
                    <div class="flex-1 h-[2px] bg-rose-500"></div>
                  </div>

                  <button
                    v-for="occ in getTimedOccurrences(selectedDateStr)"
                    :key="occ.occurrenceKey"
                    type="button"
                    class="absolute left-2 right-2 z-10 rounded-xl px-3 py-1.5 text-left overflow-hidden shadow-lg hover:brightness-110 transition-all"
                    :style="getTimeBlockStyle(occ)"
                    @click.stop="openDetailModal(occ)"
                  >
                    <div class="flex items-center justify-between gap-2 text-xs font-bold text-white">
                      <span class="truncate">{{ occ.title }}</span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-black/30">
                        {{ occ.planType }} • {{ occ.category }}
                      </span>
                    </div>
                    <div class="text-[11px] font-mono text-white/85">
                      {{ occ.startTime }} – {{ occ.endTime || '' }}
                      <span v-if="occ.log?.status === 'COMPLETED'" class="ml-2 text-[#4edea3] font-sans font-bold">
                        ✓ Completed
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Day Agenda & Tasks Sidebar -->
          <div class="space-y-4">
            <div class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-3 shadow-xl">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[#908fa0]">
                Day Agenda ({{ getVisibleMonthOccurrences(selectedDateStr).length }})
              </h3>
              <div v-if="!getVisibleMonthOccurrences(selectedDateStr).length" class="text-xs text-[#908fa0] py-4 text-center">
                No plans scheduled for this date.
              </div>
              <div v-else class="space-y-2.5">
                <div
                  v-for="occ in getVisibleMonthOccurrences(selectedDateStr)"
                  :key="occ.occurrenceKey"
                  class="p-3 rounded-xl bg-[#070e1d] border border-[#232a3a] hover:border-[#8083ff]/50 cursor-pointer space-y-1"
                  @click="openDetailModal(occ)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-white truncate">{{ occ.title }}</span>
                    <span
                      class="w-2.5 h-2.5 rounded-full shrink-0"
                      :style="{ backgroundColor: occ.color }"
                    ></span>
                  </div>
                  <div class="flex items-center justify-between text-[11px] text-[#908fa0]">
                    <span class="font-mono">
                      {{ occ.isAllDay ? 'All Day' : `${occ.startTime} – ${occ.endTime || ''}` }}
                    </span>
                    <span :class="occ.log?.status === 'COMPLETED' ? 'text-[#4edea3] font-semibold' : ''">
                      {{ occ.log?.status === 'COMPLETED' ? '✓ Done' : occ.category }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="showProjectTasks"
              class="p-4 rounded-2xl bg-[#141b2b] border border-[#232a3a] space-y-3 shadow-xl"
            >
              <h3 class="text-xs font-bold uppercase tracking-wider text-amber-400">
                Project Tasks Due ({{ getDayTasks(selectedDateStr).length }})
              </h3>
              <div v-if="!getDayTasks(selectedDateStr).length" class="text-xs text-[#908fa0] py-3 text-center">
                No project tasks due on this date.
              </div>
              <div v-else class="space-y-2">
                <NuxtLink
                  v-for="task in getDayTasks(selectedDateStr)"
                  :key="task.id"
                  :to="`/kanban?projectId=${task.projectId}`"
                  class="block p-2.5 rounded-xl bg-[#070e1d] border border-amber-500/30 hover:border-amber-400 text-xs space-y-1"
                >
                  <div class="font-semibold text-white truncate">{{ task.title }}</div>
                  <div class="text-[10px] text-amber-300 flex justify-between">
                    <span>{{ task.projectName || 'Project' }}</span>
                    <span>{{ task.status }}</span>
                  </div>
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. LIST DATA VIEW -->
        <PlanListTable
          v-else
          :plans="listPlans"
          :meta="listMeta"
          :loading="listLoading"
          @filter-change="handleListFilterChange"
          @page-change="handleListPageChange"
          @create="openCreateModal()"
          @edit="openEditModalFromPlan"
          @delete="handleDeletePlan"
          @quick-check-in="handleQuickCheckIn"
        />
      </section>
    </div>

    <!-- Create / Edit Plan Modal -->
    <PlanFormModal
      :open="isFormModalOpen"
      :editing-plan="editingPlan"
      :initial-date="modalInitialDate"
      :initial-start-time="modalInitialStartTime"
      :projects="projects"
      :submitting="submitting"
      @close="isFormModalOpen = false"
      @submit="handleSavePlan"
    />

    <!-- Detail & Daily Check-In Modal -->
    <PlanDetailModal
      :open="isDetailModalOpen"
      :occurrence="selectedOccurrence"
      :busy="submitting"
      @close="isDetailModalOpen = false"
      @edit="openEditModalById"
      @delete="handleDeletePlan"
      @check-in="handleCheckIn"
      @convert-to-task="handleConvertToTask"
    />

    <!-- Telegram 15-Min Alert Settings Modal -->
    <PlanTelegramModal
      :open="isTelegramModalOpen"
      :setting="telegramSetting"
      :saving="telegramSaving"
      :testing="telegramTesting"
      :feedback-msg="telegramFeedback"
      :feedback-error="telegramFeedbackError"
      @close="isTelegramModalOpen = false"
      @refresh="loadTelegramSetting"
      @save="handleSaveTelegramSetting"
      @test="handleTestTelegram"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import PlanFormModal from '~/components/plans/PlanFormModal.vue';
import PlanDetailModal from '~/components/plans/PlanDetailModal.vue';
import PlanTelegramModal from '~/components/plans/PlanTelegramModal.vue';
import PlanListTable from '~/components/plans/PlanListTable.vue';
import {
  PlanCategory,
  PlanLogStatus,
  PlanType,
  type CalendarTaskItemDto,
  type CheckInPlanDto,
  type CreatePlanDto,
  type PlanDto,
  type PlanNotificationSettingDto,
  type PlanOccurrenceDto,
  type PlanStatsDto,
  type UpdateNotificationSettingDto,
} from '~/model_dto/plan.dto';
import type { ProjectDto } from '~/model_dto/project.dto';
import type { MetaDto } from '~/model_dto/api.dto';
import { usePlanService } from '~/composables/usePlanService';
import { useProjectService } from '~/composables/useProjectService';

useSeoMeta({ title: 'Planner & Calendar - PPM' });

const planService = usePlanService();
const projectService = useProjectService();

const formatLocalDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalDate = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (dateStr: string, delta: number) => {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + delta);
  return formatLocalDate(d);
};

const todayStr = formatLocalDate(new Date());
const selectedDateStr = ref(todayStr);
const miniMonthCursor = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const viewMode = ref<'month' | 'week' | 'day' | 'list'>('month');

const viewModes = [
  { id: 'month' as const, label: 'Month', icon: 'calendar_view_month' },
  { id: 'week' as const, label: 'Week', icon: 'calendar_view_week' },
  { id: 'day' as const, label: 'Day', icon: 'calendar_view_day' },
  { id: 'list' as const, label: 'List Data', icon: 'view_list' },
];

const categoryList = [
  { value: PlanCategory.STUDY, label: 'Study', color: '#8083ff' },
  { value: PlanCategory.RESEARCH, label: 'Research', color: '#4cd7f6' },
  { value: PlanCategory.PROJECT, label: 'Project', color: '#4edea3' },
  { value: PlanCategory.MEETING, label: 'Meeting', color: '#f59e0b' },
  { value: PlanCategory.PERSONAL, label: 'Personal', color: '#c084fc' },
];

const enabledTypes = reactive({
  FIXED: true,
  UPCOMING: true,
});

const enabledCategories = reactive<Record<string, boolean>>({
  STUDY: true,
  RESEARCH: true,
  PROJECT: true,
  MEETING: true,
  PERSONAL: true,
});

const showProjectTasks = ref(true);
const filterProjectId = ref('');

const projects = ref<ProjectDto[]>([]);
const occurrences = ref<PlanOccurrenceDto[]>([]);
const calendarTasks = ref<CalendarTaskItemDto[]>([]);
const stats = ref<PlanStatsDto | null>(null);
const telegramSetting = ref<PlanNotificationSettingDto | null>(null);

// List Data view state
const listPlans = ref<PlanDto[]>([]);
const listMeta = ref<MetaDto | null>(null);
const listLoading = ref(false);
const listQuery = reactive({
  search: '',
  planType: '',
  category: '',
  status: '',
  page: 1,
});

// Modals & feedback
const isFormModalOpen = ref(false);
const editingPlan = ref<PlanDto | null>(null);
const modalInitialDate = ref(todayStr);
const modalInitialStartTime = ref('19:00');
const submitting = ref(false);

const isDetailModalOpen = ref(false);
const selectedOccurrence = ref<PlanOccurrenceDto | null>(null);

const isTelegramModalOpen = ref(false);
const telegramSaving = ref(false);
const telegramTesting = ref(false);
const telegramFeedback = ref('');
const telegramFeedbackError = ref(false);

const bannerMsg = ref('');
const bannerWarning = ref(false);

// Grid hours 05:00 -> 23:00 (48px per hour)
const GRID_START_HOUR = 5;
const HOUR_HEIGHT_PX = 48;
const gridHours = Array.from({ length: 19 }, (_, i) => GRID_START_HOUR + i);

const nowTick = ref(new Date());
let tickInterval: ReturnType<typeof setInterval> | null = null;

const currentTimeTopPx = computed(() => {
  const h = nowTick.value.getHours();
  const m = nowTick.value.getMinutes();
  if (h < GRID_START_HOUR) return null;
  return ((h - GRID_START_HOUR) * 60 + m) * (HOUR_HEIGHT_PX / 60);
});

const formatHourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
const formatHours = (mins: number) => (mins / 60).toFixed(1);

// Mini Calendar
const miniMonthLabel = computed(() =>
  miniMonthCursor.value.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
);

const buildMonthCells = (year: number, month: number) => {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    cells.push({
      dateStr: formatLocalDate(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month,
    });
  }
  return cells;
};

const miniCalendarCells = computed(() =>
  buildMonthCells(miniMonthCursor.value.getFullYear(), miniMonthCursor.value.getMonth()),
);

const selectedDateObj = computed(() => parseLocalDate(selectedDateStr.value));

const monthGridCells = computed(() =>
  buildMonthCells(selectedDateObj.value.getFullYear(), selectedDateObj.value.getMonth()),
);

const weekDaysList = computed(() => {
  const d = parseLocalDate(selectedDateStr.value);
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(sunday);
    cur.setDate(sunday.getDate() + i);
    return {
      dateStr: formatLocalDate(cur),
      shortDay: cur.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: cur.getDate(),
    };
  });
});

const headerPeriodLabel = computed(() => {
  const d = selectedDateObj.value;
  if (viewMode.value === 'month') {
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  if (viewMode.value === 'week') {
    const first = parseLocalDate(weekDaysList.value[0].dateStr);
    const last = parseLocalDate(weekDaysList.value[6].dateStr);
    return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
  if (viewMode.value === 'day') {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return 'All Plans & List Data';
});

const visibleRange = computed(() => {
  if (viewMode.value === 'month') {
    const cells = monthGridCells.value;
    return { fromDate: cells[0].dateStr, toDate: cells[cells.length - 1].dateStr };
  }
  if (viewMode.value === 'week') {
    return {
      fromDate: weekDaysList.value[0].dateStr,
      toDate: weekDaysList.value[6].dateStr,
    };
  }
  return { fromDate: selectedDateStr.value, toDate: selectedDateStr.value };
});

const filteredOccurrences = computed(() =>
  occurrences.value.filter((occ) => {
    if (occ.planType === PlanType.FIXED && !enabledTypes.FIXED) return false;
    if (occ.planType === PlanType.UPCOMING && !enabledTypes.UPCOMING) return false;
    if (!enabledCategories[occ.category]) return false;
    return true;
  }),
);

const getVisibleMonthOccurrences = (dateStr: string) =>
  filteredOccurrences.value.filter((o) => o.occurrenceDate === dateStr);

const getAllDayOccurrences = (dateStr: string) =>
  filteredOccurrences.value.filter(
    (o) => o.occurrenceDate === dateStr && (o.isAllDay || !o.startTime),
  );

const getTimedOccurrences = (dateStr: string) =>
  filteredOccurrences.value.filter(
    (o) => o.occurrenceDate === dateStr && !o.isAllDay && !!o.startTime,
  );

const getDayTasks = (dateStr: string) =>
  showProjectTasks.value
    ? calendarTasks.value.filter((t) => t.occurrenceDate === dateStr)
    : [];

const getTimeBlockStyle = (occ: PlanOccurrenceDto) => {
  const [sh, sm] = (occ.startTime || '09:00').split(':').map(Number);
  const [eh, em] = (occ.endTime || `${String((sh + 1) % 24).padStart(2, '0')}:00`)
    .split(':')
    .map(Number);

  const startMin = Math.max(0, (sh - GRID_START_HOUR) * 60 + sm);
  const rawDur = eh * 60 + em - (sh * 60 + sm);
  const durMin = Math.max(30, rawDur > 0 ? rawDur : 60);

  return {
    top: `${startMin * (HOUR_HEIGHT_PX / 60)}px`,
    height: `${durMin * (HOUR_HEIGHT_PX / 60)}px`,
    backgroundColor: `${occ.color}36`,
    borderLeft: `4px solid ${occ.color}`,
  };
};

// Actions & Loaders
const loadProjects = async () => {
  try {
    const res = await projectService.getProjects({ limit: 50 });
    projects.value = res.data;
  } catch (err) {
    console.error('Failed to load projects:', err);
  }
};

const loadStats = async () => {
  try {
    stats.value = await planService.getPlanStats();
  } catch (err) {
    console.error('Failed to load plan stats:', err);
  }
};

const loadTelegramSetting = async () => {
  try {
    telegramSetting.value = await planService.getNotificationSettings();
  } catch (err) {
    console.error('Failed to load telegram settings:', err);
  }
};

const loadCalendarFeed = async () => {
  try {
    const res = await planService.getCalendarFeed({
      fromDate: visibleRange.value.fromDate,
      toDate: visibleRange.value.toDate,
      includeTasks: showProjectTasks.value,
      projectId: filterProjectId.value || undefined,
    });
    occurrences.value = res.occurrences;
    calendarTasks.value = res.tasks;
  } catch (err) {
    console.error('Failed to load calendar feed:', err);
  }
};

const loadListPlans = async () => {
  listLoading.value = true;
  try {
    const res = await planService.getPlans({
      search: listQuery.search || undefined,
      planType: (listQuery.planType as PlanType) || undefined,
      category: (listQuery.category as PlanCategory) || undefined,
      status: (listQuery.status as any) || undefined,
      projectId: filterProjectId.value || undefined,
      page: listQuery.page,
      limit: 15,
    });
    listPlans.value = res.data;
    listMeta.value = res.meta;
  } catch (err) {
    console.error('Failed to load plans list:', err);
  } finally {
    listLoading.value = false;
  }
};

const refreshAll = async () => {
  await Promise.all([loadCalendarFeed(), loadStats(), loadListPlans()]);
};

watch([visibleRange, viewMode], () => {
  if (viewMode.value === 'list') {
    loadListPlans();
  } else {
    loadCalendarFeed();
  }
});

onMounted(async () => {
  tickInterval = setInterval(() => {
    nowTick.value = new Date();
  }, 60_000);
  await Promise.all([loadProjects(), loadTelegramSetting(), refreshAll()]);
});

onUnmounted(() => {
  if (tickInterval) clearInterval(tickInterval);
});

const goToday = () => {
  selectedDateStr.value = todayStr;
  miniMonthCursor.value = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
};

const shiftMiniMonth = (delta: number) => {
  miniMonthCursor.value = new Date(
    miniMonthCursor.value.getFullYear(),
    miniMonthCursor.value.getMonth() + delta,
    1,
  );
};

const selectDateFromMini = (dateStr: string) => {
  selectedDateStr.value = dateStr;
  if (viewMode.value === 'list') viewMode.value = 'day';
};

const jumpToDayView = (dateStr: string) => {
  selectedDateStr.value = dateStr;
  viewMode.value = 'day';
};

const navigatePeriod = (dir: number) => {
  const cur = parseLocalDate(selectedDateStr.value);
  if (viewMode.value === 'month') {
    cur.setMonth(cur.getMonth() + dir);
    selectedDateStr.value = formatLocalDate(cur);
    miniMonthCursor.value = new Date(cur.getFullYear(), cur.getMonth(), 1);
  } else if (viewMode.value === 'week') {
    selectedDateStr.value = addDays(selectedDateStr.value, dir * 7);
  } else {
    selectedDateStr.value = addDays(selectedDateStr.value, dir);
  }
};

const onProjectFilterChange = () => {
  if (viewMode.value === 'list') loadListPlans();
  else loadCalendarFeed();
};

const handleListFilterChange = (f: {
  search: string;
  planType: string;
  category: string;
  status: string;
}) => {
  listQuery.search = f.search;
  listQuery.planType = f.planType;
  listQuery.category = f.category;
  listQuery.status = f.status;
  listQuery.page = 1;
  loadListPlans();
};

const handleListPageChange = (page: number) => {
  listQuery.page = page;
  loadListPlans();
};

// Modals
const openCreateModal = (dateStr?: string, startTime?: string) => {
  editingPlan.value = null;
  modalInitialDate.value = dateStr || selectedDateStr.value;
  modalInitialStartTime.value = startTime || '19:00';
  isFormModalOpen.value = true;
};

const openEditModalFromPlan = (plan: PlanDto) => {
  editingPlan.value = plan;
  isFormModalOpen.value = true;
};

const openEditModalById = async (planId: string) => {
  isDetailModalOpen.value = false;
  try {
    editingPlan.value = await planService.getPlanById(planId);
    isFormModalOpen.value = true;
  } catch (err) {
    console.error('Failed to load plan for editing:', err);
  }
};

const openDetailModal = (occ: PlanOccurrenceDto) => {
  selectedOccurrence.value = occ;
  isDetailModalOpen.value = true;
};

const handleSavePlan = async (payload: CreatePlanDto) => {
  submitting.value = true;
  try {
    const res = editingPlan.value
      ? await planService.updatePlan(editingPlan.value.id, payload)
      : await planService.createPlan(payload);

    isFormModalOpen.value = false;
    if (res.conflicts?.length) {
      bannerWarning.value = true;
      bannerMsg.value = `Saved "${res.data.title}", but it overlaps with: ${res.conflicts.map((c) => c.title).join(', ')}.`;
    } else {
      bannerWarning.value = false;
      bannerMsg.value = `Plan "${res.data.title}" saved successfully.`;
    }
    await refreshAll();
  } catch (err: any) {
    bannerWarning.value = true;
    bannerMsg.value = err?.data?.message || 'Failed to save plan.';
  } finally {
    submitting.value = false;
  }
};

const handleDeletePlan = async (planId: string) => {
  if (!confirm('Delete this plan permanently?')) return;
  try {
    await planService.deletePlan(planId);
    isDetailModalOpen.value = false;
    bannerWarning.value = false;
    bannerMsg.value = 'Plan deleted.';
    await refreshAll();
  } catch (err: any) {
    bannerWarning.value = true;
    bannerMsg.value = err?.data?.message || 'Failed to delete plan.';
  }
};

const handleCheckIn = async (planId: string, dto: CheckInPlanDto) => {
  submitting.value = true;
  try {
    await planService.checkInPlan(planId, dto);
    isDetailModalOpen.value = false;
    bannerWarning.value = false;
    bannerMsg.value = `Check-in recorded for ${dto.occurrenceDate}!`;
    await refreshAll();
  } catch (err: any) {
    bannerWarning.value = true;
    bannerMsg.value = err?.data?.message || 'Failed to save check-in.';
  } finally {
    submitting.value = false;
  }
};

const handleQuickCheckIn = async (plan: PlanDto) => {
  await handleCheckIn(plan.id, {
    occurrenceDate: todayStr,
    status: PlanLogStatus.COMPLETED,
  });
};

const handleConvertToTask = async (planId: string, projectId: string) => {
  try {
    const task = await planService.convertToTask(planId, projectId);
    isDetailModalOpen.value = false;
    bannerWarning.value = false;
    bannerMsg.value = `Converted to Kanban task "${task.title}".`;
  } catch (err: any) {
    bannerWarning.value = true;
    bannerMsg.value = err?.data?.message || 'Could not convert plan to task.';
  }
};

const handleSaveTelegramSetting = async (dto: UpdateNotificationSettingDto) => {
  telegramSaving.value = true;
  telegramFeedback.value = '';
  try {
    telegramSetting.value = await planService.updateNotificationSettings(dto);
    telegramFeedbackError.value = false;
    telegramFeedback.value = 'Telegram notification settings saved!';
  } catch (err: any) {
    telegramFeedbackError.value = true;
    telegramFeedback.value = err?.data?.message || 'Failed to save settings.';
  } finally {
    telegramSaving.value = false;
  }
};

const handleTestTelegram = async (chatId?: string) => {
  telegramTesting.value = true;
  telegramFeedback.value = '';
  try {
    const res = await planService.sendTestNotification(chatId);
    telegramFeedbackError.value = false;
    telegramFeedback.value = res.message;
  } catch (err: any) {
    telegramFeedbackError.value = true;
    telegramFeedback.value = err?.data?.message || 'Failed to send test notification.';
  } finally {
    telegramTesting.value = false;
  }
};
</script>
