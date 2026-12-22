import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import {
  ParentDashboardPage,
  ParentOverviewPage,
  ParentWorkspaceLayout,
} from './pages/ParentPages';
import { RegisterParentPage } from './pages/RegisterParentPage';
import { RegisterStudentPage } from './pages/RegisterStudentPage';
import { RegisterTeacherPage } from './pages/RegisterTeacherPage';
import { StudentGamePlayPage } from './pages/StudentGamePlayPage';
import { StudentMistakesPage } from './pages/StudentMistakesPage';
import {
  StudentEntryPage,
  StudentGamesPage,
  StudentHomePage,
  StudentWorkspaceLayout,
} from './pages/StudentPages';
import { TeacherClassDetailPage } from './pages/TeacherClassDetailPage';
import { TeacherQuestionBankPage } from './pages/TeacherQuestionBankPage';
import {
  TeacherClassesPage,
  TeacherDashboardPage,
  TeacherEntryPage,
  TeacherWorkspaceLayout,
} from './pages/TeacherPages';
import { TeacherRoomDetailPage, TeacherRoomsPage } from './pages/TeacherRoomsPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { AuthProvider } from './state/auth-context';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register/parent" element={<RegisterParentPage />} />
      <Route path="/register/teacher" element={<RegisterTeacherPage />} />
      <Route path="/register/student" element={<RegisterStudentPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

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
        <Route path="games/play/:sessionId" element={<StudentGamePlayPage />} />
        <Route path="mistakes" element={<StudentMistakesPage />} />
      </Route>

      {/* Teacher Protected Routes */}
      <Route path="/teacher" element={<TeacherWorkspaceLayout />}>
        <Route index element={<TeacherEntryPage />} />
        <Route path="dashboard" element={<TeacherDashboardPage />} />
        <Route path="classes" element={<TeacherClassesPage />} />
        <Route path="classes/:classId" element={<TeacherClassDetailPage />} />
        <Route path="questions" element={<TeacherQuestionBankPage />} />
        <Route path="rooms" element={<TeacherRoomsPage />} />
        <Route path="rooms/:roomId" element={<TeacherRoomDetailPage />} />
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
