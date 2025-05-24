
"use client";

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/custom/Navbar';
import Modal from '@/components/custom/Modal'; // Using the custom modal
import { useAuth } from '@/context/AuthContext';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { db as firebaseDb, auth as firebaseAuth, app as firebaseApp } from '@/lib/firebase'; // Added firebaseAuth and firebaseApp
import { Loader2, AlertTriangle } from 'lucide-react';

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [isHelpdeskModalOpen, setIsHelpdeskModalOpen] = useState(false);
  const { loadingAuth } = useAuth(); // Removed currentUser as it's not directly used here
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);
  const [firebaseChecked, setFirebaseChecked] = useState(false);
  const [specificFirebaseError, setSpecificFirebaseError] = useState<string | null>(null);

  useEffect(() => {
    const checkFirebase = () => { // Removed async as it's not needed for these checks
      if (firebaseDb) {
        setIsFirebaseReady(true);
        setSpecificFirebaseError(null);
      } else {
        setIsFirebaseReady(false);
        // Check for more specific error cause
        if (firebaseApp && !firebaseAuth) {
          setSpecificFirebaseError("Koneksi ke Layanan Autentikasi Firebase gagal. Ini sering disebabkan oleh API Key yang tidak valid atau salah konfigurasi. Harap periksa variabel `NEXT_PUBLIC_FIREBASE_API_KEY` Anda di file .env.");
        } else if (!firebaseApp) {
          setSpecificFirebaseError("Inisialisasi Aplikasi Firebase dasar gagal. Pastikan semua variabel lingkungan Firebase (`NEXT_PUBLIC_FIREBASE_*`) di file .env telah diatur dengan benar.");
        } else {
          // This case means app and auth might be okay, but db is not (e.g. Firestore rules, or db itself failed to init)
          setSpecificFirebaseError("Konfigurasi Firebase tidak lengkap atau salah. Layanan Database (Firestore) mungkin tidak dapat diinisialisasi. Periksa konsol untuk detail.");
        }
      }
      setFirebaseChecked(true);
    };
    checkFirebase();
  }, []); // Dependencies are stable module imports


  if (loadingAuth || !firebaseChecked) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="p-6 bg-card rounded-lg shadow-md text-center">
          <h2 className="text-2xl font-bold mb-4 text-card-foreground">Memuat Aplikasi Kinship Bali...</h2>
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground mt-2">Mohon tunggu sebentar.</p>
        </div>
      </div>
    );
  }

  if (!isFirebaseReady) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="p-6 bg-card rounded-lg shadow-xl text-center max-w-md">
          <AlertTriangle className="mx-auto h-16 w-16 text-destructive mb-4" />
          <h2 className="text-2xl font-bold mb-3 text-destructive-foreground">Kesalahan Konfigurasi Firebase</h2>
          <p className="text-muted-foreground mb-2">
            {specificFirebaseError || "Aplikasi tidak dapat terhubung ke Firebase. Hal ini biasanya disebabkan oleh konfigurasi Firebase yang hilang atau tidak lengkap."}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            Silakan periksa file <code className="bg-muted px-1 py-0.5 rounded text-xs">.env</code> Anda dan pastikan semua variabel lingkungan <code className="bg-muted px-1 py-0.5 rounded text-xs">NEXT_PUBLIC_FIREBASE_...</code> telah diisi dengan benar sesuai kredensial proyek Firebase Anda.
          </p>
          <p className="text-xs text-muted-foreground">
            Jika Anda adalah pengguna, mohon hubungi administrator aplikasi. Jika Anda adalah developer, pastikan Firebase SDK telah dikonfigurasi dengan benar. Lihat konsol browser untuk detail lebih lanjut, terutama pesan error <code className="bg-muted px-1 py-0.5 rounded text-xs">auth/invalid-api-key</code>.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar openHelpdeskModal={() => setIsHelpdeskModalOpen(true)} />
      <main className="flex-grow container mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
      <Modal 
        isOpen={isHelpdeskModalOpen} 
        onClose={() => setIsHelpdeskModalOpen(false)} 
        title="Pusat Bantuan Kinship Bali"
        size="lg"
      >
        <div className="text-foreground space-y-4">
          <p>Jika Anda memerlukan bantuan atau memiliki pertanyaan, jangan ragu untuk menghubungi kami melalui:</p>
          <p><strong>Email:</strong> <a href="mailto:help@kinshipbali.com" className="text-primary hover:underline">help@kinshipbali.com</a></p>
          <p><strong>Telepon/WhatsApp:</strong> <a href="tel:+6281234567890" className="text-primary hover:underline">+62 812 3456 7890</a> (Contoh)</p>
          <h4 className="font-semibold mt-6 mb-2 text-lg">Pertanyaan Umum (FAQ):</h4>
          <details className="mb-2 pb-2 border-b border-border">
            <summary className="font-medium cursor-pointer hover:text-primary">Bagaimana cara membatalkan pesanan?</summary>
            <p className="text-sm text-muted-foreground mt-1 pl-4">Untuk pembatalan, silakan hubungi layanan pelanggan kami setidaknya 24 jam sebelum jadwal layanan Anda. Kebijakan pembatalan spesifik mungkin berlaku tergantung jenis layanan.</p>
          </details>
          <details className="mb-2 pb-2 border-b border-border">
            <summary className="font-medium cursor-pointer hover:text-primary">Apakah harga sudah termasuk semua?</summary>
            <p className="text-sm text-muted-foreground mt-1 pl-4">Detail mengenai apa saja yang termasuk dalam harga akan tercantum pada setiap halaman detail layanan. Umumnya, pajak sudah termasuk kecuali dinyatakan lain.</p>
          </details>
          <details>
            <summary className="font-medium cursor-pointer hover:text-primary">Bagaimana jika saya terlambat dijemput?</summary>
            <p className="text-sm text-muted-foreground mt-1 pl-4">Kami menyarankan untuk siap 15 menit sebelum waktu penjemputan. Jika ada keterlambatan dari pihak kami, tim kami akan segera menghubungi Anda.</p>
          </details>
        </div>
      </Modal>
      <footer className="bg-primary text-primary-foreground text-center p-6 mt-auto">
        <p>&copy; {new Date().getFullYear()} Kinship Bali Pro. Semua Hak Dilindungi.</p>
        <p className="text-sm opacity-75 mt-1">Jelajahi Bali Bersama Kami!</p>
      </footer>
    </div>
  );
};

export default AppLayout;
