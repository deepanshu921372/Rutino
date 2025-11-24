import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { callGenerateSchedule, applyAISchedule } from '@/lib/firestore'
import type { Task, WeeklyGoal } from '@/types'

interface AIScheduleButtonProps {
  tasks: Task[]
  goals: WeeklyGoal[]
  onScheduleApplied: () => void
}

export default function AIScheduleButton({ tasks, goals, onScheduleApplied }: AIScheduleButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)

  const handleGenerateSchedule = async () => {
    if (tasks.length === 0) {
      toast.error('No tasks to schedule')
      return
    }

    setIsLoading(true)
    try {
      const result = await callGenerateSchedule(tasks, goals)

      if (result.status === 'success' && result.schedule) {
        await applyAISchedule(result.schedule)
        toast.success('Schedule generated successfully!')
        onScheduleApplied()
      } else {
        toast.error(result.message || 'Failed to generate schedule')
      }
    } catch (error) {
      console.error('Error generating schedule:', error)
      toast.error('Failed to generate schedule')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative">
      <motion.button
        onClick={handleGenerateSchedule}
        disabled={isLoading}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg shadow-lg hover:shadow-xl transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>Generating...</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span>AI Schedule</span>
          </>
        )}
      </motion.button>

      <AnimatePresence>
        {showTooltip && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap"
          >
            Auto-generate optimal schedule with AI
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
