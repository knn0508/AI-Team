import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerStudentSchema, type InvitationValidationResult } from '@eduquest/shared';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Mail, UserRound } from 'lucide-react';
import { Badge, Button, Card, Input, Navigation, PasswordInput, useToast } from '../components/ui';
import { useApiHealth } from '../hooks/useApiHealth';
import { useZodForm } from '../hooks/useZodForm';
import { eduquestApi } from '../services/api-client';
import { useAuth } from '../state/auth-context';

export function RegisterStudentPage() {
  const { session, registerStudent, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const [inviteCheck, setInviteCheck] = useState<InvitationValidationResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useZodForm(registerStudentSchema, {
    nickname: '',
    email: '',
    password: '',
    confirmPassword: '',
    invitationCode: '',
  });

  const handleCheckCode = async () => {
    const code = form.values.invitationCode.trim().toUpperCase();
    if (code.length < 6) {
      setInviteCheck({
        valid: false,
        status: 'invalid',
        messageAz: 'Dəvət kodu ən azı 6 simvol olmalıdır.',
      });
      return;
    }

    setIsCheckingCode(true);
    try {
      const result = await eduquestApi.validateInvitationCode(code);
      setInviteCheck(result);
    } catch (err) {
      setInviteCheck({
        valid: false,
        status: 'invalid',
        messageAz: err instanceof Error ? err.message : 'Kod yoxlanılarkən xəta baş verdi.',
      });
    } finally {
      setIsCheckingCode(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const valid = form.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const user = await registerStudent(valid);
      pushToast({
        tone: 'success',
        titleAz: 'Şagird hesabı yaradıldı!',
        descriptionAz: `Xoş gəldin, ${user.displayName}! Növbəti dəfə yalnız email və şifrə ilə daxil ola bilərsən.`,
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Qeydiyyat zamanı xəta baş verdi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FC]">
      <Navigation
        session={session}
        apiHealthy={apiHealthy}
        onSignOut={session ? () => void signOut() : undefined}
      />

      <main className="mx-auto max-w-md px-4 py-10 sm:py-14">
        <div className="mb-6 text-center">
          <Badge variant="gold">Dəvət kodu yalnız ilk qeydiyyatda tələb olunur</Badge>
          <h1 className="mt-3 text-2xl font-bold text-[#14204A]">Şagird hesabı yarat</h1>
          <p className="mt-1.5 text-sm text-[#526080]">
            Valideyninin və ya müəlliminin verdiyi kodu daxil edərək EduQuest-ə qoşul.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[#FFC2B5] bg-[#FFF5F2] px-3.5 py-2.5 text-sm font-medium text-[#B8321A]"
              >
                {formError}
              </div>
            )}

            {/* Prominent Invitation Code Field + Live Validation */}
            <div className="rounded-2xl border border-[#E6C739] bg-[#FFFBEB] p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Dəvət kodu"
                    placeholder="Məs: K7M4P9X2 və ya RYZ-6A92"
                    mono
                    value={form.values.invitationCode}
                    onChange={(e) => {
                      form.setField('invitationCode', e.target.value.toUpperCase());
                      if (inviteCheck) setInviteCheck(null);
                    }}
                    error={form.errors.invitationCode}
                    rightSlot={<KeyRound className="h-4 w-4 text-[#B45309]" />}
                  />
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  isLoading={isCheckingCode}
                  onClick={() => void handleCheckCode()}
                  className="shrink-0"
                >
                  Kodu yoxla
                </Button>
              </div>

              {inviteCheck && (
                <div
                  role="status"
                  className={[
                    'mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-semibold',
                    inviteCheck.valid
                      ? 'bg-[#DCFCE7] text-[#146C34]'
                      : 'bg-[#FFE4DE] text-[#B8321A]',
                  ].join(' ')}
                >
                  {inviteCheck.valid ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <div>
                    <p>{inviteCheck.messageAz}</p>
                    {inviteCheck.valid && inviteCheck.kind && (
                      <p className="mt-0.5 font-normal">
                        Növ:{' '}
                        {inviteCheck.kind === 'parent'
                          ? 'Valideyn dəvəti (birdəfəlik)'
                          : 'Müəllim sinif dəvəti'}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <p className="mt-2 text-[11px] text-[#7A5B00]">
                Kod yalnız bu qeydiyyat zamanı istifadə olunur. Sonra hesabına yalnız email və şifrə
                ilə daxil olacaqsan.
              </p>
            </div>

            <Input
              label="Ləqəb (görünən ad)"
              placeholder="Məsələn: Aylin"
              value={form.values.nickname}
              onChange={(e) => form.setField('nickname', e.target.value)}
              error={form.errors.nickname}
              rightSlot={<UserRound className="h-4 w-4 text-[#7B88A8]" />}
            />

            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="aylin@numune.az"
              value={form.values.email}
              onChange={(e) => form.setField('email', e.target.value)}
              error={form.errors.email}
              rightSlot={<Mail className="h-4 w-4 text-[#7B88A8]" />}
            />

            <PasswordInput
              label="Şifrə"
              autoComplete="new-password"
              placeholder="Ən azı 8 simvol (hərf və rəqəm)"
              value={form.values.password}
              onChange={(e) => form.setField('password', e.target.value)}
              error={form.errors.password}
            />

            <PasswordInput
              label="Şifrənin təkrarı"
              autoComplete="new-password"
              placeholder="Şifrəni yenidən daxil edin"
              value={form.values.confirmPassword}
              onChange={(e) => form.setField('confirmPassword', e.target.value)}
              error={form.errors.confirmPassword}
            />

            <Button type="submit" variant="gold" size="lg" fullWidth isLoading={isSubmitting}>
              Hesab yarat
            </Button>
          </form>

          <div className="mt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2845BA] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Artıq hesabım var — Daxil ol</span>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
