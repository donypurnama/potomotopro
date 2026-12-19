import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage() {
  if (await getSessionUser()) redirect('/admin');
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-sm">
        <p className="mb-1 text-xl font-black tracking-tight">
          POTOMOTO<span className="text-brand">PRO</span>
        </p>
        <h1 className="text-muted mb-6 text-sm">Masuk ke panel admin</h1>
        <LoginForm />
      </div>
    </main>
  );
}
