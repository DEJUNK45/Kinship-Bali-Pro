"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { Loader2, ArrowLeft, Car } from 'lucide-react';

interface ShuttleOption {
  id: string;
  typeName: string;
  capacity: string;
  pricePerKm: number;
  baseFare: number;
  imageUrl: string;
  description: string;
  eta: string;
}

const mockShuttleOptions: ShuttleOption[] = [
  { id: 'shuttle-std-01', typeName: 'Mobil Standar', capacity: '1-4 orang', pricePerKm: 8000, baseFare: 20000, imageUrl: 'https://placehold.co/150x100.png', description: 'Untuk solo atau grup kecil.', eta: '2 min', },
  { id: 'shuttle-lg-01', typeName: 'Mobil Besar (MPV)', capacity: '1-6 orang', pricePerKm: 12000, baseFare: 35000, imageUrl: 'https://placehold.co/150x100.png', description: 'Ideal untuk keluarga.', eta: '5 min' },
  { id: 'shuttle-van-01', typeName: 'Minivan', capacity: '5-10 orang', pricePerKm: 18000, baseFare: 50000, imageUrl: 'https://placehold.co/150x100.png', description: 'Untuk grup besar.', eta: '8 min' },
  { id: 'shuttle-prem-01', typeName: 'Mobil Premium', capacity: '1-3 orang', pricePerKm: 25000, baseFare: 70000, imageUrl: 'https://placehold.co/150x100.png', description: 'Kenyamanan ekstra.', eta: '3 min' },
];

const commonLocations = [ "Bandara Internasional Ngurah Rai (DPS)", "Kuta", "Seminyak", "Canggu", "Ubud", "Nusa Dua", "Jimbaran", "Sanur", "Denpasar", "Pelabuhan Sanur", "Pelabuhan Padang Bai"];

const mockCarsOnMap = [ { id: 'car1', top: '20%', left: '30%', type: 'Mobil Standar' }, { id: 'car2', top: '40%', left: '50%', type: 'Mobil Besar (MPV)' }, { id: 'car3', top: '60%', left: '25%', type: 'Minivan' }, { id: 'car4', top: '50%', left: '70%', type: 'Mobil Premium' }, { id: 'car5', top: '30%', left: '60%', type: 'Mobil Standar' }];


