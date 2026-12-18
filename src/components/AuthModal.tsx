import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const {
    firebaseUser,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    refreshUserVerification,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [role, setRole] = useState<'donor' | 'receiver'>('donor');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  async function handleGoogle() {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle(role);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && !displayName.trim()) {
      setError('Please enter your full name or organization name.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        onClose();
      } else {
        const res = await registerWithEmail({
          email,
          password,
          displayName,
          role,
        });
        if (res.needsVerification) {
          setInfo(
            'Verification email sent. Please open the link in your inbox, then click "I Verified My Email".'
          );
        } else {
          onClose();
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method > Email/Password). Use "Continue with Google" below for instant access.'
        );
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid email or password. Please check your credentials.');
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckVerification() {
    setBusy(true);
    setError('');
    try {
      const verified = await refreshUserVerification();
      if (verified) {
        onClose();
      } else {
        setInfo('Email is not verified yet. Please check your inbox or spam folder.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to refresh verification status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2520]/50 backdrop-blur-xs"
    >
      <div className="bg-[#FDFBF7] border border-[#E5DEC9] rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-xl animate-fade-up relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#4A554E] hover:bg-[#F3EFE6] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#1C2520]">
          {needsVerification
            ? 'Verify Your Email'
            : mode === 'signin'
            ? 'Welcome Back to FoodShare'
            : 'Join FoodShare'}
        </h2>
        <p className="text-sm text-[#4A554E] mt-1">
          {needsVerification
            ? 'One quick step before posting donations or requesting meals.'
            : 'Connect as a food donor or community receiver.'}
        </p>

        {needsVerification ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 rounded-xl bg-[#EDF3EE] border border-[#C8DEC9] text-sm text-[#1E5B3A] flex gap-3">
              <Mail className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                We sent a verification link to <strong>{firebaseUser?.email}</strong>. Click the
                link to activate your account.
              </div>
            </div>
            {error && (
              <p className="text-sm text-[#C2410C] bg-[#FFF4ED] border border-[#FCD9BD] rounded-lg p-3">
                {error}
              </p>
            )}
            {info && (
              <p className="text-sm text-[#1E5B3A] bg-[#EDF3EE] border border-[#C8DEC9] rounded-lg p-3">
                {info}
              </p>
            )}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckVerification}
                className="w-full py-2.5 px-4 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-4 h-4" />
                I Verified My Email
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => resendVerificationEmail()}
                className="w-full py-2.5 px-4 rounded-lg border border-[#D5CCB4] text-sm font-medium text-[#1C2520] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
              >
                Resend Verification Email
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Role selection */}
            <div>
              <span className="block text-xs font-medium text-[#4A554E] mb-2">
                Select your primary role
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3EFE6] rounded-lg">
                <button
                  type="button"
                  onClick={() => setRole('donor')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    role === 'donor'
                      ? 'bg-white text-[#1E5B3A] shadow-xs'
                      : 'text-[#4A554E] hover:text-[#1C2520]'
                  }`}
                >
                  Food Donor
                </button>
                <button
                  type="button"
                  onClick={() => setRole('receiver')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    role === 'receiver'
                      ? 'bg-white text-[#1E5B3A] shadow-xs'
                      : 'text-[#4A554E] hover:text-[#1C2520]'
                  }`}
                >
                  Food Receiver
                </button>
              </div>
            </div>

            {/* Primary Google Auth */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[#E5DEC9]" />
              <span className="px-3 text-xs text-[#6B756E]">or use email</span>
              <div className="flex-grow border-t border-[#E5DEC9]" />
            </div>

            {/* Mode Switch */}
            <div className="flex border-b border-[#E5DEC9] text-sm font-medium">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'border-[#E06D2B] text-[#1C2520]'
                    : 'border-transparent text-[#6B756E] hover:text-[#1C2520]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'border-[#E06D2B] text-[#1C2520]'
                    : 'border-transparent text-[#6B756E] hover:text-[#1C2520]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#4A554E] mb-1">
                    Full Name or Kitchen Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Maya Patel / Green Hearth Kitchen"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-[#FFF4ED] border border-[#FCD9BD] text-xs text-[#C2410C] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {info && (
                <div className="p-3 rounded-lg bg-[#EDF3EE] border border-[#C8DEC9] text-xs text-[#1E5B3A] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{info}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signin'
                  ? 'Sign In with Email'
                  : 'Register Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
