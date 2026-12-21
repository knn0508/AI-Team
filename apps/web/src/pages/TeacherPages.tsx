import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createClassSchema } from '@eduquest/shared';
import {
  ArrowRight,
  BookOpen,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LockOpen,
  Plus,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  ProgressBar,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import {
  INITIAL_TEACHER_CLASSES,
  INITIAL_TEACHER_ROOMS,
  type TeacherClassPreview,
} from '../data/placeholder-models';
import { useZodForm } from '../hooks/useZodForm';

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
    to: '/teacher/rooms',
    labelAz: 'Canlı Otaqlar',
    icon: <Radio className="h-4 w-4" />,
    badgeText: '1',
  },
  {
    to: '/teacher',
    end: true,
    labelAz: 'Müəllim Bələdçisi',
    icon: <FolderKanban className="h-4 w-4" />,
  },
];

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
            Fərdi müəllim hesabı həmişə pulsuzdur. Kurikulum: Riyaziyyat (5–7).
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
          Sual yazmağa saatlar sərf etməyin — qaralamanı təsdiqləyin, sinfi oynadın.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#D5DBEE]">
          1) Sinif yaradın və daimi sinif kodunu şagirdlərə verin. 2) Süni intellektin hazırladığı
          Azərbaycan kurikulumu suallarını təsdiqləyin. 3) 6 rəqəmli PİN ilə canlı otaq açın.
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
        </div>
      </Card>
    </div>
  );
}

