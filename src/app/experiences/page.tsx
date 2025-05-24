"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface Experience {
    id: string;
    name: string;
    location: string;
    price: number;
    imageUrl: string;
    category: string;
    description: string;
    duration: string;
}

const mockExperiences: Experience[] = [
    { id: 'exp-001', name: 'Bali Zoo Explorer', location: 'Gianyar, Bali', price: 350000, imageUrl: 'https://placehold.co/600x400.png', category: 'Taman Satwa', description: 'Jelajahi keanekaragaman satwa eksotis di Bali Zoo. Cocok untuk keluarga!', duration: 'Setengah Hari' },
    { id: 'exp-002', name: 'Bali Safari & Marine Park - Jungle Hopper', location: 'Gianyar, Bali', price: 750000, imageUrl: 'https://placehold.co/600x400.png', category: 'Taman Safari', description: 'Petualangan safari tak terlupakan, lihat satwa liar dari dekat dan nikmati pertunjukan menakjubkan.', duration: 'Sehari Penuh' },
    { id: 'exp-003', name: 'Waterbom Bali Day Pass', location: 'Kuta, Bali', price: 550000, imageUrl: 'https://placehold.co/600x400.png', category: 'Waterpark', description: 'Rasakan keseruan berbagai wahana air kelas dunia di Waterbom Bali.', duration: 'Sehari Penuh' },
    { id: 'exp-004', name: 'Tari Kecak Uluwatu & Sunset', location: 'Uluwatu, Bali', price: 150000, imageUrl: 'https://placehold.co/600x400.png', category: 'Budaya & Pertunjukan', description: 'Saksikan pertunjukan Tari Kecak yang magis dengan latar belakang matahari terbenam di Pura Uluwatu.', duration: 'Sore Hari' },
];

const ExperiencesListPage = () => {
    const [experiences] = useState<Experience[]>(mockExperiences); // Assuming static for now
    const [loading] = useState(false); // Placeholder for future async loading
    const router = useRouter();

    if (loading) {
        return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
    }
    
    const getAiHintForExperience = (category: string, name: string) => {
      if (category.toLowerCase().includes("satwa") || name.toLowerCase().includes("zoo")) return "zoo animal";
      if (category.toLowerCase().includes("safari")) return "safari park";
      if (category.toLowerCase().includes("waterpark")) return "waterpark slide";
      if (category.toLowerCase().includes("budaya") || name.toLowerCase().includes("kecak")) return "bali dance";
      return "bali attraction";
    }

    return (
        <div className="container mx-auto p-6">
            <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Pesan Tiket Pengalaman di Bali</h2>
            {experiences.length === 0 && !loading && (
                <p className="text-center text-muted-foreground text-lg">Saat ini belum ada tiket pengalaman yang tersedia.</p>
            )}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {experiences.map(exp => (
                    <Card key={exp.id} className="overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:scale-105 flex flex-col">
                        <CardHeader className="p-0">
                            <Image
                                src={exp.imageUrl || `https://placehold.co/600x400.png`}
                                alt={exp.name}
                                width={600}
                                height={400}
                                className="w-full h-56 object-cover"
                                data-ai-hint={getAiHintForExperience(exp.category, exp.name)}
                                onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/600x400/CBD5E0/4A5568?text=Not+Found`; }}
                            />
                        </CardHeader>
                        <CardContent className="p-6 flex-grow">
                            <Badge variant="secondary" className="mb-2 bg-pink-100 text-pink-700 border-pink-300">{exp.category}</Badge>
                            <CardTitle className="text-xl text-primary mb-1">{exp.name}</CardTitle>
                            <CardDescription className="text-sm text-muted-foreground mb-2">{exp.location} - Durasi: {exp.duration}</CardDescription>
                            <CardDescription className="text-sm text-muted-foreground mb-3 h-16 overflow-hidden">
                                {exp.description.substring(0, 90)}{exp.description.length > 90 ? '...' : ''}
                            </CardDescription>
                            <p className="text-lg font-bold text-accent mb-3">
                                Rp {exp.price.toLocaleString('id-ID')}
                            </p>
                        </CardContent>
                        <CardFooter className="p-6 pt-0">
                           <Button onClick={() => router.push(`/experiences/${exp.id}`)} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                                Lihat Detail & Pesan Tiket
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
};

export default ExperiencesListPage;

