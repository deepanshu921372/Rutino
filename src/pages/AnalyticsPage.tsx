import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getFullAnalytics } from '@/lib/analytics'
import { formatMinutes } from '@/lib/utils'
import type {
  WeeklyStats,
  PriorityBreakdown,
  ProductivityScore,
  HeatmapData,
  AnalyticsSummary,
} from '@/types'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { format, parseISO } from 'date-fns'

const COLORS = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#22c55e',
  indigo: '#6366f1',
  purple: '#a855f7',
  blue: '#3b82f6',
  green: '#10b981',
}

const HEATMAP_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']

export default function AnalyticsPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null)
  const [priorityBreakdown, setPriorityBreakdown] = useState<PriorityBreakdown[]>([])
  const [productivityScore, setProductivityScore] = useState<ProductivityScore | null>(null)
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([])
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)

  useEffect(() => {
    const loadAnalytics = async () => {
      if (!user) return

      try {
        const data = await getFullAnalytics(user.uid)
        setWeeklyStats(data.weeklyStats)
        setPriorityBreakdown(data.priorityBreakdown)
        setProductivityScore(data.productivityScore)
        setHeatmapData(data.heatmapData)
        setSummary(data.summary)
      } catch (error) {
        console.error('Error loading analytics:', error)
      } finally {
        setLoading(false)
      }
    }

    loadAnalytics()
  }, [user])

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-1">Track your productivity and progress</p>
      </div>

      {/* Summary Cards */}
      {summary && <SummaryCards summary={summary} />}

      {/* Productivity Score */}
      {productivityScore && <ProductivityScoreCard score={productivityScore} />}

      {/* Weekly Completion Chart */}
      {weeklyStats && <WeeklyCompletionChart weeklyStats={weeklyStats} />}

      {/* Time Tracking Chart */}
      {weeklyStats && <TimeTrackingChart weeklyStats={weeklyStats} />}

      {/* Priority Breakdown */}
      {priorityBreakdown.length > 0 && <PriorityBreakdownChart breakdown={priorityBreakdown} />}

      {/* Goals Progress */}
      {weeklyStats && weeklyStats.goalsProgress.length > 0 && (
        <GoalsProgressSection goals={weeklyStats.goalsProgress} />
      )}

      {/* Activity Heatmap */}
      {heatmapData.length > 0 && <ActivityHeatmap data={heatmapData} />}
    </div>
  )
}

