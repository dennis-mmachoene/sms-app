import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, ArrowRight, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { GOV_LINKS } from '@/lib/links';

export default function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    firstName: '', lastName: '', phone: '',
    email: '', password: '', passwordConfirm: '',
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const next = () => {
    setError(null);
    if (!form.firstName || !form.lastName) return setError('Please enter your full name.');
    setStep(2);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.passwordConfirm) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setSubmitting(true);
    try {
      await register({
        email: form.email, password: form.password,
        firstName: form.firstName, lastName: form.lastName, phone: form.phone || undefined,
      });
      toast.success('Account created. Signing you in…');
      try {
        await login(form.email, form.password);
        navigate('/parent', { replace: true });
      } catch {
        navigate('/auth/login');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 px-6 py-10">
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-10">
          <Logo size={32} />
          <ThemeToggle />
        </div>

        <p className="eyebrow mb-3">Step {step} of 2 — Parent registration</p>
        <h2 className="font-display text-3xl sm:text-4xl text-ink-900 dark:text-parchment-50 mb-2">
          {step === 1 ? 'Tell us about you.' : 'Set up your sign-in.'}
        </h2>
        <p className="text-ink-500 dark:text-ink-300 mb-8 text-pretty">
          {step === 1
            ? 'You\'re registering as a parent or guardian. You\'ll apply for your children once your account is ready.'
            : 'Choose an email and password you\'ll remember. We\'ll keep your information safe in line with the POPIA Act.'}
        </p>

        {error && (
          <div className="mb-5 px-4 py-3 rounded-lg bg-danger-50 dark:bg-danger-500/10 border border-danger-100 dark:border-danger-500/30 text-sm text-danger-700 dark:text-danger-100">
            {error}
          </div>
        )}

        {step === 1 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <Input label="First name" leftIcon={<User size={16} />} required value={form.firstName} onChange={set('firstName')} placeholder="Lebogang" />
              <Input label="Last name" required value={form.lastName} onChange={set('lastName')} placeholder="Mokoena" />
            </div>
            <Input label="Phone number" hint="Optional but recommended for school updates" leftIcon={<Phone size={16} />} type="tel" value={form.phone} onChange={set('phone')} placeholder="082 123 4567" />
            <Button onClick={next} variant="primary" size="lg" rightIcon={<ArrowRight size={16} />} className="w-full">
              Continue
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <Input label="Email" leftIcon={<Mail size={16} />} type="email" required value={form.email} onChange={set('email')} placeholder="you@example.co.za" />
            <Input label="Password" leftIcon={<Lock size={16} />} type="password" required hint="At least 8 characters" value={form.password} onChange={set('password')} />
            <Input label="Confirm password" leftIcon={<Lock size={16} />} type="password" required value={form.passwordConfirm} onChange={set('passwordConfirm')} />
            <p className="text-xs text-ink-500 dark:text-ink-300 text-pretty">
              By continuing you agree to our <Link to="/legal/terms" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline">Terms</Link>{' '}
              and <Link to="/legal/privacy" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline">Privacy Policy</Link>.
              Your data is processed under the <a href={GOV_LINKS.popia.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline">POPIA Information Regulator</a>{' '}guidelines.
            </p>
            <div className="flex gap-3">
              <Button type="button" variant="ghost" onClick={() => setStep(1)} leftIcon={<ArrowLeft size={16} />}>Back</Button>
              <Button type="submit" variant="primary" loading={submitting} className="flex-1" rightIcon={<ArrowRight size={16} />}>
                Create account
              </Button>
            </div>
          </form>
        )}

        <p className="mt-8 text-sm text-ink-500 dark:text-ink-300">
          Already registered? <Link to="/auth/login" className="text-gold-500 hover:text-gold-600 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
