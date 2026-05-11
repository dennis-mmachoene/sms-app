import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';

const ROLE_HOME = { parent: '/parent', teacher: '/teacher', admin: '/admin' };

/**
 * Receives /verify-email?token=… clicks from the verification email,
 * POSTs the token to the backend, and reports the outcome. Tolerates
 * Strict-Mode double-mount in development by guarding with a ref.
 */
export default function VerifyEmailPage() {
    const [params] = useSearchParams();
    const token = params.get('token');
    const { user } = useAuth();
    const [status, setStatus] = useState('verifying'); // verifying | success | error
    const [message, setMessage] = useState('');
    const fired = useRef(false);

    useEffect(() => {
        if (fired.current) return;          // guard against double-invoke in dev
        fired.current = true;

        if (!token) {
            setStatus('error');
            setMessage('No verification token in the link. Please check the email and try again.');
            return;
        }

        api.post('/auth/verify-email', { token })
            .then(() => {
                setStatus('success');
                setMessage('Your email is verified. Welcome to Lesedi.');
            })
            .catch((err) => {
                setStatus('error');
                const msg = err?.response?.data?.message;
                setMessage(
                    msg === 'Invalid verification token'
                        ? "This verification link is invalid or has already been used. If you've already verified, you can sign in."
                        : (msg || 'Could not verify your email. Please try again, or contact the school if this keeps happening.')
                );
            });
    }, [token]);

    const dashboardHref = user ? ROLE_HOME[user.role] : null;

    return (
        <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex flex-col">
            <header className="border-b border-ink-100 dark:border-ink-700 bg-parchment-50/80 dark:bg-ink-900/80 backdrop-blur-md">
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to="/"><Logo size={32} /></Link>
                    <ThemeToggle />
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center px-6 py-12">
                <div className="w-full max-w-md text-center">
                    {status === 'verifying' && (
                        <>
                            <div className="mx-auto h-14 w-14 rounded-full bg-parchment-200 dark:bg-ink-700 flex items-center justify-center mb-6">
                                <Loader2 size={26} className="animate-spin text-ink-500 dark:text-parchment-200" />
                            </div>
                            <p className="eyebrow mb-2">Verifying</p>
                            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50 mb-3">
                                Confirming your email…
                            </h1>
                            <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty">
                                One moment while we mark your account as verified.
                            </p>
                        </>
                    )}

                    {status === 'success' && (
                        <>
                            <div className="mx-auto h-14 w-14 rounded-full bg-success-50 dark:bg-success-700/20 flex items-center justify-center mb-6">
                                <CheckCircle2 size={26} className="text-success-600 dark:text-success-100" />
                            </div>
                            <p className="eyebrow text-success-600 dark:text-success-100 mb-2">Verified</p>
                            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50 mb-3">
                                Your email is confirmed.
                            </h1>
                            <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty mb-8">
                                {message}
                            </p>
                            {user ? (
                                <Link to={dashboardHref} className="btn-gold inline-flex">
                                    Continue to your dashboard
                                </Link>
                            ) : (
                                <Link to="/auth/login" className="btn-gold inline-flex">
                                    Sign in to continue
                                </Link>
                            )}
                        </>
                    )}

                    {status === 'error' && (
                        <>
                            <div className="mx-auto h-14 w-14 rounded-full bg-danger-50 dark:bg-danger-500/15 flex items-center justify-center mb-6">
                                <XCircle size={26} className="text-danger-600 dark:text-danger-100" />
                            </div>
                            <p className="eyebrow text-danger-600 dark:text-danger-100 mb-2">Couldn't verify</p>
                            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50 mb-3">
                                Something went wrong.
                            </h1>
                            <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty mb-8">
                                {message}
                            </p>
                            <div className="flex flex-wrap gap-3 justify-center">
                                <Link to="/auth/login" className="btn-primary inline-flex">Sign in</Link>
                                <Link to="/" className="btn-ghost inline-flex">Back to home</Link>
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
