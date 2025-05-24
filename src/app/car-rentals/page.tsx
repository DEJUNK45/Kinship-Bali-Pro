"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Star, Loader2 } from 'lucide-react';

interface CarRentalPartner {
    id: string;
    name: string;
    location: string;
    logoUrl: string;
    description: string;
    rating: number;
}

const mockCarRentalPartners: CarRentalPartner[] = [
    { id: 'partner-01', name: 'Bali Jaya Rent Car', location: 'Denpasar', logoUrl: 'https://placehold.co/100x50.png', description: 'Pilihan mobil lengkap, layanan antar jemput bandara.', rating: 4.5 },
    { id: 'partner-02', name: 'Sewa Mobil Murah Kuta', location: 'Kuta', logoUrl: 'https://placehold.co/100x50.png', description: 'Harga bersaing, mobil terawat, sopir berpengalaman (opsional).', rating: 4.3 },
    { id: 'partner-03', name: 'Ubud Wheels', location: 'Ubud', logoUrl: 'https://placehold.co/100x50.png', description: 'Spesialisasi area Ubud dan sekitarnya, tersedia motor juga.', rating: 4.7 },
];

const CarRentalPage = () => {
    const [partners] = useState<CarRentalPartner[]>(mockCarRentalPartners); // Assuming static for now
    const [loading] = useState(false); // Placeholder if data fetching is added later
    const router = useRouter();

    if (loading) {
        return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
    }

    return (
        <div className="container mx-auto p-6">
            <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Pilih Mitra Sewa Mobil</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {partners.map(partner => (
                    <Card 
                        key={partner.id} 
                        className="overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:scale-105 cursor-pointer flex flex-col"
                        onClick={() => router.push(`/car-rentals/${partner.id}`)}
                    >
                        <CardHeader className="items-center text-center">
                            <Image 
                                src={partner.logoUrl} 
                                alt={`Logo ${partner.name}`} 
                                width={100} 
                                height={50} 
                                className="h-12 mb-2 object-contain"
                                data-ai-hint="company logo"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                            <CardTitle className="text-xl text-primary">{partner.name}</CardTitle>
                            <CardDescription className="text-sm text-muted-foreground">{partner.location}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <p className="text-sm text-muted-foreground mb-3 h-16 overflow-hidden">{partner.description}</p>
                            <div className="flex items-center justify-center mb-2">
                                {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < partner.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />)}
                                <span className="text-xs text-muted-foreground ml-1">({partner.rating})</span>
                            </div>
                        </CardContent>
                        <div className="p-6 pt-0">
                             <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">Lihat Pilihan Mobil</Button>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
};

export default CarRentalPage;
