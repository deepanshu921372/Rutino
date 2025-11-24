import {
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type {
  Task,
  WeeklyGoal,
  FocusSession,
  DailyStats,
  WeeklyStats,
  GoalProgress,
  PriorityBreakdown,
  ProductivityScore,
  HeatmapData,
  AnalyticsSummary,
} from '@/types'
import {
  format,
  subDays,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  parseISO,
  isWithinInterval,
  differenceInDays,
} from 'date-fns'

// Helper to convert Firestore timestamp to Date
function convertTimestamp(timestamp: Timestamp | null): Date {
  return timestamp?.toDate() || new Date()
}

// Fetch all tasks for a user within a date range
// Note: We fetch all user tasks and filter client-side to avoid composite index requirements
export async function getTasksInRange(
  userId: string,
  startDateISO: string,
  endDateISO: string
): Promise<Task[]> {
  const q = query(
    collection(db, 'tasks'),
    where('userId', '==', userId)
  )

  const snapshot = await getDocs(q)
  const allTasks = snapshot.docs.map((doc) => ({
    id: doc.id,
    startTimeISO: null,
    endTimeISO: null,
    actualMinutesSpent: 0,
    isTracking: false,
    trackingStartedAt: null,
    ...doc.data(),
    createdAt: convertTimestamp(doc.data().createdAt),
  })) as Task[]

  // Filter by date range client-side
  return allTasks
    .filter((task) => task.dateISO >= startDateISO && task.dateISO <= endDateISO)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO))
}

// Fetch all focus sessions for a user within a date range
// Note: We fetch all user sessions and filter client-side to avoid composite index requirements
export async function getFocusSessionsInRange(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<FocusSession[]> {
  const q = query(
    collection(db, 'focusSessions'),
    where('userId', '==', userId)
  )

  const snapshot = await getDocs(q)
  const allSessions = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    startedAt: convertTimestamp(doc.data().startedAt),
    endedAt: doc.data().endedAt ? convertTimestamp(doc.data().endedAt) : null,
  })) as FocusSession[]

  // Filter by date range client-side
  return allSessions
    .filter((session) => session.startedAt >= startDate && session.startedAt <= endDate)
    .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())
}

// Calculate daily stats for a specific date
export function calculateDailyStats(
  tasks: Task[],
  focusSessions: FocusSession[],
  dateISO: string
): DailyStats {
  const dayTasks = tasks.filter((t) => t.dateISO === dateISO)
  const dayDate = parseISO(dateISO)
  const dayStart = new Date(dayDate.setHours(0, 0, 0, 0))
  const dayEnd = new Date(dayDate.setHours(23, 59, 59, 999))

  const daySessions = focusSessions.filter((s) =>
    isWithinInterval(s.startedAt, { start: dayStart, end: dayEnd })
  )

  const totalTasks = dayTasks.length
  const completedTasks = dayTasks.filter((t) => t.status === 'done').length
  const skippedTasks = dayTasks.filter((t) => t.status === 'skipped').length
  const estimatedMinutes = dayTasks.reduce((sum, t) => sum + t.estMinutes, 0)
  const actualMinutes = dayTasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0)
  const focusSessionCount = daySessions.length
  const focusMinutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0)

  return {
    dateISO,
    totalTasks,
    completedTasks,
    skippedTasks,
    estimatedMinutes,
    actualMinutes,
    completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    focusSessionCount,
    focusMinutes,
  }
}

