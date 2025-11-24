export interface TaskTemplate {
  id: string
  title: string
  category: 'work' | 'study' | 'health' | 'personal' | 'routine'
  estMinutes: number
  priority: 'low' | 'medium' | 'high'
  description: string
  icon: string
}

export const taskTemplates: TaskTemplate[] = [
  // Work Templates
  {
    id: 'deep-work',
    title: 'Deep Work Session',
    category: 'work',
    estMinutes: 120,
    priority: 'high',
    description: 'Focused work on complex tasks',
    icon: '🎯'
  },
  {
    id: 'meeting',
    title: 'Team Meeting',
    category: 'work',
    estMinutes: 60,
    priority: 'medium',
    description: 'Regular team sync or standup',
    icon: '👥'
  },
  {
    id: 'email-inbox',
    title: 'Process Emails',
    category: 'work',
    estMinutes: 30,
    priority: 'medium',
    description: 'Clear inbox and respond to messages',
    icon: '📧'
  },
  {
    id: 'code-review',
    title: 'Code Review',
    category: 'work',
    estMinutes: 45,
    priority: 'high',
    description: 'Review pull requests and provide feedback',
    icon: '👨‍💻'
  },

  // Study Templates
  {
    id: 'study-session',
    title: 'Study Session',
    category: 'study',
    estMinutes: 90,
    priority: 'high',
    description: 'Focused study time for learning',
    icon: '📚'
  },
  {
    id: 'practice-problems',
    title: 'Practice Problems',
    category: 'study',
    estMinutes: 60,
    priority: 'high',
    description: 'Work on practice exercises',
    icon: '✏️'
  },
  {
    id: 'watch-tutorial',
    title: 'Watch Tutorial',
    category: 'study',
    estMinutes: 45,
    priority: 'medium',
    description: 'Video course or tutorial',
    icon: '🎥'
  },
  {
    id: 'read-documentation',
    title: 'Read Documentation',
    category: 'study',
    estMinutes: 30,
    priority: 'medium',
    description: 'Read technical docs or articles',
    icon: '📖'
  },

  // Health Templates
  {
    id: 'workout',
    title: 'Workout',
    category: 'health',
    estMinutes: 60,
    priority: 'high',
    description: 'Exercise and physical activity',
    icon: '💪'
  },
  {
    id: 'meditation',
    title: 'Meditation',
    category: 'health',
    estMinutes: 15,
    priority: 'medium',
    description: 'Mindfulness and relaxation',
    icon: '🧘'
  },
  {
    id: 'walk',
    title: 'Walk',
    category: 'health',
    estMinutes: 30,
    priority: 'low',
    description: 'Light walk or outdoor time',
    icon: '🚶'
  },
  {
    id: 'yoga',
    title: 'Yoga Session',
    category: 'health',
    estMinutes: 45,
    priority: 'medium',
    description: 'Yoga practice and stretching',
    icon: '🧘‍♀️'
  },

  // Personal Templates
  {
    id: 'hobby-time',
    title: 'Hobby Time',
    category: 'personal',
    estMinutes: 60,
    priority: 'low',
    description: 'Personal hobby or creative activity',
    icon: '🎨'
  },
  {
    id: 'read-book',
    title: 'Reading',
    category: 'personal',
    estMinutes: 45,
    priority: 'low',
    description: 'Read for pleasure',
    icon: '📗'
  },
  {
    id: 'journal',
    title: 'Journaling',
    category: 'personal',
    estMinutes: 15,
    priority: 'low',
    description: 'Personal reflection and writing',
    icon: '📝'
  },
  {
    id: 'social-time',
    title: 'Social Time',
    category: 'personal',
    estMinutes: 90,
    priority: 'medium',
    description: 'Spend time with friends or family',
    icon: '🤝'
  },

  // Routine Templates
  {
    id: 'morning-routine',
    title: 'Morning Routine',
    category: 'routine',
    estMinutes: 60,
    priority: 'high',
    description: 'Morning habits and preparation',
    icon: '🌅'
  },
  {
    id: 'evening-routine',
    title: 'Evening Routine',
    category: 'routine',
    estMinutes: 45,
    priority: 'high',
    description: 'Wind down and prepare for bed',
    icon: '🌙'
  },
  {
    id: 'meal-prep',
    title: 'Meal Prep',
    category: 'routine',
    estMinutes: 60,
    priority: 'medium',
    description: 'Prepare meals for the day/week',
    icon: '🍳'
  },
  {
    id: 'cleaning',
    title: 'Cleaning',
    category: 'routine',
    estMinutes: 30,
    priority: 'low',
    description: 'Tidy up and organize',
    icon: '🧹'
  },
  {
    id: 'grocery-shopping',
    title: 'Grocery Shopping',
    category: 'routine',
    estMinutes: 60,
    priority: 'medium',
    description: 'Buy groceries and essentials',
    icon: '🛒'
  },
  {
    id: 'laundry',
    title: 'Laundry',
    category: 'routine',
    estMinutes: 45,
    priority: 'low',
    description: 'Wash and fold clothes',
    icon: '👕'
  }
]

export const getTemplatesByCategory = (category: TaskTemplate['category']) => {
  return taskTemplates.filter(t => t.category === category)
}

export const getTemplateById = (id: string) => {
  return taskTemplates.find(t => t.id === id)
}

export const categories = [
  { id: 'work', name: 'Work', icon: '💼' },
  { id: 'study', name: 'Study', icon: '📚' },
  { id: 'health', name: 'Health', icon: '💪' },
  { id: 'personal', name: 'Personal', icon: '🎯' },
  { id: 'routine', name: 'Routine', icon: '🔄' }
] as const
