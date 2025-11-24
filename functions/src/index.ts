import { onRequest } from 'firebase-functions/v2/https'
import * as admin from 'firebase-admin'

admin.initializeApp()

interface Task {
  id: string
  title: string
  estMinutes: number
  priority: 'low' | 'medium' | 'high'
  status: string
  startTimeISO?: string | null
  endTimeISO?: string | null
}

interface WeeklyGoal {
  id: string
  title: string
  targetMinutes: number
  progressMinutes: number
}

interface ScheduleItem {
  id: string
  startTimeISO: string
  endTimeISO: string
  rationale?: string
}

// Greedy fallback scheduler
function greedyScheduler(tasks: Task[]): ScheduleItem[] {
  // Sort by priority (high first) then by estMinutes (shorter first)
  const priorityOrder = { high: 0, medium: 1, low: 2 }
  const sortedTasks = [...tasks]
    .filter((t) => t.status !== 'done')
    .sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
      if (priorityDiff !== 0) return priorityDiff
      return a.estMinutes - b.estMinutes
    })

  const schedule: ScheduleItem[] = []
  let currentMinutes = 5 * 60 // Start at 5 AM (in minutes from midnight)
  const endOfDay = 23 * 60 // End at 11 PM

  for (const task of sortedTasks) {
    if (currentMinutes + task.estMinutes > endOfDay) {
      continue // Skip if it doesn't fit
    }

    const startHour = Math.floor(currentMinutes / 60)
    const startMin = currentMinutes % 60
    const endMinutes = currentMinutes + task.estMinutes
    const endHour = Math.floor(endMinutes / 60)
    const endMin = endMinutes % 60

    // Snap to 15-minute intervals
    const snappedEndMin = Math.ceil(endMin / 15) * 15
    const finalEndHour = snappedEndMin >= 60 ? endHour + 1 : endHour
    const finalEndMin = snappedEndMin >= 60 ? 0 : snappedEndMin

    schedule.push({
      id: task.id,
      startTimeISO: `${startHour.toString().padStart(2, '0')}:${startMin.toString().padStart(2, '0')}`,
      endTimeISO: `${finalEndHour.toString().padStart(2, '0')}:${finalEndMin.toString().padStart(2, '0')}`,
      rationale: 'Scheduled by priority and duration',
    })

    currentMinutes = finalEndHour * 60 + finalEndMin
  }

  return schedule
}

// Validate AI response
function validateSchedule(schedule: unknown, tasks: Task[]): schedule is ScheduleItem[] {
  if (!Array.isArray(schedule)) return false

  const taskIds = new Set(tasks.map((t) => t.id))
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/

  for (const item of schedule) {
    if (typeof item !== 'object' || item === null) return false
    if (typeof item.id !== 'string' || !taskIds.has(item.id)) return false
    if (typeof item.startTimeISO !== 'string' || !timeRegex.test(item.startTimeISO)) return false
    if (typeof item.endTimeISO !== 'string' || !timeRegex.test(item.endTimeISO)) return false
  }

  return true
}

/**
 * generateSchedule - AI-powered schedule generation using OpenRouter
 */
