import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import type { UserRecord } from '../types';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: UserRecord) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'Elena Rostova',
    email: 'admin@tracevault.dev',
    password: 'Admin@123',
    note: 'Full project, team, and issue administration',
  },
  {
    label: 'Developer',
    name: 'Maya Lin',
    email: 'maya.lin@tracevault.dev',
    password: 'Dev@1234',
    note: 'Triage, assign, and update issue statuses',
  },
  {
    label: 'Reporter',
    name: 'Jordan Kim',
    email: 'jordan.kim@tracevault.dev',
    password: 'Rep@1234',
    note: 'Log defects, comment, and track resolution',
  },
];

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('QA Analyst');
  const [email, setEmail] = useState('admin@tracevault.dev');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(fullName, email, password, title);
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickSignIn(demoEmail: string, demoPassword: string) {
    setError('');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setMode('login');
    setSubmitting(true);
    try {
      const result = await api.login(demoEmail, demoPassword);
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:grid lg:grid-cols-12">
      <div className="lg:col-span-6 bg-slate-900 text-slate-100 px-8 py-12 lg:px-16 lg:py-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-white">
            <ShieldCheck className="w-5 h-5 text-blue-400" strokeWidth={2} />
            <span>TraceVault</span>
          </div>

          <div className="mt-14 lg:mt-24 max-w-lg">
            <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
              Track every defect from triage to verified fix
            </h1>
            <p className="mt-5 text-base text-slate-300 leading-relaxed">
              Manage software bugs, assign developers, administer projects, and review audit histories inside one focused workspace.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <div>
            <p className="font-medium text-white">Role-Based Access</p>
            <p className="mt-1 text-slate-400">Admin, Developer, and Reporter permission boundaries.</p>
          </div>
          <div>
            <p className="font-medium text-white">ID &amp; Status Search</p>
            <p className="mt-1 text-slate-400">Filter instantly by bug key, numeric ID, priority, or project.</p>
          </div>
          <div>
            <p className="font-medium text-white">Audit History</p>
            <p className="mt-1 text-slate-400">Record every status change, priority update, and developer handoff.</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center px-6 py-12 lg:px-16">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              {mode === 'login' ? 'Sign in to workspace' : 'Create reporter account'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {mode === 'login' ? 'Register' : 'Back to sign in'}
            </button>
          </div>

          {error && (
            <div role="alert" className="mt-5 px-4 py-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-md">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="auth-title" className="block text-sm font-medium text-slate-700">
                    Role Title
                  </label>
                  <input
                    id="auth-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="QA Engineer"
                    className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
                Work Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@tracevault.dev"
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-8 pt-6 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500">Quick sign-in with seeded accounts</p>
              <div className="mt-3 divide-y divide-slate-200 border border-slate-200 bg-white rounded-md">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickSignIn(acct.email, acct.password)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {acct.name} <span className="text-slate-400 font-normal">·</span>{' '}
                        <span className="text-blue-700 font-normal">{acct.label}</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{acct.note}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
