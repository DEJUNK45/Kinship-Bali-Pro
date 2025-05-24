"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { collection, query, onSnapshot, Timestamp } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { Loader2, AlertTriangle, Ticket } from 'lucide-react';

interface ExperienceBooking {
  id: string;
  experienceName: string;
  totalPrice: number;
  quantity: number;
  visitDate: Timestamp;
  bookingDate: Timestamp;
  status: 'pending_payment' | 'confirmed' | 'used' | 'cancelled';
}

const MyExperienceBookingsPage = () => {
  const [bookings, setBookings] = useState<ExperienceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { currentUser, userId } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser || currentUser.isAnonymous || !userId) {
      if (!loading) {
        toast({ title: "Akses Ditolak", description: "Silakan login untuk melihat pesanan tiket Anda.", variant: "default" });
        router.push('/auth');
      }
      setLoading(false);
      return;
    }

    if (!firebaseDb) {
      setError("Koneksi database tidak tersedia.");
      setLoading(false);
      toast({ title: "Error Database", description: "Koneksi database tidak tersedia.", variant: "destructive" });
      return;
    }
    
    const bookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/experienceBookings`;
    const q = query(collection(firebaseDb, bookingsCollectionPath));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const bookingsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ExperienceBooking));
      bookingsData.sort((a, b) => b.bookingDate.toDate().getTime() - a.bookingDate.toDate().getTime());
      setBookings(bookingsData);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching experience bookings:", err);
      setError("Gagal memuat data pesanan tiket.");
      setLoading(false);
      toast({ title: "Error", description: `Gagal memuat pesanan tiket: ${err.message}`, variant: "destructive" });
    });

    return () => unsubscribe();
  }, [currentUser, userId, router, toast, loading]);

  const getStatusColorClass = (status: ExperienceBooking['status']): string => {
    switch (status) {
      case 'pending_payment': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-300';
      case 'used': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };
  const getStatusText = (status: ExperienceBooking['status']): string => {
    const map = { pending_payment: 'Menunggu Pembayaran', confirmed: 'Terkonfirmasi (Siap Digunakan)', used: 'Sudah Digunakan', cancelled: 'Dibatalkan' };
    return map[status] || status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (loading) {
    return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }
  if (error) {
    return <div className="container mx-auto p-6 text-center text-destructive"><AlertTriangle className="h-12 w-12 mx-auto mb-4" /><p className="text-xl">{error}</p></div>;
  }
   if (!currentUser || currentUser.isAnonymous) {
    return <div className="container mx-auto p-6 text-center text-muted-foreground"><p>Silakan login untuk melihat riwayat pemesanan.</p><Button onClick={() => router.push('/auth')} className="mt-4">Login</Button></div>;
  }

  return (
    <div className="container mx-auto p-6">
      <h2 className="text-3xl font-bold text-foreground mb-8">Riwayat Pemesanan Tiket Pengalaman Anda</h2>
      {bookings.length === 0 ? (
        <div className="text-center py-10 bg-card shadow-md rounded-lg">
          <Ticket className="w-24 h-24 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-xl">Anda belum memiliki pesanan tiket pengalaman.</p>
          <Button onClick={() => router.push('/experiences')} className="mt-6 bg-primary hover:bg-primary/90 text-primary-foreground">Cari Tiket Sekarang</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map(booking => (
            <Card key={booking.id} className="shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                  <CardTitle className="text-xl text-primary mb-2 sm:mb-0">{booking.experienceName}</CardTitle>
                  <Badge className={getStatusColorClass(booking.status)}>{getStatusText(booking.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-1">
                <p><strong>ID Pemesanan:</strong> {booking.id}</p>
                <p><strong>Tanggal Pesan:</strong> {new Date(booking.bookingDate.seconds * 1000).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
                <p><strong>Tanggal Kunjungan:</strong> {new Date(booking.visitDate.seconds * 1000).toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                <p><strong>Jumlah Tiket:</strong> {booking.quantity}</p>
                <p><strong>Total Harga:</strong> Rp {booking.totalPrice.toLocaleString('id-ID')}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyExperienceBookingsPage;
