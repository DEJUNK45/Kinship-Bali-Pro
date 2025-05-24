"use client";

import React, { useState, useEffect, ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Modal from '@/components/custom/Modal';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

// Mock data, assuming these are defined elsewhere or fetched
interface CarDetails {
    id: string; name: string; type: string; capacity: number; pricePerDay: number; imageUrl: string; transmission: string; year: number;
}
interface CarRentalPartner {
    id: string; name: string; location: string;
}
const mockCarRentalPartners: CarRentalPartner[] = [
    { id: 'partner-01', name: 'Bali Jaya Rent Car', location: 'Denpasar' },
    { id: 'partner-02', name: 'Sewa Mobil Murah Kuta', location: 'Kuta' },
    { id: 'partner-03', name: 'Ubud Wheels', location: 'Ubud' },
];
const mockCarsByPartner: Record<string, CarDetails[]> = {
    'partner-01': [
        { id: 'car-p1-01', name: 'Toyota Avanza', type: 'MPV', capacity: 7, pricePerDay: 350000, imageUrl: 'https://placehold.co/600x400.png', transmission: 'Manual/Matic', year: 2022 },
        { id: 'car-p1-02', name: 'Honda Brio', type: 'City Car', capacity: 5, pricePerDay: 250000, imageUrl: 'https://placehold.co/600x400.png', transmission: 'Matic', year: 2023 },
    ],
    'partner-02': [
        { id: 'car-p2-01', name: 'Daihatsu Xenia', type: 'MPV', capacity: 7, pricePerDay: 320000, imageUrl: 'https://placehold.co/600x400.png', transmission: 'Manual', year: 2021 },
    ],
    'partner-03': [
        { id: 'car-p3-01', name: 'Toyota Innova Reborn', type: 'MPV Premium', capacity: 7, pricePerDay: 600000, imageUrl: 'https://placehold.co/600x400.png', transmission: 'Matic', year: 2022 },
        { id: 'car-p3-02', name: 'Honda Scoopy', type: 'Motor Matic', capacity: 2, pricePerDay: 75000, imageUrl: 'https://placehold.co/600x400.png', transmission: 'Matic', year: 2023 },
    ],
};

const CarBookingPage = () => {
    const params = useParams();
    const partnerId = params.partnerId as string;
    const carId = params.carId as string;
    const router = useRouter();
    const { currentUser, userId } = useAuth();
    const { toast } = useToast();

    const [car, setCar] = useState<CarDetails | null>(null);
    const [partner, setPartner] = useState<CarRentalPartner | null>(null);
    const [loading, setLoading] = useState(true);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [rentalDays, setRentalDays] = useState(1);
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        if (!partnerId || !carId) {
            toast({ title: "Error", description: "Informasi mobil atau mitra tidak lengkap.", variant: "destructive" });
            router.push('/car-rentals');
            return;
        }
        const foundPartner = mockCarRentalPartners.find(p => p.id === partnerId);
        const carsForPartner = mockCarsByPartner[partnerId] || [];
        const foundCar = carsForPartner.find(c => c.id === carId);

        if (foundPartner && foundCar) {
            setPartner(foundPartner);
            setCar(foundCar);
        } else {
            toast({ title: "Error", description: "Mobil atau mitra tidak ditemukan.", variant: "destructive" });
            router.push('/car-rentals');
        }
        setLoading(false);
    }, [partnerId, carId, router, toast]);

    const handleBookCar = async () => {
        if (!currentUser || currentUser.isAnonymous) {
            toast({ title: "Login Diperlukan", description: "Anda harus login untuk menyewa mobil.", variant: "default" });
            router.push('/auth');
            return;
        }
        if (!car || !partner || !userId) {
            toast({ title: "Error", description: "Detail mobil, mitra, atau user ID tidak tersedia.", variant: "destructive" });
            return;
        }
        if (rentalDays <= 0) {
            toast({ title: "Input Salah", description: "Jumlah hari sewa harus lebih dari 0.", variant: "default" });
            return;
        }
        if (!startDate) {
            toast({ title: "Input Salah", description: "Tanggal mulai sewa harus diisi.", variant: "default" });
            return;
        }

        setBookingLoading(true);
        try {
            const carBookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/carRentalBookings`;
            await addDoc(collection(firebaseDb, carBookingsCollectionPath), {
                userId: userId, partnerId: partner.id, partnerName: partner.name, carId: car.id, carName: car.name,
                pricePerDay: car.pricePerDay, rentalDays: rentalDays, startDate: Timestamp.fromDate(new Date(startDate)),
                totalPrice: car.pricePerDay * rentalDays, bookingDate: Timestamp.now(), status: 'pending',
                customerName: currentUser.displayName || currentUser.email, customerEmail: currentUser.email, type: 'car_rental'
            });
            toast({ title: "Sukses", description: `Mobil "${car.name}" dari ${partner.name} berhasil diminta untuk ${rentalDays} hari!`, variant: "default" });
            setIsBookingModalOpen(false);
            router.push('/my-bookings/car-rentals');
        } catch (err: any) {
            console.error("Error creating car rental booking:", err);
            toast({ title: "Gagal", description: `Gagal membuat pemesanan sewa mobil: ${err.message}`, variant: "destructive" });
        }
        setBookingLoading(false);
    };
    
    const getAiHintForCar = (name: string) => {
      if (name.toLowerCase().includes("avanza") || name.toLowerCase().includes("xenia") || name.toLowerCase().includes("ertiga")) return "mpv car";
      if (name.toLowerCase().includes("brio")) return "city car";
      if (name.toLowerCase().includes("innova")) return "suv car";
      if (name.toLowerCase().includes("scoopy")) return "scooter motorcycle";
      return "car vehicle";
    }

    if (loading) {
        return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
    }
    if (!car || !partner) {
        return <div className="container mx-auto p-6 text-center text-destructive"><AlertTriangle className="h-12 w-12 mx-auto mb-4" /><p className="text-xl">Detail mobil tidak tersedia.</p><Button onClick={() => router.push(`/car-rentals/${partnerId}`)} className="mt-4">Kembali</Button></div>;
    }

    return (
        <div className="container mx-auto p-6">
            <Button onClick={() => router.push(`/car-rentals/${partnerId}`)} variant="outline" className="mb-6">
                <ArrowLeft className="w-5 h-5 mr-2" /> Kembali ke Daftar Mobil
            </Button>
            <Card className="overflow-hidden shadow-xl">
                <Image
                    src={car.imageUrl || `https://placehold.co/800x400.png`}
                    alt={car.name}
                    width={800}
                    height={400}
                    className="w-full h-72 md:h-96 object-cover"
                    data-ai-hint={getAiHintForCar(car.name)}
                    priority
                    onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/800x400/CBD5E0/4A5568?text=Not+Found`; }}
                />
                <CardContent className="p-6 md:p-10">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary mb-2">{car.name}</h1>
                    <p className="text-md text-muted-foreground mb-1">Disewakan oleh: <strong>{partner.name}</strong></p>
                    <p className="text-sm text-muted-foreground mb-4">{car.type} - {car.capacity} Penumpang - Transmisi: {car.transmission} - Tahun: {car.year}</p>
                    
                    <Card className="bg-muted/30 p-4 rounded-lg mb-6 border-border">
                        <CardHeader className="p-0 pb-3"><CardTitle className="text-xl text-foreground">Detail Sewa</CardTitle></CardHeader>
                        <CardContent className="p-0 grid sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="startDate">Tanggal Mulai Sewa</Label>
                                <Input type="date" id="startDate" value={startDate} min={new Date().toISOString().split('T')[0]} onChange={(e: ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="rentalDays">Lama Sewa (hari)</Label>
                                <Input type="number" id="rentalDays" value={rentalDays} onChange={(e: ChangeEvent<HTMLInputElement>) => setRentalDays(parseInt(e.target.value))} min="1" className="mt-1" />
                            </div>
                        </CardContent>
                         <p className="text-xl font-semibold text-foreground my-3">Harga per Hari: Rp {car.pricePerDay.toLocaleString('id-ID')}</p>
                        <p className="text-2xl font-bold text-accent my-4">Total Estimasi: Rp {(car.pricePerDay * rentalDays).toLocaleString('id-ID')}</p>
                    </Card>
                    <Button 
                        onClick={() => { if (!currentUser || currentUser.isAnonymous) { toast({ description: "Silakan login untuk menyewa." }); router.push('/auth'); } else { setIsBookingModalOpen(true); }}} 
                        disabled={bookingLoading} 
                        size="lg"
                        className="w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                        Sewa Mobil Ini
                    </Button>
                </CardContent>
            </Card>
            <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="Konfirmasi Sewa Mobil">
                <p className="text-foreground mb-2">Anda akan menyewa: <strong>{car.name}</strong> dari <strong>{partner.name}</strong></p>
                <p className="text-foreground mb-2">Mulai Tanggal: <strong>{new Date(startDate).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></p>
                <p className="text-foreground mb-2">Lama Sewa: <strong>{rentalDays} hari</strong></p>
                <p className="text-foreground mb-4 text-lg">Total Harga: <strong>Rp {(car.pricePerDay * rentalDays).toLocaleString('id-ID')}</strong></p>
                <div className="flex justify-end space-x-3">
                    <Button variant="outline" onClick={() => setIsBookingModalOpen(false)} disabled={bookingLoading}>Batal</Button>
                    <Button onClick={handleBookCar} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={bookingLoading}>
                        {bookingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {bookingLoading ? 'Memproses...' : 'Ya, Sewa Sekarang'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default CarBookingPage;
