import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import { getWeeklyGoals, createWeeklyGoal, deleteWeeklyGoal, callBreakdownGoal, createTask } from '@/lib/firestore'
import { getWeekStartISO, formatMinutes, formatDate, getTodayISO } from '@/lib/utils'
import type { WeeklyGoal, WeeklyGoalFormData } from '@/types'

export default function WeeklyGoalsPage() {
  const { user } = useAuth()
  const [goals, setGoals] = useState<WeeklyGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [breakingDownGoalId, setBreakingDownGoalId] = useState<string | null>(null)

  const [formData, setFormData] = useState<WeeklyGoalFormData>({
    title: '',
    weekStartISO: getWeekStartISO(),
    targetMinutes: 300,
  })

  useEffect(() => {
    if (!user) return

    const loadGoals = async () => {
      try {
        const fetchedGoals = await getWeeklyGoals(user.uid)
        setGoals(fetchedGoals)
      } catch (error) {
        console.error('Error loading goals:', error)
        toast.error('Failed to load goals')
      } finally {
        setLoading(false)
      }
    }

    loadGoals()
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) return
    if (!formData.title.trim()) {
      toast.error('Please enter a goal title')
      return
    }

    setIsSubmitting(true)
    try {
      const goalId = await createWeeklyGoal(user.uid, formData)
      const newGoal: WeeklyGoal = {
        id: goalId,
        userId: user.uid,
        ...formData,
        progressMinutes: 0,
        createdAt: new Date(),
      }
      setGoals([newGoal, ...goals])
      setFormData({ title: '', weekStartISO: getWeekStartISO(), targetMinutes: 300 })
      setShowForm(false)
      toast.success('Goal created!')
    } catch (error) {
      console.error('Error creating goal:', error)
      toast.error('Failed to create goal')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (goalId: string) => {
    try {
      await deleteWeeklyGoal(goalId)
      setGoals(goals.filter((g) => g.id !== goalId))
      toast.success('Goal deleted')
    } catch (error) {
      console.error('Error deleting goal:', error)
      toast.error('Failed to delete goal')
    }
  }

  const handleBreakdownGoal = async (goal: WeeklyGoal) => {
    if (!user) return

    setBreakingDownGoalId(goal.id)
    try {
      const result = await callBreakdownGoal(goal)

      if (result.status === 'success' && result.tasks) {
        // Create tasks from AI suggestions
        const today = getTodayISO()
        const taskPromises = result.tasks.map((taskData) =>
          createTask(user.uid, {
            title: taskData.title,
            estMinutes: taskData.estMinutes,
            dateISO: today,
            priority: 'medium',
            linkedGoalId: goal.id,
          })
        )

        await Promise.all(taskPromises)
        toast.success(`Created ${result.tasks.length} tasks from "${goal.title}"`)
      } else {
        toast.error(result.message || 'Failed to breakdown goal')
      }
    } catch (error) {
      console.error('Error breaking down goal:', error)
      toast.error('Failed to breakdown goal')
    } finally {
      setBreakingDownGoalId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Weekly Goals</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">Track your progress towards weekly objectives</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
        >
          {showForm ? 'Cancel' : 'New Goal'}
        </button>
      </div>

      {/* Create Goal Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8 space-y-4"
          >
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Goal Title
              </label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Complete React course"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="weekStartISO" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                  Week Starting
                </label>
                <input
                  type="date"
                  id="weekStartISO"
                  value={formData.weekStartISO}
                  onChange={(e) => setFormData({ ...formData, weekStartISO: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="targetMinutes" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                  Target Time (minutes)
                </label>
                <input
                  type="number"
                  id="targetMinutes"
                  min="30"
                  step="30"
                  value={formData.targetMinutes}
                  onChange={(e) => setFormData({ ...formData, targetMinutes: parseInt(e.target.value) || 300 })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Creating...' : 'Create Goal'}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Goals List */}
      {goals.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No weekly goals yet</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            Create your first goal
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {goals.map((goal) => {
              const progressPercent = Math.min(
                100,
                Math.round((goal.progressMinutes / goal.targetMinutes) * 100)
              )

              return (
                <motion.div
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{goal.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Week of {formatDate(goal.weekStartISO)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {/* AI Breakdown button */}
                      <button
                        onClick={() => handleBreakdownGoal(goal)}
                        disabled={breakingDownGoalId === goal.id}
                        className="p-2 text-gray-400 hover:text-purple-500 hover:bg-purple-50 rounded transition-colors disabled:opacity-50"
                        title="AI Breakdown into Tasks"
                      >
                        {breakingDownGoalId === goal.id ? (
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        )}
                      </button>
                      {/* Delete button */}
                      <button
                        onClick={() => handleDelete(goal.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                        title="Delete goal"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300">Progress</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formatMinutes(goal.progressMinutes)} / {formatMinutes(goal.targetMinutes)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-right">{progressPercent}% complete</p>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
