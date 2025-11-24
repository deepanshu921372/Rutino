import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  getDoc,
  serverTimestamp,
  Timestamp,
  orderBy,
  increment,
} from 'firebase/firestore'
import { db } from './firebase'
import type { Task, WeeklyGoal, TaskFormData, WeeklyGoalFormData, AIScheduleItem } from '@/types'

// Helper to convert Firestore timestamp to Date
function convertTimestamp(timestamp: Timestamp | null): Date {
  return timestamp?.toDate() || new Date()
}

// Helper function to generate recurring task dates
function generateRecurringDates(startDate: string, recurrence: TaskFormData['recurrence'], daysAhead = 30): string[] {
  if (!recurrence) return [startDate]

  const dates: string[] = []
  const start = new Date(startDate)
  const end = recurrence.endDate ? new Date(recurrence.endDate) : new Date(start.getTime() + daysAhead * 24 * 60 * 60 * 1000)

  let current = new Date(start)

  while (current <= end && dates.length < 90) { // Max 90 instances
    const dateStr = current.toISOString().split('T')[0]

    if (recurrence.frequency === 'daily') {
      dates.push(dateStr)
      current.setDate(current.getDate() + recurrence.interval)
    } else if (recurrence.frequency === 'weekly' && recurrence.daysOfWeek) {
      const dayOfWeek = current.getDay()
      if (recurrence.daysOfWeek.includes(dayOfWeek)) {
        dates.push(dateStr)
      }
      current.setDate(current.getDate() + 1)
    } else if (recurrence.frequency === 'custom') {
      dates.push(dateStr)
      current.setDate(current.getDate() + recurrence.interval)
    } else {
      break
    }
  }

  return dates
}

// Tasks
export async function createTask(userId: string, data: TaskFormData): Promise<string> {
  // If recurring, create multiple task instances
  if (data.isRecurring && data.recurrence) {
    const dates = generateRecurringDates(data.dateISO, data.recurrence)
    const parentDocRef = await addDoc(collection(db, 'tasks'), {
      ...data,
      userId,
      status: 'pending',
      startTimeISO: null,
      endTimeISO: null,
      actualMinutesSpent: 0,
      isTracking: false,
      trackingStartedAt: null,
      recurringParentId: null,
      createdAt: serverTimestamp(),
    })

    // Create instances for future dates
    const batch = dates.slice(1).map(dateISO =>
      addDoc(collection(db, 'tasks'), {
        ...data,
        dateISO,
        userId,
        status: 'pending',
        startTimeISO: null,
        endTimeISO: null,
        actualMinutesSpent: 0,
        isTracking: false,
        trackingStartedAt: null,
        recurringParentId: parentDocRef.id,
        createdAt: serverTimestamp(),
      })
    )

    await Promise.all(batch)

    // Update weekly goal progress if linked
    if (data.linkedGoalId) {
      await updateDoc(doc(db, 'weeklyGoals', data.linkedGoalId), {
        progressMinutes: increment(data.estMinutes * dates.length),
      })
    }

    return parentDocRef.id
  }

  // Non-recurring task
  const docRef = await addDoc(collection(db, 'tasks'), {
    ...data,
    userId,
    status: 'pending',
    startTimeISO: null,
    endTimeISO: null,
    actualMinutesSpent: 0,
    isTracking: false,
    trackingStartedAt: null,
    recurringParentId: null,
    createdAt: serverTimestamp(),
  })

  // Update weekly goal progress if linked
  if (data.linkedGoalId) {
    await updateDoc(doc(db, 'weeklyGoals', data.linkedGoalId), {
      progressMinutes: increment(data.estMinutes),
    })
  }

  return docRef.id
}

export async function getTasksForDate(userId: string, dateISO: string): Promise<Task[]> {
  const q = query(
    collection(db, 'tasks'),
    where('userId', '==', userId),
    where('dateISO', '==', dateISO),
    orderBy('createdAt', 'asc')
  )

  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    startTimeISO: null,
    endTimeISO: null,
    actualMinutesSpent: 0,
    isTracking: false,
    trackingStartedAt: null,
    ...doc.data(),
    createdAt: convertTimestamp(doc.data().createdAt),
  })) as Task[]
}

export async function getTasksForDateRange(userId: string, startDateISO: string, endDateISO: string): Promise<Task[]> {
  const q = query(
    collection(db, 'tasks'),
    where('userId', '==', userId),
    where('dateISO', '>=', startDateISO),
    where('dateISO', '<=', endDateISO),
    orderBy('dateISO', 'asc'),
    orderBy('createdAt', 'asc')
  )

  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    startTimeISO: null,
    endTimeISO: null,
    actualMinutesSpent: 0,
    isTracking: false,
    trackingStartedAt: null,
    ...doc.data(),
    createdAt: convertTimestamp(doc.data().createdAt),
  })) as Task[]
}

