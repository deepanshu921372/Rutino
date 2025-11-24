import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import { createTask, getWeeklyGoals } from '@/lib/firestore'
import { getTodayISO } from '@/lib/utils'
import type { WeeklyGoal, TaskFormData } from '@/types'

export default function CreateTaskPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklyGoal[]>([])

  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    estMinutes: 30,
    dateISO: getTodayISO(),
    priority: 'medium',
    linkedGoalId: null,
    isRecurring: false,
    recurrence: null,
  })

  useEffect(() => {
    if (!user) return

    const loadGoals = async () => {
      try {
        const goals = await getWeeklyGoals(user.uid)
        setWeeklyGoals(goals)
      } catch (error) {
        console.error('Error loading goals:', error)
      }
    }

    loadGoals()
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) return
    if (!formData.title.trim()) {
      toast.error('Please enter a task title')
      return
    }

    setIsSubmitting(true)
    try {
      await createTask(user.uid, formData)
      toast.success('Task created!')
      navigate('/today')
    } catch (error) {
      console.error('Error creating task:', error)
      toast.error('Failed to create task')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Create New Task</h1>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Task Title
          </label>
          <input
            type="text"
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="What do you need to do?"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
          />
        </div>

        {/* Estimated Time */}
        <div>
          <label htmlFor="estMinutes" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Estimated Time (minutes)
          </label>
          <input
            type="number"
            id="estMinutes"
            min="5"
            max="480"
            step="5"
            value={formData.estMinutes}
            onChange={(e) => setFormData({ ...formData, estMinutes: parseInt(e.target.value) || 30 })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Quick presets:
            <button
              type="button"
              onClick={() => setFormData({ ...formData, estMinutes: 15 })}
              className="ml-2 text-indigo-600 hover:underline"
            >
              15m
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, estMinutes: 30 })}
              className="ml-2 text-indigo-600 hover:underline"
            >
              30m
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, estMinutes: 60 })}
              className="ml-2 text-indigo-600 hover:underline"
            >
              1h
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, estMinutes: 120 })}
              className="ml-2 text-indigo-600 hover:underline"
            >
              2h
            </button>
          </p>
        </div>

        {/* Date */}
        <div>
          <label htmlFor="dateISO" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Date
          </label>
          <input
            type="date"
            id="dateISO"
            value={formData.dateISO}
            onChange={(e) => setFormData({ ...formData, dateISO: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Priority</label>
          <div className="flex gap-3">
            {(['low', 'medium', 'high'] as const).map((priority) => (
              <button
                key={priority}
                type="button"
                onClick={() => setFormData({ ...formData, priority })}
                className={`flex-1 py-2 px-4 rounded-md border text-sm font-medium capitalize transition-colors ${
                  formData.priority === priority
                    ? priority === 'high'
                      ? 'bg-red-100 border-red-300 text-red-700 dark:bg-red-900 dark:border-red-700 dark:text-red-200'
                      : priority === 'medium'
                        ? 'bg-yellow-100 border-yellow-300 text-yellow-700 dark:bg-yellow-900 dark:border-yellow-700 dark:text-yellow-200'
                        : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200'
                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 bg-transparent'
                }`}
              >
                {priority}
              </button>
            ))}
          </div>
        </div>

        {/* Recurring Task */}
        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isRecurring}
              onChange={(e) => {
                const isRecurring = e.target.checked
                setFormData({
                  ...formData,
                  isRecurring,
                  recurrence: isRecurring ? { frequency: 'daily', interval: 1 } : null
                })
              }}
              className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-gray-600 rounded focus:ring-indigo-500"
            />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Make this a recurring task</span>
          </label>
        </div>

        {/* Recurrence Options */}
        {formData.isRecurring && formData.recurrence && (
          <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 space-y-4">
            <div>
              <label htmlFor="frequency" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Repeat
              </label>
              <select
                id="frequency"
                value={formData.recurrence.frequency}
                onChange={(e) => setFormData({
                  ...formData,
                  recurrence: {
                    ...formData.recurrence!,
                    frequency: e.target.value as 'daily' | 'weekly' | 'custom',
                    daysOfWeek: e.target.value === 'weekly' ? [1, 2, 3, 4, 5] : undefined
                  }
                })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="daily">Every Day</option>
                <option value="weekly">Specific Days of Week</option>
                <option value="custom">Custom Interval</option>
              </select>
            </div>

            {formData.recurrence.frequency === 'weekly' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                  Repeat on
                </label>
                <div className="flex gap-2 flex-wrap">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const days = formData.recurrence!.daysOfWeek || []
                        const newDays = days.includes(index)
                          ? days.filter(d => d !== index)
                          : [...days, index].sort()
                        setFormData({
                          ...formData,
                          recurrence: { ...formData.recurrence!, daysOfWeek: newDays }
                        })
                      }}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        (formData.recurrence.daysOfWeek || []).includes(index)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formData.recurrence.frequency === 'custom' && (
              <div>
                <label htmlFor="interval" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                  Every
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    id="interval"
                    min="1"
                    max="365"
                    value={formData.recurrence.interval}
                    onChange={(e) => setFormData({
                      ...formData,
                      recurrence: { ...formData.recurrence!, interval: parseInt(e.target.value) || 1 }
                    })}
                    className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-200">day(s)</span>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                End Date (optional)
              </label>
              <input
                type="date"
                id="endDate"
                value={formData.recurrence.endDate || ''}
                onChange={(e) => setFormData({
                  ...formData,
                  recurrence: { ...formData.recurrence!, endDate: e.target.value || undefined }
                })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Leave empty for no end date</p>
            </div>
          </div>
        )}

        {/* Link to Weekly Goal */}
        {weeklyGoals.length > 0 && (
          <div>
            <label htmlFor="linkedGoalId" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Link to Weekly Goal (optional)
            </label>
            <select
              id="linkedGoalId"
              value={formData.linkedGoalId || ''}
              onChange={(e) => setFormData({ ...formData, linkedGoalId: e.target.value || null })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">No linked goal</option>
              {weeklyGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Submit */}
        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={() => navigate('/today')}
            className="flex-1 py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:bg-gray-900 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  )
}
