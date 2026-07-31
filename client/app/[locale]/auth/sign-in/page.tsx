'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { AuthBrandHeader } from '@/components/auth/auth-brand-header';
import { AuthIllustration } from '@/components/auth/auth-illustration';
import { SignInForm } from '@/components/auth/sign-in-form';

function SignInCard() {
  const t = useTranslations('Auth');

  return (
    <div className="flex w-full flex-col gap-6 rounded-card bg-surface p-8 shadow-card">
      <AuthBrandHeader />
      <h1 className="text-2xl font-bold text-ink">{t('title')}</h1>
      <SignInForm />
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-2">
      <Suspense fallback={null}>
        <SignInCard />
      </Suspense>
      <AuthIllustration />
    </div>
  );
}
