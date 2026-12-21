import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginSchema, ROLE_DEFAULT_ROUTES } from '@eduquest/shared';
import { GraduationCap, HeartHandshake, Mail, Sparkles, UserRound } from 'lucide-react';
import { Badge, Button, Card, Input, Navigation, PasswordInput, useToast } from '../components/ui';
import { useApiHealth } from '../hooks/useApiHealth';
import { useZodForm } from '../hooks/useZodForm';
import { useAuth } from '../state/auth-context';

export function LoginPage() {
  const { session, login, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useZodForm(loginSchema, {
    email: '',
    password: '',
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const valid = form.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const user = await login(valid);
      pushToast({
        tone: 'success',
        titleAz: 'Giriş uğurludur',
        descriptionAz: `Xoş gəldin, ${user.displayName}!`,
      });
      navigate(ROLE_DEFAULT_ROUTES[user.role], { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Email və ya şifrə yanlışdır.';
      setFormError(message);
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

      <main className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <div className="mb-6 text-center">
          <Badge variant="indigo">Email və Şifrə ilə Giriş</Badge>
          <h1 className="mt-3 text-2xl font-bold text-[#14204A] sm:text-3xl">
            EduQuest-ə xoş gəlmisən!
          </h1>
          <p className="mt-1.5 text-sm text-[#526080]">
            Valideyn, müəllim və şagird hesablarına email və şifrə ilə daxil olun. Rolunuz server
            tərəfindən avtomatik müəyyən edilir.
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

            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="ad@numune.az"
              value={form.values.email}
              onChange={(e) => form.setField('email', e.target.value)}
              error={form.errors.email}
              rightSlot={<Mail className="h-4 w-4 text-[#7B88A8]" />}
            />

            <PasswordInput
              label="Şifrə"
              autoComplete="current-password"
              placeholder="Şifrənizi daxil edin"
              value={form.values.password}
              onChange={(e) => form.setField('password', e.target.value)}
              error={form.errors.password}
            />

            <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
              Daxil ol
            </Button>
          </form>

          <div className="mt-6 border-t border-[#EAEEF8] pt-5">
            <p className="mb-3 text-center text-xs font-semibold text-[#526080]">
              Hesabınız yoxdur? Yeni hesab yaradın:
            </p>
            <div className="flex flex-col gap-2">
              <Link
                to="/register/parent"
                className="eq-pressable flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#DCE2F2] bg-[#FAFBFD] px-3 py-2 text-sm font-semibold text-[#14204A] hover:bg-[#EEF2FA]"
              >
                <HeartHandshake className="h-4 w-4 text-[#15803D]" />
                <span>Valideyn hesabı yarat</span>
              </Link>
              <Link
                to="/register/teacher"
                className="eq-pressable flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#DCE2F2] bg-[#FAFBFD] px-3 py-2 text-sm font-semibold text-[#14204A] hover:bg-[#EEF2FA]"
              >
                <GraduationCap className="h-4 w-4 text-[#2845BA]" />
                <span>Müəllim hesabı yarat</span>
              </Link>
              <Link
                to="/register/student"
                className="eq-pressable flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#E6C739] bg-[#FFFBEB] px-3 py-2 text-sm font-semibold text-[#14204A] hover:bg-[#FEF3C7]"
              >
                <UserRound className="h-4 w-4 text-[#B45309]" />
                <span>Şagird hesabı yarat</span>
              </Link>
            </div>
          </div>
        </Card>

        {import.meta.env.DEV && (
          <Card tone="subtle" className="mt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#14204A]">
              <Sparkles className="h-4 w-4 text-[#2845BA]" />
              <span>Yerli Demo Şagird Hesabı (yalnız development mühiti)</span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-xs text-[#526080]">
              Email: <strong>aylin.demo@eduquest.local</strong>
              <br />
              Şifrə: <strong>Demo@202612</strong>
            </p>
          </Card>
        )}
      </main>
    </div>
  );
}
