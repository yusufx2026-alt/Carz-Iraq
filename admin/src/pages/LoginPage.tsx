import { zodResolver } from '@hookform/resolvers/zod';
import { Car } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/useLogin';
import { type LoginInput, loginSchema } from '@/schemas/auth.schema';
import { AppError } from '@/utils/errors';

export function LoginPage() {
  const { t } = useTranslation();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = (input: LoginInput) => login.mutate(input);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Car className="h-6 w-6 text-primary-foreground" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">{t('app.name')}</h1>
            <p className="text-sm text-muted-foreground">{t('auth.title')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <p className="text-center text-sm text-muted-foreground">{t('auth.subtitle')}</p>

          <Input
            type="email"
            autoComplete="email"
            label={t('auth.email')}
            error={errors.email?.message}
            required
            {...register('email')}
          />
          <Input
            type="password"
            autoComplete="current-password"
            label={t('auth.password')}
            error={errors.password?.message}
            required
            {...register('password')}
          />

          {login.isError && (
            <p role="alert" className="text-sm text-destructive">
              {login.error instanceof AppError
                ? login.error.message
                : 'Unable to sign in. Please try again.'}
            </p>
          )}

          <Button type="submit" loading={login.isPending} className="mt-2">
            {login.isPending ? t('auth.signingIn') : t('auth.signIn')}
          </Button>
        </form>
      </div>
    </div>
  );
}
