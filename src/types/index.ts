export interface User {
  id: string
  displayName: string
  email: string
  timezone: string
  preferences: {
    pomodoroLength: number
    defaultFocusMinutes: number
  }
  createdAt: Date
}

export interface Task {
  id: string
  userId: string
  title: string
  estMinutes: number
  dateISO: string
  status: 'pending' | 'done' | 'skipped' | 'active'
  priority: 'low' | 'medium' | 'high'
  createdAt: Date
  linkedGoalId: string | null
  // New fields for timeline scheduling
  startTimeISO: string | null
  endTimeISO: string | null
  // Time tracking
  actualMinutesSpent: number
  isTracking: boolean
  trackingStartedAt: string | null
  // Recurring task fields
  isRecurring: boolean
  recurrence: RecurrenceRule | null
  recurringParentId: string | null // Reference to original recurring task
}

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'custom'
  interval: number // Every X days/weeks
  daysOfWeek?: number[] // 0=Sunday, 1=Monday, etc. (for weekly)
  endDate?: string // Optional end date (YYYY-MM-DD)
}

export interface WeeklyGoal {
  id: string
  userId: string
  title: string
  weekStartISO: string
  targetMinutes: number
  progressMinutes: number
  createdAt: Date
}

export interface FocusSession {
  id: string
  userId: string
  taskId: string
  startedAt: Date
  endedAt: Date | null
  durationMinutes: number
  completed: boolean
}

export interface AIScheduleItem {
  id: string
  startTimeISO: string
  endTimeISO: string
  rationale?: string
}

export type TaskFormData = Omit<
  Task,
  'id' | 'userId' | 'createdAt' | 'status' | 'startTimeISO' | 'endTimeISO' | 'actualMinutesSpent' | 'isTracking' | 'trackingStartedAt' | 'recurringParentId'
>

export type WeeklyGoalFormData = Omit<WeeklyGoal, 'id' | 'userId' | 'createdAt' | 'progressMinutes'>

// Timeline constants
export const TIMELINE_START_HOUR = 5 // 5 AM
export const TIMELINE_END_HOUR = 23 // 11 PM
export const SLOT_INTERVAL_MINUTES = 15

// Generate time slots from 5 AM to 11 PM
export function generateTimeSlots(): string[] {
  const slots: string[] = []
  for (let hour = TIMELINE_START_HOUR; hour <= TIMELINE_END_HOUR; hour++) {
    for (let minute = 0; minute < 60; minute += SLOT_INTERVAL_MINUTES) {
      if (hour === TIMELINE_END_HOUR && minute > 0) break
      const h = hour.toString().padStart(2, '0')
      const m = minute.toString().padStart(2, '0')
      slots.push(`${h}:${m}`)
    }
  }
  return slots
}

export const TIME_SLOTS = generateTimeSlots()

// Analytics Types
export interface DailyStats {
  dateISO: string
  totalTasks: number
  completedTasks: number
  skippedTasks: number
  estimatedMinutes: number
  actualMinutes: number
  completionRate: number
  focusSessionCount: number
  focusMinutes: number
}

export interface WeeklyStats {
  weekStartISO: string
  weekEndISO: string
  dailyStats: DailyStats[]
  totalTasks: number
  completedTasks: number
  skippedTasks: number
  estimatedMinutes: number
  actualMinutes: number
  completionRate: number
  avgDailyCompletionRate: number
  focusSessionCount: number
  focusMinutes: number
  goalsProgress: GoalProgress[]
}

export interface GoalProgress {
  goalId: string
  title: string
  targetMinutes: number
  progressMinutes: number
  progressPercent: number
  linkedTasksCount: number
  completedTasksCount: number
}

export interface PriorityBreakdown {
  priority: 'low' | 'medium' | 'high'
  count: number
  completedCount: number
  estimatedMinutes: number
  actualMinutes: number
}

export interface ProductivityScore {
  overall: number // 0-100
  completionScore: number // Based on task completion rate
  timeAccuracyScore: number // Based on estimate vs actual
  focusScore: number // Based on focus session usage
  consistencyScore: number // Based on daily activity consistency
}

export interface HeatmapData {
  date: string
  value: number // 0-4 intensity level
  completedTasks: number
  totalMinutes: number
}

export interface AnalyticsSummary {
  period: 'week' | 'month' | 'all'
  currentStreak: number // Consecutive days with completed tasks
  longestStreak: number
  mostProductiveDay: string | null
  avgTasksPerDay: number
  avgMinutesPerDay: number
  totalTasksCompleted: number
  totalMinutesWorked: number
  improvementFromLastPeriod: number // Percentage change
}