// Summary Cards Component
function SummaryCards({ summary }: { summary: AnalyticsSummary }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tasks Completed</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary.totalTasksCompleted}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Time Worked</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatMinutes(summary.totalMinutesWorked)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Current Streak</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary.currentStreak} days</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            summary.improvementFromLastPeriod >= 0 ? 'bg-green-100' : 'bg-red-100'
          }`}>
            <svg className={`w-5 h-5 ${
              summary.improvementFromLastPeriod >= 0 ? 'text-green-600' : 'text-red-600'
            }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={
                summary.improvementFromLastPeriod >= 0
                  ? "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  : "M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
              } />
            </svg>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">vs Last Week</p>
            <p className={`text-2xl font-bold ${
              summary.improvementFromLastPeriod >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {summary.improvementFromLastPeriod >= 0 ? '+' : ''}{summary.improvementFromLastPeriod}%
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Productivity Score Card
function ProductivityScoreCard({ score }: { score: ProductivityScore }) {
  const getScoreColor = (value: number) => {
    if (value >= 80) return 'text-green-600'
    if (value >= 60) return 'text-yellow-600'
    if (value >= 40) return 'text-orange-600'
    return 'text-red-600'
  }

  const getScoreGradient = (value: number) => {
    if (value >= 80) return 'from-green-500 to-emerald-500'
    if (value >= 60) return 'from-yellow-500 to-amber-500'
    if (value >= 40) return 'from-orange-500 to-amber-500'
    return 'from-red-500 to-rose-500'
  }

  const scoreItems = [
    { label: 'Completion', value: score.completionScore, description: 'Task completion rate' },
    { label: 'Accuracy', value: score.timeAccuracyScore, description: 'Estimate vs actual time' },
    { label: 'Focus', value: score.focusScore, description: 'Focus session usage' },
    { label: 'Consistency', value: score.consistencyScore, description: 'Daily activity streak' },
  ]

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Productivity Score</h2>

      <div className="flex flex-col md:flex-row items-center gap-8">
        {/* Main Score Circle */}
        <div className="relative">
          <svg className="w-40 h-40 transform -rotate-90">
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="#e5e7eb"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="url(#scoreGradient)"
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${(score.overall / 100) * 440} 440`}
            />
            <defs>
              <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" className={`text-${getScoreGradient(score.overall).split(' ')[0].replace('from-', '')}`} stopColor="currentColor" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className={`text-4xl font-bold ${getScoreColor(score.overall)}`}>{score.overall}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">out of 100</p>
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="flex-1 w-full space-y-4">
          {scoreItems.map((item) => (
            <div key={item.label}>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{item.label}</span>
                <span className={`text-sm font-semibold ${getScoreColor(item.value)}`}>{item.value}</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full bg-gradient-to-r ${getScoreGradient(item.value)}`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Weekly Completion Chart
function WeeklyCompletionChart({ weeklyStats }: { weeklyStats: WeeklyStats }) {
  const chartData = weeklyStats.dailyStats.map((day) => ({
    date: format(parseISO(day.dateISO), 'EEE'),
    fullDate: format(parseISO(day.dateISO), 'MMM d'),
    completed: day.completedTasks,
    total: day.totalTasks,
    completionRate: Math.round(day.completionRate),
  }))

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Weekly Completion Rate</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Tasks completed vs total tasks this week</p>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barGap={8}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
            <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
              formatter={(value: number, name: string) => [
                value,
                name === 'completed' ? 'Completed' : 'Total',
              ]}
              labelFormatter={(label, payload) => payload[0]?.payload?.fullDate || label}
            />
            <Legend />
            <Bar dataKey="total" name="Total" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
            <Bar dataKey="completed" name="Completed" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Weekly Summary */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{weeklyStats.totalTasks}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-green-600">{weeklyStats.completedTasks}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Completed</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-indigo-600">{Math.round(weeklyStats.completionRate)}%</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Completion Rate</p>
        </div>
      </div>
    </div>
  )
}

// Time Tracking Chart
function TimeTrackingChart({ weeklyStats }: { weeklyStats: WeeklyStats }) {
  const chartData = weeklyStats.dailyStats.map((day) => ({
    date: format(parseISO(day.dateISO), 'EEE'),
    fullDate: format(parseISO(day.dateISO), 'MMM d'),
    estimated: day.estimatedMinutes,
    actual: day.actualMinutes,
  }))

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Time Tracking</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Estimated vs actual time spent</p>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${Math.round(value / 60)}h`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
              formatter={(value: number, name: string) => [
                formatMinutes(value),
                name === 'estimated' ? 'Estimated' : 'Actual',
              ]}
              labelFormatter={(label, payload) => payload[0]?.payload?.fullDate || label}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="estimated"
              name="Estimated"
              stroke="#a855f7"
              fill="#f3e8ff"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="actual"
              name="Actual"
              stroke="#6366f1"
              fill="#e0e7ff"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Time Summary */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
        <div className="text-center">
          <p className="text-2xl font-bold text-purple-600">{formatMinutes(weeklyStats.estimatedMinutes)}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Estimated</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-indigo-600">{formatMinutes(weeklyStats.actualMinutes)}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Actual</p>
        </div>
        <div className="text-center">
          <p className={`text-2xl font-bold ${
            weeklyStats.actualMinutes <= weeklyStats.estimatedMinutes ? 'text-green-600' : 'text-orange-600'
          }`}>
            {weeklyStats.estimatedMinutes > 0
              ? Math.round((weeklyStats.actualMinutes / weeklyStats.estimatedMinutes) * 100)
              : 0}%
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Accuracy</p>
        </div>
      </div>
    </div>
  )
}

// Priority Breakdown Chart
function PriorityBreakdownChart({ breakdown }: { breakdown: PriorityBreakdown[] }) {
  const pieData = breakdown.map((item) => ({
    name: item.priority.charAt(0).toUpperCase() + item.priority.slice(1),
    value: item.count,
    color: COLORS[item.priority],
  }))

  // Transform data for stacked bar chart with priority-specific colors
  const barData = breakdown.map((item) => ({
    priority: item.priority.charAt(0).toUpperCase() + item.priority.slice(1),
    completedHigh: item.priority === 'high' ? item.completedCount : 0,
    pendingHigh: item.priority === 'high' ? item.count - item.completedCount : 0,
    completedMedium: item.priority === 'medium' ? item.completedCount : 0,
    pendingMedium: item.priority === 'medium' ? item.count - item.completedCount : 0,
    completedLow: item.priority === 'low' ? item.completedCount : 0,
    pendingLow: item.priority === 'low' ? item.count - item.completedCount : 0,
    total: item.count,
  }))

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Priority Breakdown</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Task distribution by priority level</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Pie Chart */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis dataKey="priority" type="category" tick={{ fontSize: 12 }} width={60} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              {/* High priority bars */}
              <Bar dataKey="completedHigh" name="High (Done)" stackId="a" fill="#ef4444" radius={[0, 0, 0, 0]} />
              <Bar dataKey="pendingHigh" name="High (Pending)" stackId="a" fill="#fca5a5" radius={[0, 4, 4, 0]} />
              {/* Medium priority bars */}
              <Bar dataKey="completedMedium" name="Medium (Done)" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
              <Bar dataKey="pendingMedium" name="Medium (Pending)" stackId="a" fill="#fcd34d" radius={[0, 4, 4, 0]} />
              {/* Low priority bars */}
              <Bar dataKey="completedLow" name="Low (Done)" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="pendingLow" name="Low (Pending)" stackId="a" fill="#86efac" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Priority Stats */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
        {breakdown.map((item) => (
          <div key={item.priority} className="text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: COLORS[item.priority] }} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200 capitalize">{item.priority}</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {item.completedCount}/{item.count}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {item.count > 0 ? Math.round((item.completedCount / item.count) * 100) : 0}% done
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

// Goals Progress Section
function GoalsProgressSection({ goals }: { goals: WeeklyStats['goalsProgress'] }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Goal Progress</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Track your weekly goal achievements</p>

      <div className="space-y-6">
        {goals.map((goal) => (
          <div key={goal.goalId} className="space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="font-medium text-gray-900 dark:text-white">{goal.title}</h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {formatMinutes(goal.progressMinutes)} / {formatMinutes(goal.targetMinutes)}
              </span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${
                  goal.progressPercent >= 100
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                    : goal.progressPercent >= 50
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500'
                    : 'bg-gradient-to-r from-yellow-500 to-orange-500'
                }`}
                style={{ width: `${Math.min(goal.progressPercent, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">
                {goal.completedTasksCount} of {goal.linkedTasksCount} tasks completed
              </span>
              <span className={`font-semibold ${
                goal.progressPercent >= 100 ? 'text-green-600' : 'text-indigo-600'
              }`}>
                {Math.round(goal.progressPercent)}%
              </span>
            </div>
          </div>
        ))}

        {goals.length === 0 && (
          <p className="text-center text-gray-500 dark:text-gray-400 py-4">No goals set for this week</p>
        )}
      </div>
    </div>
  )
}

// Activity Heatmap (GitHub-style)
function ActivityHeatmap({ data }: { data: HeatmapData[] }) {
  // Generate weeks (columns) from the data
  const weeks: HeatmapData[][] = []
  let currentWeek: HeatmapData[] = []

  // Fill initial empty days to start from Sunday
  const firstDate = parseISO(data[0]?.date || format(new Date(), 'yyyy-MM-dd'))
  const firstDayOfWeek = firstDate.getDay()
  for (let i = 0; i < firstDayOfWeek; i++) {
    currentWeek.push({ date: '', value: -1, completedTasks: 0, totalMinutes: 0 })
  }

  data.forEach((day) => {
    currentWeek.push(day)
    if (currentWeek.length === 7) {
      weeks.push(currentWeek)
      currentWeek = []
    }
  })

  // Fill remaining days in the last week
  while (currentWeek.length < 7 && currentWeek.length > 0) {
    currentWeek.push({ date: '', value: -1, completedTasks: 0, totalMinutes: 0 })
  }
  if (currentWeek.length === 7) {
    weeks.push(currentWeek)
  }

  // Get month labels
  const monthLabels: { month: string; weekIndex: number }[] = []
  let lastMonth = ''
  weeks.forEach((week, weekIndex) => {
    const validDay = week.find((d) => d.date)
    if (validDay) {
      const month = format(parseISO(validDay.date), 'MMM')
      if (month !== lastMonth) {
        monthLabels.push({ month, weekIndex })
        lastMonth = month
      }
    }
  })

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  // Take only last 52 weeks for display
  const displayWeeks = weeks.slice(-52)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Activity</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Your productivity over the past year</p>

      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Month labels */}
          <div className="flex mb-2 ml-8">
            {monthLabels.slice(-12).map((label, idx) => (
              <div
                key={idx}
                className="text-xs text-gray-500 dark:text-gray-400"
                style={{ marginLeft: idx === 0 ? 0 : `${(label.weekIndex % 52) * 14}px`, position: 'absolute' }}
              >
                {label.month}
              </div>
            ))}
          </div>

          <div className="flex gap-4 mt-6">
            {/* Day labels */}
            <div className="flex flex-col gap-[2px]">
              {dayLabels.map((day, idx) => (
                <div
                  key={day}
                  className="h-[12px] text-xs text-gray-500 dark:text-gray-400 flex items-center"
                  style={{ visibility: idx % 2 === 1 ? 'visible' : 'hidden' }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Heatmap grid */}
            <div className="flex gap-[2px]">
              {displayWeeks.map((week, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-[2px]">
                  {week.map((day, dayIdx) => (
                    <div
                      key={`${weekIdx}-${dayIdx}`}
                      className="w-[12px] h-[12px] rounded-sm cursor-pointer transition-transform hover:scale-125"
                      style={{
                        backgroundColor: day.value === -1 ? 'transparent' : HEATMAP_COLORS[day.value],
                      }}
                      title={
                        day.date
                          ? `${format(parseISO(day.date), 'MMM d, yyyy')}: ${day.completedTasks} tasks, ${formatMinutes(day.totalMinutes)}`
                          : ''
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-end gap-2 mt-4">
            <span className="text-xs text-gray-500 dark:text-gray-400">Less</span>
            {HEATMAP_COLORS.map((color, idx) => (
              <div
                key={idx}
                className="w-[12px] h-[12px] rounded-sm"
                style={{ backgroundColor: color }}
              />
            ))}
            <span className="text-xs text-gray-500 dark:text-gray-400">More</span>
          </div>
        </div>
      </div>

      {/* Heatmap Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {data.filter((d) => d.value > 0).length}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Active Days</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-green-600">
            {data.reduce((sum, d) => sum + d.completedTasks, 0)}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-indigo-600">
            {formatMinutes(data.reduce((sum, d) => sum + d.totalMinutes, 0))}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Time</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-purple-600">
            {data.length > 0 ? Math.round(data.filter((d) => d.value > 0).length / data.length * 100) : 0}%
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Activity Rate</p>
        </div>
      </div>
    </div>
  )
}
