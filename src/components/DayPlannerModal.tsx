import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { createTask, updateTaskSchedule } from '@/lib/firestore'
import { useAuth } from '@/hooks/useAuth'
import { getTodayISO } from '@/lib/utils'
import type { Task } from '@/types'

interface DayPlannerModalProps {
  isOpen: boolean
  onClose: () => void
  onTasksCreated: () => void
  existingTasks: Task[]
}

interface ExtractedTask {
  id?: string // If it's an existing task
  title: string
  estMinutes: number
  priority: 'low' | 'medium' | 'high'
  startTimeISO: string
  endTimeISO: string
  isExisting?: boolean
}

export default function DayPlannerModal({ isOpen, onClose, onTasksCreated, existingTasks }: DayPlannerModalProps) {
  const { user } = useAuth()
  const [routineText, setRoutineText] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [extractedTasks, setExtractedTasks] = useState<ExtractedTask[]>([])
  const [step, setStep] = useState<'input' | 'review'>('input')

  // Get API key from localStorage or environment
  const getApiKey = () => {
    return localStorage.getItem('openrouter_api_key') || import.meta.env.VITE_OPENROUTER_API_KEY || ''
  }

  // Get pending tasks only
  const pendingTasks = existingTasks.filter(t => t.status !== 'done')

  const exampleText = `I wake up at 6:30 AM and do morning routine until 7:30 AM. Then I have breakfast until 8 AM.
College starts at 9 AM and goes until 4 PM with a lunch break from 12:30 to 1:30 PM.
After college, I need some free time for my pending tasks and also want to exercise for 30 minutes.
I usually have dinner at 8 PM and want to sleep by 11 PM.`

  const handleExtractTasks = async () => {
    if (!routineText.trim()) {
      toast.error('Please describe your day first')
      return
    }

    const apiKey = getApiKey()
    if (!apiKey) {
      toast.error('OpenRouter API key not configured. Please add it in Settings.')
      return
    }

    setIsProcessing(true)

    try {
      // Build the existing tasks list for the AI
      const existingTasksList = pendingTasks.length > 0
        ? pendingTasks.map(t =>
            `- ID: "${t.id}", Title: "${t.title}", Duration: ${t.estMinutes} minutes, Priority: ${t.priority}${t.startTimeISO ? `, Currently scheduled: ${t.startTimeISO}-${t.endTimeISO}` : ', Not yet scheduled'}`
          ).join('\n')
        : 'No existing tasks'

      const prompt = `You are a smart daily planner assistant. Analyze this person's daily routine and schedule their day optimally.

USER'S DAY DESCRIPTION:
${routineText}

EXISTING PENDING TASKS (must be scheduled):
${existingTasksList}

INSTRUCTIONS:
1. First, identify fixed commitments from the description (college, work, meals, sleep) - these are blocked time slots
2. Then, schedule ALL the existing pending tasks listed above in available free time slots
3. Extract any NEW tasks mentioned in the description that aren't in the existing tasks list
4. Assign appropriate time slots avoiding any conflicts
5. Prioritize: high priority tasks in peak hours (9-12 AM, 2-5 PM when free), medium tasks in other times
6. Keep 15-minute buffers between tasks when possible

IMPORTANT:
- You MUST include ALL existing pending tasks in the schedule
- For existing tasks, use their exact ID in the response
- For new tasks/commitments, don't include an id field

Return ONLY a valid JSON array with this exact format (no markdown, no explanation):
[
  {
    "id": "existing_task_id_if_applicable",
    "title": "Task description",
    "estMinutes": 60,
    "priority": "high",
    "startTimeISO": "09:00",
    "endTimeISO": "10:00",
    "isExisting": true
  },
  {
    "title": "New task from description",
    "estMinutes": 30,
    "priority": "medium",
    "startTimeISO": "17:00",
    "endTimeISO": "17:30",
    "isExisting": false
  }
]

Make sure:
- All existing tasks are scheduled (isExisting: true with their id)
- Fixed commitments are included (college, lunch, dinner, etc.)
- Times don't overlap
- Everything fits within waking hours`

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Rutino Day Planner',
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3-haiku',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 3000,
          temperature: 0.3,
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('OpenRouter error:', errorText)
        throw new Error('Failed to call AI service')
      }

      const data = await response.json()
      const aiContent = data.choices?.[0]?.message?.content || ''

      // Extract JSON from response
      const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        throw new Error('Could not parse AI response')
      }

      const tasks = JSON.parse(jsonMatch[0]) as ExtractedTask[]

      // Validate tasks
      const validTasks = tasks.filter(t =>
        t.title &&
        t.estMinutes > 0 &&
        t.startTimeISO &&
        t.endTimeISO &&
        ['low', 'medium', 'high'].includes(t.priority)
      )

      if (validTasks.length === 0) {
        throw new Error('No valid tasks extracted')
      }

      // Sort by start time
      validTasks.sort((a, b) => a.startTimeISO.localeCompare(b.startTimeISO))

      setExtractedTasks(validTasks)
      setStep('review')

      const existingCount = validTasks.filter(t => t.isExisting).length
      const newCount = validTasks.filter(t => !t.isExisting).length
      toast.success(`Scheduled ${existingCount} existing + ${newCount} new tasks!`)

    } catch (error) {
      console.error('Error extracting tasks:', error)
      toast.error('Failed to plan day. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCreateTasks = async () => {
    if (!user) return

    setIsProcessing(true)
    const today = getTodayISO()

    try {
      // Separate existing and new tasks
      const existingToSchedule = extractedTasks.filter(t => t.isExisting && t.id)
      const newToCreate = extractedTasks.filter(t => !t.isExisting)

      // Update schedules for existing tasks
      for (const task of existingToSchedule) {
        if (task.id) {
          await updateTaskSchedule(task.id, task.startTimeISO, task.endTimeISO)
        }
      }

      // Create new tasks
      for (const task of newToCreate) {
        await createTask(user.uid, {
          title: task.title,
          estMinutes: task.estMinutes,
          dateISO: today,
          priority: task.priority,
          linkedGoalId: null,
        })
      }

      const msg = []
      if (existingToSchedule.length > 0) msg.push(`Scheduled ${existingToSchedule.length} existing tasks`)
      if (newToCreate.length > 0) msg.push(`Created ${newToCreate.length} new tasks`)
      toast.success(msg.join(', '))

      onTasksCreated()
      handleClose()

    } catch (error) {
      console.error('Error creating/updating tasks:', error)
      toast.error('Failed to save some tasks')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRemoveTask = (index: number) => {
    setExtractedTasks(tasks => tasks.filter((_, i) => i !== index))
  }

  const handleClose = () => {
    setRoutineText('')
    setExtractedTasks([])
    setStep('input')
    onClose()
  }

  const priorityColors = {
    low: 'bg-gray-100 text-gray-700',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-red-100 text-red-700',
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-indigo-500 to-purple-600">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                AI Day Planner
              </h2>
              <p className="text-indigo-100 text-sm mt-1">
                Describe your day and let AI schedule your tasks
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {step === 'input' ? (
                <div className="space-y-4">
                  {/* Show existing pending tasks */}
                  {pendingTasks.length > 0 && (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-indigo-800 mb-2">
                        Your pending tasks ({pendingTasks.length}) will be scheduled:
                      </p>
                      <ul className="text-sm text-indigo-700 space-y-1">
                        {pendingTasks.slice(0, 5).map(task => (
                          <li key={task.id} className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-indigo-400 rounded-full"></span>
                            {task.title} ({task.estMinutes} min)
                          </li>
                        ))}
                        {pendingTasks.length > 5 && (
                          <li className="text-indigo-500">...and {pendingTasks.length - 5} more</li>
                        )}
                      </ul>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Describe your day's routine and commitments:
                    </label>
                    <textarea
                      value={routineText}
                      onChange={(e) => setRoutineText(e.target.value)}
                      placeholder="Tell me about your day... When do you wake up? What are your fixed commitments (college, work)? When do you have free time? When do you want to sleep?"
                      className="w-full h-40 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400"
                    />
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Example:</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 italic">{exampleText}</p>
                    <button
                      onClick={() => setRoutineText(exampleText)}
                      className="mt-2 text-sm text-indigo-600 hover:text-indigo-700"
                    >
                      Use this example
                    </button>
                  </div>

                  {!getApiKey() && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200">
                        <strong>Note:</strong> OpenRouter API key not configured. Go to <a href="/settings" className="underline font-medium hover:text-yellow-900 dark:hover:text-yellow-100">Settings</a> to add your API key.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      Your Scheduled Day ({extractedTasks.length} items)
                    </h3>
                    <button
                      onClick={() => setStep('input')}
                      className="text-sm text-indigo-600 hover:text-indigo-700"
                    >
                      ← Edit routine
                    </button>
                  </div>

                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {extractedTasks.map((task, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-3 p-3 rounded-lg ${
                          task.isExisting ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                            {task.isExisting && (
                              <span className="text-xs px-2 py-0.5 bg-indigo-200 text-indigo-700 rounded">
                                Existing
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 dark:text-gray-400">
                            <span>{task.startTimeISO} - {task.endTimeISO}</span>
                            <span>•</span>
                            <span>{task.estMinutes} min</span>
                            <span className={`px-2 py-0.5 rounded text-xs ${priorityColors[task.priority]}`}>
                              {task.priority}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveTask(index)}
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="text-sm text-gray-500 dark:text-gray-400 pt-2 border-t">
                    <p>
                      <span className="inline-block w-3 h-3 bg-indigo-100 border border-indigo-200 rounded mr-1"></span>
                      = Existing tasks (will be rescheduled)
                    </p>
                    <p>
                      <span className="inline-block w-3 h-3 bg-gray-100 dark:bg-gray-700 rounded mr-1"></span>
                      = New tasks (will be created)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex gap-3">
              <button
                onClick={handleClose}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-100 dark:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              {step === 'input' ? (
                <button
                  onClick={handleExtractTasks}
                  disabled={isProcessing || !routineText.trim()}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Planning your day...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Plan My Day with AI
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleCreateTasks}
                  disabled={isProcessing || extractedTasks.length === 0}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Saving...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Apply Schedule
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
