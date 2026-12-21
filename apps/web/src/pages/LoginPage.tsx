import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  adultOtpRequestSchema,
  ROLE_DEFAULT_ROUTES,
  studentJoinByCodeSchema,
  studentLoginSchema,
  type AdultSignupRole,
  type UserRole,
} from '@eduquest/shared';
import { KeyRound, Lock, Smartphone, Sparkles } from 'lucide-react';
import { Badge, Button, Card, Input, Navigation, useToast } from '../components/ui';
import { useApiHealth } from '../hooks/useApiHealth';
import { useZodForm } from '../hooks/useZodForm';
import { useAuth } from '../state/auth-context';

type LoginTab = 'adult_otp' | 'student_code' | 'student_tag';

export function LoginPage() {
  const { session, signInAsRole, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<LoginTab>('adult_otp');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const adultForm = useZodForm(adultOtpRequestSchema, {
    contact: '',
    role: 'teacher' as AdultSignupRole,
  });

  const studentJoinForm = useZodForm(studentJoinByCodeSchema, {
    joinCode: '',
    displayName: '',
    pin: '',
  });

  const studentLoginForm = useZodForm(studentLoginSchema, {
    studentTag: '',
    pin: '',
  });

  const handleAdultSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = adultForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const nextSession = await signInAsRole(valid.role);
      pushToast({
        tone: 'success',
        titleAz: 'Təsdiq uğurludur',
        descriptionAz: `${nextSession.displayName} olaraq panelə yönləndirilirsiniz.`,
      });
      navigate(ROLE_DEFAULT_ROUTES[valid.role]);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Giriş mümkün olmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStudentJoinSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = studentJoinForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      await signInAsRole('student', valid.displayName);
      pushToast({
        tone: 'success',
        titleAz: 'Valideyn və ya sinif kodu təsdiqləndi!',
        descriptionAz: `Xoş gəldin, ${valid.displayName}! Etiketin: QARTAL-4821`,
      });
      navigate('/student/home');
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Aktivləşdirmə xətası',
        descriptionAz: err instanceof Error ? err.message : 'Serverlə əlaqə yoxdur.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStudentLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = studentLoginForm.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      await signInAsRole('student');
      pushToast({
        tone: 'success',
        titleAz: 'Xoş qayıtdın!',
        descriptionAz: `${valid.studentTag} hesabı aktivləşdirildi.`,
      });
      navigate('/student/home');
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Giriş xətası',
        descriptionAz: err instanceof Error ? err.message : 'Serverlə əlaqə yoxdur.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    try {
      await signInAsRole(role);
      pushToast({
        tone: 'info',
        titleAz: 'Faza 1 Önizləmə Sessiyası',
        descriptionAz: 'Seçilmiş rol üzrə server tərəfindən imzalanmış sessiya aktivləşdirildi.',
      });
      navigate(ROLE_DEFAULT_ROUTES[role]);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Demo sessiya deaktivdir',
        descriptionAz:
          err instanceof Error
            ? err.message
            : 'API xidmətini və ENABLE_DEMO_AUTH dəyərini yoxlayın.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FC]">
      <Navigation
        session={session}
        apiHealthy={apiHealthy}
        onSignOut={session ? () => signOut() : undefined}
      />

      <main className="mx-auto max-w-xl px-4 py-10 sm:py-14">
        <div className="mb-6 text-center">
          <Badge variant="indigo">Təhlükəsiz Giriş Mərkəzi</Badge>
          <h1 className="mt-3 text-2xl font-bold text-[#14204A] sm:text-3xl">
            EduQuest hesabınıza daxil olun
          </h1>
          <p className="mt-1.5 text-sm text-[#526080]">
            Müəllim və valideynlər təsdiq kodu (OTP) ilə, şagirdlər isə valideyn və ya sinif kodu
            ilə qoşulurlar.
          </p>
        </div>

        <Card>
          {/* Role Tab Switcher */}
          <div
            role="tablist"
            aria-label="Giriş üsulu seçimi"
            className="mb-6 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EEF2FA] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'adult_otp'}
              onClick={() => setActiveTab('adult_otp')}
              className={[
                'min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-bold sm:text-sm',
                activeTab === 'adult_otp'
                  ? 'bg-[#14204A] text-[#FFE15A]'
                  : 'text-[#455373] hover:text-[#14204A]',
              ].join(' ')}
            >
              Müəllim / Valideyn
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'student_code'}
              onClick={() => setActiveTab('student_code')}
              className={[
                'min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-bold sm:text-sm',
                activeTab === 'student_code'
                  ? 'bg-[#14204A] text-[#FFE15A]'
                  : 'text-[#455373] hover:text-[#14204A]',
              ].join(' ')}
            >
              Şagird (Kodla)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'student_tag'}
              onClick={() => setActiveTab('student_tag')}
              className={[
                'min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-bold sm:text-sm',
                activeTab === 'student_tag'
                  ? 'bg-[#14204A] text-[#FFE15A]'
                  : 'text-[#455373] hover:text-[#14204A]',
              ].join(' ')}
            >
              Şagird (PİN)
            </button>
          </div>

          {activeTab === 'adult_otp' && (
            <form onSubmit={handleAdultSubmit} noValidate className="flex flex-col gap-4">
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-[#14204A]">
                  Rolunuzu seçin
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['teacher', 'parent'] as const).map((roleOption) => (
                    <button
                      key={roleOption}
                      type="button"
                      onClick={() => adultForm.setField('role', roleOption)}
                      className={[
                        'min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold',
                        adultForm.values.role === roleOption
                          ? 'border-[#2845BA] bg-[#E7ECFF] text-[#1F3799]'
                          : 'border-[#DCE2F2] bg-white text-[#455373]',
                      ].join(' ')}
                    >
                      {roleOption === 'teacher' ? 'Müəllim' : 'Valideyn'}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Mobil nömrə (+994) və ya e-poçt"
                placeholder="+994501234567 və ya ad@mekteb.edu.az"
                value={adultForm.values.contact}
                onChange={(e) => adultForm.setField('contact', e.target.value)}
                error={adultForm.errors.contact}
                hint="Azercell, Bakcell, Nar nömrələri və ya iş e-poçtu dəstəklənir."
                rightSlot={<Smartphone className="h-4 w-4 text-[#7B88A8]" />}
              />

              <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
                Təsdiq kodu (OTP) göndər
              </Button>
            </form>
          )}

          {activeTab === 'student_code' && (
            <form onSubmit={handleStudentJoinSubmit} noValidate className="flex flex-col gap-4">
              <div className="rounded-xl border border-[#C8D4FF] bg-[#F2F5FF] p-3 text-xs text-[#233876]">
                <strong>Uşaq təhlükəsizliyi qaydası:</strong> Bu bölmə yalnız{' '}
                <strong>ilk dəfə</strong> hesab aktivləşdirən şagirdlər üçündür. Artıq{' '}
                <code>QARTAL-4821</code> kimi etiketiniz varsa, təkrar hesab yaratmamaq üçün{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('student_tag')}
                  className="font-bold underline"
                >
                  Şagird (PİN)
                </button>{' '}
                ilə daxil olub yeni sinif kodunu daxildən əlavə edin.
              </div>

              <Input
                label="6 rəqəmli Valideyn kodu və ya Daimi Sinif kodu"
                placeholder="482910 və ya RYZ-6A92"
                mono
                value={studentJoinForm.values.joinCode}
                onChange={(e) => studentJoinForm.setField('joinCode', e.target.value)}
                error={studentJoinForm.errors.joinCode}
                rightSlot={<KeyRound className="h-4 w-4 text-[#7B88A8]" />}
              />

              <Input
                label="Görünən adınız"
                placeholder="Məsələn: Aylin M."
                value={studentJoinForm.values.displayName}
                onChange={(e) => studentJoinForm.setField('displayName', e.target.value)}
                error={studentJoinForm.errors.displayName}
                hint="Tam soyad və ya şəxsi əlaqə məlumatı tələb olunmur."
              />

              <Input
                label="4 rəqəmli şəxsi PİN təyin edin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                mono
                value={studentJoinForm.values.pin}
                onChange={(e) => studentJoinForm.setField('pin', e.target.value)}
                error={studentJoinForm.errors.pin}
                rightSlot={<Lock className="h-4 w-4 text-[#7B88A8]" />}
              />

              <Button type="submit" variant="gold" size="lg" fullWidth isLoading={isSubmitting}>
                Kodu təsdiqlə və qoşul
              </Button>
            </form>
          )}

          {activeTab === 'student_tag' && (
            <form onSubmit={handleStudentLoginSubmit} noValidate className="flex flex-col gap-4">
              <Input
                label="Şagird etiketiniz"
                placeholder="QARTAL-4821"
                mono
                value={studentLoginForm.values.studentTag}
                onChange={(e) => studentLoginForm.setField('studentTag', e.target.value)}
                error={studentLoginForm.errors.studentTag}
                hint="İlk qoşulma zamanı sizə verilən unikal etiket."
              />

              <Input
                label="4 rəqəmli PİN kod"
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                mono
                value={studentLoginForm.values.pin}
                onChange={(e) => studentLoginForm.setField('pin', e.target.value)}
                error={studentLoginForm.errors.pin}
              />

              <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
                Şagird hesabına daxil ol
              </Button>
            </form>
          )}
        </Card>

        {/* Phase 1 Quick Role Verification Bar */}
        <Card tone="subtle" className="mt-6">
          <div className="flex items-center gap-2 text-xs font-bold text-[#14204A]">
            <Sparkles className="h-4 w-4 text-[#2845BA]" />
            <span>Faza 1 Sürətli Rol Yoxlaması (Marşrut Qorunması Testi)</span>
          </div>
          <p className="mt-1 text-xs text-[#526080]">
            Müxtəlif rolların qorunan səhifələrini bir kliklə yoxlamaq üçün seçin:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => handleQuickDemo('student')}>
              Şagird kimi bax
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleQuickDemo('teacher')}>
              Müəllim kimi bax
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleQuickDemo('parent')}>
              Valideyn kimi bax
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
