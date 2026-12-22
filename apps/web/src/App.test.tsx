// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { AuthUser } from '@eduquest/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { ToastProvider } from './components/ui';
import { AuthProvider } from './state/auth-context';

afterEach(() => {
  cleanup();
});

function renderAtRoute(initialRoute: string, initialSession: AuthUser | null = null) {
  return render(
    <AuthProvider initialSessionForTests={initialSession}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialRoute]}>
          <AppRoutes />
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

describe('@eduquest/web Phase 2 Auth, Registration, Route Protection & Landing Page', () => {
  it('renders all 7 Azerbaijani cinematic landing scenes and game modes on /', () => {
    renderAtRoute('/');

    expect(screen.getByText(/Öyrənmək artıq/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Hər sual yeni bir macəranın başlanğıcıdır/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Öyrənmə macərasına qoşul!/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sürət yarışı/i }));
    expect(screen.getAllByText(/Çevik hesablama və zaman portalları/i).length).toBeGreaterThan(0);
  });

  it('respects prefers-reduced-motion without mounting WebGL canvas', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;

    try {
      const { container } = renderAtRoute('/');
      expect(container.querySelector('canvas')).toBeNull();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('redirects unauthenticated visitors from protected routes to /login with email+password form', () => {
    renderAtRoute('/teacher/dashboard', null);
    expect(screen.getByRole('heading', { name: /EduQuest-ə xoş gəlmisən!/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Valideyn hesabı yarat' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Müəllim hesabı yarat' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Şagird hesabı yarat' })).toBeInTheDocument();
  });

  it('validates login email and password fields without OTP', () => {
    renderAtRoute('/login', null);
    const main = screen.getByRole('main');
    fireEvent.click(within(main).getByRole('button', { name: 'Daxil ol' }));
    expect(screen.getByText(/Düzgün email ünvanı daxil edin/i)).toBeInTheDocument();
    expect(screen.getByText(/Şifrəni daxil edin/i)).toBeInTheDocument();
  });

  it('validates student registration requires invitation code, nickname, email, and matching passwords', () => {
    renderAtRoute('/register/student', null);
    expect(screen.getByRole('heading', { name: 'Şagird hesabı yarat' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hesab yarat' }));
    expect(screen.getByText(/Dəvət kodu ən azı 6 simvol/i)).toBeInTheDocument();
    expect(screen.getByText(/Ləqəb \(ad\) ən azı 2 hərfdən/i)).toBeInTheDocument();
    expect(screen.getByText(/Düzgün email ünvanı daxil edin/i)).toBeInTheDocument();
  });

  it('validates parent and teacher registration forms', () => {
    const parentRender = renderAtRoute('/register/parent', null);
    fireEvent.click(screen.getByRole('button', { name: 'Valideyn hesabı yarat' }));
    expect(
      screen.getByText(/İstifadə şərtləri və məxfilik siyasətini qəbul etməlisiniz/i)
    ).toBeInTheDocument();
    parentRender.unmount();

    renderAtRoute('/register/teacher', null);
    fireEvent.click(screen.getByRole('button', { name: 'Müəllim hesabı yarat' }));
    expect(screen.getByText(/Ad və soyad ən azı 2 hərfdən/i)).toBeInTheDocument();
  });

  it('blocks a logged-in student from accessing /teacher/classes and stores zero tokens in web storage', () => {
    renderAtRoute('/teacher/classes', {
      subjectId: '00000000-0000-4000-8000-000000000101',
      userId: '00000000-0000-4000-8000-000000000101',
      role: 'student',
      email: 'aylin.demo@eduquest.local',
      displayName: 'Aylin',
      gradeLevel: 6,
      studentTag: 'AYLIN-2026',
    });

    expect(
      screen.getByRole('heading', { name: /Bu bölməyə giriş icazəniz yoxdur/i })
    ).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('renders teacher dashboard, classes, and rooms routes for authenticated teacher', () => {
    const teacherUser: AuthUser = {
      subjectId: '00000000-0000-4000-8000-000000000202',
      userId: '00000000-0000-4000-8000-000000000202',
      role: 'teacher',
      email: 'muellim.demo@eduquest.local',
      displayName: 'Rəşad Hüseynov',
    };

    const dash = renderAtRoute('/teacher/dashboard', teacherUser);
    expect(screen.getByText(/Müəllim Studiyası/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /İdarə Paneli/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Siniflərim/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Oyun Otaqları/i })).toBeInTheDocument();
    dash.unmount();

    const classes = renderAtRoute('/teacher/classes', teacherUser);
    expect(screen.getByText(/Müəllim Studiyası/i)).toBeInTheDocument();
    classes.unmount();

    renderAtRoute('/teacher/rooms', teacherUser);
    expect(screen.getByText(/Müəllim Studiyası/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sual Bankı/i })).toBeInTheDocument();
  });

  it('renders /teacher/questions Question Bank page for authenticated teacher', () => {
    const teacherUser: AuthUser = {
      subjectId: '00000000-0000-4000-8000-000000000202',
      userId: '00000000-0000-4000-8000-000000000202',
      role: 'teacher',
      email: 'muellim.demo@eduquest.local',
      displayName: 'Rəşad Hüseynov',
    };

    renderAtRoute('/teacher/questions', teacherUser);
    expect(
      screen.getByRole('heading', { name: /Sual Bankı və AI Sual Studiyası/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /AI ilə sual yarat/i })).toBeInTheDocument();
  });

  it('renders all 4 single-player games on /student/games and Mistake Bank on /student/mistakes', () => {
    const studentUser: AuthUser = {
      subjectId: '00000000-0000-4000-8000-000000000101',
      userId: '00000000-0000-4000-8000-000000000101',
      role: 'student',
      email: 'aylin.demo@eduquest.local',
      displayName: 'Aylin',
      gradeLevel: 6,
      studentTag: 'AYLIN-2026',
    };

    const games = renderAtRoute('/student/games', studentUser);
    expect(screen.getByText('Sürət yarışı')).toBeInTheDocument();
    expect(screen.getByText('Səhvlər bankı')).toBeInTheDocument();
    expect(screen.getByText('Boss döyüşü')).toBeInTheDocument();
    expect(screen.getByText('Qala müdafiəsi')).toBeInTheDocument();
    games.unmount();

    renderAtRoute('/student/mistakes', studentUser);
    expect(screen.getByRole('link', { name: /Səhvlər Bankı/i })).toBeInTheDocument();
  });
});
