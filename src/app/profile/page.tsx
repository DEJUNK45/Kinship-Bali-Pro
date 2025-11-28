
"use client";

import React, { useState, useEffect, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase'; // Use initialized firebase
import { doc, updateDoc } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { Loader2 } from 'lucide-react';

const ProfilePage = () => {
  const { currentUser, userId, logout, loadingAuth } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [loadingUpdate, setLoadingUpdate] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string>('');

  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.displayName || '');
      setProfilePhotoPreview(currentUser.photoURL || `https://placehold.co/150x150/E2E8F0/4A5568?text=${(currentUser.displayName || currentUser.email || 'U').charAt(0).toUpperCase()}`);
    } else if (!loadingAuth) {
      // If not loading and no current user, redirect to auth
      router.push('/auth');
    }
  }, [currentUser, loadingAuth, router]);

  const getUserEmail = () => {
    if (currentUser && currentUser.email) {
      return currentUser.email;
    }
    return currentUser?.isAnonymous ? "Tidak ada email (Pengguna Tamu)" : "Memuat email...";
  }

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProfilePhoto(file);
      setProfilePhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast({ title: "Validasi Gagal", description: "Nama tampilan tidak boleh kosong.", variant: "destructive" });
      return;
    }
    if (!userId || !firebaseDb || !currentUser || currentUser.isAnonymous) {
      toast({ title: "Error", description: "User ID atau koneksi database tidak tersedia, atau Anda adalah pengguna tamu.", variant: "destructive" });
      return;
    }

    setLoadingUpdate(true);
    try {
      const userDocRef = doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/users/${userId}`);
      // Note: Photo upload to Firebase Storage is not implemented here as per original script's comment.
      // If it were, you'd upload `profilePhoto` to Storage and get a downloadURL to save.
      // For now, we only update displayName. photoURL remains as is from Auth or previous state.
      await updateDoc(userDocRef, {
        displayName: displayName,
        // photoURL: newPhotoURL || currentUser?.photoURL // This would be the new URL from storage
      });
      toast({ title: "Sukses", description: "Profil berhasil diperbarui.", variant: "default" });
      // Optimistically update currentUser context or trigger a refresh if needed,
      // though onAuthStateChanged might pick up some changes or a full refresh might be simpler.
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({ title: "Gagal", description: `Gagal memperbarui profil: ${error.message}`, variant: "destructive" });
    }
    setLoadingUpdate(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast({ title: "Sukses", description: "Anda berhasil keluar.", variant: "default" });
      router.push('/');
    } catch (error: any) {
      toast({ title: "Gagal Keluar", description: `Gagal keluar: ${error.message}`, variant: "destructive" });
    }
  };
  
  if (loadingAuth) {
     return (
      <div className="flex items-center justify-center h-[calc(100vh-var(--header-height,4rem))]">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentUser) {
     // This case should ideally be handled by the useEffect redirect, but as a fallback:
    return (
      <div className="container mx-auto p-6 text-center">
        <p className="text-muted-foreground">Anda harus login untuk melihat halaman ini.</p>
        <Button onClick={() => router.push('/auth')} className="mt-4">Login</Button>
      </div>
    );
  }
  
  // Prevent profile editing for anonymous users
  const isAnonymousUser = currentUser.isAnonymous;


  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <h2 className="text-3xl font-bold text-foreground mb-8">Profil Saya</h2>
      <div className="bg-card p-8 rounded-lg shadow-xl">
        <div className="flex flex-col items-center mb-6">
          <Avatar className="w-32 h-32 mb-4 border-4 border-primary/20 shadow-md">
            <AvatarImage src={profilePhotoPreview} alt={displayName || "User Avatar"} />
            <AvatarFallback>{(displayName || currentUser.email || 'U').charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          {!isAnonymousUser && (
            <>
              <input
                type="file"
                id="profilePhotoInput"
                className="hidden"
                accept="image/*"
                onChange={handlePhotoChange}
              />
              <Label
                htmlFor="profilePhotoInput"
                className="cursor-pointer bg-accent text-accent-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-accent/90 transition-colors"
              >
                Ganti Foto (Pratinjau Lokal)
              </Label>
              <p className="text-xs text-muted-foreground mt-1">(Fitur unggah foto permanen belum aktif)</p>
            </>
          )}
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input type="email" id="email" value={getUserEmail()} disabled className="mt-1 cursor-not-allowed bg-muted/50" />
          </div>
          <div>
            <Label htmlFor="displayName">Nama Tampilan</Label>
            <Input
              type="text"
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              disabled={isAnonymousUser}
              className={`mt-1 ${isAnonymousUser ? 'cursor-not-allowed bg-muted/50' : ''}`}
            />
          </div>
          <div>
            <Label>User ID</Label>
            <Input type="text" value={userId || 'N/A'} disabled className="mt-1 cursor-not-allowed bg-muted/50" />
          </div>
          {!isAnonymousUser && (
            <div className="flex justify-end">
              <Button type="submit" disabled={loadingUpdate || isAnonymousUser} className="min-w-[120px]">
                {loadingUpdate && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loadingUpdate ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          )}
        </form>
        {!isAnonymousUser && (
          <div className="mt-8 border-t border-border pt-6">
            <Button onClick={handleLogout} variant="destructive" className="w-full">
              Keluar dari Akun
            </Button>
          </div>
        )}
         {isAnonymousUser && (
           <div className="mt-8 border-t border-border pt-6 text-center">
            <p className="text-muted-foreground mb-2">Anda masuk sebagai tamu.</p>
            <Button onClick={() => { logout().then(() => router.push('/auth')); }} variant="default">
              Masuk atau Daftar untuk fitur lengkap
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
