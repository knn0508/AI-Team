import { type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  MASTERY_BAND_LABELS_AZ,
  roomPinJoinSchema,
  studentEnrollClassSchema,
} from '@eduquest/shared';
import { ArrowRight, Compass, Flame, Gamepad2, Home, Shield, Swords, Trophy } from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Badge,
  Button,
  Card,
  Input,
  ProgressBar,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import { STUDENT_MASTERY_MOCK, STUDENT_MISSIONS_MOCK } from '../data/placeholder-models';
import { useZodForm } from '../hooks/useZodForm';
import { useAuth } from '../state/auth-context';

const STUDENT_NAV_ITEMS: SidebarNavItem[] = [
  {
    to: '/student/home',
    labelAz: 'Əsas Məkan',
    icon: <Home className="h-4 w-4" />,
  },
  {
    to: '/student/games',
    labelAz: 'Oyunlar və Otaqlar',
    icon: <Gamepad2 className="h-4 w-4" />,
    badgeText: 'CANLI',
  },
  {
    to: '/student',
    end: true,
    labelAz: 'Profil İcmalı',
    icon: <Compass className="h-4 w-4" />,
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
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#C5D0EE]">Gündəlik Seriya</span>
            <span className="font-mono-tabular font-bold text-[#FFE15A]">5 gün</span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#D5DBEE]">
            Hər gün 1 qısa tapşırıq həll edərək seriyanı qoru!
          </p>
        </div>
      }
    />
  );
}

