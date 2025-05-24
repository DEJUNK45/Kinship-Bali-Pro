"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { collection, query, onSnapshot, addDoc, Timestamp, where, getDocs } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { Loader2, AlertTriangle, Star } from 'lucide-react';

interface Hotel {
  id: string;
  name: string;
  location: string;
  pricePerNight: number;
  rating: number;
  imageUrl: string;
  facilities?: string[];
  description: string;
  createdAt?: Timestamp;
}

const mockHotels: Omit<Hotel, 'id' | 'createdAt'>[] = [
  { name: 'Grand Resort Kuta', location: 'Kuta, Bali', pricePerNight: 1200000, rating: 4.5, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Kolam Renang', 'WiFi Gratis', 'Restoran', 'Spa', 'Gym'], description: 'Nikmati kemewahan di jantung Kuta dengan fasilitas lengkap dan akses mudah ke pantai.' },
  { name: 'Ubud Serene Villas', location: 'Ubud, Bali', pricePerNight: 1800000, rating: 4.8, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Kolam Pribadi', 'Pemandangan Sawah', 'Sarapan Gratis', 'Yoga Shala'], description: 'Rasakan ketenangan Ubud di vila pribadi dengan pemandangan sawah yang menakjubkan.' },
  { name: 'Seminyak Beach Inn', location: 'Seminyak, Bali', pricePerNight: 950000, rating: 4.2, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Dekat Pantai', 'AC', 'WiFi', 'Kafe'], description: 'Akomodasi nyaman dan terjangkau di area trendi Seminyak, selangkah dari pantai.' },
];

const HotelsListPage = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!firebaseDb) {
      setError("Koneksi database tidak tersedia.");
      setLoading(false);
      toast({ title: "Error Database", description: "Koneksi database tidak tersedia.", variant: "destructive" });
      return;
    }

    const hotelsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/public/data/hotels`;
    const hotelsCollectionRef = collection(firebaseDb, hotelsCollectionPath);
    
    const unsubscribe = onSnapshot(query(hotelsCollectionRef), (querySnapshot) => {
      const hotelsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Hotel));
      setHotels(hotelsData);
       if (hotelsData.length === 0 && !querySnapshot.metadata.hasPendingWrites && process.env.NODE_ENV === 'development') {
        addSampleHotels(hotelsCollectionPath);
      }
      setLoading(false);
    }, (err) => {
      console.error("Error fetching hotels:", err);
      setError("Gagal memuat hotel.");
      setLoading(false);
      toast({ title: "Error", description: `Gagal memuat hotel: ${err.message}`, variant: "destructive" });
    });
    
    return () => unsubscribe();
  }, [toast]);

  const addSampleHotels = async (collectionPath: string) => {
    try {
      let hotelsAddedCount = 0;
      for (const hotel of mockHotels) {
        const qCheck = query(collection(firebaseDb, collectionPath), where("name", "==", hotel.name));
        const existingHotelSnapshot = await getDocs(qCheck);
        if (existingHotelSnapshot.empty) {
          await addDoc(collection(firebaseDb, collectionPath), { ...hotel, createdAt: Timestamp.now() });
          hotelsAddedCount++;
        }
      }
      if (hotelsAddedCount > 0) {
        toast({ title: "Info", description: `${hotelsAddedCount} hotel contoh berhasil ditambahkan. Muat ulang mungkin diperlukan.`, variant: "default" });
      }
    } catch (e: any) {
      console.error("Error adding sample hotels: ", e);
      toast({ title: "Error", description: `Gagal menambahkan hotel contoh: ${e.message}`, variant: "destructive" });
    }
  };
  
  const getAiHintForHotel = (name: string) => {
    if (name.toLowerCase().includes("kuta")) return "kuta beach";
    if (name.toLowerCase().includes("ubud")) return "ubud villa";
    if (name.toLowerCase().includes("seminyak")) return "seminyak resort";
    return "bali hotel";
  }


  if (loading) {
    return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }
  if (error) {
    return <div className="container mx-auto p-6 text-center text-destructive"><AlertTriangle className="h-12 w-12 mx-auto mb-4" /><p className="text-xl">{error}</p></div>;
  }

  return (
    <div className="container mx-auto p-6">
      <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Temukan Akomodasi Terbaik di Bali</h2>
      {hotels.length === 0 ? (
        <p className="text-center text-muted-foreground text-lg">Saat ini belum ada hotel yang tersedia.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {hotels.map(hotel => (
            <Card key={hotel.id} className="overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:scale-105 flex flex-col">
              <CardHeader className="p-0">
                <Image
                  src={hotel.imageUrl || `https://placehold.co/600x400.png`}
                  alt={hotel.name}
                  width={600}
                  height={400}
                  className="w-full h-56 object-cover"
                  data-ai-hint={getAiHintForHotel(hotel.name)}
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/600x400/CBD5E0/4A5568?text=Not+Found`; }}
                />
              </CardHeader>
              <CardContent className="p-6 flex-grow">
                <CardTitle className="text-xl text-primary mb-1">{hotel.name}</CardTitle>
                <CardDescription className="text-sm text-muted-foreground mb-2">{hotel.location}</CardDescription>
                <div className="flex items-center mb-2">
                  {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < hotel.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />)}
                  <span className="text-xs text-muted-foreground ml-1">({hotel.rating})</span>
                </div>
                <p className="text-lg font-bold text-accent mb-3">
                  Rp {hotel.pricePerNight.toLocaleString('id-ID')} <span className="text-sm font-normal text-muted-foreground">/malam</span>
                </p>
              </CardContent>
              <CardFooter className="p-6 pt-0">
                <Button onClick={() => router.push(`/hotels/${hotel.id}`)} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                  Lihat Detail & Pesan
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default HotelsListPage;
