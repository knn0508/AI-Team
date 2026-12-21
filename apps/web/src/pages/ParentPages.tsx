import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  MASTERY_BAND_LABELS_AZ,
  parentChildInviteSchema,
  type MasteryBand,
} from '@eduquest/shared';
import {
  ArrowRight,
  CalendarCheck,
  HeartHandshake,
  LayoutDashboard,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  ProgressBar,
  type BadgeVariant,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import { STUDENT_MASTERY_MOCK } from '../data/placeholder-models';
import { useZodForm } from '../hooks/useZodForm';

const PARENT_NAV_ITEMS: SidebarNavItem[] = [
  {
    to: '/parent',
    end: true,
    labelAz: 'Valideyn İcmalı',
    icon: <HeartHandshake className="h-4 w-4" />,
  },
  {
    to: '/parent/dashboard',
    labelAz: 'Övladımın İrəliləyişi',
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
];

const BAND_TO_BADGE: Record<MasteryBand, BadgeVariant> = {
  insufficient_data: 'neutral',
  needs_support: 'coral',
  developing: 'amber',
  proficient: 'indigo',
  mastered: 'emerald',
};

export function ParentWorkspaceLayout() {
  return (
    <WorkspaceShell
      sectionTitleAz="Valideyn Məkanı"
      allowedRoles={['parent', 'admin']}
      navItems={PARENT_NAV_ITEMS}
      sidebarFooter={
        <div className="rounded-xl bg-[#EEF2FA] p-3 text-xs text-[#455373]">
          <p className="font-bold text-[#14204A]">Məxfilik zəmanəti</p>
          <p className="mt-0.5">
            Övladınızın adı və məlumatları heç bir süni intellekt xidmətinə ötürülmür.
          </p>
        </div>
      }
    />
  );
}

export function ParentOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="emerald">Valideyn Hesabı Aktivdir</Badge>
          <h1 className="mt-2 text-2xl font-bold text-[#14204A]">Ailə və Övlad İdarəetməsi</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Övladlarınızın hesab bağlantılarını, razılıq parametrlərini və öyrənmə yol xəritəsini
            buradan idarə edin.
          </p>
        </div>
        <Link to="/parent/dashboard">
          <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Ətraflı analitikaya keç
          </Button>
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <div className="flex items-center gap-3.5">
            <Avatar name="Aylin M." preset="qartal_gold" size="lg" levelBadge={4} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#14204A]">Aylin M.</h2>
                <Badge variant="gold" mono>
                  QARTAL-4821
                </Badge>
              </div>
              <p className="text-sm text-[#526080]">6-cı sinif · 6A Riyaziyyat sinfinə bağlıdır</p>
            </div>
          </div>
          <div className="mt-5">
            <ProgressBar
              label="Həftəlik fərdi yol xəritəsi tamamlanması"
              value={72}
              tone="emerald"
            />
          </div>
        </Card>

        <Card tone="subtle">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
            <div>
              <h2 className="text-base font-bold text-[#14204A]">
                Valideyn və Müəllim İkili Bağlantısı
              </h2>
              <p className="mt-1 text-sm text-[#526080]">
                Əgər övladınız məktəbdə müəllimin sinif kodu ilə qoşulubsa, müəllimdən aldığınız
                valideyn təsdiq kodu ilə eyni hesabı öz profilinizə birləşdirə bilərsiniz.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ParentDashboardPage() {
  const { pushToast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  const inviteForm = useZodForm(parentChildInviteSchema, {
    intendedGrade: 6,
    childNicknameHint: '',
  });

  const handleCreateInvite = (event: FormEvent) => {
    event.preventDefault();
    const valid = inviteForm.validate();
    if (!valid) return;

    const code = '482910';
    setGeneratedCode(code);
    pushToast({
      tone: 'success',
      titleAz: 'Övlad profili və 6 rəqəmli kod yaradıldı',
      descriptionAz: `${valid.childNicknameHint} bu birdəfəlik 6 rəqəmli kodla hesabını aktivləşdirə bilər.`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Övladımın Riyaziyyat İrəliləyişi</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Aylin M. (6-cı sinif) · Oyun xalları akademik mənimsəmə faizinə təsir etmir.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setGeneratedCode(null);
            inviteForm.reset();
            setInviteOpen(true);
          }}
        >
          Yeni övlad kodu yarat
        </Button>
      </div>

      {/* Monthly Plain-Azerbaijani Summary Card */}
      <Card tone="navy">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="gold">
            <CalendarCheck className="h-3.5 w-3.5" />
            Aylıq Sadə İcmal (Rəqəmlər serverdə hesablanıb)
          </Badge>
          <span className="font-mono-tabular text-xs text-[#C5D0EE]">Dekabr 2026</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#E7ECF8] sm:text-base">
          Aylin bu ay <strong>Adi kəsrlərin müqayisəsi</strong> mövzusunda yüksək dəqiqlik (86%)
          göstərib. Hazırda <strong>Müxtəlif məxrəcli kəsrlərin toplanması</strong> mövzusunda orta
          məxrəcə gətirmə addımında əlavə məşqə ehtiyac var. Bu həftənin fərdi yol xəritəsinə 6 qısa
          məşq tapşırığı əlavə edilib.
        </p>
      </Card>

      {/* Deterministic Mastery List */}
      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#14204A]">Mövzular üzrə Mənimsəmə Səviyyəsi</h2>
            <span className="text-xs text-[#526080]">
              Dəqiq etiketləmə üçün hər mövzuda ən azı 5 cəhd tələb olunur
            </span>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          {STUDENT_MASTERY_MOCK.map((item) => (
            <div
              key={item.topicCode}
              className="rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-4"
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#14204A]">{item.titleAz}</p>
                  <p className="font-mono-tabular text-xs text-[#6A7899]">
                    {item.topicCode} · {item.attemptsCount} təsdiqlənmiş cəhd
                  </p>
                </div>
                <Badge variant={BAND_TO_BADGE[item.band]}>
                  {MASTERY_BAND_LABELS_AZ[item.band]}
                </Badge>
              </div>
              <ProgressBar
                value={item.band === 'insufficient_data' ? 0 : item.masteryPercent}
                showValueLabel={item.band !== 'insufficient_data'}
                tone={
                  item.band === 'needs_support'
                    ? 'coral'
                    : item.band === 'proficient' || item.band === 'mastered'
                      ? 'emerald'
                      : 'indigo'
                }
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Invite Child Modal */}
      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Övladınız üçün giriş kodu yaradın"
        description="Bu birdəfəlik 8 simvollu kodla övladınız telefon və ya e-poçt olmadan təhlükəsiz qoşulacaq."
      >
        <form onSubmit={handleCreateInvite} noValidate className="flex flex-col gap-4">
          <Input
            label="Övladınızın görünən adı"
            placeholder="Məsələn: Murad"
            value={inviteForm.values.childNicknameHint}
            onChange={(e) => inviteForm.setField('childNicknameHint', e.target.value)}
            error={inviteForm.errors.childNicknameHint}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="child-grade-select" className="text-sm font-semibold text-[#14204A]">
              Oxuduğu sinif (5–11)
            </label>
            <select
              id="child-grade-select"
              value={inviteForm.values.intendedGrade}
              onChange={(e) => inviteForm.setField('intendedGrade', Number(e.target.value))}
              className="min-h-[46px] rounded-xl border border-[#DCE2F2] bg-white px-3.5 py-2 text-base text-[#14204A]"
            >
              {[5, 6, 7, 8, 9, 10, 11].map((grade) => (
                <option key={grade} value={grade}>
                  {grade}-ci sinif
                </option>
              ))}
            </select>
          </div>

          {generatedCode && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-center">
              <p className="text-xs font-semibold text-[#15803D]">
                Birdəfəlik qoşulma kodu (48 saat aktiv):
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold tracking-widest text-[#14204A]">
                {generatedCode}
              </p>
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Bağla
            </Button>
            <Button type="submit" variant="primary">
              Kod yarat
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
