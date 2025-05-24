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
import { doc, getDoc, collection, addDoc, Timestamp } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { generateRecommendations, HotelRecommendationInput } from '@/ai/flows/hotel-recommendation-generator';
import { ArrowLeft, Star, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';


// Re-declare mockHotels for fallback, though it should ideally come from a shared source or be removed if DB is reliable
const mockHotelsForFallback = [ { id: 'hotel-001', name: 'Grand Resort Kuta', location: 'Kuta, Bali', pricePerNight: 1200000, rating: 4.5, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Kolam Renang', 'WiFi Gratis', 'Restoran', 'Spa', 'Gym'], description: 'Nikmati kemewahan di jantung Kuta dengan fasilitas lengkap dan akses mudah ke pantai.' }, { id: 'hotel-002', name: 'Ubud Serene Villas', location: 'Ubud, Bali', pricePerNight: 1800000, rating: 4.8, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Kolam Pribadi', 'Pemandangan Sawah', 'Sarapan Gratis', 'Yoga Shala'], description: 'Rasakan ketenangan Ubud di vila pribadi dengan pemandangan sawah yang menakjubkan.' }, { id: 'hotel-003', name: 'Seminyak Beach Inn', location: 'Seminyak, Bali', pricePerNight: 950000, rating: 4.2, imageUrl: 'https://placehold.co/600x400.png', facilities: ['Dekat Pantai', 'AC', 'WiFi', 'Kafe'], description: 'Akomodasi nyaman dan terjangkau di area trendi Seminyak, selangkah dari pantai.' }];


interface Hotel {
  id: string;
  name: string;
  location: string;
  pricePerNight: number;
  rating: number;
  imageUrl: string;
  facilities?: string[];
  description: string;
}