export const generateSchedule = onRequest(
  {
    cors: true,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }

    try {
      const { tasks, goals } = req.body as { tasks: Task[]; goals: WeeklyGoal[] }

      if (!tasks || !Array.isArray(tasks)) {
        res.status(400).json({ status: 'error', message: 'Tasks array required' })
        return
      }

      const pendingTasks = tasks.filter((t) => t.status !== 'done')

      if (pendingTasks.length === 0) {
        res.status(200).json({
          status: 'success',
          schedule: [],
          message: 'No pending tasks to schedule',
        })
        return
      }

      const apiKey = process.env.OPENROUTER_API_KEY

      // If no API key, use greedy scheduler
      if (!apiKey) {
        console.log('No OpenRouter API key, using greedy scheduler')
        const schedule = greedyScheduler(pendingTasks)
        res.status(200).json({
          status: 'success',
          schedule,
          message: 'Generated using fallback scheduler (no AI key configured)',
        })
        return
      }

      // Build the prompt for AI
      const taskList = pendingTasks
        .map(
          (t) =>
            `- ID: ${t.id}, Title: "${t.title}", Duration: ${t.estMinutes} minutes, Priority: ${t.priority}`
        )
        .join('\n')

      const goalList =
        goals && goals.length > 0
          ? goals.map((g) => `- "${g.title}": ${g.progressMinutes}/${g.targetMinutes} minutes`).join('\n')
          : 'No weekly goals set'

      const prompt = `You are a productivity assistant. Schedule these tasks for today (5 AM to 11 PM).

TASKS:
${taskList}

WEEKLY GOALS:
${goalList}

RULES:
1. Schedule high priority tasks during peak hours (9 AM - 12 PM, 2 PM - 5 PM)
2. Allow 15-minute breaks between tasks
3. Don't schedule past 11 PM
4. Group related tasks if possible
5. Start times should be on 15-minute intervals (e.g., 09:00, 09:15, 09:30)

Return ONLY a valid JSON array with this exact format:
[
  { "id": "task_id", "startTimeISO": "HH:MM", "endTimeISO": "HH:MM", "rationale": "brief reason" }
]

No markdown, no explanation, just the JSON array.`

      // Call OpenRouter API
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://rutino.app',
          'X-Title': 'Rutino',
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3-haiku',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
          temperature: 0.3,
        }),
      })

      if (!response.ok) {
        console.error('OpenRouter API error:', response.status, await response.text())
        // Fallback to greedy scheduler
        const schedule = greedyScheduler(pendingTasks)
        res.status(200).json({
          status: 'success',
          schedule,
          message: 'AI unavailable, used fallback scheduler',
        })
        return
      }

      const data = await response.json()
      const aiContent = data.choices?.[0]?.message?.content || ''

      // Try to parse the AI response
      let schedule: ScheduleItem[]
      try {
        // Extract JSON from response (handle potential markdown wrapper)
        const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
        if (!jsonMatch) throw new Error('No JSON array found')

        const parsed = JSON.parse(jsonMatch[0])

        if (validateSchedule(parsed, pendingTasks)) {
          schedule = parsed
        } else {
          throw new Error('Invalid schedule format')
        }
      } catch (parseError) {
        console.error('Failed to parse AI response:', parseError, aiContent)
        // Fallback to greedy scheduler
        schedule = greedyScheduler(pendingTasks)
        res.status(200).json({
          status: 'success',
          schedule,
          message: 'AI response invalid, used fallback scheduler',
        })
        return
      }

      res.status(200).json({
        status: 'success',
        schedule,
        message: 'Schedule generated by AI',
      })
    } catch (error) {
      console.error('Error in generateSchedule:', error)
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
      })
    }
  }
)

/**
 * breakdownGoal - AI-powered goal breakdown into tasks
 */
export const breakdownGoal = onRequest(
  {
    cors: true,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }

    try {
      const { goal } = req.body as { goal: WeeklyGoal }

      if (!goal) {
        res.status(400).json({ status: 'error', message: 'Goal required' })
        return
      }

      const apiKey = process.env.OPENROUTER_API_KEY

      if (!apiKey) {
        // Return default breakdown
        const defaultTasks = [
          { title: `Work on ${goal.title} - Part 1`, estMinutes: Math.floor(goal.targetMinutes / 5) },
          { title: `Work on ${goal.title} - Part 2`, estMinutes: Math.floor(goal.targetMinutes / 5) },
          { title: `Work on ${goal.title} - Part 3`, estMinutes: Math.floor(goal.targetMinutes / 5) },
          { title: `Review ${goal.title} progress`, estMinutes: 30 },
          { title: `Complete ${goal.title}`, estMinutes: Math.floor(goal.targetMinutes / 5) },
        ]
        res.status(200).json({
          status: 'success',
          tasks: defaultTasks,
          message: 'Default breakdown (no AI key configured)',
        })
        return
      }

      const prompt = `Break down this weekly goal into 3-7 specific, actionable tasks.

GOAL: "${goal.title}"
TARGET TIME: ${goal.targetMinutes} minutes total for the week
PROGRESS SO FAR: ${goal.progressMinutes} minutes

Return ONLY a valid JSON array:
[
  { "title": "Specific task description", "estMinutes": 30 }
]

Make tasks specific and achievable. Total estimated time should roughly equal remaining time (${goal.targetMinutes - goal.progressMinutes} minutes).
No markdown, no explanation, just the JSON array.`

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://rutino.app',
          'X-Title': 'Rutino',
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3-haiku',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 1000,
          temperature: 0.5,
        }),
      })

      if (!response.ok) {
        console.error('OpenRouter API error:', response.status)
        res.status(500).json({ status: 'error', message: 'AI service unavailable' })
        return
      }

      const data = await response.json()
      const aiContent = data.choices?.[0]?.message?.content || ''

      try {
        const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
        if (!jsonMatch) throw new Error('No JSON array found')

        const tasks = JSON.parse(jsonMatch[0])
        res.status(200).json({
          status: 'success',
          tasks,
          message: 'Tasks generated by AI',
        })
      } catch (parseError) {
        console.error('Failed to parse AI response:', parseError)
        res.status(500).json({ status: 'error', message: 'Failed to parse AI response' })
      }
    } catch (error) {
      console.error('Error in breakdownGoal:', error)
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
      })
    }
  }
)
