'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, Link } from '@/i18n/navigation';
import { useAuthControllerSignIn, getAuthControllerSessionQueryKey } from '@/api/auth/auth';
import type { CustomError } from '@/infra/api/custom-instance';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/password-field';

function resolveRedirectTarget(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return '/';
  }
  return next;
}

export function SignInForm() {
  const t = useTranslations('Auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const signIn = useAuthControllerSignIn();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    signIn.mutate(
      { data: { email, password } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAuthControllerSessionQueryKey() });
          router.push(resolveRedirectTarget(searchParams.get('next')));
        },
      },
    );
  };

  const errorMessage = signIn.isError
    ? (signIn.error as CustomError).hasServerMessage
      ? (signIn.error as CustomError).message
      : t('genericError')
    : null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex w-full flex-col gap-1">
        <label htmlFor="email" className="text-[12px] font-semibold text-muted">
          {t('emailLabel')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t('emailPlaceholder')}
          className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink"
        />
      </div>

      <PasswordField
        id="password"
        name="password"
        autoComplete="current-password"
        label={t('passwordLabel')}
        labelEndSlot={
          <Link href="/auth/forgot-password" className="text-[12px] font-semibold text-link">
            {t('forgotPassword')}
          </Link>
        }
        value={password}
        onChange={setPassword}
        showPasswordLabel={t('showPassword')}
        hidePasswordLabel={t('hidePassword')}
      />

      {errorMessage && <p className="text-[12px] font-medium text-tone-red">{errorMessage}</p>}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={!email || !password || signIn.isPending}
      >
        {t('signIn')}
      </Button>

      <p className="text-[12px] text-muted">
        {t('legalPrefix')}{' '}
        <Link href="/legal/terms-of-use" className="font-semibold text-link">
          {t('termsOfUse')}
        </Link>{' '}
        &amp;{' '}
        <Link href="/legal/privacy-policy" className="font-semibold text-link">
          {t('privacyPolicy')}
        </Link>
      </p>
    </form>
  );
}
