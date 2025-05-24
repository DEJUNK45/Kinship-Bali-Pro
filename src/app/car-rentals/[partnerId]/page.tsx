"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Car } from 'lucide-react';

// Mock data, assuming these are defined elsewhere or fetched
interface CarDetails {
    id: string;
    name: string;
    type: string;
    capacity: number;
    pricePerDay: number;
    imageUrl: string;
    transmission: string;
    year: number;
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

const CarListPageByPartner = () => {
    const params = useParams();
    const partnerId = params.partnerId as string;
    const router = useRouter();
    const { toast } = useToast();

    const [cars, setCars] = useState<CarDetails[]>([]);
    const [partner, setPartner] = useState<CarRentalPartner | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!partnerId) {
            toast({ title: "Error", description: "Mitra tidak ditemukan.", variant: "destructive" });
            router.push('/car-rentals');
            return;
        }
        const foundPartner = mockCarRentalPartners.find(p => p.id === partnerId);
        const carsForPartner = mockCarsByPartner[partnerId] || [];
        setPartner(foundPartner || null);
        setCars(carsForPartner);
        setLoading(false);
    }, [partnerId, router, toast]);

    if (loading) {
        return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
    }
    if (!partner) {
        return <div className="container mx-auto p-6 text-center text-destructive">Mitra tidak ditemukan atau data mobil tidak tersedia.</div>;
    }
    
    const getAiHintForCar = (name: string) => {
      if (name.toLowerCase().includes("avanza") || name.toLowerCase().includes("xenia") || name.toLowerCase().includes("ertiga")) return "mpv car";
      if (name.toLowerCase().includes("brio")) return "city car";
      if (name.toLowerCase().includes("innova")) return "suv car";
      if (name.toLowerCase().includes("scoopy")) return "scooter motorcycle";
      return "car vehicle";
    }

    return (
        <div className="container mx-auto p-6">
            <Button onClick={() => router.push('/car-rentals')} variant="outline" className="mb-6">
                <ArrowLeft className="w-5 h-5 mr-2" /> Kembali ke Daftar Mitra
            </Button>
            <h2 className="text-3xl font-bold text-foreground mb-2 text-center">Pilihan Mobil dari {partner.name}</h2>
            <p className="text-center text-muted-foreground mb-8">{partner.location}</p>

            {cars.length === 0 ? (
                <p className="text-center text-muted-foreground text-lg">Saat ini belum ada mobil yang tersedia dari mitra ini.</p>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {cars.map(car => (
                        <Card key={car.id} className="overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:scale-105 flex flex-col">
                             <CardHeader className="p-0">
                                <Image
                                    src={car.imageUrl || `https://placehold.co/600x400.png`}
                                    alt={car.name}
                                    width={600}
                                    height={400}
                                    className="w-full h-56 object-cover"
                                    data-ai-hint={getAiHintForCar(car.name)}
                                    onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/600x400/CBD5E0/4A5568?text=Not+Found`; }}
                                />
                            </CardHeader>
                            <CardContent className="p-6 flex-grow">
                                <CardTitle className="text-xl text-primary mb-1">{car.name}</CardTitle>
                                <CardDescription className="text-sm text-muted-foreground mb-1">{car.type} - {car.capacity} Penumpang</CardDescription>
                                <CardDescription className="text-sm text-muted-foreground mb-2">Transmisi: {car.transmission} - Tahun: {car.year}</CardDescription>
                                <p className="text-lg font-bold text-accent mb-3">
                                    Rp {car.pricePerDay.toLocaleString('id-ID')} <span className="text-sm font-normal text-muted-foreground">/hari</span>
                                </p>
                            </CardContent>
                             <CardFooter className="p-6 pt-0">
                                <Button 
                                    onClick={() => router.push(`/car-rentals/${partner.id}/${car.id}/booking`)} 
                                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                                >
                                    Pesan Mobil Ini
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CarListPageByPartner;
