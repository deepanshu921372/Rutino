import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/hooks/useAuth'
import { ThemeProvider } from '@/hooks/useTheme'
import AppShell from '@/components/AppShell'
import ProtectedRoute from '@/components/ProtectedRoute'
import LoginPage from '@/pages/auth/LoginPage'
import TodayPage from '@/pages/TodayPage'
import CreateTaskPage from '@/pages/CreateTaskPage'
import WeeklyGoalsPage from '@/pages/WeeklyGoalsPage'
import FocusPage from '@/pages/FocusPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import SettingsPage from '@/pages/SettingsPage'
import TemplatesPage from '@/pages/TemplatesPage'
import CalendarPage from '@/pages/CalendarPage'

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
        <Routes>
          {/* Auth Routes */}
          <Route path="/auth/login" element={<LoginPage />} />

          {/* Focus Page (full screen, no app shell) */}
          <Route
            path="/focus"
            element={
              <ProtectedRoute>
                <FocusPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Routes with App Shell */}
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/today" element={<TodayPage />} />
            <Route path="/tasks/new" element={<CreateTaskPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/weekly-goals" element={<WeeklyGoalsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>

        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#363636',
              color: '#fff',
            },
          }}
        />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