// Calculate weekly stats
export async function calculateWeeklyStats(
  userId: string,
  weekStartDate: Date
): Promise<WeeklyStats> {
  const weekStart = startOfWeek(weekStartDate, { weekStartsOn: 1 }) // Monday
  const weekEnd = endOfWeek(weekStartDate, { weekStartsOn: 1 })

  const startISO = format(weekStart, 'yyyy-MM-dd')
  const endISO = format(weekEnd, 'yyyy-MM-dd')

  const [tasks, focusSessions, goals] = await Promise.all([
    getTasksInRange(userId, startISO, endISO),
    getFocusSessionsInRange(userId, weekStart, weekEnd),
    getWeeklyGoalsForAnalytics(userId),
  ])

  const days = eachDayOfInterval({ start: weekStart, end: weekEnd })
  const dailyStats = days.map((day) =>
    calculateDailyStats(tasks, focusSessions, format(day, 'yyyy-MM-dd'))
  )

  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.status === 'done').length
  const skippedTasks = tasks.filter((t) => t.status === 'skipped').length
  const estimatedMinutes = tasks.reduce((sum, t) => sum + t.estMinutes, 0)
  const actualMinutes = tasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0)
  const focusSessionCount = focusSessions.length
  const focusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0)

  const goalsProgress = calculateGoalsProgress(goals, tasks)

  const avgDailyCompletionRate =
    dailyStats.reduce((sum, d) => sum + d.completionRate, 0) / dailyStats.length

  return {
    weekStartISO: startISO,
    weekEndISO: endISO,
    dailyStats,
    totalTasks,
    completedTasks,
    skippedTasks,
    estimatedMinutes,
    actualMinutes,
    completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    avgDailyCompletionRate,
    focusSessionCount,
    focusMinutes,
    goalsProgress,
  }
}

// Fetch weekly goals for analytics
// Note: We sort client-side to avoid composite index requirements
async function getWeeklyGoalsForAnalytics(userId: string): Promise<WeeklyGoal[]> {
  const q = query(
    collection(db, 'weeklyGoals'),
    where('userId', '==', userId)
  )

  const snapshot = await getDocs(q)
  const goals = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: convertTimestamp(doc.data().createdAt),
  })) as WeeklyGoal[]

  // Sort client-side
  return goals.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

// Calculate progress for each goal
function calculateGoalsProgress(goals: WeeklyGoal[], tasks: Task[]): GoalProgress[] {
  return goals.map((goal) => {
    const linkedTasks = tasks.filter((t) => t.linkedGoalId === goal.id)
    const completedLinkedTasks = linkedTasks.filter((t) => t.status === 'done')

    return {
      goalId: goal.id,
      title: goal.title,
      targetMinutes: goal.targetMinutes,
      progressMinutes: goal.progressMinutes,
      progressPercent:
        goal.targetMinutes > 0 ? Math.min((goal.progressMinutes / goal.targetMinutes) * 100, 100) : 0,
      linkedTasksCount: linkedTasks.length,
      completedTasksCount: completedLinkedTasks.length,
    }
  })
}

// Calculate priority breakdown
export function calculatePriorityBreakdown(tasks: Task[]): PriorityBreakdown[] {
  const priorities: Array<'low' | 'medium' | 'high'> = ['high', 'medium', 'low']

  return priorities.map((priority) => {
    const priorityTasks = tasks.filter((t) => t.priority === priority)
    const completedTasks = priorityTasks.filter((t) => t.status === 'done')

    return {
      priority,
      count: priorityTasks.length,
      completedCount: completedTasks.length,
      estimatedMinutes: priorityTasks.reduce((sum, t) => sum + t.estMinutes, 0),
      actualMinutes: priorityTasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0),
    }
  })
}

// Calculate productivity score (0-100)
export function calculateProductivityScore(
  tasks: Task[],
  focusSessions: FocusSession[],
  dailyStats: DailyStats[]
): ProductivityScore {
  // Completion Score (0-100): Based on task completion rate
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.status === 'done').length
  const completionScore = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  // Time Accuracy Score (0-100): How close actual time is to estimated
  // Only calculate if there's actual time data, otherwise 0
  const tasksWithTime = tasks.filter((t) => t.estMinutes > 0 && t.actualMinutesSpent > 0)
  let timeAccuracyScore = 0
  if (tasksWithTime.length > 0) {
    const avgAccuracy =
      tasksWithTime.reduce((sum, t) => {
        const ratio = t.actualMinutesSpent / t.estMinutes
        // Perfect score at ratio = 1, decreases as ratio goes above or below
        return sum + Math.max(0, 100 - Math.abs(ratio - 1) * 50)
      }, 0) / tasksWithTime.length
    timeAccuracyScore = avgAccuracy
  }

  // Focus Score (0-100): Based on focus session usage
  const totalEstimatedMinutes = tasks.reduce((sum, t) => sum + t.estMinutes, 0)
  const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0)
  const focusScore =
    totalEstimatedMinutes > 0
      ? Math.min((totalFocusMinutes / totalEstimatedMinutes) * 100, 100)
      : 0

  // Consistency Score (0-100): Based on daily activity with completed tasks
  const activeDays = dailyStats.filter((d) => d.completedTasks > 0).length
  const totalDays = dailyStats.length
  const consistencyScore = totalDays > 0 ? (activeDays / totalDays) * 100 : 0

  // Overall Score: Weighted average
  const overall =
    completionScore * 0.4 + timeAccuracyScore * 0.2 + focusScore * 0.2 + consistencyScore * 0.2

  return {
    overall: Math.round(overall),
    completionScore: Math.round(completionScore),
    timeAccuracyScore: Math.round(timeAccuracyScore),
    focusScore: Math.round(focusScore),
    consistencyScore: Math.round(consistencyScore),
  }
}

