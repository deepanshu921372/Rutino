import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { updateTaskStatus, updateTaskTracking, incrementTaskTime, deleteTask, updateTask } from '@/lib/firestore'
import { formatMinutes, classNames } from '@/lib/utils'
import type { Task } from '@/types'

interface TaskCardProps {
  task: Task
  onUpdate: () => void
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
}

export default function TaskCard({ task, onUpdate }: TaskCardProps) {
  const navigate = useNavigate()
  const [isTracking, setIsTracking] = useState(task.isTracking)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    title: task.title,
    estMinutes: task.estMinutes,
    actualMinutesSpent: task.actualMinutesSpent,
    priority: task.priority,
  })
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const saveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Initialize elapsed time from tracking start
  useEffect(() => {
    if (task.isTracking && task.trackingStartedAt) {
      const startTime = new Date(task.trackingStartedAt).getTime()
      const now = Date.now()
      setElapsedSeconds(Math.floor((now - startTime) / 1000))
    }
  }, [task.isTracking, task.trackingStartedAt])

  // Update edit form when task changes
  useEffect(() => {
    setEditForm({
      title: task.title,
      estMinutes: task.estMinutes,
      actualMinutesSpent: task.actualMinutesSpent,
      priority: task.priority,
    })
  }, [task])

  // Timer logic
  useEffect(() => {
    if (isTracking) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)

      // Save to Firestore every 20 seconds
      saveIntervalRef.current = setInterval(async () => {
        try {
          await incrementTaskTime(task.id, 1/3) // ~20 seconds worth
        } catch (error) {
          console.error('Error saving time:', error)
        }
      }, 20000)
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (saveIntervalRef.current) clearInterval(saveIntervalRef.current)
    }
  }, [isTracking, task.id])

  const handleStartTracking = async () => {
    try {
      await updateTaskTracking(task.id, true, new Date().toISOString())
      setIsTracking(true)
      setElapsedSeconds(0)
      toast.success('Timer started')
    } catch (error) {
      console.error('Error starting timer:', error)
      toast.error('Failed to start timer')
    }
  }

  const handleStopTracking = async () => {
    try {
      const minutesSpent = Math.ceil(elapsedSeconds / 60)
      await updateTaskTracking(
        task.id,
        false,
        null,
        task.actualMinutesSpent + minutesSpent
      )
      setIsTracking(false)
      setElapsedSeconds(0)
      toast.success(`Tracked ${formatMinutes(minutesSpent)}`)
      onUpdate()
    } catch (error) {
      console.error('Error stopping timer:', error)
      toast.error('Failed to stop timer')
    }
  }

  const handleToggleStatus = async () => {
    const newStatus = task.status === 'done' ? 'pending' : 'done'
    try {
      // Stop tracking if marking as done
      if (newStatus === 'done' && isTracking) {
        await handleStopTracking()
      }
      await updateTaskStatus(task.id, newStatus)
      toast.success(newStatus === 'done' ? 'Task completed!' : 'Task reopened')
      onUpdate()
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task')
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTask(task.id)
      toast.success('Task deleted')
      onUpdate()
    } catch (error) {
      console.error('Error deleting task:', error)
      toast.error('Failed to delete task')
    }
  }

  const handleFocus = () => {
    navigate(`/focus?taskId=${task.id}`)
  }

  const handleSaveEdit = async () => {
    try {
      await updateTask(task.id, {
        title: editForm.title,
        estMinutes: editForm.estMinutes,
        actualMinutesSpent: editForm.actualMinutesSpent,
        priority: editForm.priority,
      })
      toast.success('Task updated')
      setIsEditing(false)
      onUpdate()
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task')
    }
  }

  const formatElapsedTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: -100 }}
        className={classNames(
          'bg-white rounded-lg p-4 shadow-sm border border-gray-200',
          task.status === 'done' && 'opacity-60',
          isTracking && 'ring-2 ring-indigo-500'
        )}
      >
        <div className="flex items-start gap-3">
          {/* Checkbox */}
          <button
            onClick={handleToggleStatus}
            className={classNames(
              'w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors',
              task.status === 'done'
                ? 'bg-green-500 border-green-500 text-white'
                : 'border-gray-300 hover:border-indigo-500'
            )}
          >
            {task.status === 'done' && (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className={classNames(
              'font-medium text-gray-900',
              task.status === 'done' && 'line-through'
            )}>
              {task.title}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Est: {formatMinutes(task.estMinutes)}
              </span>
              {task.actualMinutesSpent > 0 && (
                <span className="text-sm text-indigo-600">
                  Actual: {formatMinutes(task.actualMinutesSpent)}
                </span>
              )}
              <span className={classNames('text-xs px-2 py-0.5 rounded', priorityColors[task.priority])}>
                {task.priority}
              </span>
              {task.startTimeISO && (
                <span className="text-xs text-gray-400">
                  {task.startTimeISO} - {task.endTimeISO}
                </span>
              )}
            </div>

            {/* Timer display when tracking */}
            {isTracking && (
              <div className="mt-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-lg font-mono font-bold text-indigo-600">
                  {formatElapsedTime(elapsedSeconds)}
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {/* Edit button */}
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors"
              title="Edit task"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>

            {/* Timer toggle */}
            {task.status !== 'done' && (
              <button
                onClick={isTracking ? handleStopTracking : handleStartTracking}
                className={classNames(
                  'p-2 rounded transition-colors',
                  isTracking
                    ? 'text-red-500 hover:bg-red-50'
                    : 'text-gray-400 hover:text-indigo-500 hover:bg-indigo-50'
                )}
                title={isTracking ? 'Stop timer' : 'Start timer'}
              >
                {isTracking ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </button>
            )}

            {/* Focus mode */}
            {task.status !== 'done' && (
              <button
                onClick={handleFocus}
                className="p-2 text-gray-400 hover:text-purple-500 hover:bg-purple-50 rounded transition-colors"
                title="Focus mode"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            )}

            {/* Delete */}
            <button
              onClick={handleDelete}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
              title="Delete task"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsEditing(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edit Task</h3>

              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Estimated Time */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Estimated Time (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editForm.estMinutes}
                    onChange={(e) => setEditForm({ ...editForm, estMinutes: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Actual Time */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Actual Time Spent (minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.actualMinutesSpent}
                    onChange={(e) => setEditForm({ ...editForm, actualMinutesSpent: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Priority
                  </label>
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as 'low' | 'medium' | 'high' })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-md hover:bg-gray-50 dark:bg-gray-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
