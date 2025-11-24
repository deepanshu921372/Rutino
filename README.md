# Rutino

AI-powered daily routine planner that helps you manage tasks and weekly goals with intelligent scheduling.

## Current Project Status

### Completed Features

#### Authentication
- [x] Google OAuth sign-in with Firebase Auth
- [x] Auto-redirect to login for unauthenticated users
- [x] User session persistence
- [x] Sign out functionality
- [x] User profile creation on first login (stored in Firestore)

#### Task Management
- [x] Create new tasks with title, estimated time, date, and priority
- [x] Quick time presets (15m, 30m, 1h, 2h)
- [x] Priority levels (Low, Medium, High) with color coding
- [x] View today's tasks in List or Timeline view
- [x] Mark tasks as done/pending (toggle)
- [x] Delete tasks
- [x] **Edit tasks** - Update title, estimated time, actual time, and priority via modal
- [x] Task statistics display (Total Tasks, Completed, Estimated Time, Actual Time)
- [x] Link tasks to weekly goals (optional)
- [x] **Start/Stop time tracking** with auto-save every 20 seconds
- [x] Actual time spent tracking per task

#### Timeline & Scheduling
- [x] **Drag & Drop Timeline** (5 AM - 11 PM, 15-minute slots)
- [x] Drag tasks from unscheduled area to timeline slots
- [x] Drag scheduled tasks back to unscheduled area
- [x] **Re-drag scheduled tasks** to different time slots
- [x] **Edit tasks from timeline** - Click edit icon on scheduled tasks
- [x] Visual task blocks with priority-based colors
- [x] Time slot snapping (15-minute intervals)
- [x] Toggle between List and Timeline views
- [x] Current time indicator (red line)

#### AI Schedule Generator
- [x] **AI-powered schedule generation** using OpenRouter API (Claude 3 Haiku)
- [x] "Auto Schedule" button to generate optimal schedule
- [x] Considers task priority and estimated duration
- [x] Peak hours scheduling (9 AM - 12 PM, 2 PM - 5 PM) for high priority
- [x] 15-minute breaks between tasks
- [x] Greedy fallback scheduler when AI unavailable

#### AI Day Planner
- [x] **"Plan My Day" button** - Describe your entire day in natural language
- [x] Input your routine: wake time, college/work hours, meals, free time
- [x] AI extracts all tasks and fixed commitments automatically
- [x] **Includes existing pending tasks** - AI schedules your current tasks alongside new routine items
- [x] Visual distinction between existing tasks (rescheduled) and new tasks (created)
- [x] Review extracted tasks before creating
- [x] One-click apply: reschedules existing tasks + creates new ones
- [x] Works locally (direct OpenRouter API call from browser)

#### Focus Mode & Pomodoro Timer
- [x] **Full-screen focus page** (`/focus`)
- [x] Circular progress timer with animations
- [x] Preset durations: 15m, 25m, 45m, 60m
- [x] Start, Pause, Resume, Reset controls
- [x] Task selector for focus sessions
- [x] Focus session tracking in Firestore
- [x] Notification sound on completion
- [x] "Mark Done" and "Another Round" options

#### Weekly Goals
- [x] Create weekly goals with title, week start date, and target minutes
- [x] View all weekly goals
- [x] Progress bar showing completion percentage
- [x] Delete goals
- [x] **AI Breakdown** - Generate 3-7 actionable tasks from a goal using AI
- [x] Auto-link generated tasks to the parent goal

#### Analytics Dashboard
- [x] **Comprehensive Analytics Page** at `/analytics`
- [x] **Summary Cards** - Tasks completed, time worked, current streak, week-over-week improvement
- [x] **Productivity Score (0-100)** - Weighted calculation based on:
  - Completion rate (40%)
  - Time accuracy (20%)
  - Focus session usage (20%)
  - Daily consistency (20%)
- [x] **Weekly Completion Chart** - Bar chart showing daily completed vs total tasks
- [x] **Time Tracking Chart** - Area chart comparing estimated vs actual time
- [x] **Priority Breakdown** - Pie chart and stacked bar chart with priority-specific colors
- [x] **Goal Progress Visualization** - Progress bars for all weekly goals
- [x] **GitHub-style Activity Heatmap** - 365-day contribution graph with intensity levels
- [x] **Streak Tracking** - Current streak, longest streak, most productive day
- [x] Real-time data from Firestore (no dummy data)

#### UI/UX
- [x] Responsive layout with header navigation
- [x] Mobile-friendly navigation
- [x] Loading spinners during data fetch
- [x] Toast notifications for success/error feedback
- [x] Framer Motion animations for task list
- [x] Clean, modern design with Tailwind CSS
- [x] **Dark Mode** - Toggle between light and dark themes with system preference detection
- [x] Theme persistence in localStorage
- [x] Fully styled dark mode across all pages and components

