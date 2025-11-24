import { useDroppable } from '@dnd-kit/core'
import { motion, AnimatePresence } from 'framer-motion'
import TaskBlock from './TaskBlock'
import type { Task } from '@/types'
import { classNames } from '@/lib/utils'

interface UnscheduledTaskListProps {
  tasks: Task[]
}

export default function UnscheduledTaskList({ tasks }: UnscheduledTaskListProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'unscheduled',
  })

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        Unscheduled Tasks ({tasks.length})
      </h3>

      <div
        ref={setNodeRef}
        className={classNames(
          'min-h-[100px] rounded-lg border-2 border-dashed transition-colors p-2',
          isOver ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 bg-gray-50'
        )}
      >
        {tasks.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-8">
            Drag tasks here to unschedule them
          </p>
        ) : (
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {tasks.map((task) => (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                >
                  <TaskBlock task={task} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 mt-2">
        Drag tasks to the timeline above to schedule them
      </p>
    </div>
  )
}
