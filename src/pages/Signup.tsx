import { AlertCircle, Eye, EyeOff, Leaf, Loader2, UserPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
      setError('Username must be 3–30 characters using only letters, numbers, or underscores.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await signup(fullName.trim(), username.trim(), email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F5EB] text-[#0B4F24]">
            <Leaf className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2417]">
            Create your FoodLens AI account
          </h1>
          <p className="text-sm text-emerald-950/65">
            Scan It. Understand It. Choose Smarter.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={submitting}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
          </div>

          <div>
            <label htmlFor="signup-username" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Username
            </label>
            <input
              id="signup-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
              placeholder="alex_rivera"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Password (minimum 8 characters)
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                placeholder="Create a strong password"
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

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-semibold text-[#0F2417] mb-1.5">
              Confirm Password
            </label>
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
              placeholder="Re-enter your password"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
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
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>

        <div className="border-t border-emerald-950/10 pt-4 text-center text-xs text-emerald-950/70">
          <span>Already have an account? </span>
          <Link to="/login" className="font-semibold text-[#0B4F24] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
