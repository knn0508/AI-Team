import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import {
  ParentDashboardPage,
  ParentOverviewPage,
  ParentWorkspaceLayout,
} from './pages/ParentPages';
import {
  StudentEntryPage,
  StudentGamesPage,
  StudentHomePage,
  StudentWorkspaceLayout,
} from './pages/StudentPages';
import {
  TeacherClassesPage,
  TeacherDashboardPage,
  TeacherEntryPage,
  TeacherRoomsPage,
  TeacherWorkspaceLayout,
} from './pages/TeacherPages';
import { AuthProvider } from './state/auth-context';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Parent Protected Routes */}
      <Route path="/parent" element={<ParentWorkspaceLayout />}>
        <Route index element={<ParentOverviewPage />} />
        <Route path="dashboard" element={<ParentDashboardPage />} />
      </Route>

      {/* Student Protected Routes */}
      <Route path="/student" element={<StudentWorkspaceLayout />}>
        <Route index element={<StudentEntryPage />} />
        <Route path="home" element={<StudentHomePage />} />
        <Route path="games" element={<StudentGamesPage />} />
      </Route>

      {/* Teacher Protected Routes */}
      <Route path="/teacher" element={<TeacherWorkspaceLayout />}>
        <Route index element={<TeacherEntryPage />} />
        <Route path="dashboard" element={<TeacherDashboardPage />} />
        <Route path="classes" element={<TeacherClassesPage />} />
        <Route path="rooms" element={<TeacherRoomsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
