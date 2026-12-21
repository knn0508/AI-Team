import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerParentSchema } from '@eduquest/shared';
import { ArrowLeft, Mail } from 'lucide-react';
import { Badge, Button, Card, Input, Navigation, PasswordInput, useToast } from '../components/ui';
import { useApiHealth } from '../hooks/useApiHealth';
import { useZodForm } from '../hooks/useZodForm';
import { useAuth } from '../state/auth-context';

export function RegisterParentPage() {
  const { session, registerParent, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useZodForm(registerParentSchema, {
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false as unknown as true,
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const valid = form.validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      await registerParent(valid);
      pushToast({
        tone: 'success',
        titleAz: 'Valideyn hesabı yaradıldı',
        descriptionAz: 'İndi övladınız üçün birdəfəlik dəvət kodu yarada bilərsiniz.',
      });
      navigate('/parent', { replace: true });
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
          <Badge variant="emerald">Valideyn Qeydiyyatı</Badge>
          <h1 className="mt-3 text-2xl font-bold text-[#14204A]">Valideyn hesabı yarat</h1>
          <p className="mt-1.5 text-sm text-[#526080]">
            Övladınız üçün təhlükəsiz dəvət kodu yaradın və öyrənmə inkişafını izləyin.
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
              placeholder="valideyn@numune.az"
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

            <div className="flex flex-col gap-1">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#314168]">
                <input
                  type="checkbox"
                  checked={Boolean(form.values.acceptedTerms)}
                  onChange={(e) =>
                    form.setField('acceptedTerms', e.target.checked as unknown as true)
                  }
                  className="mt-0.5 h-4 w-4 rounded border-[#DCE2F2] text-[#2845BA] focus:ring-[#2845BA]"
                />
                <span>
                  İstifadə şərtlərini və uşaqların şəxsi məlumatlarının qorunması üzrə məxfilik
                  siyasətini qəbul edirəm.
                </span>
              </label>
              {form.errors.acceptedTerms && (
                <p role="alert" className="text-xs font-medium text-[#D0381E]">
                  {form.errors.acceptedTerms}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
              Valideyn hesabı yarat
            </Button>
          </form>

          <div className="mt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2845BA] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Giriş səhifəsinə qayıt</span>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
