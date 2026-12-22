import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  createClassSchema,
  ROOM_GAME_MODE_LABELS_AZ,
  ROOM_STATUS_LABELS_AZ,
  type RoomStatus,
  type TeacherClassSummary,
  type TeacherDashboardOverviewDto,
} from '@eduquest/shared';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Copy,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Radio,
  Users,
} from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { DemoMonthlyAiReport } from '../components/ai/DemoMonthlyAiReport';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  ProgressBar,
  type BadgeVariant,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import { useZodForm } from '../hooks/useZodForm';
import { eduquestApi } from '../services/api-client';

const TEACHER_NAV_ITEMS: SidebarNavItem[] = [
  {
    to: '/teacher/dashboard',
    labelAz: 'İdarə Paneli',
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    to: '/teacher/classes',
    labelAz: 'Siniflərim',
    icon: <Users className="h-4 w-4" />,
  },
  {
    to: '/teacher/questions',
    labelAz: 'Sual Bankı',
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    to: '/teacher/rooms',
    labelAz: 'Oyun Otaqları',
    icon: <Radio className="h-4 w-4" />,
  },
  {
    to: '/teacher',
    end: true,
    labelAz: 'Müəllim İcmalı',
    icon: <FolderKanban className="h-4 w-4" />,
  },
];

const ROOM_STATUS_BADGE: Record<RoomStatus, BadgeVariant> = {
  WAITING: 'gold',
  STARTING: 'indigo',
  ACTIVE: 'emerald',
  PAUSED: 'amber',
  FINISHED: 'neutral',
};

export function TeacherWorkspaceLayout() {
  return (
    <WorkspaceShell
      sectionTitleAz="Müəllim Studiyası"
      allowedRoles={['teacher', 'admin']}
      navItems={TEACHER_NAV_ITEMS}
      sidebarFooter={
        <div className="rounded-xl bg-[#EEF2FA] p-3 text-xs text-[#455373]">
          <p className="font-bold text-[#14204A]">Müəllimlər üçün ödənişsiz</p>
          <p className="mt-0.5">
            Faza 3: siniflər, şagird idarəetməsi və canlı oyun otaqları aktivdir.
          </p>
        </div>
      }
    />
  );
}

