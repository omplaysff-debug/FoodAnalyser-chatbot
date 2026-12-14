import { AlertCircle, Eye, EyeOff, Leaf, Loader2, LogIn } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError('Please enter both your email or username and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(identifier.trim(), password);
      navigate('/');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && user) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="rounded-3xl border border-emerald-950/10 bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5EB] text-[#0B4F24]">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2417]">
            Already signed in
          </h1>
          <p className="text-sm text-emerald-950/70">
            You are signed in as <strong className="text-[#0F2417]">@{user.username}</strong> ({user.email}).
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl bg-[#0B4F24] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F5EB] text-[#0B4F24]">
            <Leaf className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2417]">
            Sign in to FoodLens AI
          </h1>
          <p className="text-sm text-emerald-950/65">
            Access your saved food label scans, comparisons, and assistant history.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Email or Username
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={submitting}
              placeholder="you@example.com or alex_rivera"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 pr-10 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-950/50 hover:text-[#0B4F24]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B4F24] px-5 py-3 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        <div className="border-t border-emerald-950/10 pt-4 text-center text-xs text-emerald-950/70">
          <span>New to FoodLens AI? </span>
          <Link to="/signup" className="font-semibold text-[#0B4F24] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