const ShuttlePage = () => {
  const [pickupLocation, setPickupLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedShuttle, setSelectedShuttle] = useState<ShuttleOption | null>(null);
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  const [bookingStep, setBookingStep] = useState(1); // 1: Input, 2: Select, 3: Confirm
  const [bookingLoading, setBookingLoading] = useState(false);
  const { currentUser, userId } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleFindShuttles = () => {
    if (!pickupLocation.trim() || !destination.trim()) {
      toast({ title: "Input Kurang", description: 'Lokasi penjemputan dan tujuan harus diisi.', variant: "default" });
      return;
    }
    setBookingStep(2);
  };

  const handleSelectShuttle = (shuttle: ShuttleOption) => {
    setSelectedShuttle(shuttle);
    const mockDistance = Math.floor(Math.random() * 50) + 5; // km
    const price = shuttle.baseFare + (shuttle.pricePerKm * mockDistance);
    setEstimatedPrice(price);
  };

  const handleProceedToConfirm = () => {
    if (!selectedShuttle) {
      toast({ title: "Pilihan Dibutuhkan", description: 'Silakan pilih jenis shuttle terlebih dahulu.', variant: "default" });
      return;
    }
    setBookingStep(3);
  };

  const handleConfirmBooking = async () => {
    if (!currentUser || currentUser.isAnonymous) {
      toast({ title: "Login Diperlukan", description: 'Anda harus login untuk memesan shuttle.', variant: "default" });
      router.push('/auth');
      return;
    }
    if (!selectedShuttle || !pickupLocation || !destination || !userId) {
      toast({ title: "Error", description: 'Informasi pemesanan tidak lengkap.', variant: "destructive" });
      return;
    }
    setBookingLoading(true);
    try {
      const shuttleBookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/shuttleBookings`;
      await addDoc(collection(firebaseDb, shuttleBookingsCollectionPath), {
        userId: userId,
        pickupLocation: pickupLocation,
        destination: destination,
        shuttleType: selectedShuttle.typeName,
        shuttleId: selectedShuttle.id,
        estimatedPrice: estimatedPrice,
        bookingDate: Timestamp.now(),
        status: 'pending',
        customerName: currentUser.displayName || currentUser.email,
        customerEmail: currentUser.email,
        type: 'shuttle'
      });
      toast({ title: "Sukses", description: `Shuttle "${selectedShuttle.typeName}" berhasil diminta!`, variant: "default" });
      router.push('/my-bookings/shuttle');
      // Reset form
      setPickupLocation(''); setDestination(''); setSelectedShuttle(null); setEstimatedPrice(0); setBookingStep(1);
    } catch (err: any) {
      console.error("Error creating shuttle booking:", err);
      toast({ title: "Gagal", description: `Gagal membuat pemesanan shuttle: ${err.message}`, variant: "destructive" });
    }
    setBookingLoading(false);
  };
  
  const getAiHintForShuttle = (typeName: string) => {
    if (typeName.toLowerCase().includes("standar")) return "sedan car";
    if (typeName.toLowerCase().includes("mpv")) return "suv car";
    if (typeName.toLowerCase().includes("minivan")) return "van car";
    if (typeName.toLowerCase().includes("premium")) return "luxury car";
    return "car road";
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Pesan Shuttle Antar-Jemput</h2>

      {bookingStep === 1 && (
        <Card className="max-w-lg mx-auto shadow-xl">
          <CardHeader><CardTitle className="text-xl text-foreground">1. Rencanakan Perjalanan Anda</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="pickupLocation" className="mb-1">Lokasi Penjemputan</Label>
              <Input type="text" id="pickupLocation" value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} placeholder="Contoh: Bandara Ngurah Rai" list="commonPickups" />
              <datalist id="commonPickups">{commonLocations.map(loc => <option key={`pickup-${loc}`} value={loc} />)}</datalist>
            </div>
            <div>
              <Label htmlFor="destination" className="mb-1">Tujuan Anda</Label>
              <Input type="text" id="destination" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Contoh: Ubud Center" list="commonDestinations" />
              <datalist id="commonDestinations">{commonLocations.map(loc => <option key={`dest-${loc}`} value={loc} />)}</datalist>
            </div>
            <Button onClick={handleFindShuttles} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">Cari Pilihan Shuttle</Button>
          </CardContent>
        </Card>
      )}

      {bookingStep === 2 && (
        <div className="max-w-4xl mx-auto">
          <Button onClick={() => setBookingStep(1)} variant="outline" className="mb-6">
            <ArrowLeft className="w-5 h-5 mr-2" /> Ubah Lokasi
          </Button>
          <h3 className="text-2xl font-semibold text-foreground mb-2 text-center">2. Pilih Jenis Shuttle</h3>
          <p className="text-center text-muted-foreground mb-1">Dari: <span className="font-medium text-foreground">{pickupLocation}</span></p>
          <p className="text-center text-muted-foreground mb-6">Ke: <span className="font-medium text-foreground">{destination}</span></p>
          
          <div className="relative bg-muted/30 h-64 md:h-96 rounded-lg shadow-inner overflow-hidden mb-6 border border-border">
            <Image src={`https://placehold.co/800x600.png`} alt="Peta Rute Mockup" layout="fill" objectFit="cover" className="opacity-50" data-ai-hint="bali map" />
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M20 80 Q 50 20, 80 50" stroke="hsl(var(--primary))" strokeOpacity="0.7" strokeWidth="2" fill="none" strokeDasharray="5,5" />
            </svg>
            {mockCarsOnMap.map(car => (
              <div key={car.id} className="absolute transform -translate-x-1/2 -translate-y-1/2 p-1 bg-background rounded-full shadow-lg border border-border" style={{ top: car.top, left: car.left }} title={car.type}>
                <Car className="w-5 h-5 text-primary"/>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {mockShuttleOptions.map(shuttle => (
              <Card 
                key={shuttle.id} 
                className={`cursor-pointer hover:shadow-lg transition-shadow ${selectedShuttle?.id === shuttle.id ? 'ring-2 ring-primary bg-primary/10' : 'bg-card'}`}
                onClick={() => handleSelectShuttle(shuttle)}
              >
                <CardContent className="p-4">
                  <Image src={shuttle.imageUrl} alt={shuttle.typeName} width={150} height={100} className="w-full h-24 object-contain mb-2 rounded" data-ai-hint={getAiHintForShuttle(shuttle.typeName)} />
                  <h4 className="text-md font-semibold text-foreground">{shuttle.typeName}</h4>
                  <p className="text-xs text-muted-foreground">{shuttle.capacity}</p>
                  <p className="text-xs text-muted-foreground">{shuttle.description}</p>
                  <p className="text-sm font-bold text-accent mt-1">Rp {(shuttle.baseFare + (shuttle.pricePerKm * (Math.floor(Math.random() * 40) + 10))).toLocaleString('id-ID')}</p>
                  <p className="text-xs text-green-600">{shuttle.eta} away</p>
                </CardContent>
              </Card>
            ))}
          </div>
          {selectedShuttle && (
            <div className="text-center">
              <p className="text-lg font-semibold mb-2 text-foreground">Terpilih: {selectedShuttle.typeName} - Rp {estimatedPrice.toLocaleString('id-ID')}</p>
              <Button onClick={handleProceedToConfirm} className="w-full md:w-auto bg-green-500 hover:bg-green-600 text-white">Lanjutkan ke Konfirmasi</Button>
            </div>
          )}
        </div>
      )}

      {bookingStep === 3 && selectedShuttle && (
        <Card className="max-w-lg mx-auto shadow-xl">
          <CardHeader>
            <Button onClick={() => setBookingStep(2)} variant="outline" className="mb-4 self-start">
              <ArrowLeft className="w-5 h-5 mr-2" /> Pilih Shuttle Lain
            </Button>
            <CardTitle className="text-xl text-foreground">3. Konfirmasi Pemesanan Shuttle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-foreground">
            <p><strong>Lokasi Jemput:</strong> {pickupLocation}</p>
            <p><strong>Tujuan:</strong> {destination}</p>
            <p><strong>Tipe Shuttle:</strong> {selectedShuttle.typeName} ({selectedShuttle.capacity})</p>
            <p className="text-lg font-bold"><strong>Estimasi Harga:</strong> Rp {estimatedPrice.toLocaleString('id-ID')}</p>
            <p className="text-xs text-muted-foreground">Harga final dapat berbeda.</p>
            <Button onClick={handleConfirmBooking} disabled={bookingLoading} className="mt-8 w-full bg-green-500 hover:bg-green-600 text-white">
              {bookingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {bookingLoading ? 'Memproses...' : 'Konfirmasi & Pesan Shuttle'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ShuttlePage;
