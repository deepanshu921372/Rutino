import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import {
  getTasksForDate,
  updateTaskStatus,
  updateTaskTracking,
  createFocusSession,
  completeFocusSession,
} from '@/lib/firestore'
import { getTodayISO, formatMinutes } from '@/lib/utils'
import type { Task } from '@/types'

type TimerStatus = 'idle' | 'running' | 'paused' | 'completed'

export default function FocusPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const taskId = searchParams.get('taskId')

  const [task, setTask] = useState<Task | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(taskId)
  const [loading, setLoading] = useState(true)

  // Timer state
  const [duration, setDuration] = useState(25 * 60) // 25 minutes default
  const [timeLeft, setTimeLeft] = useState(duration)
  const [status, setStatus] = useState<TimerStatus>('idle')
  const [sessionId, setSessionId] = useState<string | null>(null)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Load tasks
  useEffect(() => {
    if (!user) return

    const loadTasks = async () => {
      try {
        const fetchedTasks = await getTasksForDate(user.uid, getTodayISO())
        setTasks(fetchedTasks.filter((t) => t.status !== 'done'))

        if (taskId) {
          const foundTask = fetchedTasks.find((t) => t.id === taskId)
          if (foundTask) {
            setTask(foundTask)
            setSelectedTaskId(foundTask.id)
          }
        }
      } catch (error) {
        console.error('Error loading tasks:', error)
        toast.error('Failed to load tasks')
      } finally {
        setLoading(false)
      }
    }

    loadTasks()
  }, [user, taskId])

  // Timer logic
  useEffect(() => {
    if (status === 'running') {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [status])

  const handleTimerComplete = async () => {
    setStatus('completed')
    if (intervalRef.current) clearInterval(intervalRef.current)

    // Play notification sound
    try {
      audioRef.current?.play()
    } catch {}

    // Complete the focus session
    if (sessionId) {
      try {
        await completeFocusSession(sessionId, duration / 60, true)

        // Update task's actual minutes
        if (task) {
          await updateTaskTracking(
            task.id,
            false,
            null,
            task.actualMinutesSpent + duration / 60
          )
        }

        toast.success('Focus session completed!')
      } catch (error) {
        console.error('Error completing session:', error)
      }
    }
  }

  const handleStart = async () => {
    if (!selectedTaskId || !user) {
      toast.error('Please select a task first')
      return
    }

    try {
      // Create focus session
      const newSessionId = await createFocusSession(user.uid, selectedTaskId)
      setSessionId(newSessionId)

      // Update task status to active
      await updateTaskStatus(selectedTaskId, 'active')

      setStatus('running')
      toast.success('Focus session started!')
    } catch (error) {
      console.error('Error starting session:', error)
      toast.error('Failed to start session')
    }
  }

  const handlePause = () => {
    setStatus('paused')
  }

  const handleResume = () => {
    setStatus('running')
  }

  const handleReset = async () => {
    setStatus('idle')
    setTimeLeft(duration)

    if (sessionId) {
      try {
        const minutesSpent = Math.floor((duration - timeLeft) / 60)
        await completeFocusSession(sessionId, minutesSpent, false)

        if (task) {
          await updateTaskStatus(task.id, 'pending')
        }
      } catch (error) {
        console.error('Error resetting session:', error)
      }
    }

    setSessionId(null)
  }

  const handleMarkDone = async () => {
    if (!task) return

    try {
      await updateTaskStatus(task.id, 'done')
      toast.success('Task marked as done!')
      navigate('/today')
    } catch (error) {
      console.error('Error marking task done:', error)
      toast.error('Failed to mark task done')
    }
  }

  const handleTaskSelect = (taskId: string) => {
    setSelectedTaskId(taskId)
    const foundTask = tasks.find((t) => t.id === taskId)
    setTask(foundTask || null)
  }

  const progress = ((duration - timeLeft) / duration) * 100
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-purple-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-purple-900 flex flex-col items-center justify-center p-4">
      {/* Hidden audio for notification */}
      <audio ref={audioRef} src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" />

      {/* Back button */}
      <button
        onClick={() => navigate('/today')}
        className="absolute top-4 left-4 text-white/70 hover:text-white flex items-center gap-2 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Today
      </button>

      {/* Task selector (only when idle) */}
      {status === 'idle' && (
        <div className="mb-8 w-full max-w-md">
          <label className="block text-white/70 text-sm mb-2">Select a task to focus on:</label>
          <select
            value={selectedTaskId || ''}
            onChange={(e) => handleTaskSelect(e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-800/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/30"
          >
            <option value="" className="text-gray-900 dark:text-white">Choose a task...</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id} className="text-gray-900 dark:text-white">
                {t.title} ({formatMinutes(t.estMinutes)})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Current task display */}
      {task && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <p className="text-white/60 text-sm">Focusing on:</p>
          <h2 className="text-2xl font-bold text-white mt-1">{task.title}</h2>
          <p className="text-white/60 text-sm mt-1">
            Estimated: {formatMinutes(task.estMinutes)} |
            Spent: {formatMinutes(task.actualMinutesSpent)}
          </p>
        </motion.div>
      )}

      {/* Timer circle */}
      <div className="relative w-72 h-72 mb-8">
        {/* Background circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="144"
            cy="144"
            r="130"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="12"
          />
          {/* Progress circle */}
          <motion.circle
            cx="144"
            cy="144"
            r="130"
            fill="none"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 130}
            initial={{ strokeDashoffset: 2 * Math.PI * 130 }}
            animate={{ strokeDashoffset: 2 * Math.PI * 130 * (1 - progress / 100) }}
            transition={{ duration: 0.5 }}
          />
        </svg>

        {/* Timer text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-mono font-bold text-white">
            {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
          </span>
          <span className="text-white/60 text-sm mt-2 uppercase tracking-wider">
            {status === 'idle' && 'Ready'}
            {status === 'running' && 'Focus'}
            {status === 'paused' && 'Paused'}
            {status === 'completed' && 'Done!'}
          </span>
        </div>
      </div>

      {/* Duration selector (only when idle) */}
      {status === 'idle' && (
        <div className="mb-8 flex gap-2">
          {[15, 25, 45, 60].map((mins) => (
            <button
              key={mins}
              onClick={() => {
                setDuration(mins * 60)
                setTimeLeft(mins * 60)
              }}
              className={`px-4 py-2 rounded-lg transition-colors ${
                duration === mins * 60
                  ? 'bg-white dark:bg-gray-800 text-indigo-900 font-medium'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-4">
        {status === 'idle' && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleStart}
            disabled={!selectedTaskId}
            className="px-8 py-3 bg-white dark:bg-gray-800 text-indigo-900 font-semibold rounded-full shadow-lg hover:shadow-xl transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Start Focus
          </motion.button>
        )}

        {status === 'running' && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePause}
            className="px-8 py-3 bg-white dark:bg-gray-800/20 text-white font-semibold rounded-full"
          >
            Pause
          </motion.button>
        )}

        {status === 'paused' && (
          <>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleResume}
              className="px-8 py-3 bg-white dark:bg-gray-800 text-indigo-900 font-semibold rounded-full"
            >
              Resume
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReset}
              className="px-8 py-3 bg-white dark:bg-gray-800/20 text-white font-semibold rounded-full"
            >
              Reset
            </motion.button>
          </>
        )}

        {status === 'completed' && (
          <>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleMarkDone}
              className="px-8 py-3 bg-green-500 text-white font-semibold rounded-full"
            >
              Mark Done
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReset}
              className="px-8 py-3 bg-white dark:bg-gray-800/20 text-white font-semibold rounded-full"
            >
              Another Round
            </motion.button>
          </>
        )}
      </div>

      {/* Tips */}
      {status === 'running' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 text-white/40 text-sm text-center max-w-md"
        >
          Stay focused. Avoid distractions. You've got this!
        </motion.p>
      )}
    </div>
  )
}
