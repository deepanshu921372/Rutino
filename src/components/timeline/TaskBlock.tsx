import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'framer-motion'
import type { Task } from '@/types'
import { formatMinutes, classNames } from '@/lib/utils'

interface TaskBlockProps {
  task: Task
  isOverlay?: boolean
  style?: React.CSSProperties
}

const priorityColors = {
  low: 'bg-slate-500 border-slate-600',
  medium: 'bg-amber-500 border-amber-600',
  high: 'bg-red-500 border-red-600',
}

const priorityBgColors = {
  low: 'bg-slate-100 border-slate-300',
  medium: 'bg-amber-100 border-amber-300',
  high: 'bg-red-100 border-red-300',
}

export default function TaskBlock({ task, isOverlay, style }: TaskBlockProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  })

  const dragStyle = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined

  return (
    <motion.div
      ref={setNodeRef}
      style={{ ...style, ...dragStyle }}
      {...listeners}
      {...attributes}
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: isDragging ? 0.5 : 1, scale: 1 }}
      className={classNames(
        'rounded-lg border-2 p-2 cursor-grab active:cursor-grabbing select-none',
        'shadow-sm hover:shadow-md transition-shadow',
        isOverlay ? priorityColors[task.priority] + ' text-white' : priorityBgColors[task.priority],
        isDragging && 'opacity-50',
        task.status === 'done' && 'opacity-60 line-through'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className={classNames(
            'font-medium text-sm truncate',
            isOverlay ? 'text-white' : 'text-gray-900'
          )}>
            {task.title}
          </p>
          <p className={classNames(
            'text-xs mt-0.5',
            isOverlay ? 'text-white/80' : 'text-gray-500'
          )}>
            {formatMinutes(task.estMinutes)}
            {task.actualMinutesSpent > 0 && ` (${formatMinutes(task.actualMinutesSpent)} done)`}
          </p>
        </div>
        <div
          className={classNames(
            'w-2 h-2 rounded-full flex-shrink-0 mt-1',
            priorityColors[task.priority].split(' ')[0]
          )}
        />
      </div>
      {task.startTimeISO && task.endTimeISO && (
        <p className={classNames(
          'text-xs mt-1',
          isOverlay ? 'text-white/70' : 'text-gray-400'
        )}>
          {task.startTimeISO} - {task.endTimeISO}
        </p>
      )}
    </motion.div>
  )
}

// Overlay version for drag preview
export function TaskBlockOverlay({ task }: { task: Task }) {
  return (
    <div
      className={classNames(
        'rounded-lg border-2 p-2 shadow-xl',
        priorityColors[task.priority],
        'text-white min-w-[150px]'
      )}
    >
      <p className="font-medium text-sm truncate">{task.title}</p>
      <p className="text-xs text-white/80 mt-0.5">{formatMinutes(task.estMinutes)}</p>
    </div>
  )
}