const HotelDetailPage = () => {
  const params = useParams();
  const hotelId = params.hotelId as string;
  const router = useRouter();
  const { currentUser, userId } = useAuth();
  const { toast } = useToast();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [numNights, setNumNights] = useState(1);
  const [checkInDate, setCheckInDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);
  const [geminiContent, setGeminiContent] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);

  useEffect(() => {
    if (!firebaseDb || !hotelId) {
      setError("Detail hotel tidak ditemukan atau database tidak siap.");
      setLoading(false);
      return;
    }
    let isMounted = true;

    const fetchHotelDetail = async () => {
      try {
        const hotelDocRef = doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/public/data/hotels`, hotelId);
        const docSnap = await getDoc(hotelDocRef);
        if (isMounted) {
          if (docSnap.exists()) {
            setHotel({ id: docSnap.id, ...docSnap.data() } as Hotel);
          } else {
             const mockHotel = mockHotelsForFallback.find(h => h.id === hotelId); // Fallback to mock
            if (mockHotel) setHotel(mockHotel as Hotel);
            else {
                setError("Hotel tidak ditemukan.");
                toast({ title: "Error", description: "Hotel tidak ditemukan.", variant: "destructive" });
            }
          }
        }
      } catch (err: any) {
        console.error("Error fetching hotel detail:", err);
        const mockHotel = mockHotelsForFallback.find(h => h.id === hotelId); // Fallback to mock on error
        if (isMounted) {
            if (mockHotel) setHotel(mockHotel as Hotel);
            else {
                setError("Gagal memuat detail hotel.");
                toast({ title: "Error", description: `Gagal memuat detail hotel: ${err.message}`, variant: "destructive" });
            }
        }
      }
      if (isMounted) setLoading(false);
    };

    fetchHotelDetail();
    return () => { isMounted = false; };
  }, [hotelId, toast]);

  const handleBookHotel = async () => {
    if (!currentUser || currentUser.isAnonymous) {
      toast({ title: "Login Diperlukan", description: "Anda harus login untuk memesan hotel.", variant: "default" });
      router.push('/auth');
      return;
    }
    if (!hotel || !userId) {
      toast({ title: "Error", description: "Detail hotel atau user ID tidak tersedia.", variant: "destructive" });
      return;
    }
    if (numNights <= 0) {
      toast({ title: "Input Salah", description: "Jumlah malam harus lebih dari 0.", variant: "default" });
      return;
    }
    if (!checkInDate) {
      toast({ title: "Input Salah", description: "Tanggal check-in harus diisi.", variant: "default" });
      return;
    }
    setBookingLoading(true);
    try {
      const hotelBookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/hotelBookings`;
      await addDoc(collection(firebaseDb, hotelBookingsCollectionPath), {
        userId: userId, hotelId: hotel.id, hotelName: hotel.name,
        pricePerNight: hotel.pricePerNight, numNights: numNights,
        checkInDate: Timestamp.fromDate(new Date(checkInDate)),
        totalPrice: hotel.pricePerNight * numNights, bookingDate: Timestamp.now(),
        status: 'pending', customerName: currentUser.displayName || currentUser.email,
        customerEmail: currentUser.email, type: 'hotel'
      });
      toast({ title: "Sukses", description: `Hotel "${hotel.name}" berhasil diminta untuk ${numNights} malam!`, variant: "default" });
      setIsBookingModalOpen(false);
      router.push('/my-bookings/hotels');
    } catch (err: any) {
      console.error("Error creating hotel booking:", err);
      toast({ title: "Gagal", description: `Gagal membuat pemesanan hotel: ${err.message}`, variant: "destructive" });
    }
    setBookingLoading(false);
  };

  const handleGenerateActivityRecommendation = async () => {
    if (!hotel) return;
    setIsGeminiModalOpen(true);
    setGeminiLoading(true);
    setGeminiContent('');
    
    const recommendationInput: HotelRecommendationInput = {
        hotelName: hotel.name,
        hotelLocation: hotel.location
    };

    try {
        const result = await generateRecommendations(recommendationInput);
        setGeminiContent(result.recommendations);
    } catch (error: any) {
        console.error("Error generating recommendations:", error);
        setGeminiContent(`Gagal membuat rekomendasi: ${error.message || "Terjadi kesalahan pada AI."}`);
        toast({ title: "AI Error", description: "Gagal membuat rekomendasi.", variant: "destructive" });
    }
    setGeminiLoading(false);
  };
  
  const getAiHintForHotel = (name: string) => {
    if (name.toLowerCase().includes("kuta")) return "kuta beach hotel";
    if (name.toLowerCase().includes("ubud")) return "ubud villa hotel";
    if (name.toLowerCase().includes("seminyak")) return "seminyak resort hotel";
    return "bali hotel room";
  }


  if (loading) {
    return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }
  if (error) {
    return <div className="container mx-auto p-6 text-center text-destructive"><AlertTriangle className="h-12 w-12 mx-auto mb-4" /><p className="text-xl">{error}</p><Button onClick={() => router.push('/hotels')} className="mt-4">Kembali ke Daftar Hotel</Button></div>;
  }
  if (!hotel) {
    return <div className="container mx-auto p-6 text-center text-muted-foreground"><p className="text-xl">Detail hotel tidak tersedia.</p><Button onClick={() => router.push('/hotels')} className="mt-4">Kembali ke Daftar Hotel</Button></div>;
  }

  return (
    <div className="container mx-auto p-6">
      <Button onClick={() => router.push('/hotels')} variant="outline" className="mb-6">
        <ArrowLeft className="w-5 h-5 mr-2" />Kembali ke Daftar Hotel
      </Button>
      <Card className="overflow-hidden shadow-xl">
        <Image
          src={hotel.imageUrl || `https://placehold.co/800x400.png`}
          alt={hotel.name}
          width={800}
          height={400}
          className="w-full h-72 md:h-96 object-cover"
          data-ai-hint={getAiHintForHotel(hotel.name)}
          priority
          onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/800x400/CBD5E0/4A5568?text=Not+Found`; }}
        />
        <CardContent className="p-6 md:p-10">
          <h1 className="text-3xl md:text-4xl font-bold text-primary mb-2">{hotel.name}</h1>
          <p className="text-md text-muted-foreground mb-4">{hotel.location}</p>
          <div className="flex items-center mb-4">
            {[...Array(5)].map((_, i) => <Star key={i} className={`w-5 h-5 ${i < hotel.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />)}
            <span className="text-sm text-muted-foreground ml-2">({hotel.rating} / 5)</span>
          </div>
          <p className="text-foreground text-lg mb-6 leading-relaxed">{hotel.description}</p>
          
          {hotel.facilities && hotel.facilities.length > 0 && (
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-foreground mb-2">Fasilitas Unggulan:</h3>
              <div className="flex flex-wrap gap-2">
                {hotel.facilities.map(fac => (<Badge key={fac} variant="secondary">{fac}</Badge>))}
              </div>
            </div>
          )}

          <Card className="bg-muted/30 p-4 rounded-lg mb-6 border-border">
            <CardHeader className="p-0 pb-3"><CardTitle className="text-xl text-foreground">Pesan Sekarang</CardTitle></CardHeader>
            <CardContent className="p-0 grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="checkInDate">Tanggal Check-in</Label>
                <Input type="date" id="checkInDate" value={checkInDate} min={new Date().toISOString().split('T')[0]} onChange={(e: ChangeEvent<HTMLInputElement>) => setCheckInDate(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="numNights">Jumlah Malam</Label>
                <Input type="number" id="numNights" value={numNights} onChange={(e: ChangeEvent<HTMLInputElement>) => setNumNights(parseInt(e.target.value))} min="1" className="mt-1" />
              </div>
            </CardContent>
             <p className="text-2xl font-bold text-accent my-4">Total Estimasi: Rp {(hotel.pricePerNight * numNights).toLocaleString('id-ID')}</p>
          </Card>

          <div className="flex flex-wrap gap-4">
            <Button onClick={() => { if (!currentUser || currentUser.isAnonymous) { toast({ description: "Silakan login untuk memesan." }); router.push('/auth'); } else { setIsBookingModalOpen(true); }}} disabled={bookingLoading} size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[180px]">
              Pesan Hotel Ini
            </Button>
            <Button onClick={handleGenerateActivityRecommendation} variant="outline" size="lg" className="min-w-[180px]">
              <Sparkles className="mr-2 h-5 w-5 text-accent" /> Rekomendasi Aktivitas (AI)
            </Button>
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="Konfirmasi Pemesanan Hotel">
        <p className="text-foreground mb-2">Anda akan memesan: <strong>{hotel.name}</strong></p>
        <p className="text-foreground mb-2">Check-in: <strong>{new Date(checkInDate).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></p>
        <p className="text-foreground mb-2">Jumlah Malam: <strong>{numNights}</strong></p>
        <p className="text-foreground mb-4 text-lg">Total Harga: <strong>Rp {(hotel.pricePerNight * numNights).toLocaleString('id-ID')}</strong></p>
        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={() => setIsBookingModalOpen(false)} disabled={bookingLoading}>Batal</Button>
          <Button onClick={handleBookHotel} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={bookingLoading}>
            {bookingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {bookingLoading ? 'Memesan...' : 'Ya, Pesan Sekarang'}
          </Button>
        </div>
      </Modal>
      
      <Modal isOpen={isGeminiModalOpen} onClose={() => setIsGeminiModalOpen(false)} title="✨ Rekomendasi dari AI" size="lg">
        {geminiLoading && <div className="flex flex-col justify-center items-center py-10"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="ml-4 text-muted-foreground mt-4">AI sedang mencari rekomendasi...</p></div>}
        {!geminiLoading && geminiContent && ( <div className="prose prose-sm sm:prose lg:prose-lg xl:prose-xl max-w-none text-foreground"> <h4 className="text-lg font-semibold mb-3">Rekomendasi Aktivitas di Sekitar {hotel.location}:</h4> <div dangerouslySetInnerHTML={{ __html: geminiContent.replace(/\n/g, '<br />') }} /></div> )}
        {!geminiLoading && !geminiContent && <p className="text-muted-foreground">Tidak ada konten yang dihasilkan.</p>}
      </Modal>
    </div>
  );
};

export default HotelDetailPage;
