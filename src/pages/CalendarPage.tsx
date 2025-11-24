import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getTasksForDateRange } from '@/lib/firestore'
import { getTodayISO } from '@/lib/utils'
import type { Task } from '@/types'
import Loading from '@/components/Loading'

export default function CalendarPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const today = new Date()
    const day = today.getDay()
    const diff = today.getDate() - day // Start on Sunday
    return new Date(today.setDate(diff))
  })

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(currentWeekStart)
    date.setDate(currentWeekStart.getDate() + i)
    return date
  })

  useEffect(() => {
    if (!user) return

    const loadTasks = async () => {
      setIsLoading(true)
      try {
        const startDate = weekDays[0].toISOString().split('T')[0]
        const endDate = weekDays[6].toISOString().split('T')[0]
        const allTasks = await getTasksForDateRange(user.uid, startDate, endDate)
        setTasks(allTasks)
      } catch (error) {
        console.error('Error loading tasks:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadTasks()
  }, [user, currentWeekStart])

  const goToPreviousWeek = () => {
    setCurrentWeekStart(prev => {
      const newDate = new Date(prev)
      newDate.setDate(prev.getDate() - 7)
      return newDate
    })
  }

  const goToNextWeek = () => {
    setCurrentWeekStart(prev => {
      const newDate = new Date(prev)
      newDate.setDate(prev.getDate() + 7)
      return newDate
    })
  }

  const goToToday = () => {
    const today = new Date()
    const day = today.getDay()
    const diff = today.getDate() - day
    setCurrentWeekStart(new Date(today.setDate(diff)))
  }

  const getTasksForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return tasks.filter(t => t.dateISO === dateStr)
  }

  const priorityColors = {
    low: 'bg-gray-100 dark:bg-gray-700 border-l-gray-400',
    medium: 'bg-yellow-50 dark:bg-yellow-900/20 border-l-yellow-500',
    high: 'bg-red-50 dark:bg-red-900/20 border-l-red-500',
  }

  const statusIcons = {
    done: '✓',
    pending: '○',
    skipped: '✕',
    active: '▶',
  }

  if (isLoading) {
    return <Loading />
  }

  const todayStr = getTodayISO()

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendar</h1>
        <div className="flex gap-2">
          <button
            onClick={goToPreviousWeek}
            className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
          >
            ← Previous
          </button>
          <button
            onClick={goToToday}
            className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 rounded-md transition-colors"
          >
            Today
          </button>
          <button
            onClick={goToNextWeek}
            className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((date, index) => {
          const dateStr = date.toISOString().split('T')[0]
          const isToday = dateStr === todayStr
          const dayTasks = getTasksForDate(date)
          const completedCount = dayTasks.filter(t => t.status === 'done').length

          return (
            <div
              key={index}
              className={`bg-white dark:bg-gray-800 rounded-lg border-2 transition-all ${
                isToday
                  ? 'border-indigo-500 shadow-lg'
                  : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              {/* Day Header */}
              <div className={`p-4 border-b border-gray-200 dark:border-gray-700 ${isToday ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''}`}>
                <div className="text-center">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}
                  </div>
                  <div className={`text-2xl font-bold mt-1 ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-900 dark:text-white'}`}>
                    {date.getDate()}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {date.toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                </div>
                {dayTasks.length > 0 && (
                  <div className="text-xs text-center mt-2 text-gray-600 dark:text-gray-300">
                    {completedCount}/{dayTasks.length} done
                  </div>
                )}
              </div>

              {/* Tasks for Day */}
              <div className="p-2 space-y-2 min-h-[200px] max-h-[400px] overflow-y-auto">
                {dayTasks.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-4">No tasks</p>
                ) : (
                  dayTasks.map(task => (
                    <Link
                      key={task.id}
                      to="/today"
                      className={`block p-2 rounded border-l-4 hover:shadow-sm transition-shadow ${priorityColors[task.priority]}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className={`text-sm ${task.status === 'done' ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
                          {statusIcons[task.status]}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${
                            task.status === 'done'
                              ? 'line-through text-gray-500 dark:text-gray-400'
                              : 'text-gray-900 dark:text-white'
                          }`}>
                            {task.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {task.estMinutes}min
                            {task.isRecurring && ' 🔄'}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Week Summary */}
      <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Week Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{tasks.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Completed</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {tasks.filter(t => t.status === 'done').length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Pending</p>
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {tasks.filter(t => t.status === 'pending').length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Time</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {Math.round(tasks.reduce((sum, t) => sum + t.estMinutes, 0) / 60)}h
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
