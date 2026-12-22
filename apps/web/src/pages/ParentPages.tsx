import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  createParentInvitationSchema,
  type CreatedParentInvitation,
  type ParentChildSummary,
  type ParentInvitationSummary,
} from '@eduquest/shared';
import {
  ArrowRight,
  Ban,
  Copy,
  HeartHandshake,
  LayoutDashboard,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { DemoMonthlyAiReport } from '../components/ai/DemoMonthlyAiReport';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  type BadgeVariant,
  type SidebarNavItem,
  useToast,
} from '../components/ui';
import { useZodForm } from '../hooks/useZodForm';
import { eduquestApi } from '../services/api-client';

const PARENT_NAV_ITEMS: SidebarNavItem[] = [
  {
    to: '/parent',
    end: true,
    labelAz: 'Valideyn İcmalı',
    icon: <HeartHandshake className="h-4 w-4" />,
  },
  {
    to: '/parent/dashboard',
    labelAz: 'Dəvət Kodları və Övladlar',
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
];

const INVITE_STATUS_MAP: Record<
  ParentInvitationSummary['status'],
  { labelAz: string; variant: BadgeVariant }
> = {
  active: { labelAz: 'Aktiv', variant: 'emerald' },
  consumed: { labelAz: 'İstifadə olunub', variant: 'indigo' },
  revoked: { labelAz: 'Ləğv edilib', variant: 'coral' },
  expired: { labelAz: 'Müddəti bitib', variant: 'amber' },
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
            Dəvət kodları bazada yalnız kriptoqrafik heş formasında saxlanılır.
          </p>
        </div>
      }
    />
  );
}

