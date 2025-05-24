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
import { Loader2, AlertTriangle, CarFront } from 'lucide-react';

interface CarRentalBooking {
  id: string;
  carName: string;
  partnerName: string;
  totalPrice: number;
  rentalDays: number;
  startDate: Timestamp;
  bookingDate: Timestamp;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';
}

const MyCarRentalBookingsPage = () => {
  const [bookings, setBookings] = useState<CarRentalBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { currentUser, userId } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser || currentUser.isAnonymous || !userId) {
      if (!loading) {
        toast({ title: "Akses Ditolak", description: "Silakan login untuk melihat pesanan sewa mobil Anda.", variant: "default" });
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
    
    const bookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/carRentalBookings`;
    const q = query(collection(firebaseDb, bookingsCollectionPath));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const bookingsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CarRentalBooking));
      bookingsData.sort((a, b) => b.bookingDate.toDate().getTime() - a.bookingDate.toDate().getTime());
      setBookings(bookingsData);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching car rental bookings:", err);
      setError("Gagal memuat data pesanan sewa mobil.");
      setLoading(false);
      toast({ title: "Error", description: `Gagal memuat pesanan sewa mobil: ${err.message}`, variant: "destructive" });
    });

    return () => unsubscribe();
  }, [currentUser, userId, router, toast, loading]);

  const getStatusColorClass = (status: CarRentalBooking['status']): string => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-300';
      case 'active': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'completed': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };
  const getStatusText = (status: CarRentalBooking['status']): string => {
    const map = { pending: 'Menunggu Konfirmasi', confirmed: 'Dikonfirmasi', active: 'Aktif Disewa', completed: 'Selesai', cancelled: 'Dibatalkan' };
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
      <h2 className="text-3xl font-bold text-foreground mb-8">Riwayat Sewa Mobil Anda</h2>
      {bookings.length === 0 ? (
        <div className="text-center py-10 bg-card shadow-md rounded-lg">
          <CarFront className="w-24 h-24 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-xl">Anda belum pernah menyewa mobil.</p>
          <Button onClick={() => router.push('/car-rentals')} className="mt-6 bg-primary hover:bg-primary/90 text-primary-foreground">Sewa Mobil Sekarang</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map(booking => (
            <Card key={booking.id} className="shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                  <CardTitle className="text-xl text-primary mb-2 sm:mb-0">
                    {booking.carName} <span className="text-sm text-muted-foreground font-normal">dari {booking.partnerName}</span>
                  </CardTitle>
                  <Badge className={getStatusColorClass(booking.status)}>{getStatusText(booking.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-1">
                <p><strong>ID Pemesanan:</strong> {booking.id}</p>
                <p><strong>Tanggal Pesan:</strong> {new Date(booking.bookingDate.seconds * 1000).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
                <p><strong>Mulai Sewa:</strong> {new Date(booking.startDate.seconds * 1000).toLocaleDateString('id-ID', { dateStyle: 'long' })} ({booking.rentalDays} hari)</p>
                <p><strong>Total Harga:</strong> Rp {booking.totalPrice.toLocaleString('id-ID')}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyCarRentalBookingsPage;
