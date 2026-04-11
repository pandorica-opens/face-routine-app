'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Mail } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

const resetSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) });

  async function onSubmit(values: ResetValues) {
    setIsLoading(true);
    setServerError(null);
    const result = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: '/auth/reset-password/confirm',
    });
    setIsLoading(false);
    if (result.error) {
      setServerError(result.error.message ?? 'Something went wrong. Please try again.');
      return;
    }
    setSubmittedEmail(values.email);
  }

  if (submittedEmail) {
    return (
      <div className="min-h-screen flex items-start justify-center px-4 pt-16">
        <div className="w-full max-w-[390px] mx-auto text-center space-y-4">
          <Mail size={48} className="mx-auto text-secondary" />
          <h1 className="text-2xl font-semibold">Check your email</h1>
          <p className="text-base text-muted-foreground">
            We sent a reset link to {submittedEmail}. It expires in 1 hour.
          </p>
          <Link href="/auth/sign-in" className="text-sm text-primary underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-4 pt-16">
      <div className="w-full max-w-[390px] mx-auto space-y-6">
        <Link
          href="/auth/sign-in"
          className="inline-flex items-center justify-center w-11 h-11 -ml-2 text-muted-foreground hover:text-foreground"
          aria-label="Back to sign in"
        >
          <ArrowLeft size={20} />
        </Link>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Reset your password</h1>
          <p className="text-base text-muted-foreground">
            Enter your email and we&apos;ll send you a reset link.
          </p>
        </div>

        {serverError && (
          <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full h-[44px] rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-[44px] rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isLoading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      </div>
    </div>
  );
}