export function ParentOverviewPage() {
  const [children, setChildren] = useState<ParentChildSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .listParentChildren(controller.signal)
      .then(setChildren)
      .catch(() => setChildren([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="emerald">Valideyn Hesabı Aktivdir</Badge>
          <h1 className="mt-2 text-2xl font-bold text-[#14204A]">Ailə və Övlad İdarəetməsi</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Övladınız üçün birdəfəlik dəvət kodu yaradın və qoşulmuş şagird hesablarını görün.
          </p>
        </div>
        <Link to="/parent/dashboard">
          <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Dəvət kodlarını idarə et
          </Button>
        </Link>
      </div>

      {loading ? (
        <LoadingSkeleton lines={3} />
      ) : children.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake className="h-6 w-6" />}
          titleAz="Hələ qoşulmuş şagird hesabı yoxdur"
          descriptionAz="Övladınız üçün birdəfəlik dəvət kodu yaradın. O, /register/student səhifəsində email, şifrə və həmin kodla hesab açacaq."
          action={
            <Link to="/parent/dashboard">
              <Button variant="primary">İlk dəvət kodunu yarat</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {children.map((child) => (
            <Card key={child.studentId}>
              <div className="flex items-center gap-3.5">
                <Avatar name={child.displayName} preset="qartal_gold" size="lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-[#14204A]">{child.displayName}</h2>
                    <Badge variant="gold" mono>
                      {child.studentTag}
                    </Badge>
                  </div>
                  <p className="text-sm text-[#526080]">{child.gradeLevel}-ci sinif</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card tone="subtle">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
          <div>
            <h2 className="text-base font-bold text-[#14204A]">
              Təhlükəsiz şagird qeydiyyatı qaydası
            </h2>
            <p className="mt-1 text-sm text-[#526080]">
              Övladınız dəvət kodunu yalnız ilk qeydiyyat zamanı istifadə edir. Daha sonra hesabına
              yalnız öz email və şifrəsi ilə daxil olur.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function ParentDashboardPage() {
  const { pushToast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitations, setInvitations] = useState<ParentInvitationSummary[]>([]);
  const [children, setChildren] = useState<ParentChildSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [createdInvite, setCreatedInvite] = useState<CreatedParentInvitation | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inviteForm = useZodForm(createParentInvitationSchema, {
    intendedGrade: 6,
    labelHint: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invitesRes, childrenRes] = await Promise.all([
        eduquestApi.listParentInvitations(),
        eduquestApi.listParentChildren(),
      ]);
      setInvitations(invitesRes);
      setChildren(childrenRes);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Məlumatlar yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateInvite = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const valid = inviteForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const created = await eduquestApi.createParentInvitation(valid);
      setCreatedInvite(created);
      setInvitations((prev) => [created, ...prev]);
      pushToast({
        tone: 'success',
        titleAz: 'Birdəfəlik dəvət kodu yaradıldı',
        descriptionAz: 'Bu kod yalnız bir dəfə göstərilir — övladınızla təhlükəsiz paylaşın.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Dəvət kodu yaradılmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (inviteId: string) => {
    try {
      await eduquestApi.revokeParentInvitation(inviteId);
      setInvitations((prev) =>
        prev.map((item) => (item.inviteId === inviteId ? { ...item, status: 'revoked' } : item))
      );
      pushToast({ tone: 'info', titleAz: 'Dəvət kodu ləğv edildi.' });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Ləğv edilmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({ tone: 'success', titleAz: 'Kod kopyalandı' });
    } catch {
      pushToast({ tone: 'info', titleAz: `Kod: ${code}` });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Dəvət Kodları və Övladlarım</h1>
          <p className="mt-1 text-sm text-[#526080]">
            Valideyn dəvət kodu birdəfəlikdir və 72 saat ərzində etibarlıdır.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setCreatedInvite(null);
            inviteForm.reset();
            setInviteOpen(true);
          }}
        >
          Yeni dəvət kodu yarat
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton lines={4} />
      ) : (
        <>
          <Card
            header={<h2 className="text-lg font-bold text-[#14204A]">Yaradılmış dəvət kodları</h2>}
          >
            {invitations.length === 0 ? (
              <p className="text-sm text-[#526080]">Hələ heç bir dəvət kodu yaratmamısınız.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {invitations.map((invite) => {
                  const statusCfg = INVITE_STATUS_MAP[invite.status];
                  return (
                    <div
                      key={invite.inviteId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#14204A]">
                          {invite.intendedGrade}-ci sinif dəvəti
                          {invite.labelHint ? ` · ${invite.labelHint}` : ''}
                        </p>
                        <p className="text-xs text-[#6A7899]">
                          Bitmə vaxtı: {new Date(invite.expiresAt).toLocaleString('az-AZ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusCfg.variant}>{statusCfg.labelAz}</Badge>
                        {invite.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Ban className="h-3.5 w-3.5" />}
                            onClick={() => void handleRevoke(invite.inviteId)}
                          >
                            Ləğv et
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card
            header={<h2 className="text-lg font-bold text-[#14204A]">Bağlı övlad hesabları</h2>}
          >
            {children.length === 0 ? (
              <p className="text-sm text-[#526080]">
                Dəvət kodunuz istifadə edildikdən sonra övladınızın hesabı burada görünəcək.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {children.map((child) => (
                  <div
                    key={child.studentId}
                    className="flex items-center gap-3 rounded-xl border border-[#EAEEF8] p-3.5"
                  >
                    <Avatar name={child.displayName} preset="qartal_gold" size="md" />
                    <div>
                      <p className="text-sm font-bold text-[#14204A]">{child.displayName}</p>
                      <p className="font-mono-tabular text-xs text-[#6A7899]">
                        {child.gradeLevel}-ci sinif · {child.studentTag}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <DemoMonthlyAiReport variant="parent" />
        </>
      )}

      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Övladınız üçün birdəfəlik dəvət kodu yaradın"
        description="Övladınız /register/student səhifəsində email, şifrə və bu kodu daxil edərək hesab açacaq."
      >
        <form onSubmit={handleCreateInvite} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="child-grade-select" className="text-sm font-semibold text-[#14204A]">
              Sinif səviyyəsi (5–11)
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

          <Input
            label="Qeyd (ixtiyari)"
            placeholder="Məsələn: Aylin üçün"
            value={inviteForm.values.labelHint ?? ''}
            onChange={(e) => inviteForm.setField('labelHint', e.target.value)}
            error={inviteForm.errors.labelHint}
          />

          {createdInvite && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-center">
              <p className="text-xs font-semibold text-[#15803D]">
                Birdəfəlik kod (yalnız indi göstərilir):
              </p>
              <div className="mt-1.5 flex items-center justify-center gap-2">
                <p className="font-mono-tabular text-2xl font-bold tracking-widest text-[#14204A]">
                  {createdInvite.rawCode}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleCopy(createdInvite.rawCode)}
                  leftIcon={<Copy className="h-4 w-4" />}
                >
                  Kopyala
                </Button>
              </div>
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Bağla
            </Button>
            {!createdInvite && (
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                Kod yarat
              </Button>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