export function TeacherDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Müəllim Analitika və İdarə Paneli</h1>
          <p className="mt-1 text-sm text-[#526080]">
            İmtahandan əvvəl hansı şagirdin hansı mövzuda çətinlik çəkdiyini real vaxtda izləyin.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/teacher/rooms">
            <Button variant="primary" leftIcon={<Radio className="h-4 w-4" />}>
              Canlı otaq başlat
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold text-[#526080]">Aktiv Şagirdlər (2 sinif)</p>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#14204A]">50</p>
          <p className="mt-1 text-xs text-[#15803D]">Son 7 gündə 92% iştirak</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#526080]">Təsdiq Gözləyən AI Qaralamaları</p>
            <Sparkles className="h-4 w-4 text-[#2845BA]" />
          </div>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#2845BA]">8</p>
          <p className="mt-1 text-xs text-[#526080]">Karantin cədvəlindədir (şagirdlər görmür)</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold text-[#526080]">Dəstək Tələb Edən Mövzular</p>
          <p className="font-mono-tabular mt-1 text-3xl font-bold text-[#D0381E]">2</p>
          <p className="mt-1 text-xs text-[#526080]">Minimum 5 cəhd həddi keçilmiş mövzular</p>
        </Card>
      </div>

      {/* Weak Topic Signal Preview */}
      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#14204A]">
              6A Riyaziyyat — Zəif Mövzu Siqnalları
            </h2>
            <Badge variant="indigo">Deterministik Hesablama</Badge>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-[#FFC2B5] bg-[#FFF8F6] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#14204A]">
                Müxtəlif məxrəcli kəsrlərin toplanması (AZ-MATH-G6-U2-T3)
              </span>
              <Badge variant="coral">9 şagirdə dəstək lazımdır</Badge>
            </div>
            <ProgressBar value={48} label="Sinif üzrə orta mənimsəmə" tone="coral" />
          </div>

          <div className="rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#14204A]">
                Adi kəsrlərin müqayisəsi və ixtisarı (AZ-MATH-G6-U2-T1)
              </span>
              <Badge variant="emerald">Yaxşı mənimsənilib</Badge>
            </div>
            <ProgressBar value={84} label="Sinif üzrə orta mənimsəmə" tone="emerald" />
          </div>
        </div>
      </Card>
    </div>
  );
}

export function TeacherClassesPage() {
  const { pushToast } = useToast();
  const [classes, setClasses] = useState<TeacherClassPreview[]>(INITIAL_TEACHER_CLASSES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  const createForm = useZodForm(createClassSchema, {
    name: '',
    gradeLevel: 6,
    subjectSlug: 'mathematics' as const,
  });

  const handleCreateClass = (event: FormEvent) => {
    event.preventDefault();
    const valid = createForm.validate();
    if (!valid) return;

    const newItem: TeacherClassPreview = {
      id: `cls-${Date.now()}`,
      name: valid.name,
      gradeLevel: valid.gradeLevel,
      studentCount: 0,
      permanentCode: `RYZ-${valid.gradeLevel}X${Math.floor(10 + Math.random() * 89)}`,
      isJoinLocked: false,
      weakTopicAz: 'Hələ kifayət qədər cəhd yoxdur (<5 cəhd)',
    };

    setClasses((prev) => [newItem, ...prev]);
    setIsModalOpen(false);
    createForm.reset();
    pushToast({
      tone: 'success',
      titleAz: 'Yeni sinif yaradıldı',
      descriptionAz: `${newItem.name} üçün daimi qoşulma kodu: ${newItem.permanentCode}`,
    });
  };

  const toggleJoinLock = (id: string) => {
    setClasses((prev) =>
      prev.map((cls) => (cls.id === id ? { ...cls, isJoinLocked: !cls.isJoinLocked } : cls))
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Siniflərim və Daimi Qoşulma Kodları</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Şagirdlər bu kodla qeydiyyatsız sinfə daxil olur. Bütün sinif qoşulduqdan sonra kodu
            kilidləyə bilərsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPreviewLoading((v) => !v)}>
            {previewLoading ? 'Siyahını göstər' : 'Yüklənmə görünüşü'}
          </Button>
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Yeni sinif yarat
          </Button>
        </div>
      </div>

      {previewLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
        </div>
      ) : classes.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          titleAz="Hələ heç bir sinif yaradılmayıb"
          descriptionAz="İlk riyaziyyat sinfinizi yaradın və şagirdlərə avtomatik yaradılan sinif kodunu paylaşın."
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
              key={cls.id}
              header={
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#14204A]">{cls.name}</h2>
                    <p className="text-xs text-[#526080]">
                      {cls.gradeLevel}-ci sinif · {cls.studentCount} şagird
                    </p>
                  </div>
                  <Badge variant={cls.isJoinLocked ? 'amber' : 'emerald'}>
                    {cls.isJoinLocked ? 'Qoşulma kilidlidir' : 'Qoşulma açıqdır'}
                  </Badge>
                </div>
              }
              footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      cls.isJoinLocked ? (
                        <LockOpen className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )
                    }
                    onClick={() => toggleJoinLock(cls.id)}
                  >
                    {cls.isJoinLocked ? 'Kilidi aç' : 'Kodu kilidlə'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setClasses((prev) => prev.filter((item) => item.id !== cls.id))}
                  >
                    Arxivlə
                  </Button>
                </div>
              }
            >
              <div className="rounded-xl bg-[#EEF2FA] p-3">
                <p className="text-[11px] font-semibold text-[#526080]">Daimi Sinif Kodu</p>
                <p className="font-mono-tabular mt-0.5 text-xl font-bold tracking-wider text-[#14204A]">
                  {cls.permanentCode}
                </p>
              </div>
              <p className="mt-3 text-xs text-[#526080]">
                <strong>Diqqət tələb edən mövzu:</strong> {cls.weakTopicAz}
              </p>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Yeni Riyaziyyat Sinfi Yarat"
        description="Sinif yaradıldıqda şagirdlərin daxil olması üçün unikal sinif kodu generasiya edilir."
      >
        <form onSubmit={handleCreateClass} noValidate className="flex flex-col gap-4">
          <Input
            label="Sinfin adı"
            placeholder="Məsələn: 5B Riyaziyyat"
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
            <Button type="submit" variant="primary">
              Sinfi yarat
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TeacherRoomsPage() {
  const { pushToast } = useToast();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Canlı Oyun Otaqları</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Təsdiqlənmiş sual dəstini seçin, proyektor ekranında 6 rəqəmli PİN paylaşın və sonunda
            Boss raundunu işə salın.
          </p>
        </div>

        <Button
          variant="gold"
          leftIcon={<Radio className="h-4 w-4" />}
          onClick={() =>
            pushToast({
              tone: 'info',
              titleAz: 'Canlı WebSocket Otaq Mühərriki',
              descriptionAz: 'Real-vaxt otaq sinxronizasiyası Faza 3-də aktivləşdiriləcək.',
            })
          }
        >
          Yeni canlı otaq aç
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {INITIAL_TEACHER_ROOMS.map((room) => (
          <Card
            key={room.id}
            header={
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#14204A]">{room.titleAz}</h2>
                  <p className="text-xs text-[#526080]">
                    {room.className} · Rejim: {room.gameModeAz}
                  </p>
                </div>
                <Badge variant={room.status === 'lobby' ? 'gold' : 'neutral'}>
                  {room.status === 'lobby' ? 'Gözləmə zalı' : 'Tamamlanıb'}
                </Badge>
              </div>
            }
          >
            <div className="flex items-center justify-between rounded-xl bg-[#14204A] px-4 py-3 text-white">
              <div>
                <p className="text-[11px] text-[#C5D0EE]">Otaq PİN Kodu</p>
                <p className="font-mono-tabular text-2xl font-bold tracking-widest text-[#FFE15A]">
                  {room.roomPin}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#C5D0EE]">Qoşulan şagird</p>
                <p className="font-mono-tabular text-lg font-bold">{room.connectedPlayers}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#526080]">
              <span>Boss raundu (səhv sualların təkrarı):</span>
              <Badge variant="coral">{room.bossRoundEnabled ? 'Aktiv' : 'Deaktiv'}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
