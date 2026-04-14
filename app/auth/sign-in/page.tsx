'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { signIn } from '@/lib/auth-client';
import { analytics } from '@/lib/analytics';

const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type SignInValues = z.infer<typeof signInSchema>;

export default function SignInPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInValues>({ resolver: zodResolver(signInSchema) });

  async function onSubmit(values: SignInValues) {
    setIsLoading(true);
    setAuthError(null);
    const result = await signIn.email({
      email: values.email,
      password: values.password,
    });
    setIsLoading(false);
    if (result.error) {
      setAuthError('Invalid email or password');
      return;
    }
    analytics.signInCompleted('email');
    router.push('/');
  }

  async function handleGoogleSignIn() {
    // Note: analytics.signInCompleted fired optimistically — Google OAuth redirects immediately
    analytics.signInCompleted('google');
    await signIn.social({ provider: 'google', callbackURL: '/' });
  }

  async function handleAppleSignIn() {
    analytics.signInCompleted('apple');
    await signIn.social({ provider: 'apple', callbackURL: '/' });
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-4 pt-16">
      <div className="w-full max-w-[390px] mx-auto">
        <h1 className="text-2xl font-semibold text-primary text-center">Glowify</h1>
        <p className="text-base text-muted-foreground text-center mt-2">Welcome back.</p>

        <div className="mt-6 space-y-4">
          {/* Google OAuth */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full h-[44px] flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-accent transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
              <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          {/* Apple OAuth */}
          <button
            type="button"
            onClick={handleAppleSignIn}
            className="w-full h-[44px] flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-accent transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <path d="M13.784 9.24c-.023-2.163 1.766-3.2 1.846-3.25-1.006-1.47-2.57-1.672-3.126-1.695-1.33-.135-2.598.784-3.274.784-.675 0-1.718-.764-2.824-.744-1.453.021-2.793.845-3.54 2.147-1.51 2.62-.387 6.502 1.084 8.63.719 1.04 1.576 2.207 2.702 2.165 1.084-.044 1.493-.7 2.803-.7 1.31 0 1.678.7 2.824.678 1.167-.02 1.906-1.06 2.62-2.103.826-1.206 1.166-2.374 1.186-2.435-.026-.012-2.276-.874-2.3-3.467zM11.635 2.652c.597-.724.999-1.73.89-2.733-.86.035-1.902.573-2.519 1.296-.553.64-1.038 1.66-.907 2.64.96.075 1.94-.488 2.536-1.203z"/>
            </svg>
            Continue with Apple
          </button>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-xs text-muted-foreground">or</span>
            <div className="flex-1 border-t border-border" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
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

            {/* Password */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">Password</label>
                <Link href="/auth/reset-password" className="text-sm text-primary underline-offset-4 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  className="w-full h-[44px] rounded-md border border-input bg-background px-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {authError && (
                <p className="text-sm text-destructive">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-[44px] rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isLoading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="text-base text-center">
            Don&apos;t have an account?{' '}
            <Link href="/auth/sign-up" className="text-primary underline-offset-4 hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
