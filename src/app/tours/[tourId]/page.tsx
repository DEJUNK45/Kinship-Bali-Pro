"use client";

import React, { useState, useEffect, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth, CurrentUser } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import Modal from '@/components/custom/Modal';
import { useToast } from "@/hooks/use-toast";
import { db as firebaseDb } from '@/lib/firebase';
import { doc, getDoc, collection, addDoc, Timestamp, query, orderBy, onSnapshot } from 'firebase/firestore';
import { APP_ID_FIRESTORE } from '@/lib/constants';
import { generateTourItinerary, TourItineraryInput } from '@/ai/flows/tour-itinerary-generator';
import { ArrowLeft, Star, Loader2, AlertTriangle, MessageSquare, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface Tour {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: string;
  includes?: string[];
  imageUrl: string;
  availability: 'available' | 'limited' | 'unavailable';
  guideName?: string;
}

interface Review {
    id: string;
    userId: string;
    userName: string;
    userPhotoURL?: string;
    rating: number;
    comment: string;
    createdAt: Timestamp;
}

const TourDetailPage = () => {
  const params = useParams();
  const tourId = params.tourId as string;
  const router = useRouter();
  const { currentUser, userId } = useAuth();
  const { toast } = useToast();

  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);
  const [geminiContent, setGeminiContent] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [userRating, setUserRating] = useState(0);
  const [userComment, setUserComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!firebaseDb || !tourId) {
      setError("Detail tur tidak ditemukan atau database tidak siap.");
      setLoading(false);
      return;
    }
    let isMounted = true;

    const fetchTourDetail = async () => {
      try {
        const tourDocRef = doc(firebaseDb, `/artifacts/${APP_ID_FIRESTORE}/public/data/tours`, tourId);
        const docSnap = await getDoc(tourDocRef);
        if (isMounted) {
          if (docSnap.exists()) {
            setTour({ id: docSnap.id, ...docSnap.data() } as Tour);
          } else {
            setError("Tur tidak ditemukan.");
            toast({ title: "Error", description: "Tur tidak ditemukan.", variant: "destructive" });
          }
        }
      } catch (err: any) {
        console.error("Error fetching tour detail:", err);
        if (isMounted) {
          setError("Gagal memuat detail tur.");
          toast({ title: "Error", description: `Gagal memuat detail tur: ${err.message}`, variant: "destructive" });
        }
      }
      if (isMounted) setLoading(false);
    };

    const fetchReviews = () => {
        if (!firebaseDb || !tourId) return;
        if(isMounted) setLoadingReviews(true);
        try {
            const reviewsPath = `/artifacts/${APP_ID_FIRESTORE}/public/data/tours/${tourId}/reviews`;
            const q = query(collection(firebaseDb, reviewsPath), orderBy("createdAt", "desc"));
            const unsubscribeReviews = onSnapshot(q, (querySnapshot) => {
                if(isMounted){
                    const reviewsData = querySnapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Review));
                    setReviews(reviewsData);
                    setLoadingReviews(false);
                }
            }, (err) => {
                console.error("Error fetching reviews: ", err);
                if(isMounted){
                    toast({title: "Error Ulasan", description: "Gagal memuat ulasan: " + err.message, variant: 'destructive'});
                    setLoadingReviews(false);
                }
            });
            return unsubscribeReviews;
        } catch (err: any) {
            console.error("Error setting up reviews listener: ", err);
             if(isMounted){
                toast({title: "Error Ulasan", description: "Kesalahan saat mengambil ulasan.", variant: 'destructive'});
                setLoadingReviews(false);
            }
        }
    };

    fetchTourDetail();
    const unsubscribeReviews = fetchReviews();

    return () => {
      isMounted = false;
      if (unsubscribeReviews && typeof unsubscribeReviews === 'function') {
        unsubscribeReviews();
      }
    };
  }, [tourId, toast]);

  const handleBookTour = async () => {
    if (!currentUser || currentUser.isAnonymous) {
      toast({ title: "Login Diperlukan", description: "Anda harus login untuk memesan tur.", variant: "default" });
      router.push('/auth');
      return;
    }
    if (!tour || !userId) {
      toast({ title: "Error", description: "Detail tur atau user ID tidak tersedia.", variant: "destructive" });
      return;
    }
    if (tour.availability === 'unavailable') {
      toast({ title: "Tur Tidak Tersedia", description: "Tur ini sedang tidak tersedia.", variant: "default" });
      return;
    }
    setBookingLoading(true);
    try {
      const bookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/tourBookings`;
      await addDoc(collection(firebaseDb, bookingsCollectionPath), {
        userId: userId,
        tourId: tour.id,
        tourTitle: tour.title,
        tourPrice: tour.price,
        bookingDate: Timestamp.now(),
        status: 'pending',
        guideName: tour.guideName || 'Akan dikonfirmasi',
        customerName: currentUser.displayName || currentUser.email,
        customerEmail: currentUser.email,
        type: 'tour'
      });
      toast({ title: "Sukses", description: `Tur "${tour.title}" berhasil diminta!`, variant: "default" });
      setIsBookingModalOpen(false);
      router.push('/my-bookings/tours');
    } catch (err: any) {
      console.error("Error creating tour booking:", err);
      toast({ title: "Gagal", description: `Gagal membuat pemesanan tur: ${err.message}`, variant: "destructive" });
    }
    setBookingLoading(false);
  };

  const handleGenerateItinerary = async () => {
    if (!tour) return;
    setIsGeminiModalOpen(true);
    setGeminiLoading(true);
    setGeminiContent('');
    
    const itineraryInput: TourItineraryInput = {
        tourTitle: tour.title,
        tourDescription: tour.description,
        tourDuration: tour.duration,
        userPreferences: "Berikan itinerary yang menarik dan mudah diikuti, fokus pada pengalaman lokal jika memungkinkan." // Default preferences
    };

    try {
        const result = await generateTourItinerary(itineraryInput);
        setGeminiContent(result.itinerary);
    } catch (error: any) {
        console.error("Error generating itinerary:", error);
        setGeminiContent(`Gagal membuat itinerary: ${error.message || "Terjadi kesalahan pada AI."}`);
        toast({ title: "AI Error", description: "Gagal membuat itinerary.", variant: "destructive" });
    }
    setGeminiLoading(false);
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.isAnonymous) {
        toast({title: "Login Diperlukan", description: "Anda harus login untuk memberikan ulasan.", variant: "default"});
        router.push('/auth');
        return;
    }
    if (userRating === 0) {
        toast({title: "Rating Diperlukan", description: "Mohon berikan rating bintang.", variant: "default"});
        return;
    }
    if (!userComment.trim()) {
        toast({title: "Komentar Diperlukan", description: "Mohon tulis komentar ulasan Anda.", variant: "default"});
        return;
    }
    if (!userId) {
        toast({title: "Error", description: "User ID tidak ditemukan.", variant: "destructive"});
        return;
    }
    setSubmittingReview(true);
    try {
        const reviewsPath = `/artifacts/${APP_ID_FIRESTORE}/public/data/tours/${tourId}/reviews`;
        await addDoc(collection(firebaseDb, reviewsPath), {
            userId: userId,
            userName: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : "Pengguna Anonim"),
            userPhotoURL: currentUser.photoURL || `https://placehold.co/50x50.png`,
            rating: userRating,
            comment: userComment,
            createdAt: Timestamp.now()
        });
        toast({title: "Sukses", description: "Ulasan Anda berhasil dikirim!", variant: "default"});
        setUserRating(0);
        setUserComment('');
    } catch (err: any) {
        console.error("Error submitting review: ", err);
        toast({title: "Gagal", description: "Gagal mengirim ulasan: " + err.message, variant: 'destructive'});
    }
    setSubmittingReview(false);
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
        <Button onClick={() => router.push('/tours')} className="mt-4">Kembali ke Daftar Tur</Button>
      </div>
    );
  }
  
  if (!tour) {
    return (
      <div className="container mx-auto p-6 text-center text-muted-foreground">
        <p className="text-xl">Detail tur tidak ditemukan.</p>
        <Button onClick={() => router.push('/tours')} className="mt-4">Kembali ke Daftar Tur</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Button onClick={() => router.push('/tours')} variant="outline" className="mb-6">
        <ArrowLeft className="w-5 h-5 mr-2" />Kembali ke Daftar Tur
      </Button>
      <Card className="overflow-hidden shadow-xl">
        <Image
          src={tour.imageUrl || `https://placehold.co/800x400.png`}
          alt={tour.title}
          width={800}
          height={400}
          className="w-full h-72 md:h-96 object-cover"
          data-ai-hint={getAiHintForTour(tour.title)}
          priority
          onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/800x400/CBD5E0/4A5568?text=Not+Found`; }}
        />
        <CardContent className="p-6 md:p-10">
          <h1 className="text-3xl md:text-4xl font-bold text-primary mb-4">{tour.title}</h1>
          <p className="text-muted-foreground text-lg mb-6 leading-relaxed">{tour.description}</p>
          
          <div className="grid md:grid-cols-2 gap-x-8 gap-y-6 mb-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">Detail Tur:</h3>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li><strong>Harga:</strong> Rp {tour.price.toLocaleString('id-ID')}</li>
                <li><strong>Durasi:</strong> {tour.duration}</li>
                <li><strong>Pemandu:</strong> {tour.guideName || 'Akan Dikonfirmasi'}</li>
                <li><strong>Ketersediaan:</strong> 
                  <span className={`ml-2 font-semibold ${
                    tour.availability === 'available' ? 'text-green-600' :
                    tour.availability === 'limited' ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {tour.availability === 'available' ? 'Tersedia' :
                     tour.availability === 'limited' ? 'Terbatas' : 'Tidak Tersedia'}
                  </span>
                </li>
              </ul>
            </div>
            {tour.includes && tour.includes.length > 0 && (
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-2">Termasuk Dalam Tur:</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  {tour.includes.map((item, index) => (<li key={index}>{item}</li>))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 mb-10">
            <Button
              onClick={() => {
                if (!currentUser || currentUser.isAnonymous) {
                  toast({ title: "Login Diperlukan", description: "Silakan login untuk memesan.", variant: "default" });
                  router.push('/auth');
                } else if (tour.availability === 'unavailable') {
                  toast({ title: "Tur Tidak Tersedia", description: "Tur ini tidak tersedia untuk dipesan.", variant: "default" });
                } else {
                  setIsBookingModalOpen(true);
                }
              }}
              disabled={tour.availability === 'unavailable' || bookingLoading}
              size="lg"
              className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[200px]"
            >
              {bookingLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
              {bookingLoading ? 'Memproses...' : 'Pesan Tur Ini Sekarang'}
            </Button>
            <Button onClick={handleGenerateItinerary} variant="outline" size="lg" className="min-w-[200px]">
              <Sparkles className="mr-2 h-5 w-5 text-accent" /> Buat Itinerary Kustom (AI)
            </Button>
          </div>

          {/* Review Section */}
          <div className="border-t border-border pt-8">
            <h3 className="text-2xl font-semibold text-foreground mb-6 flex items-center">
              <MessageSquare className="mr-2 h-6 w-6 text-primary" /> Ulasan Pengguna
            </h3>
            {currentUser && !currentUser.isAnonymous && (
              <Card className="mb-8 shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">Berikan Ulasan Anda</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div>
                      <span className="text-sm font-medium text-foreground mr-2">Rating Anda:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Button key={star} type="button" variant="ghost" size="icon" onClick={() => setUserRating(star)} className={`text-2xl focus:outline-none p-1 h-auto ${star <= userRating ? 'text-yellow-400 hover:text-yellow-500' : 'text-muted-foreground hover:text-yellow-300'}`}>
                           <Star fill={star <= userRating ? "currentColor" : "none"} className="w-6 h-6"/>
                        </Button>
                      ))}
                    </div>
                    <Textarea value={userComment} onChange={(e) => setUserComment(e.target.value)} placeholder="Tulis komentar Anda di sini..." rows={3} />
                    <Button type="submit" disabled={submittingReview} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                      {submittingReview && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
            {loadingReviews && <div className="flex justify-center py-4"><Loader2 className="h-8 w-8 animate-spin text-primary" /> <span className="ml-2 text-muted-foreground">Memuat ulasan...</span></div>}
            {!loadingReviews && reviews.length === 0 && <p className="text-muted-foreground">Belum ada ulasan untuk tur ini.</p>}
            {!loadingReviews && reviews.length > 0 && (
              <div className="space-y-6">
                {reviews.map(review => (
                  <Card key={review.id} className="shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start mb-2">
                        <Avatar className="h-10 w-10 mr-3">
                           <AvatarImage src={review.userPhotoURL || `https://placehold.co/40x40.png`} alt={review.userName}/>
                           <AvatarFallback>{(review.userName || 'U').charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-grow">
                          <p className="font-semibold text-foreground">{review.userName}</p>
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />)}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground ml-auto whitespace-nowrap">{new Date(review.createdAt.seconds * 1000).toLocaleDateString('id-ID')}</p>
                      </div>
                      <p className="text-foreground whitespace-pre-wrap text-sm">{review.comment}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="Konfirmasi Pemesanan Tur">
        <p className="text-foreground mb-4">Anda akan memesan tur: <strong>{tour.title}</strong>.</p>
        <p className="text-foreground mb-1">Harga: <strong>Rp {tour.price.toLocaleString('id-ID')}</strong></p>
        <p className="text-foreground mb-6">Pemandu: <strong>{tour.guideName || 'Akan dikonfirmasi'}</strong></p>
        <p className="text-sm text-muted-foreground mb-4">Status pemesanan akan menjadi "Menunggu Konfirmasi".</p>
        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={() => setIsBookingModalOpen(false)} disabled={bookingLoading}>Batal</Button>
          <Button onClick={handleBookTour} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={bookingLoading}>
            {bookingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {bookingLoading ? 'Memesan...' : 'Ya, Pesan Sekarang'}
          </Button>
        </div>
      </Modal>
      
      <Modal isOpen={isGeminiModalOpen} onClose={() => setIsGeminiModalOpen(false)} title="✨ Itinerary Kustom (Dibuat oleh AI)" size="lg">
        {geminiLoading && (
          <div className="flex flex-col justify-center items-center py-10">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-4 text-muted-foreground mt-4">AI sedang membuat itinerary...</p>
          </div>
        )}
        {!geminiLoading && geminiContent && (
          <div className="prose prose-sm sm:prose lg:prose-lg xl:prose-xl max-w-none text-foreground">
            <h4 className="text-lg font-semibold mb-3">Saran Itinerary untuk: {tour.title}</h4>
            <div dangerouslySetInnerHTML={{ __html: geminiContent.replace(/\n/g, '<br />') }} />
          </div>
        )}
         {!geminiLoading && !geminiContent && <p className="text-muted-foreground">Tidak ada konten yang dihasilkan.</p>}
      </Modal>
    </div>
  );
};

export default TourDetailPage;
