import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { signInWithGooglePopup } from '../lib/firebaseAuth';
import { Language, TRANSLATIONS } from '../lib/i18n';
import {
  ApiError,
  AuthUser,
  exchangeGoogleIdToken,
  loginUser,
  registerUser,
} from '../lib/runsApi';

export interface AuthSuccessPayload {
  token: string | null;
  user: AuthUser;
}

interface AuthModalProps {
  language: Language;
  onClose: () => void;
  onSuccess: (result: AuthSuccessPayload) => void;
}

export function AuthModal({ language, onClose, onSuccess }: AuthModalProps) {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const popup = await signInWithGooglePopup();
      try {
        const result = await exchangeGoogleIdToken(popup.idToken);
        onSuccess({ token: result.token, user: result.user });
      } catch (err) {
        if (err instanceof ApiError && err.status === 503) {
          // Database not connected yet — keep the verified Google profile in memory and save locally
          onSuccess({
            token: null,
            user: {
              id: 0,
              email: popup.email,
              displayName: popup.displayName,
            },
          });
        } else {
          throw err;
        }
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/popup-blocked'
      ) {
        setError(t.googleSignInCancelled);
      } else if (err instanceof Error && !(err instanceof ApiError)) {
        setError(t.googleSignInCancelled);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t.authGenericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'register'
          ? await registerUser(email.trim(), password, displayName.trim())
          : await loginUser(email.trim(), password);
      onSuccess({ token: result.token, user: result.user });
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setError(t.authDbUnavailable);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t.authGenericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[2px] px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[400px] rounded-2xl bg-surface border border-line shadow-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-ink">
              {mode === 'login' ? t.signIn : t.createAccount}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">{t.authSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Official-style Sign in with Google button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-3 w-full h-11 px-4 rounded-xl bg-white hover:bg-surface-hover border border-line text-sm font-medium text-ink transition-colors disabled:opacity-60 cursor-pointer"
        >
          <svg
            aria-hidden="true"
            className="w-4 h-4 shrink-0"
            viewBox="0 0 48 48"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <span>{t.signInWithGoogle}</span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 text-xs text-ink-subtle">
          <span className="h-px flex-1 bg-line" />
          <span>{t.orDivider}</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-canvas border border-line">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-surface text-ink border border-line shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.signIn}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-surface text-ink border border-line shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.createAccount}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div className="space-y-1">
              <label htmlFor="auth-display-name" className="block text-xs font-medium text-ink">
                {t.displayNameLabel}
              </label>
              <input
                id="auth-display-name"
                type="text"
                autoComplete="name"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.displayNamePlaceholder}
                className="w-full h-11 px-3 rounded-lg bg-canvas border border-line text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-xs font-medium text-ink">
              {t.emailLabel}
            </label>
            <input
              id="auth-email"
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-11 px-3 rounded-lg bg-canvas border border-line text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-password" className="block text-xs font-medium text-ink">
              {t.passwordLabel}
            </label>
            <input
              id="auth-password"
              type="password"
              dir="ltr"
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? t.passwordPlaceholder : '••••••••'}
              className="w-full h-11 px-3 rounded-lg bg-canvas border border-line text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose/30 bg-rose/5 px-3 py-2 text-xs text-rose-soft"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting
              ? t.pleaseWait
              : mode === 'login'
                ? t.signIn
                : t.createAccount}
          </button>
        </form>
      </div>
    </div>
  );
}
