'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

const DEMO_ACCOUNTS = [
  {
    id: 'user-abb-ops',
    name: 'ABB Operations',
    email: 'elena.rostova@ch.abb.com',
    roleType: 'EMPLOYEE' as const,
  },
  {
    id: 'user-xyz-rep',
    name: 'Vendor XYZ',
    email: 'm.weber@vendorxyz-industrial.ch',
    roleType: 'VENDOR' as const,
  },
];

export function AuthModal() {
  const {
    isAuthenticated,
    isAuthModalOpen,
    setIsAuthModalOpen,
    setCurrentUser,
    showNotification,
  } = useApp();

  const [authMode, setAuthMode] = useState<'LOGIN' | 'RESET'>('LOGIN');
  const [roleType, setRoleType] = useState<'EMPLOYEE' | 'VENDOR'>('EMPLOYEE');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const selectDemoAccount = (accountId: string) => {
    const account = DEMO_ACCOUNTS.find((item) => item.id === accountId);
    if (!account) return;
    setEmail(account.email);
    setPassword('');
    setRoleType(account.roleType);
    setErrorMessage(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, roleType, rememberMe }),
      });
      const json = await res.json();

      if (res.ok && json.success && json.data?.user) {
        setCurrentUser(json.data.user);
        showNotification(`Welcome back, ${json.data.user.name}.`, 'success');
        setIsAuthModalOpen(false);
      } else {
        setErrorMessage(json.error || 'Invalid email or password.');
      }
    } catch {
      setErrorMessage('Unable to reach the authentication service. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setResetSuccessMessage(null);

    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: tokenInput, newPassword }),
      });
      const json = await res.json();

      if (res.ok && json.success && json.data?.success) {
        if (json.data.resetToken) {
          setTokenInput(json.data.resetToken);
          setResetSuccessMessage('Demo reset token issued. Enter it below with your new password.');
        } else {
          setResetSuccessMessage('Password updated. Sign in with your new password.');
          setAuthMode('LOGIN');
          setPassword('');
          setTokenInput('');
          setNewPassword('');
        }
      } else {
        setErrorMessage(json.error || 'Unable to process the password reset.');
      }
    } catch {
      setErrorMessage('Unable to reach the password reset service. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#111318]/75 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="my-auto grid w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl lg:min-h-[620px] lg:grid-cols-[0.88fr_1.12fr]"
      >
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#17191D] p-10 text-white lg:flex">
          <div className="absolute -right-32 top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-20 top-40 h-56 w-56 rounded-full border border-[#FF000F]/40" />
          <div className="absolute -bottom-36 -left-20 h-80 w-80 rounded-full bg-[#FF000F]/10 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF000F] text-lg font-black tracking-tight shadow-lg">
              ABB
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">KYC COMMAND CENTER</p>
              <p className="mt-0.5 text-xs text-white/55">Industrial journey management</p>
            </div>
          </div>

          <div className="relative z-10 max-w-md py-12">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
              <Sparkles className="h-3.5 w-3.5 text-[#FF4853]" />
              One connected workspace
            </div>
            <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight">
              Keep every order
              <span className="text-[#FF4853]"> moving forward.</span>
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/60">
              Track purchase orders, coordinate supplier actions, and stay ahead of every delivery milestone.
            </p>

            <div className="mt-9 space-y-4">
              {[
                ['01', 'Purchase order visibility', 'One view across suppliers and material lines'],
                ['02', 'Clear next steps', 'Find the actions and approvals that need attention'],
                ['03', 'Auditable progress', 'Follow each milestone from order to delivery'],
              ].map(([number, title, detail]) => (
                <div key={number} className="flex gap-3">
                  <span className="mt-0.5 font-mono text-[11px] text-[#FF4853]">{number}</span>
                  <div>
                    <p className="text-sm font-semibold text-white/90">{title}</p>
                    <p className="mt-0.5 text-xs text-white/45">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-[11px] text-white/40">
            DEMONSTRATION ENVIRONMENT <span className="px-1.5">·</span> SYNTHETIC DATA
          </p>
        </aside>

        <section className="relative flex items-center justify-center px-5 py-7 sm:px-10 sm:py-10 lg:px-14">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(false)}
              aria-label="Close sign in"
              className="absolute right-4 top-4 rounded-lg p-2 text-[#626B76] transition hover:bg-[#F5F6F8] hover:text-[#17191D] sm:right-6 sm:top-6"
            >
              <X className="h-5 w-5" />
            </button>
          )}

          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF000F] text-sm font-black text-white">
                  ABB
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wide text-[#17191D]">KYC COMMAND CENTER</p>
                  <p className="text-[11px] text-[#626B76]">Industrial journey management</p>
                </div>
              </div>
            </div>

            {authMode === 'RESET' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('LOGIN');
                    setErrorMessage(null);
                  }}
                  className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-[#626B76] hover:text-[#17191D]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to sign in
                </button>
                <div className="mb-6">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F1] text-[#D6000D]">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#626B76]">Account recovery</p>
                  <h2 id="auth-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#17191D]">
                    Reset your password
                  </h2>
                  <p className="mt-2 text-sm leading-5 text-[#626B76]">
                    Enter your demo account email to request a reset token.
                  </p>
                </div>

                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="mb-1.5 block text-xs font-semibold text-[#30343B]">
                      Account email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      autoComplete="email"
                      className="w-full rounded-lg border border-[#D9DEE5] bg-white px-3.5 py-3 text-sm text-[#17191D] outline-none transition placeholder:text-[#A0A7B1] focus:border-[#FF000F] focus:ring-4 focus:ring-[#FF000F]/10"
                    />
                  </div>

                  {tokenInput && (
                    <>
                      <div>
                        <label htmlFor="reset-token" className="mb-1.5 block text-xs font-semibold text-[#30343B]">
                          Demo reset token
                        </label>
                        <input
                          id="reset-token"
                          type="text"
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value)}
                          required
                          className="w-full rounded-lg border border-[#D9DEE5] bg-white px-3.5 py-3 font-mono text-sm text-[#17191D] outline-none focus:border-[#FF000F] focus:ring-4 focus:ring-[#FF000F]/10"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-[#30343B]">
                          New password
                        </label>
                        <input
                          id="new-password"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          minLength={8}
                          placeholder="At least 8 characters"
                          required
                          autoComplete="new-password"
                          className="w-full rounded-lg border border-[#D9DEE5] bg-white px-3.5 py-3 text-sm text-[#17191D] outline-none focus:border-[#FF000F] focus:ring-4 focus:ring-[#FF000F]/10"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF000F] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#D6000D] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? 'Processing...' : tokenInput ? 'Update password' : 'Request reset token'}
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="mb-7">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#626B76]">
                    Secure workspace access
                  </p>
                  <h2 id="auth-title" className="mt-2 text-3xl font-semibold tracking-tight text-[#17191D]">
                    Welcome back
                  </h2>
                  <p className="mt-2 text-sm text-[#626B76]">Sign in to continue to your workspace.</p>
                </div>

                <div className="mb-5 grid grid-cols-2 gap-3">
                  {DEMO_ACCOUNTS.map((account) => {
                    const selected = roleType === account.roleType;
                    const Icon = account.roleType === 'EMPLOYEE' ? ShieldCheck : Building2;
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => selectDemoAccount(account.id)}
                        aria-pressed={selected}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#FF000F]/50 bg-[#FFF8F8] ring-2 ring-[#FF000F]/10'
                            : 'border-[#E2E5E9] bg-white hover:border-[#B8C0CA] hover:bg-[#FAFBFC]'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            account.roleType === 'EMPLOYEE' ? 'bg-[#FFF1F1] text-[#D6000D]' : 'bg-[#EBF5FB] text-[#0058A8]'
                          }`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          {selected && <CheckCircle2 className="h-4 w-4 text-[#FF000F]" />}
                        </div>
                        <span className="block text-xs font-bold text-[#17191D]">{account.name}</span>
                        <span className="mt-0.5 block truncate text-[10px] leading-4 text-[#626B76]">{account.email}</span>
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#30343B]">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C96A3]" />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        required
                        autoComplete="username"
                        className="w-full rounded-lg border border-[#D9DEE5] bg-white py-3 pl-10 pr-3.5 text-sm text-[#17191D] outline-none transition placeholder:text-[#A0A7B1] focus:border-[#FF000F] focus:ring-4 focus:ring-[#FF000F]/10"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="login-password" className="text-xs font-semibold text-[#30343B]">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('RESET');
                          setErrorMessage(null);
                          setResetSuccessMessage(null);
                          setTokenInput('');
                        }}
                        className="text-xs font-semibold text-[#0058A8] hover:text-[#004280]"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C96A3]" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        autoComplete="current-password"
                        className="w-full rounded-lg border border-[#D9DEE5] bg-white py-3 pl-10 pr-11 text-sm text-[#17191D] outline-none transition placeholder:text-[#A0A7B1] focus:border-[#FF000F] focus:ring-4 focus:ring-[#FF000F]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#8C96A3] hover:text-[#30343B]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#626B76]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#FF000F]"
                    />
                    Keep me signed in
                  </label>

                  {errorMessage && (
                    <div role="alert" className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FDF2F2] p-3 text-xs font-medium text-[#B42318]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {resetSuccessMessage && (
                    <div role="status" className="flex items-start gap-2 rounded-lg border border-[#BCE3C8] bg-[#EBF7EE] p-3 text-xs font-medium text-[#16834A]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{resetSuccessMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF000F] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#D6000D] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? 'Signing in...' : 'Sign in securely'}
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <div className="mt-6 border-t border-[#EDF0F3] pt-4">
                  <div className="flex items-start gap-2 text-[11px] leading-5 text-[#7A8491]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
                    <span>Demo access is limited to these two test accounts. Enter the matching password from the README. Data is synthetic.</span>
                  </div>
                </div>
              </>
            )}

            {errorMessage && authMode === 'RESET' && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FDF2F2] p-3 text-xs font-medium text-[#B42318]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            {resetSuccessMessage && authMode === 'RESET' && (
              <div role="status" className="mt-4 flex items-start gap-2 rounded-lg border border-[#BCE3C8] bg-[#EBF7EE] p-3 text-xs font-medium text-[#16834A]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetSuccessMessage}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
