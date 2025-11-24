import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DndContext, DragOverlay, closestCenter, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import { AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import { getTasksForDate, getWeeklyGoals, updateTaskSchedule } from '@/lib/firestore'
import { getTodayISO, formatMinutes } from '@/lib/utils'
import Timeline from '@/components/timeline/Timeline'
import UnscheduledTaskList from '@/components/timeline/UnscheduledTaskList'
import { TaskBlockOverlay } from '@/components/timeline/TaskBlock'
import TaskCard from '@/components/TaskCard'
import AIScheduleButton from '@/components/AIScheduleButton'
import DayPlannerModal from '@/components/DayPlannerModal'
import type { Task, WeeklyGoal } from '@/types'

export default function TodayPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [goals, setGoals] = useState<WeeklyGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list')
  const [showDayPlanner, setShowDayPlanner] = useState(false)

  const today = getTodayISO()

  const loadData = async () => {
    if (!user) return

    try {
      const [fetchedTasks, fetchedGoals] = await Promise.all([
        getTasksForDate(user.uid, today),
        getWeeklyGoals(user.uid),
      ])
      setTasks(fetchedTasks)
      setGoals(fetchedGoals)
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [user, today])

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id)
    setActiveTask(task || null)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null)

    const { active, over } = event
    if (!over) return

    const taskId = active.id as string
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    // Dropped on unscheduled area
    if (over.id === 'unscheduled') {
      try {
        await updateTaskSchedule(taskId, null, null)
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, startTimeISO: null, endTimeISO: null } : t
          )
        )
        toast.success('Task unscheduled')
      } catch (error) {
        console.error('Error unscheduling task:', error)
        toast.error('Failed to unschedule task')
      }
      return
    }

    // Dropped on a time slot
    const dropId = over.id as string
    if (dropId.startsWith('slot-')) {
      const startTime = dropId.replace('slot-', '')
      const [hour, minute] = startTime.split(':').map(Number)

      // Calculate end time based on estimated minutes
      const startMinutes = hour * 60 + minute
      const endMinutes = startMinutes + task.estMinutes
      const endHour = Math.floor(endMinutes / 60)
      const endMinute = endMinutes % 60

      // Snap to 15-minute intervals
      const snappedEndMinute = Math.ceil(endMinute / 15) * 15
      const finalEndHour = snappedEndMinute >= 60 ? endHour + 1 : endHour
      const finalEndMinute = snappedEndMinute >= 60 ? 0 : snappedEndMinute

      const endTime = `${finalEndHour.toString().padStart(2, '0')}:${finalEndMinute.toString().padStart(2, '0')}`

      // Check if within bounds (5 AM - 11 PM)
      if (finalEndHour > 23) {
        toast.error('Task extends beyond 11 PM')
        return
      }

      try {
        await updateTaskSchedule(taskId, startTime, endTime)
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, startTimeISO: startTime, endTimeISO: endTime } : t
          )
        )
        toast.success(`Scheduled ${startTime} - ${endTime}`)
      } catch (error) {
        console.error('Error scheduling task:', error)
        toast.error('Failed to schedule task')
      }
    }
  }

  const unscheduledTasks = tasks.filter((t) => !t.startTimeISO || !t.endTimeISO)

  const completedCount = tasks.filter((t) => t.status === 'done').length
  const totalMinutes = tasks.reduce((sum, t) => sum + t.estMinutes, 0)
  const actualMinutes = tasks.reduce((sum, t) => sum + (t.actualMinutesSpent || 0), 0)

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Today's Tasks</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
              }`}
            >
              List
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'timeline'
                  ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
              }`}
            >
              Timeline
            </button>
          </div>

          {/* Day Planner button */}
          <button
            onClick={() => setShowDayPlanner(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            Plan My Day
          </button>

          {/* AI Schedule button */}
          <AIScheduleButton tasks={tasks} goals={goals} onScheduleApplied={loadData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{tasks.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">Completed</p>
          <p className="text-2xl font-bold text-green-600">{completedCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">Estimated</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatMinutes(totalMinutes)}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">Actual</p>
          <p className="text-2xl font-bold text-indigo-600">{formatMinutes(actualMinutes)}</p>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No tasks for today</p>
          <Link
            to="/tasks/new"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            Create your first task
          </Link>
        </div>
      ) : viewMode === 'timeline' ? (
        /* Timeline View */
        <DndContext
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Timeline tasks={tasks} onUpdate={loadData} />
            </div>
            <div>
              <UnscheduledTaskList tasks={unscheduledTasks} />
            </div>
          </div>

          <DragOverlay>
            {activeTask && <TaskBlockOverlay task={activeTask} />}
          </DragOverlay>
        </DndContext>
      ) : (
        /* List View */
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onUpdate={loadData} />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add Task Button */}
      <Link
        to="/tasks/new"
        className="fixed bottom-8 right-8 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-indigo-700 transition-colors z-10"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </Link>

      {/* Day Planner Modal */}
      <DayPlannerModal
        isOpen={showDayPlanner}
        onClose={() => setShowDayPlanner(false)}
        onTasksCreated={loadData}
        existingTasks={tasks}
      />
    </div>
  )
}