export function TeacherEntryPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card tone="navy">
        <Badge variant="gold">Müəllim İş Məkanı</Badge>
        <h1 className="mt-3 text-2xl font-bold text-white">
          Siniflərinizi idarə edin, oyun otaqları yaradın və irəliləyişi izləyin.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#D5DBEE]">
          Sinif yaradın, şagirdlərə daimi sinif kodu paylaşın, 6 rəqəmli PİN ilə oyun otağı açın və
          sessiya vəziyyətini real vaxtda idarə edin.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/teacher/dashboard">
            <Button variant="gold" rightIcon={<ArrowRight className="h-4 w-4" />}>
              İdarə panelinə keç
            </Button>
          </Link>
          <Link to="/teacher/classes">
            <Button variant="secondary">Siniflərimi idarə et</Button>
          </Link>
          <Link to="/teacher/rooms">
            <Button variant="secondary">Oyun otaqları</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function TeacherDashboardPage() {
  const { pushToast } = useToast();
  const [data, setData] = useState<TeacherDashboardOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .getTeacherDashboard(controller.signal)
      .then(setData)
      .catch((err) => {
        pushToast({
          tone: 'error',
          titleAz: 'Panel məlumatları yüklənmədi',
          descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
        });
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [pushToast]);

  if (loading) {
    return (
      <div className="flex flex-col gap-5">
        <LoadingSkeleton lines={2} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LoadingSkeleton lines={2} />
          <LoadingSkeleton lines={2} />
          <LoadingSkeleton lines={2} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Müəllim İdarə Paneli</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Sinifləriniz, şagirdləriniz, aktiv oyun otaqları və diqqət tələb edən mövzular.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/teacher/classes">
            <Button variant="secondary" leftIcon={<Users className="h-4 w-4" />}>
              Siniflərim
            </Button>
          </Link>
          <Link to="/teacher/rooms">
            <Button variant="primary" leftIcon={<Radio className="h-4 w-4" />}>
              Yeni oyun otağı
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold text-[#526080]">Ümumi siniflər</p>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#14204A]">
            {data?.totalClasses ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6A7899]">Aktiv riyaziyyat sinifləri</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold text-[#526080]">Ümumi şagirdlər</p>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#2845BA]">
            {data?.totalStudents ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6A7899]">Unikal aktiv şagird sayı</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold text-[#526080]">Aktiv otaqlar</p>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#15803D]">
            {data?.activeRoomsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6A7899]">Gözləmə, aktiv və ya fasilədə</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Class Performance Overview */}
        <Card
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#14204A]">Sinif Performans İcmalı</h2>
              <Badge variant="indigo">Mənimsəmə</Badge>
            </div>
          }
        >
          {!data || data.classPerformance.length === 0 ? (
            <p className="text-sm text-[#526080]">Performans görmək üçün əvvəlcə sinif yaradın.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {data.classPerformance.map((cls) => (
                <Link
                  key={cls.classId}
                  to={`/teacher/classes/${cls.classId}`}
                  className="block rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5 hover:border-[#C8D4FF]"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#14204A]">{cls.name}</p>
                      <p className="text-xs text-[#6A7899]">
                        {cls.gradeLevel}-ci sinif · {cls.studentCount} şagird
                      </p>
                    </div>
                    {cls.isDemoPlaceholder ? (
                      <Badge variant="neutral">Məlumat azdır (&lt;5 cəhd)</Badge>
                    ) : (
                      <Badge variant="emerald">{cls.averageMasteryPercent}%</Badge>
                    )}
                  </div>
                  <ProgressBar
                    value={cls.isDemoPlaceholder ? 0 : cls.averageMasteryPercent}
                    showValueLabel={!cls.isDemoPlaceholder}
                    size="sm"
                    tone={cls.averageMasteryPercent >= 70 ? 'emerald' : 'indigo'}
                  />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Topics Requiring Attention */}
        <Card
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#E0482C]" />
                <h2 className="text-lg font-bold text-[#14204A]">Diqqət Tələb Edən Mövzular</h2>
              </div>
              {data?.hasDemoIndicators && <Badge variant="amber">Nümunə / Demo məlumat</Badge>}
            </div>
          }
        >
          <div className="flex flex-col gap-3.5">
            {(data?.topicsRequiringAttention ?? []).map((topic) => (
              <div
                key={topic.topicCode}
                className="rounded-xl border border-[#FFC2B5] bg-[#FFF8F6] p-3.5"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#14204A]">{topic.titleAz}</p>
                    <p className="font-mono-tabular text-xs text-[#6A7899]">
                      {topic.topicCode} · {topic.gradeLevel}-ci sinif
                    </p>
                  </div>
                  <Badge variant={topic.isDemoPlaceholder ? 'amber' : 'coral'}>
                    {topic.isDemoPlaceholder
                      ? 'Demo nümunə'
                      : `${topic.studentsNeedingSupport} şagird`}
                  </Badge>
                </div>
                <ProgressBar
                  value={topic.averageMasteryPercent}
                  size="sm"
                  tone="coral"
                  label="Orta mənimsəmə"
                />
              </div>
            ))}
          </div>
          {data?.hasDemoIndicators && (
            <p className="mt-3 text-xs text-[#6A7899]">
              Qeyd: Şagirdlərin real cavab cəhdləri toplandıqda nümunə göstəricilər avtomatik real
              nəticələrlə əvəz olunur.
            </p>
          )}
        </Card>
      </div>

      {/* Recent Game Sessions */}
      <Card
        header={
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#14204A]">Son Oyun Sessiyaları</h2>
            <Link
              to="/teacher/rooms"
              className="text-sm font-semibold text-[#2845BA] hover:underline"
            >
              Hamısına bax
            </Link>
          </div>
        }
      >
        {!data || data.recentSessions.length === 0 ? (
          <p className="text-sm text-[#526080]">Hələ heç bir oyun otağı yaradılmayıb.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {data.recentSessions.map((room) => (
              <Link
                key={room.sessionId}
                to={`/teacher/rooms/${room.sessionId}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5 hover:border-[#C8D4FF]"
              >
                <div>
                  <p className="text-sm font-bold text-[#14204A]">{room.title}</p>
                  <p className="text-xs text-[#6A7899]">
                    {room.className ?? 'Sinif'} · {ROOM_GAME_MODE_LABELS_AZ[room.gameMode]} ·{' '}
                    {room.config.questionCount} sual
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {room.roomPin && (
                    <span className="font-mono-tabular rounded-lg bg-[#14204A] px-2.5 py-1 text-xs font-bold text-[#FFE15A]">
                      {room.roomPin}
                    </span>
                  )}
                  <Badge variant={ROOM_STATUS_BADGE[room.status]}>
                    {ROOM_STATUS_LABELS_AZ[room.status]}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <DemoMonthlyAiReport variant="teacher" />
    </div>
  );
}

export function TeacherClassesPage() {
  const { pushToast } = useToast();
  const [classes, setClasses] = useState<TeacherClassSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createForm = useZodForm(createClassSchema, {
    name: '',
    gradeLevel: 6,
    subjectSlug: 'mathematics' as const,
  });

  const loadClasses = useCallback(async () => {
    setLoading(true);
    try {
      const items = await eduquestApi.listTeacherClasses();
      setClasses(items);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Siniflər yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const handleCreateClass = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const valid = createForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const created = await eduquestApi.createTeacherClass({
        name: valid.name,
        gradeLevel: valid.gradeLevel,
        subjectSlug: 'mathematics',
      });
      setClasses((prev) => [created, ...prev]);
      setIsModalOpen(false);
      createForm.reset();
      pushToast({
        tone: 'success',
        titleAz: 'Yeni sinif yaradıldı',
        descriptionAz: `${created.name} üçün sinif dəvət kodu: ${created.permanentClassCode}`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Sinif yaradılmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({ tone: 'success', titleAz: 'Sinif kodu kopyalandı' });
    } catch {
      pushToast({ tone: 'info', titleAz: `Kod: ${code}` });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Siniflərim və Daimi Qoşulma Kodları</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Sinif seçərək şagird siyahısını, sinif kodunun yenilənməsini və ləğvini idarə edin.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          Yeni sinif yarat
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
        </div>
      ) : classes.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          titleAz="Hələ heç bir sinif yaradılmayıb"
          descriptionAz="İlk sinfinizi yaradın və şagirdlərinizlə sinif dəvət kodunu paylaşın."
          action={
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              İlk sinfi yarat
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {classes.map((cls) => (
            <Card
              key={cls.classId}
              interactive
              header={
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#14204A]">{cls.name}</h2>
                    <p className="text-xs text-[#526080]">
                      {cls.gradeLevel}-ci sinif · {cls.studentCount} şagird
                    </p>
                  </div>
                  <Badge variant={cls.isJoinLocked ? 'amber' : 'emerald'}>
                    {cls.isJoinLocked ? 'Qoşulma bağlıdır' : 'Qoşulma açıqdır'}
                  </Badge>
                </div>
              }
              footer={
                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleCopy(cls.permanentClassCode)}
                    leftIcon={<Copy className="h-3.5 w-3.5" />}
                  >
                    Kodu kopyala
                  </Button>
                  <Link to={`/teacher/classes/${cls.classId}`}>
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Ətraflı bax
                    </Button>
                  </Link>
                </div>
              }
            >
              <div className="rounded-xl bg-[#EEF2FA] p-3">
                <p className="text-[11px] font-semibold text-[#526080]">Daimi Sinif Kodu</p>
                <p className="font-mono-tabular mt-0.5 text-xl font-bold tracking-wider text-[#14204A]">
                  {cls.permanentClassCode}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Yeni Riyaziyyat Sinfi Yarat"
        description="Sinif yaradıldıqda şagirdlərin qeydiyyatda istifadə edəcəyi daimi kod avtomatik yaradılır."
      >
        <form onSubmit={handleCreateClass} noValidate className="flex flex-col gap-4">
          <Input
            label="Sinfin adı"
            placeholder="Məsələn: 6A Riyaziyyat"
            value={createForm.values.name}
            onChange={(e) => createForm.setField('name', e.target.value)}
            error={createForm.errors.name}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="teacher-grade-select" className="text-sm font-semibold text-[#14204A]">
              Sinif səviyyəsi (5–11)
            </label>
            <select
              id="teacher-grade-select"
              value={createForm.values.gradeLevel}
              onChange={(e) => createForm.setField('gradeLevel', Number(e.target.value))}
              className="min-h-[46px] rounded-xl border border-[#DCE2F2] bg-white px-3.5 py-2 text-base text-[#14204A]"
            >
              {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>
                  {g}-ci sinif
                </option>
              ))}
            </select>
          </div>

          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Ləğv et
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Sinfi yarat
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