export async function updateTaskStatus(taskId: string, status: Task['status']): Promise<void> {
  await updateDoc(doc(db, 'tasks', taskId), { status })
}

export async function updateTaskSchedule(
  taskId: string,
  startTimeISO: string | null,
  endTimeISO: string | null
): Promise<void> {
  await updateDoc(doc(db, 'tasks', taskId), { startTimeISO, endTimeISO })
}

export async function updateTaskTracking(
  taskId: string,
  isTracking: boolean,
  trackingStartedAt: string | null,
  actualMinutesSpent?: number
): Promise<void> {
  const updates: Record<string, unknown> = { isTracking, trackingStartedAt }
  if (actualMinutesSpent !== undefined) {
    updates.actualMinutesSpent = actualMinutesSpent
  }
  await updateDoc(doc(db, 'tasks', taskId), updates)
}

export async function incrementTaskTime(taskId: string, minutes: number): Promise<void> {
  await updateDoc(doc(db, 'tasks', taskId), {
    actualMinutesSpent: increment(minutes),
  })
}

export async function deleteTask(taskId: string): Promise<void> {
  await deleteDoc(doc(db, 'tasks', taskId))
}

export async function updateTask(
  taskId: string,
  updates: {
    title?: string
    estMinutes?: number
    priority?: 'low' | 'medium' | 'high'
    actualMinutesSpent?: number
  }
): Promise<void> {
  await updateDoc(doc(db, 'tasks', taskId), updates)
}

export async function applyAISchedule(schedule: AIScheduleItem[]): Promise<void> {
  const updates = schedule.map((item) =>
    updateDoc(doc(db, 'tasks', item.id), {
      startTimeISO: item.startTimeISO,
      endTimeISO: item.endTimeISO,
    })
  )
  await Promise.all(updates)
}

// Weekly Goals
export async function createWeeklyGoal(userId: string, data: WeeklyGoalFormData): Promise<string> {
  const docRef = await addDoc(collection(db, 'weeklyGoals'), {
    ...data,
    userId,
    progressMinutes: 0,
    createdAt: serverTimestamp(),
  })
  return docRef.id
}

export async function getWeeklyGoals(userId: string): Promise<WeeklyGoal[]> {
  const q = query(
    collection(db, 'weeklyGoals'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  )

  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: convertTimestamp(doc.data().createdAt),
  })) as WeeklyGoal[]
}

export async function getWeeklyGoal(goalId: string): Promise<WeeklyGoal | null> {
  const docSnap = await getDoc(doc(db, 'weeklyGoals', goalId))
  if (!docSnap.exists()) return null
  return {
    id: docSnap.id,
    ...docSnap.data(),
    createdAt: convertTimestamp(docSnap.data().createdAt),
  } as WeeklyGoal
}

export async function updateWeeklyGoalProgress(goalId: string, progressMinutes: number): Promise<void> {
  await updateDoc(doc(db, 'weeklyGoals', goalId), { progressMinutes })
}

export async function deleteWeeklyGoal(goalId: string): Promise<void> {
  await deleteDoc(doc(db, 'weeklyGoals', goalId))
}

// Focus Sessions
export async function createFocusSession(
  userId: string,
  taskId: string
): Promise<string> {
  const docRef = await addDoc(collection(db, 'focusSessions'), {
    userId,
    taskId,
    startedAt: serverTimestamp(),
    endedAt: null,
    durationMinutes: 0,
    completed: false,
  })
  return docRef.id
}

export async function completeFocusSession(
  sessionId: string,
  durationMinutes: number,
  completed: boolean
): Promise<void> {
  await updateDoc(doc(db, 'focusSessions', sessionId), {
    endedAt: serverTimestamp(),
    durationMinutes,
    completed,
  })
}

// Cloud Function callers
const API_BASE = import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true'
  ? 'http://localhost:5001/rutino-52bcd/us-central1'
  : `https://us-central1-${import.meta.env.VITE_FIREBASE_PROJECT_ID}.cloudfunctions.net`

export async function callGenerateSchedule(
  tasks: Task[],
  goals: WeeklyGoal[]
): Promise<{ status: string; schedule?: AIScheduleItem[]; message?: string }> {
  const response = await fetch(`${API_BASE}/generateSchedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tasks, goals }),
  })
  return response.json()
}

export async function callBreakdownGoal(
  goal: WeeklyGoal
): Promise<{ status: string; tasks?: Array<{ title: string; estMinutes: number }>; message?: string }> {
  const response = await fetch(`${API_BASE}/breakdownGoal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ goal }),
  })
  return response.json()
}
