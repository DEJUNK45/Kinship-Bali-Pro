"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ShieldAlert, Home, Loader2 } from 'lucide-react'; // Added Loader2

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, loadingAuth } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loadingAuth) {
      if (!currentUser || currentUser.role !== 'admin') {
        router.replace('/'); // Redirect to home if not admin or not logged in
      }
    }
  }, [currentUser, loadingAuth, router]);

  if (loadingAuth) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
         <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background text-center p-4">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold text-foreground mb-2">Akses Ditolak</h1>
        <p className="text-muted-foreground mb-6">Anda tidak memiliki izin untuk mengakses halaman ini.</p>
        <Button asChild>
          <Link href="/">
            <Home className="mr-2 h-4 w-4" /> Kembali ke Beranda
          </Link>
        </Button>
      </div>
    );
  }

  // If user is admin, render the admin layout and children
  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Admin Navbar or Sidebar can be added here if needed */}
      {/* Example:
      <header className="bg-primary text-primary-foreground p-4 shadow-md">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/admin" className="text-xl font-bold">Admin Panel</Link>
          <Button variant="ghost" onClick={() => router.push('/')}>Exit Admin</Button>
        </div>
      </header>
      */}
      <main className="flex-grow p-6 bg-muted/40">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
