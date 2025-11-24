import { useState } from 'react'
import { useDroppable, useDraggable } from '@dnd-kit/core'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import type { Task } from '@/types'
import { TIMELINE_START_HOUR, TIMELINE_END_HOUR, SLOT_INTERVAL_MINUTES } from '@/types'
import { classNames } from '@/lib/utils'
import { updateTask } from '@/lib/firestore'

interface TimelineProps {
  tasks: Task[]
  onTaskClick?: (task: Task) => void
  onUpdate?: () => void
}

const priorityColors = {
  low: 'bg-slate-200 border-slate-300 hover:bg-slate-300',
  medium: 'bg-amber-200 border-amber-300 hover:bg-amber-300',
  high: 'bg-red-200 border-red-300 hover:bg-red-300',
}

// Generate hour labels
const hours = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 },
  (_, i) => TIMELINE_START_HOUR + i
)

// Calculate position and height based on time
function getTaskPosition(startTime: string, endTime: string) {
  const [startHour, startMin] = startTime.split(':').map(Number)
  const [endHour, endMin] = endTime.split(':').map(Number)

  const startMinutes = (startHour - TIMELINE_START_HOUR) * 60 + startMin
  const endMinutes = (endHour - TIMELINE_START_HOUR) * 60 + endMin

  const top = (startMinutes / 60) * 60 // 60px per hour
  const height = ((endMinutes - startMinutes) / 60) * 60

  return { top, height: Math.max(height, 20) }
}

// Time slot component (droppable)
function TimeSlot({ time }: { time: string }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${time}`,
    data: { time },
  })

  const minute = parseInt(time.split(':')[1])
  const isHourStart = minute === 0

  return (
    <div
      ref={setNodeRef}
      className={classNames(
        'h-[15px] border-l border-gray-100 transition-colors',
        isHourStart && 'border-t border-gray-200',
        isOver && 'bg-indigo-100'
      )}
      data-time={time}
    />
  )
}

// Draggable scheduled task component
function DraggableScheduledTask({
  task,
  top,
  height,
  onEditClick
}: {
  task: Task
  top: number
  height: number
  onEditClick: (task: Task) => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={classNames(
        'absolute left-1 right-1 rounded border-l-4 px-2 py-1 cursor-grab active:cursor-grabbing',
        'shadow-sm hover:shadow-md transition-shadow',
        priorityColors[task.priority],
        task.status === 'done' && 'opacity-50',
        isDragging && 'opacity-50 z-50'
      )}
      style={{ top, height, minHeight: 24 }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className={classNames(
            'text-xs font-medium text-gray-800 truncate',
            task.status === 'done' && 'line-through'
          )}>
            {task.title}
          </p>
          {height > 30 && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {task.startTimeISO} - {task.endTimeISO}
            </p>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEditClick(task)
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="p-0.5 text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:bg-white dark:bg-gray-800/50 rounded transition-colors"
          title="Edit task"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default function Timeline({ tasks, onUpdate }: TimelineProps) {
  const scheduledTasks = tasks.filter((t) => t.startTimeISO && t.endTimeISO)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editForm, setEditForm] = useState({
    title: '',
    estMinutes: 0,
    actualMinutesSpent: 0,
    priority: 'medium' as 'low' | 'medium' | 'high',
  })

  const handleEditClick = (task: Task) => {
    setEditingTask(task)
    setEditForm({
      title: task.title,
      estMinutes: task.estMinutes,
      actualMinutesSpent: task.actualMinutesSpent,
      priority: task.priority,
    })
  }

  const handleSaveEdit = async () => {
    if (!editingTask) return
    try {
      await updateTask(editingTask.id, {
        title: editForm.title,
        estMinutes: editForm.estMinutes,
        actualMinutesSpent: editForm.actualMinutesSpent,
        priority: editForm.priority,
      })
      toast.success('Task updated')
      setEditingTask(null)
      onUpdate?.()
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task')
    }
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Today's Schedule
          </h3>
        </div>

        <div className="flex overflow-auto max-h-[600px]">
          {/* Hour labels */}
          <div className="flex-shrink-0 w-16 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            {hours.map((hour) => (
              <div
                key={hour}
                className="h-[60px] flex items-start justify-end pr-2 pt-1 text-xs text-gray-500 dark:text-gray-400 font-medium"
              >
                {hour.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Timeline grid with tasks */}
          <div className="flex-1 relative">
            {/* Time slots grid */}
            <div className="absolute inset-0">
              {hours.map((hour) => (
                <div key={hour} className="h-[60px]">
                  {Array.from({ length: 60 / SLOT_INTERVAL_MINUTES }, (_, i) => {
                    const minute = i * SLOT_INTERVAL_MINUTES
                    const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
                    return <TimeSlot key={time} time={time} />
                  })}
                </div>
              ))}
            </div>

            {/* Hour lines */}
            {hours.map((hour) => (
              <div
                key={`line-${hour}`}
                className="absolute left-0 right-0 border-t border-gray-100"
                style={{ top: (hour - TIMELINE_START_HOUR) * 60 }}
              />
            ))}

            {/* Current time indicator */}
            <CurrentTimeIndicator />

            {/* Scheduled tasks - now draggable */}
            <div className="absolute inset-0">
              {scheduledTasks.map((task) => {
                if (!task.startTimeISO || !task.endTimeISO) return null
                const { top, height } = getTaskPosition(task.startTimeISO, task.endTimeISO)

                return (
                  <DraggableScheduledTask
                    key={task.id}
                    task={task}
                    top={top}
                    height={height}
                    onEditClick={handleEditClick}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setEditingTask(null)}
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
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                {/* Scheduled Time Display */}
                <div className="pt-2 border-t">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Scheduled: {editingTask.startTimeISO} - {editingTask.endTimeISO}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    (Drag task to reschedule or drag to unscheduled area to remove from timeline)
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setEditingTask(null)}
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

function CurrentTimeIndicator() {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()

  // Only show if within timeline range
  if (currentHour < TIMELINE_START_HOUR || currentHour > TIMELINE_END_HOUR) {
    return null
  }

  const top = ((currentHour - TIMELINE_START_HOUR) * 60 + currentMinute) / 60 * 60

  return (
    <div
      className="absolute left-0 right-0 flex items-center z-10 pointer-events-none"
      style={{ top }}
    >
      <div className="w-2 h-2 rounded-full bg-red-500" />
      <div className="flex-1 h-0.5 bg-red-500" />
    </div>
  )
}