#### Infrastructure
- [x] Vite + React + TypeScript project setup
- [x] Tailwind CSS 4 configuration
- [x] React Router v7 with protected routes
- [x] Firebase client SDK integration
- [x] Firestore database with composite indexes
- [x] Cloud Functions with OpenRouter AI integration
- [x] Unit tests with Vitest (11 passing tests)
- [x] ESLint + Prettier configuration
- [x] @dnd-kit/core for drag and drop functionality

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS 4
- **Animations**: Framer Motion
- **Routing**: React Router v7
- **Drag & Drop**: @dnd-kit/core
- **Charts**: Recharts (for analytics visualizations)
- **Date Utils**: date-fns
- **Backend**: Firebase (Auth, Firestore, Cloud Functions)
- **AI**: OpenRouter API (Claude 3 Haiku)
- **Testing**: Vitest

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Firebase CLI (`npm install -g firebase-tools`)

### Installation

1. Clone the repository:
```bash
git clone <repo-url>
cd rutino
```

2. Install dependencies:
```bash
npm install
npm run functions:install
```

3. Create a Firebase project:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project named "rutino"
   - Enable Authentication (Google provider)
   - Create a Firestore database (Standard edition, test mode)
   - Create required composite indexes (see Firestore Indexes section)
   - Get your web app config

4. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your Firebase config:
```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_USE_EMULATORS=false
```