// Generate heatmap data for the last N days
export async function generateHeatmapData(
  userId: string,
  days: number = 365
): Promise<HeatmapData[]> {
  const endDate = new Date()
  const startDate = subDays(endDate, days - 1)

  const startISO = format(startDate, 'yyyy-MM-dd')
  const endISO = format(endDate, 'yyyy-MM-dd')

  const tasks = await getTasksInRange(userId, startISO, endISO)

  // Group tasks by date
  const tasksByDate = new Map<string, Task[]>()
  tasks.forEach((task) => {
    const existing = tasksByDate.get(task.dateISO) || []
    tasksByDate.set(task.dateISO, [...existing, task])
  })

  // Generate heatmap data for each day
  const allDays = eachDayOfInterval({ start: startDate, end: endDate })
  return allDays.map((day) => {
    const dateISO = format(day, 'yyyy-MM-dd')
    const dayTasks = tasksByDate.get(dateISO) || []
    const completedTasks = dayTasks.filter((t) => t.status === 'done').length
    const totalMinutes = dayTasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0)

    // Calculate intensity level (0-4)
    let value = 0
    if (completedTasks > 0) {
      if (completedTasks >= 8 || totalMinutes >= 240) value = 4
      else if (completedTasks >= 5 || totalMinutes >= 180) value = 3
      else if (completedTasks >= 3 || totalMinutes >= 120) value = 2
      else value = 1
    }

    return {
      date: dateISO,
      value,
      completedTasks,
      totalMinutes,
    }
  })
}

// Calculate analytics summary
export async function calculateAnalyticsSummary(
  userId: string,
  period: 'week' | 'month' | 'all' = 'week'
): Promise<AnalyticsSummary> {
  const endDate = new Date()
  let startDate: Date
  let previousStartDate: Date
  let previousEndDate: Date

  switch (period) {
    case 'week':
      startDate = subDays(endDate, 6)
      previousEndDate = subDays(startDate, 1)
      previousStartDate = subDays(previousEndDate, 6)
      break
    case 'month':
      startDate = subDays(endDate, 29)
      previousEndDate = subDays(startDate, 1)
      previousStartDate = subDays(previousEndDate, 29)
      break
    case 'all':
    default:
      startDate = subDays(endDate, 364)
      previousEndDate = subDays(startDate, 1)
      previousStartDate = subDays(previousEndDate, 364)
      break
  }

  const startISO = format(startDate, 'yyyy-MM-dd')
  const endISO = format(endDate, 'yyyy-MM-dd')
  const prevStartISO = format(previousStartDate, 'yyyy-MM-dd')
  const prevEndISO = format(previousEndDate, 'yyyy-MM-dd')

  const [currentTasks, previousTasks] = await Promise.all([
    getTasksInRange(userId, startISO, endISO),
    getTasksInRange(userId, prevStartISO, prevEndISO),
  ])

  // Calculate current period stats
  const currentCompleted = currentTasks.filter((t) => t.status === 'done').length
  const currentMinutes = currentTasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0)
  const daysInPeriod = differenceInDays(endDate, startDate) + 1

  // Calculate previous period stats
  const previousCompleted = previousTasks.filter((t) => t.status === 'done').length

  // Calculate improvement percentage
  const improvementFromLastPeriod =
    previousCompleted > 0 ? ((currentCompleted - previousCompleted) / previousCompleted) * 100 : 0

  // Calculate streaks
  const { currentStreak, longestStreak, mostProductiveDay } = calculateStreaks(currentTasks)

  return {
    period,
    currentStreak,
    longestStreak,
    mostProductiveDay,
    avgTasksPerDay: currentCompleted / daysInPeriod,
    avgMinutesPerDay: currentMinutes / daysInPeriod,
    totalTasksCompleted: currentCompleted,
    totalMinutesWorked: currentMinutes,
    improvementFromLastPeriod: Math.round(improvementFromLastPeriod),
  }
}

