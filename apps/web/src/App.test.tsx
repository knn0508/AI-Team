// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { AuthenticatedSession } from '@eduquest/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { ToastProvider } from './components/ui';
import { AuthProvider } from './state/auth-context';

afterEach(() => {
  cleanup();
});

function renderAtRoute(initialRoute: string, initialSession: AuthenticatedSession | null = null) {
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

describe('@eduquest/web Cinematic 3D Landing Page, Route Protection & Validation', () => {
  it('renders all 7 Azerbaijani cinematic landing scenes, game modes, and WebGL fallback cleanly on /', () => {
    renderAtRoute('/');

    // Scene 1 Hero
    expect(screen.getByText(/Öyrənmək artıq/i)).toBeInTheDocument();
    expect(
      screen.getByText(/EduQuest ilə hər gün öyrən, oyunlarla inkişaf et və öz uğur yolunu qur/i)
    ).toBeInTheDocument();

    // Scene 2, 4, 5, 6, 7 Headlines
    expect(
      screen.getByRole('heading', { name: /Hər sual yeni bir macəranın başlanğıcıdır/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Hər şagirdin öz inkişaf yolu var/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /İnkişafı yalnız hiss etmə, nəticələrini gör/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Bir dərsdən daha artığı/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Öyrənmə macərasına qoşul!/i })).toBeInTheDocument();

    // All 4 Game Universe modes & interactive switching
    expect(screen.getByText('Sürət yarışı')).toBeInTheDocument();
    expect(screen.getAllByText('Qala müdafiəsi').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Səhvlər bankı və Boss döyüşü')).toBeInTheDocument();
    expect(screen.getByText('Komanda yürüşü')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sürət yarışı/i }));
    expect(screen.getAllByText(/Çevik hesablama və zaman portalları/i).length).toBeGreaterThan(0);

    // Footer Navigation links
    expect(screen.getByRole('button', { name: 'Haqqımızda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bizimlə əlaqə saxla/i })).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion without mounting WebGL canvas or blocking content', () => {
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
      expect(screen.getByText(/Öyrənmək artıq/i)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: /Öyrənmə macərasına qoşul!/i })
      ).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('redirects unauthenticated visitors from protected routes (/teacher/dashboard) to /login', () => {
    renderAtRoute('/teacher/dashboard', null);
    expect(
      screen.getByRole('heading', { name: /EduQuest hesabınıza daxil olun/i })
    ).toBeInTheDocument();
  });

  it('validates Azerbaijani adult OTP input and enforces 6-digit parent or class code on student activation', () => {
    renderAtRoute('/login', null);

    fireEvent.click(screen.getByRole('button', { name: /Təsdiq kodu \(OTP\) göndər/i }));
    expect(screen.getByText(/Düzgün Azərbaycan mobil nömrəsi/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Şagird \(Kodla\)/i }));
    expect(screen.getByText(/Uşaq təhlükəsizliyi qaydası/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Kodu təsdiqlə və qoşul/i }));
    expect(screen.getByText(/6 rəqəmli valideyn kodunu/i)).toBeInTheDocument();
  });

  it('blocks a logged-in student from accessing /teacher/classes with an Azerbaijani 403 notice', () => {
    renderAtRoute('/teacher/classes', {
      subjectId: '00000000-0000-4000-8000-000000000101',
      role: 'student',
      displayName: 'Aylin M.',
      gradeLevel: 6,
      studentTag: 'QARTAL-4821',
      accessToken: 'in-memory-test-token',
    });

    expect(
      screen.getByRole('heading', { name: /Bu bölməyə giriş icazəniz yoxdur/i })
    ).toBeInTheDocument();
  });

  it('renders protected teacher workspace when authorized in memory without touching sessionStorage', () => {
    renderAtRoute('/teacher/classes', {
      subjectId: '00000000-0000-4000-8000-000000000303',
      role: 'teacher',
      displayName: 'Rəşad Hüseynov',
      accessToken: 'in-memory-teacher-token',
    });

    expect(
      screen.getByRole('heading', { name: /Siniflərim və Daimi Qoşulma Kodları/i })
    ).toBeInTheDocument();
    expect(screen.getByText('RYZ-6A92')).toBeInTheDocument();
    expect(window.sessionStorage.length).toBe(0);
  });
});