export function StudentEntryPage() {
  const { session } = useAuth();
  const { pushToast } = useToast();
  const enrollForm = useZodForm(studentEnrollClassSchema, { classCode: '' });

  const handleEnrollAdditionalClass = (event: FormEvent) => {
    event.preventDefault();
    const valid = enrollForm.validate();
    if (!valid) return;

    pushToast({
      tone: 'success',
      titleAz: `Sinif qoşulması doğrulandı: ${valid.classCode}`,
      descriptionAz: 'Mövcud şagird hesabınız təkrar profil yaratmadan yeni sinfə əlavə ediləcək.',
    });
    enrollForm.reset();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card tone="navy">
        <Badge variant="gold" mono>
          {session?.studentTag ?? 'QARTAL-4821'} · {session?.gradeLevel ?? 6}-CI SİNİF
        </Badge>
        <h1 className="mt-3 text-2xl font-bold text-white">
          Salam, {session?.displayName ?? 'Aylin'}! Bugünkü hədəfin hazırdır.
        </h1>
        <p className="mt-1.5 text-sm text-[#D5DBEE]">
          Şəxsi tapşırıqlar üçün Əsas Məkana, müəllimin başlatdığı canlı sinif yarışı üçün Oyunlar
          bölməsinə keç.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/student/home">
            <Button variant="gold" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Əsas Məkana keç
            </Button>
          </Link>
          <Link to="/student/games">
            <Button variant="secondary">Otaq PİN kodu ilə qoşul</Button>
          </Link>
        </div>
      </Card>

      <Card
        header={
          <div>
            <h2 className="text-lg font-bold text-[#14204A]">Yeni Sinfə Qoşul (Mövcud Hesabla)</h2>
            <p className="text-xs text-[#526080]">
              Yeni fənn müəlliminin daimi sinif kodunu daxil edərək ikinci hesab yaratmadan sinfə
              qoşul.
            </p>
          </div>
        }
      >
        <form
          onSubmit={handleEnrollAdditionalClass}
          noValidate
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Input
              label="Müəllimin Daimi Sinif Kodu"
              placeholder="RYZ-6A92"
              mono
              value={enrollForm.values.classCode}
              onChange={(e) => enrollForm.setField('classCode', e.target.value)}
              error={enrollForm.errors.classCode}
            />
          </div>
          <Button type="submit" variant="primary">
            Sinfə əlavə olun
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function StudentHomePage() {
  const { session } = useAuth();
  const { pushToast } = useToast();

  return (
    <div className="flex flex-col gap-6">
      {/* Gamification Wallet Strip (Strictly separated from academic mastery) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-[#526080]">Səviyyə</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#14204A]">Səv. 04</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[#526080]">Toplam Təcrübə (XP)</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#2845BA]">1 240 XP</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[#526080]">Qala Qızılı</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#B45309]">315</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#526080]">Seriya</p>
            <Flame className="h-4 w-4 text-[#FF5A3C]" />
          </div>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#14204A]">5 gün</p>
        </Card>
      </div>

      {/* Boss Round Spaced-Repetition Banner */}
      <Card tone="boss">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF5A3C] text-white">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#14204A]">
                  Boss Raundu — 3 sual təkrar gözləyir
                </h2>
                <Badge variant="coral">2x XP</Badge>
              </div>
              <p className="mt-1 text-sm text-[#526080]">
                Əvvəlki oyunlarda səhv etdiyin kəsr sualları yenidən qarşına çıxır. Düzgün həll et,
                mövzunu möhkəmləndir!
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            onClick={() =>
              pushToast({
                tone: 'info',
                titleAz: 'Boss Raundu (Faza 3–4 mühərriki)',
                descriptionAz: 'Aralıqlı təkrar sessiyası Faza 3 oyun mühərriki ilə aktivləşəcək.',
              })
            }
          >
            Boss raunduna başla
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Missions */}
        <Card
          header={
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14204A]">Gündəlik və Həftəlik Tapşırıqlar</h2>
              <Trophy className="h-5 w-5 text-[#D97706]" />
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            {STUDENT_MISSIONS_MOCK.map((mission) => (
              <div
                key={mission.id}
                className="rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#14204A]">{mission.titleAz}</p>
                    <p className="text-xs text-[#6A7899]">{mission.cadenceAz}</p>
                  </div>
                  <Badge variant="gold" mono>
                    +{mission.xpReward} XP
                  </Badge>
                </div>
                <ProgressBar
                  value={mission.progress}
                  max={mission.target}
                  label={`${mission.progress} / ${mission.target} tamamlandı`}
                  tone={mission.progress >= mission.target ? 'emerald' : 'indigo'}
                  size="sm"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Student Mastery Roadmap */}
        <Card
          header={
            <div>
              <h2 className="text-lg font-bold text-[#14204A]">
                Riyaziyyat Yol Xəritəm ({session?.gradeLevel ?? 6}-cı sinif)
              </h2>
              <p className="text-xs text-[#526080]">
                Mövzu mənimsənilməsi yalnız düzgün həll etdiyin riyaziyyat suallarına əsaslanır.
              </p>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            {STUDENT_MASTERY_MOCK.map((topic) => (
              <div key={topic.topicCode} className="rounded-xl border border-[#EAEEF8] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#14204A]">{topic.titleAz}</span>
                  <Badge variant={topic.band === 'needs_support' ? 'coral' : 'indigo'}>
                    {MASTERY_BAND_LABELS_AZ[topic.band]}
                  </Badge>
                </div>
                <ProgressBar
                  value={topic.band === 'insufficient_data' ? 0 : topic.masteryPercent}
                  showValueLabel={topic.band !== 'insufficient_data'}
                  tone={topic.band === 'needs_support' ? 'coral' : 'emerald'}
                  size="sm"
                />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function StudentGamesPage() {
  const { pushToast } = useToast();
  const pinForm = useZodForm(roomPinJoinSchema, { roomPin: '' });

  const handleJoinRoom = (event: FormEvent) => {
    event.preventDefault();
    const valid = pinForm.validate();
    if (!valid) return;

    pushToast({
      tone: 'success',
      titleAz: `Otaq PİN kodu doğrulandı: ${valid.roomPin}`,
      descriptionAz: 'Canlı WebSocket oyun otağı bağlantısı Faza 3-də işə düşəcək.',
    });
    pinForm.reset();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14204A]">Oyun Rejimləri və Canlı Sinif Otağı</h1>
        <p className="mt-1 text-sm text-[#526080]">
          Müəllimin lövhədə göstərdiyi 6 rəqəmli otaq PİN kodunu daxil et və ya fərdi məşq seç.
        </p>
      </div>

      {/* Live Room PIN Join Card */}
      <Card tone="navy">
        <form
          onSubmit={handleJoinRoom}
          noValidate
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Input
              label="Canlı Oyun Otağının PİN Kodu"
              placeholder="482910"
              inputMode="numeric"
              maxLength={6}
              mono
              value={pinForm.values.roomPin}
              onChange={(e) => pinForm.setField('roomPin', e.target.value)}
              error={pinForm.errors.roomPin}
              className="text-lg"
            />
          </div>
          <Button type="submit" variant="gold" size="lg">
            Canlı otağa qoşul
          </Button>
        </form>
      </Card>

      {/* Game Modes Grid */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card
          interactive
          header={
            <div className="flex items-center justify-between">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF6CC] text-[#8A6900]">
                <Shield className="h-6 w-6" />
              </div>
              <Badge variant="emerald">MVP Əsas Rejim</Badge>
            </div>
          }
          footer={
            <Button
              variant="primary"
              size="sm"
              fullWidth
              onClick={() =>
                pushToast({
                  tone: 'info',
                  titleAz: 'Qala Müdafiəsi (Canvas 2D)',
                  descriptionAz: 'Fərdi məşq səhnəsi Faza 3-də təqdim ediləcək.',
                })
              }
            >
              Fərdi məşqə başla
            </Button>
          }
        >
          <h2 className="text-lg font-bold text-[#14204A]">Qala Müdafiəsi</h2>
          <p className="mt-1.5 text-sm text-[#526080]">
            Hər düzgün riyaziyyat cavabı qala enerjisi qazandırır. Müdafiə qüllələrini qur və
            dalğaları dayandır!
          </p>
        </Card>

        <Card
          header={
            <div className="flex items-center justify-between">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF2FA] text-[#526080]">
                <Gamepad2 className="h-6 w-6" />
              </div>
              <Badge variant="neutral">Növbəti mərhələ</Badge>
            </div>
          }
        >
          <h2 className="text-lg font-bold text-[#14204A]">Şərq Bazarı</h2>
          <p className="mt-1.5 text-sm text-[#526080]">
            Kəsr və faiz məsələlərini həll edərək ticarət sifarişlərini tamamla və karvanını böyüt.
          </p>
        </Card>

        <Card
          header={
            <div className="flex items-center justify-between">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF2FA] text-[#526080]">
                <Swords className="h-6 w-6" />
              </div>
              <Badge variant="neutral">Növbəti mərhələ</Badge>
            </div>
          }
        >
          <h2 className="text-lg font-bold text-[#14204A]">Komanda Yürüşü</h2>
          <p className="mt-1.5 text-sm text-[#526080]">
            Sinif yoldaşlarınla birlikdə fəsil sonu Boss hədəfini birgə riyazi həllərlə məğlub et.
          </p>
        </Card>
      </div>
    </div>
  );
}
