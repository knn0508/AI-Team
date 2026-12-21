import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { studentEnrollClassSchema, type StudentSelfProfile } from '@eduquest/shared';
import { ArrowRight, Compass, Gamepad2, Home, School } from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import { useZodForm } from '../hooks/useZodForm';
import { eduquestApi } from '../services/api-client';
import { useAuth } from '../state/auth-context';

const STUDENT_NAV_ITEMS: SidebarNavItem[] = [
  {
    to: '/student',
    end: true,
    labelAz: 'Profil İcmalı',
    icon: <Compass className="h-4 w-4" />,
  },
  {
    to: '/student/home',
    labelAz: 'Əsas Məkan',
    icon: <Home className="h-4 w-4" />,
  },
  {
    to: '/student/games',
    labelAz: 'Oyunlar',
    icon: <Gamepad2 className="h-4 w-4" />,
  },
];

export function StudentWorkspaceLayout() {
  return (
    <WorkspaceShell
      sectionTitleAz="Şagird Məkanı"
      allowedRoles={['student', 'admin']}
      navItems={STUDENT_NAV_ITEMS}
      sidebarFooter={
        <div className="rounded-xl bg-[#14204A] p-3.5 text-white">
          <p className="text-xs font-bold text-[#FFE15A]">Təhlükəsiz giriş</p>
          <p className="mt-1 text-[11px] text-[#D5DBEE]">
            Artıq dəvət koduna ehtiyac yoxdur — yalnız email və şifrə ilə daxil ola bilərsən.
          </p>
        </div>
      }
    />
  );
}

export function StudentEntryPage() {
  const { session } = useAuth();
  const { pushToast } = useToast();
  const [profile, setProfile] = useState<StudentSelfProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const enrollForm = useZodForm(studentEnrollClassSchema, { classCode: '' });

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .getStudentProfile(controller.signal)
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const handleEnrollAdditionalClass = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const valid = enrollForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const updated = await eduquestApi.enrollStudentClass(valid.classCode);
      setProfile(updated);
      enrollForm.reset();
      pushToast({
        tone: 'success',
        titleAz: 'Sinfə uğurla qoşuldun!',
        descriptionAz: 'Mövcud hesabın təkrar profil yaratmadan yeni sinfə əlavə edildi.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Sinfə qoşulmaq olmadı',
        descriptionAz: err instanceof Error ? err.message : 'Sinif kodu tapılmadı.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton lines={4} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <Card tone="navy">
        <Badge variant="gold" mono>
          {profile?.studentTag ?? session?.studentTag ?? 'ŞAGİRD'} ·{' '}
          {profile?.gradeLevel ?? session?.gradeLevel ?? 6}-CI SİNİF
        </Badge>
        <h1 className="mt-3 text-2xl font-bold text-white">
          Salam, {profile?.displayName ?? session?.displayName}!
        </h1>
        <p className="mt-1.5 text-sm text-[#D5DBEE]">
          Şagird hesabın aktivdir. Artıq hər dəfə yalnız email və şifrə ilə daxil ola bilərsən.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/student/home">
            <Button variant="gold" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Əsas Məkana keç
            </Button>
          </Link>
        </div>
      </Card>

      <Card
        header={
          <div className="flex items-center gap-2">
            <School className="h-5 w-5 text-[#2845BA]" />
            <h2 className="text-lg font-bold text-[#14204A]">Qoşulduğum Siniflər</h2>
          </div>
        }
      >
        {profile && profile.classes.length > 0 ? (
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            {profile.classes.map((cls) => (
              <div
                key={cls.classId}
                className="rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5"
              >
                <p className="text-sm font-bold text-[#14204A]">{cls.name}</p>
                <p className="text-xs text-[#6A7899]">{cls.gradeLevel}-ci sinif</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mb-5 text-sm text-[#526080]">
            Hazırda heç bir sinfə bağlı deyilsən. Müəlliminin sinif kodunu aşağıdan əlavə edə
            bilərsən.
          </p>
        )}

        <form
          onSubmit={handleEnrollAdditionalClass}
          noValidate
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Input
              label="Müəllimin Sinif Kodu (yeni sinfə qoşul)"
              placeholder="RYZ-6A92"
              mono
              value={enrollForm.values.classCode}
              onChange={(e) => enrollForm.setField('classCode', e.target.value.toUpperCase())}
              error={enrollForm.errors.classCode}
            />
          </div>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Sinfə əlavə olun
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function StudentHomePage() {
  const { session } = useAuth();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14204A]">Əsas Məkan — {session?.displayName}</h1>
        <p className="mt-1 text-sm text-[#526080]">
          Fərdi öyrənmə yol xəritəsi və tapşırıqlar növbəti mərhələdə (Faza 3+) aktivləşdiriləcək.
        </p>
      </div>
      <EmptyState
        icon={<Home className="h-6 w-6" />}
        titleAz="Tapşırıqlar Faza 3+ mərhələsindədir"
        descriptionAz="Şagird qeydiyyatı, giriş və sinif bağlantısı hazırdır."
        action={
          <Link to="/student">
            <Button variant="primary">Profil icmalına qayıt</Button>
          </Link>
        }
      />
    </div>
  );
}

export function StudentGamesPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14204A]">Oyun Rejimləri</h1>
        <p className="mt-1 text-sm text-[#526080]">
          Oyun mühərriki və canlı sinif otaqları növbəti mərhələdə (Faza 3+) hazırlanacaq.
        </p>
      </div>
      <EmptyState
        icon={<Gamepad2 className="h-6 w-6" />}
        titleAz="Oyunlar Faza 3+ mərhələsindədir"
        descriptionAz="Hazırda təhlükəsiz email + şifrə giriş sistemi və sinif dəvət axını tamamlanıb."
      />
    </div>
  );
}
