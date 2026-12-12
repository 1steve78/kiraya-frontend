'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { useAuth } from '@/hooks/useAuth';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <AuthGuard allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-slate-50">
        <header className="border-b bg-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-xl font-bold text-slate-900">
              Kiraya Admin
            </Link>
            <nav className="flex gap-4 text-sm text-slate-600">
              <Link href="/admin" className="hover:text-slate-900 font-medium">
                Overview &amp; Approvals
              </Link>
              <Link href="/" className="hover:text-slate-900">
                Storefront
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-600">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800 cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-6">{children}</main>
      </div>
    </AuthGuard>
  );
}