5. Set up OpenRouter API key for AI features:
   - Get an API key from [OpenRouter](https://openrouter.ai/)
   - Set it as a Firebase secret:
   ```bash
   firebase functions:secrets:set OPENROUTER_API_KEY
   ```
   - Enter your OpenRouter API key when prompted

### Firestore Indexes

Create this composite index in Firebase Console > Firestore > Indexes:

**Index (tasks):**
- Collection ID: `tasks`
- Fields: `userId` (Ascending), `dateISO` (Ascending), `createdAt` (Ascending)

**Note:** Analytics queries are optimized to avoid requiring composite indexes by filtering client-side.

### Development

**Run frontend:**
```bash
npm run dev
```

**Run with Firebase Emulators:**
```bash
npm run dev:emulators
```

**Build Cloud Functions:**
```bash
npm run functions:build
```

### Testing

```bash
# Run tests in watch mode
npm test

# Run tests once
npm run test:run
```

### Linting & Formatting

```bash
npm run lint
npm run format
```

## Project Structure

```
rutino/
├── src/
│   ├── components/
│   │   ├── timeline/
│   │   │   ├── Timeline.tsx        # Drag & drop timeline grid
│   │   │   ├── TaskBlock.tsx       # Draggable task blocks
│   │   │   └── UnscheduledTaskList.tsx
│   │   ├── AppShell.tsx            # Main layout wrapper
│   │   ├── AIScheduleButton.tsx    # AI schedule generation button
│   │   ├── DayPlannerModal.tsx     # AI day planner with natural language input
│   │   ├── TaskCard.tsx            # Task card with edit modal & time tracking
│   │   ├── Loading.tsx             # Loading spinner
│   │   └── ProtectedRoute.tsx
│   ├── hooks/
│   │   ├── useAuth.tsx             # Auth context and hook
│   │   └── useTheme.tsx            # Theme context (dark/light mode)
│   ├── lib/
│   │   ├── firebase.ts             # Firebase initialization
│   │   ├── firestore.ts            # Firestore CRUD operations
│   │   ├── analytics.ts            # Analytics data aggregation
│   │   └── utils.ts                # Helper functions
│   ├── pages/
│   │   ├── auth/
│   │   │   └── LoginPage.tsx
│   │   ├── TodayPage.tsx           # List & Timeline views
│   │   ├── FocusPage.tsx           # Pomodoro timer
│   │   ├── CreateTaskPage.tsx      # Task creation with recurring options
│   │   ├── TemplatesPage.tsx       # Browse and use task templates
│   │   ├── CalendarPage.tsx        # Week calendar view
│   │   ├── WeeklyGoalsPage.tsx     # Goals with AI breakdown
│   │   ├── AnalyticsPage.tsx       # Analytics dashboard
│   │   └── SettingsPage.tsx        # Settings and API key management
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces
│   ├── test/
│   │   └── setup.ts                # Test configuration
│   ├── App.tsx                     # Main app with routing
│   └── main.tsx                    # Entry point
├── functions/
│   ├── src/
│   │   └── index.ts                # generateSchedule, breakdownGoal
│   ├── package.json
│   └── tsconfig.json
├── firebase.json                   # Firebase configuration
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Firestore indexes
└── package.json
```

## Firestore Data Model

### Collections

**users/{userId}**
```typescript
{
  displayName: string
  email: string
  timezone: string
  preferences: {
    pomodoroLength: number
    defaultFocusMinutes: number
  }
  createdAt: Timestamp
}
```

**tasks/{taskId}**
```typescript
{
  userId: string
  title: string
  estMinutes: number
  dateISO: string                    // YYYY-MM-DD format
  status: 'pending' | 'done' | 'skipped' | 'active'
  priority: 'low' | 'medium' | 'high'
  linkedGoalId: string | null
  startTimeISO: string | null        // HH:MM format (scheduled start)
  endTimeISO: string | null          // HH:MM format (scheduled end)
  actualMinutesSpent: number         // Time tracked
  isTracking: boolean                // Currently tracking time
  trackingStartedAt: string | null   // ISO timestamp when tracking started
  createdAt: Timestamp
}
```

**weeklyGoals/{goalId}**
```typescript
{
  userId: string
  title: string
  weekStartISO: string     // YYYY-MM-DD (Monday)
  targetMinutes: number
  progressMinutes: number
  createdAt: Timestamp
}
```

**focusSessions/{sessionId}**
```typescript
{
  userId: string
  taskId: string
  startedAt: Timestamp
  endedAt: Timestamp | null
  durationMinutes: number
  completed: boolean        // True if timer finished naturally
}
```

## Cloud Functions

### generateSchedule

**Endpoint:** `POST /generateSchedule`

**Description:** AI-powered schedule generation using OpenRouter (Claude 3 Haiku). Falls back to a greedy scheduler if AI is unavailable.

**Request Body:**
```json
{
  "tasks": [{ "id": "...", "title": "...", "estMinutes": 30, "priority": "high", "status": "pending" }],
  "goals": [{ "id": "...", "title": "...", "targetMinutes": 300, "progressMinutes": 60 }]
}
```

**Response:**
```json
{
  "status": "success",
  "schedule": [
    { "id": "task_id", "startTimeISO": "09:00", "endTimeISO": "09:30", "rationale": "High priority scheduled during peak hours" }
  ],
  "message": "Schedule generated by AI"
}
```

### breakdownGoal

**Endpoint:** `POST /breakdownGoal`

**Description:** AI-powered goal breakdown into actionable tasks.

**Request Body:**
```json
{
  "goal": { "id": "...", "title": "Learn React", "targetMinutes": 600, "progressMinutes": 120 }
}
```

**Response:**
```json
{
  "status": "success",
  "tasks": [
    { "title": "Complete React tutorial - Components", "estMinutes": 60 },
    { "title": "Practice useState and useEffect hooks", "estMinutes": 45 }
  ],
  "message": "Tasks generated by AI"
}
```

#### Task Templates & Recurring Tasks
- [x] **Task Templates Library** - 24 pre-defined templates across 5 categories (Work, Study, Health, Personal, Routine)
- [x] Browse and filter templates by category
- [x] Quick-create tasks from templates with one click
- [x] **Recurring Tasks** - Set tasks to repeat daily, weekly, or on custom intervals
- [x] Select specific days of the week for weekly recurring tasks
- [x] Optional end date for recurring task series
- [x] Auto-generate task instances for next 30 days

#### Calendar View
- [x] **Week Calendar View** - Visualize tasks across 7 days
- [x] Navigate between weeks with Previous/Next/Today buttons
- [x] Daily task cards showing status, priority, and time
- [x] Highlight current day
- [x] Week summary with totals (tasks, completed, time)
- [x] Click tasks to navigate to Today view

#### Settings
- [x] **OpenRouter API Key Management** - Configure personal API key for AI features
- [x] Secure localStorage storage with security warnings
- [x] Key validation and show/hide toggle
- [x] Edit mode for updating existing keys

## Upcoming Features (Roadmap)

- [x] Dark mode support
- [x] Calendar view for multi-day planning
- [x] Task templates and recurring tasks
- [ ] Push notifications for focus session completion
- [ ] Mobile responsive improvements for analytics charts
- [ ] Export/import data functionality
- [ ] Weekly AI-powered review and insights
- [ ] Category/tag system for tasks
- [ ] Custom time ranges for analytics

## Screenshots

### Login Page
Google OAuth sign-in with clean, minimal design.

### Today's Tasks (List View)
View and manage today's tasks with stats dashboard, time tracking, and quick actions.

### Today's Tasks (Timeline View)
Drag-and-drop scheduling interface with 15-minute time slots from 5 AM to 11 PM.

### Create Task
Form with title, time estimation, date picker, priority selection, and goal linking.

### Weekly Goals
Track progress towards weekly objectives with visual progress bars and AI-powered task breakdown.

### Focus Mode
Full-screen Pomodoro timer with circular progress indicator and session tracking.

### Analytics Dashboard
Comprehensive productivity analytics with:
- Summary cards (tasks completed, time worked, streaks, improvement)
- Productivity score breakdown with visual indicators
- Weekly completion rate charts
- Time tracking visualization (estimated vs actual)
- Priority distribution charts (pie chart + stacked bar chart)
- Goal progress bars
- GitHub-style activity heatmap for the past year

## License

Private - All rights reserved
