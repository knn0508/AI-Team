import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GAME_CATALOG,
  studentEnrollClassSchema,
  type GameCatalogItemDto,
  type SinglePlayerGameType,
  type StudentDashboardSummaryDto,
  type StudentSelfProfile,
} from '@eduquest/shared';
import {
  ArrowRight,
  BookOpenCheck,
  Castle,
  Compass,
  Flame,
  Gamepad2,
  Home,
  Play,
  School,
  Skull,
  Trophy,
  Zap,
} from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Badge,
  Button,
  Card,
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
  {
    to: '/student/mistakes',
    labelAz: 'Səhvlər Bankı',
    icon: <BookOpenCheck className="h-4 w-4" />,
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
  const navigate = useNavigate();
  const [summary, setSummary] = useState<StudentDashboardSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .getStudentDashboard(controller.signal)
      .then(setSummary)
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) return <LoadingSkeleton lines={4} />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Əsas Məkan — {session?.displayName}</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Fərdi oyunlar, XP, sikkələr və təkrar planın bir yerdə.
          </p>
        </div>
        <Link to="/student/games">
          <Button variant="gold" rightIcon={<Play className="h-4 w-4" />}>
            Oyuna başla
          </Button>
        </Link>
      </div>

      {/* Wallet & Progress KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">Toplam XP</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#2845BA]">
            {summary?.wallet.totalXp ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">Sikkə</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#B26A00]">
            {summary?.wallet.coinsBalance ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">Səviyyə</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#14204A]">
            Səv. {summary?.wallet.currentLevel ?? 1}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Ən yüksək xal
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#12805C]">
            {summary?.bestScore ?? 0}
          </p>
        </Card>
      </div>

      {summary?.activeSession && (
        <Card tone="navy" className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <Badge variant="gold">Aktiv sessiya</Badge>
            <h2 className="mt-2 text-lg font-bold text-white">Yarımçıq qalan oyuna davam et</h2>
            <p className="text-xs text-[#D5DBEE]">
              {summary.activeSession.answeredCount}/{summary.activeSession.totalQuestions} sual
              cavablandırılıb.
            </p>
          </div>
          <Button
            variant="gold"
            onClick={() => navigate(`/student/games/play/${summary.activeSession?.sessionId}`)}
          >
            Davam et
          </Button>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#14204A]">Səhvlər bankı qısayolu</h2>
            <Badge variant="amber">{summary?.mistakesDueCount ?? 0} təkrar gözləyir</Badge>
          </div>
          <p className="mb-4 text-sm text-[#526080]">
            Əvvəl çətinlik çəkdiyin sualları yenidən məşq edərək biliklərini möhkəmləndir.
          </p>
          <Link to="/student/mistakes">
            <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Səhvlər bankını aç
            </Button>
          </Link>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#14204A]">
            <Trophy className="h-4 w-4 text-[#B26A00]" />
            Son oyun nəticələri
          </h2>
          {!summary || summary.recentResults.length === 0 ? (
            <p className="text-sm text-[#526080]">
              Hələ tamamlanmış oyun yoxdur. İlk oyununu indi başlat!
            </p>
          ) : (
            <ul className="space-y-2">
              {summary.recentResults.map((r) => {
                const label =
                  GAME_CATALOG.find((g) => g.gameType === r.gameType)?.titleAz ?? r.gameType;
                return (
                  <li
                    key={r.resultId}
                    className="flex items-center justify-between rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] px-3 py-2 text-sm"
                  >
                    <span className="font-semibold text-[#14204A]">{label}</span>
                    <span className="font-mono-tabular text-xs text-[#455373]">
                      {r.finalScore} xal · {Math.round(r.accuracyPercent)}% · +{r.xpEarned} XP
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function gameIcon(gameType: SinglePlayerGameType) {
  if (gameType === 'speed_race') return <Zap className="h-6 w-6" />;
  if (gameType === 'mistake_bank') return <BookOpenCheck className="h-6 w-6" />;
  if (gameType === 'boss_battle') return <Skull className="h-6 w-6" />;
  return <Castle className="h-6 w-6" />;
}

export function StudentGamesPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [games, setGames] = useState<GameCatalogItemDto[]>(GAME_CATALOG);
  const [startingType, setStartingType] = useState<SinglePlayerGameType | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .listStudentGames(controller.signal)
      .then(setGames)
      .catch(() => setGames(GAME_CATALOG));
    return () => controller.abort();
  }, []);

  const handlePlay = async (gameType: SinglePlayerGameType) => {
    setStartingType(gameType);
    try {
      const session = await eduquestApi.startGameSession(gameType);
      navigate(`/student/games/play/${session.sessionId}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Oyun başlamadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setStartingType(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14204A]">Fərdi Oyun Rejimləri</h1>
        <p className="mt-1 text-sm text-[#526080]">
          Bütün 4 oyun təsdiqlənmiş sual bankı ilə real rejimdə işləyir (tək oyunçulu).
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {games.map((g) => (
          <Card key={g.gameType} className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                  style={{ backgroundColor: g.accentColor }}
                >
                  {gameIcon(g.gameType)}
                </div>
                <Badge variant="neutral">
                  <Flame className="mr-1 inline h-3 w-3" />
                  {g.estimatedMinutes}
                </Badge>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#14204A]">{g.titleAz}</h2>
                <p className="mt-0.5 text-sm font-medium text-[#2845BA]">{g.subtitleAz}</p>
              </div>
              <p className="text-sm text-[#526080]">{g.descriptionAz}</p>
              <p className="text-xs font-medium text-[#6A7899]">Məqsəd: {g.purposeAz}</p>
            </div>
            <Button
              variant="primary"
              isLoading={startingType === g.gameType}
              onClick={() => void handlePlay(g.gameType)}
              rightIcon={<Play className="h-4 w-4" />}
            >
              Oyna
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
