"use client";

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/custom/Navbar';
import Modal from '@/components/custom/Modal'; // Using the custom modal
import { useAuth } from '@/context/AuthContext';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { db as firebaseDb } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [isHelpdeskModalOpen, setIsHelpdeskModalOpen] = useState(false);
  const { loadingAuth, currentUser } = useAuth(); // Use loadingAuth from context
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);

  useEffect(() => {
    // Check if Firebase is initialized by trying to read a non-critical doc or just by checking if db exists.
    // This is a simple check; more robust checks might be needed for production.
    const checkFirebase = async () => {
      if (firebaseDb) {
        try {
          // Attempt a simple read like a config doc if you have one, or just assume ready if db object exists.
          // For this example, we'll try to read a hypothetical config document.
          // Replace with an actual path or remove if not needed.
          // const configDocRef = doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/config/appSettings`);
          // await getDoc(configDocRef);
          setIsFirebaseReady(true);
        } catch (error) {
          console.warn("Firebase might not be fully ready or config doc not found:", error);
          // If the read fails, but db exists, we can still consider it partially ready for client operations.
          setIsFirebaseReady(true); 
        }
      } else {
        setIsFirebaseReady(false);
      }
    };
    checkFirebase();
  }, []);


  if (loadingAuth || !isFirebaseReady) {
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
