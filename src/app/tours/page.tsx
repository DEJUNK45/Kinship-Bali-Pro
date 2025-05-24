"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { collection, query, onSnapshot, addDoc, Timestamp, where, getDocs } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { Loader2, AlertTriangle } from 'lucide-react';

interface Tour {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: string;
  includes: string[];
  imageUrl: string;
  availability: 'available' | 'limited' | 'unavailable';
  guideName?: string;
  createdAt?: Timestamp;
}

const ToursListPage = () => {
  const [tours, setTours] = useState<Tour[]>([]);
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

    const toursCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/public/data/tours`;
    const toursCollectionRef = collection(firebaseDb, toursCollectionPath);
    const q = query(toursCollectionRef); // Potentially add orderBy('createdAt', 'desc')

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const toursData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour));
      setTours(toursData);
      if (toursData.length === 0 && !querySnapshot.metadata.hasPendingWrites && process.env.NODE_ENV === 'development') {
        // Add sample tours only if collection is empty and in development
        // In production, this should be handled by an admin interface or seeding script
        addSampleTours(toursCollectionPath);
      }
      setLoading(false);
    }, (err) => {
      console.error("Error fetching tours:", err);
      setError("Gagal memuat tur.");
      setLoading(false);
      toast({ title: "Error", description: `Gagal memuat tur: ${err.message}`, variant: "destructive" });
    });

    return () => unsubscribe();
  }, [toast]);

  const addSampleTours = async (collectionPath: string) => {
    const sampleTours: Omit<Tour, 'id' | 'createdAt'>[] = [
      { title: "Petualangan Ubud & Air Terjun Tegenungan", description: "Jelajahi jantung budaya Bali di Ubud, kunjungi sawah terasering yang ikonik, dan segarkan diri di Air Terjun Tegenungan.", price: 750000, duration: "8 Jam", includes: ["Transportasi PP", "Tiket Masuk Objek Wisata", "Pemandu Lokal", "Makan Siang"], imageUrl: "https://placehold.co/600x400.png", availability: "available", guideName: "Wayan" },
      { title: "Snorkeling Seru di Nusa Lembongan & Ceningan", description: "Nikmati keindahan bawah laut Nusa Lembongan dan Ceningan dengan snorkeling di spot-spot terbaik seperti Manta Bay dan Crystal Bay.", price: 1200000, duration: "10 Jam (termasuk fast boat)", includes: ["Fast Boat PP", "Peralatan Snorkeling", "Pemandu Snorkeling", "Makan Siang", "Tur Pulau (opsional)"], imageUrl: "https://placehold.co/600x400.png", availability: "available", guideName: "Made" },
      { title: "Sunset Magis di Pura Tanah Lot & Uluwatu", description: "Saksikan pemandangan matahari terbenam yang spektakuler di dua pura laut paling ikonik di Bali, Tanah Lot dan Uluwatu, lengkap dengan pertunjukan Tari Kecak.", price: 600000, duration: "6 Jam", includes: ["Transportasi PP", "Tiket Masuk Objek Wisata", "Tiket Tari Kecak (Uluwatu)"], imageUrl: "https://placehold.co/600x400.png", availability: "limited", guideName: "Ketut" },
    ];
    try {
      let toursAddedCount = 0;
      for (const tour of sampleTours) {
        const qCheck = query(collection(firebaseDb, collectionPath), where("title", "==", tour.title));
        const existingTourSnapshot = await getDocs(qCheck);
        if (existingTourSnapshot.empty) {
          await addDoc(collection(firebaseDb, collectionPath), { ...tour, createdAt: Timestamp.now() });
          toursAddedCount++;
        }
      }
      if (toursAddedCount > 0) {
        toast({ title: "Info", description: `${toursAddedCount} tur contoh berhasil ditambahkan. Muat ulang mungkin diperlukan.`, variant: "default" });
      }
    } catch (e: any) {
      console.error("Error adding sample tours: ", e);
      toast({ title: "Error", description: `Gagal menambahkan tur contoh: ${e.message}`, variant: "destructive" });
    }
  };
  
  const getAiHintForTour = (title: string) => {
    if (title.toLowerCase().includes("ubud")) return "ubud temple";
    if (title.toLowerCase().includes("snorkeling") || title.toLowerCase().includes("lembongan")) return "lembongan snorkeling";
    if (title.toLowerCase().includes("sunset") || title.toLowerCase().includes("tanah lot")) return "tanah lot";
    return "bali landscape";
  }


  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 text-center text-destructive">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4" />
        <p className="text-xl">{error}</p>
        <p>Silakan coba lagi nanti.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Pilihan Tur Terbaik di Bali</h2>
      {tours.length === 0 ? (
        <p className="text-center text-muted-foreground text-lg">Saat ini belum ada tur yang tersedia.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {tours.map(tour => (
            <Card key={tour.id} className="overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:scale-105 flex flex-col">
              <CardHeader className="p-0">
                <Image
                  src={tour.imageUrl || `https://placehold.co/600x400.png`}
                  alt={tour.title}
                  width={600}
                  height={400}
                  className="w-full h-56 object-cover"
                  data-ai-hint={getAiHintForTour(tour.title)}
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/600x400/CBD5E0/4A5568?text=Not+Found`; }}
                />
              </CardHeader>
              <CardContent className="p-6 flex-grow">
                <CardTitle className="text-xl text-primary mb-2">{tour.title}</CardTitle>
                <CardDescription className="text-sm text-muted-foreground mb-3 h-20 overflow-hidden">
                  {tour.description.substring(0, 100)}{tour.description.length > 100 ? '...' : ''}
                </CardDescription>
                <p className="text-lg font-bold text-accent mb-1">
                  Rp {tour.price.toLocaleString('id-ID')}
                </p>
                <p className="text-sm text-muted-foreground mb-4">Durasi: {tour.duration}</p>
                {tour.availability === 'limited' && (
                  <Badge variant="outline" className="text-yellow-600 border-yellow-600 bg-yellow-100 mb-2">Terbatas!</Badge>
                )}
                {tour.availability === 'unavailable' && (
                  <Badge variant="destructive" className="mb-2">Tidak Tersedia</Badge>
                )}
                 {tour.availability === 'available' && (
                  <Badge variant="outline" className="text-green-600 border-green-600 bg-green-100 mb-2">Tersedia</Badge>
                )}
              </CardContent>
              <CardFooter className="p-6 pt-0">
                <Button
                  onClick={() => router.push(`/tours/${tour.id}`)}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={tour.availability === 'unavailable'}
                >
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

export default ToursListPage;