// Calculate streaks from tasks
function calculateStreaks(tasks: Task[]): {
  currentStreak: number
  longestStreak: number
  mostProductiveDay: string | null
} {
  // Group completed tasks by date
  const tasksByDate = new Map<string, number>()
  tasks
    .filter((t) => t.status === 'done')
    .forEach((task) => {
      const count = tasksByDate.get(task.dateISO) || 0
      tasksByDate.set(task.dateISO, count + 1)
    })

  // Find most productive day
  let mostProductiveDay: string | null = null
  let maxTasks = 0
  tasksByDate.forEach((count, date) => {
    if (count > maxTasks) {
      maxTasks = count
      mostProductiveDay = date
    }
  })

  // Calculate current streak (consecutive days up to today with completed tasks)
  let currentStreak = 0
  const today = new Date()
  let checkDate = today

  while (true) {
    const dateISO = format(checkDate, 'yyyy-MM-dd')
    if (tasksByDate.has(dateISO) && tasksByDate.get(dateISO)! > 0) {
      currentStreak++
      checkDate = subDays(checkDate, 1)
    } else {
      break
    }
  }

  // Calculate longest streak
  const sortedDates = Array.from(tasksByDate.keys()).sort()
  let longestStreak = 0
  let tempStreak = 0
  let prevDate: Date | null = null

  for (const dateStr of sortedDates) {
    const date = parseISO(dateStr)
    if (prevDate && differenceInDays(date, prevDate) === 1) {
      tempStreak++
    } else {
      tempStreak = 1
    }
    longestStreak = Math.max(longestStreak, tempStreak)
    prevDate = date
  }

  return { currentStreak, longestStreak, mostProductiveDay }
}

// Get all analytics data in one call
export async function getFullAnalytics(userId: string): Promise<{
  weeklyStats: WeeklyStats
  priorityBreakdown: PriorityBreakdown[]
  productivityScore: ProductivityScore
  heatmapData: HeatmapData[]
  summary: AnalyticsSummary
}> {
  const today = new Date()

  const [weeklyStats, heatmapData, summary] = await Promise.all([
    calculateWeeklyStats(userId, today),
    generateHeatmapData(userId, 365),
    calculateAnalyticsSummary(userId, 'week'),
  ])

  // Get tasks for the current week for priority breakdown
  const endDate = new Date()
  const startDate = subDays(endDate, 29) // Last 30 days for better breakdown
  const startISO = format(startDate, 'yyyy-MM-dd')
  const endISO = format(endDate, 'yyyy-MM-dd')

  const [tasks, focusSessions] = await Promise.all([
    getTasksInRange(userId, startISO, endISO),
    getFocusSessionsInRange(userId, startDate, endDate),
  ])

  const priorityBreakdown = calculatePriorityBreakdown(tasks)

  // Recalculate daily stats for productivity score
  const days = eachDayOfInterval({ start: startDate, end: endDate })
  const dailyStats = days.map((day) =>
    calculateDailyStats(tasks, focusSessions, format(day, 'yyyy-MM-dd'))
  )

  const productivityScore = calculateProductivityScore(tasks, focusSessions, dailyStats)

  return {
    weeklyStats,
    priorityBreakdown,
    productivityScore,
    heatmapData,
    summary,
  }
}
