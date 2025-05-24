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
import { Badge } from '@/components/ui/badge';

interface Experience {
    id: string; name: string; location: string; price: number; imageUrl: string; category: string; description: string; duration: string;
}
const mockExperiences: Experience[] = [ /* Same as in ExperiencesListPage */ 
    { id: 'exp-001', name: 'Bali Zoo Explorer', location: 'Gianyar, Bali', price: 350000, imageUrl: 'https://placehold.co/600x400.png', category: 'Taman Satwa', description: 'Jelajahi keanekaragaman satwa eksotis di Bali Zoo. Cocok untuk keluarga!', duration: 'Setengah Hari' },
    { id: 'exp-002', name: 'Bali Safari & Marine Park - Jungle Hopper', location: 'Gianyar, Bali', price: 750000, imageUrl: 'https://placehold.co/600x400.png', category: 'Taman Safari', description: 'Petualangan safari tak terlupakan, lihat satwa liar dari dekat dan nikmati pertunjukan menakjubkan.', duration: 'Sehari Penuh' },
    { id: 'exp-003', name: 'Waterbom Bali Day Pass', location: 'Kuta, Bali', price: 550000, imageUrl: 'https://placehold.co/600x400.png', category: 'Waterpark', description: 'Rasakan keseruan berbagai wahana air kelas dunia di Waterbom Bali.', duration: 'Sehari Penuh' },
    { id: 'exp-004', name: 'Tari Kecak Uluwatu & Sunset', location: 'Uluwatu, Bali', price: 150000, imageUrl: 'https://placehold.co/600x400.png', category: 'Budaya & Pertunjukan', description: 'Saksikan pertunjukan Tari Kecak yang magis dengan latar belakang matahari terbenam di Pura Uluwatu.', duration: 'Sore Hari' },
];


const ExperienceDetailPage = () => {
    const params = useParams();
    const experienceId = params.experienceId as string;
    const router = useRouter();
    const { currentUser, userId } = useAuth();
    const { toast } = useToast();

    const [experience, setExperience] = useState<Experience | null>(null);
    const [loading, setLoading] = useState(true);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        const foundExp = mockExperiences.find(e => e.id === experienceId);
        if (foundExp) {
            setExperience(foundExp);
        } else {
            toast({ title: "Error", description: "Tiket pengalaman tidak ditemukan.", variant: "destructive" });
            router.push('/experiences');
        }
        setLoading(false);
    }, [experienceId, router, toast]);

    const handleBookExperience = async () => {
        if (!currentUser || currentUser.isAnonymous) {
            toast({ title: "Login Diperlukan", description: "Anda harus login untuk memesan tiket.", variant: "default" });
            router.push('/auth');
            return;
        }
        if (!experience || !userId) {
            toast({ title: "Error", description: "Detail tiket atau user ID tidak tersedia.", variant: "destructive" });
            return;
        }
        if (quantity <= 0) {
            toast({ title: "Input Salah", description: "Jumlah tiket harus lebih dari 0.", variant: "default" });
            return;
        }
        if (!visitDate) {
            toast({ title: "Input Salah", description: "Tanggal kunjungan harus diisi.", variant: "default" });
            return;
        }

        setBookingLoading(true);
        try {
            const expBookingsCollectionPath = `/artifacts/${APP_ID_FIRESTORE}/users/${userId}/experienceBookings`;
            await addDoc(collection(firebaseDb, expBookingsCollectionPath), {
                userId: userId, experienceId: experience.id, experienceName: experience.name,
                pricePerTicket: experience.price, quantity: quantity, visitDate: Timestamp.fromDate(new Date(visitDate)),
                totalPrice: experience.price * quantity, bookingDate: Timestamp.now(), status: 'pending_payment',
                customerName: currentUser.displayName || currentUser.email, customerEmail: currentUser.email, type: 'experience_ticket'
            });
            toast({ title: "Sukses", description: `Tiket "${experience.name}" (${quantity} buah) berhasil diminta!`, variant: "default" });
            setIsBookingModalOpen(false);
            router.push('/my-bookings/experiences');
        } catch (err: any) {
            console.error("Error creating experience booking:", err);
            toast({ title: "Gagal", description: `Gagal membuat pemesanan tiket: ${err.message}`, variant: "destructive" });
        }
        setBookingLoading(false);
    };
    
    const getAiHintForExperience = (category: string, name: string) => {
      if (category.toLowerCase().includes("satwa") || name.toLowerCase().includes("zoo")) return "zoo animal";
      if (category.toLowerCase().includes("safari")) return "safari park";
      if (category.toLowerCase().includes("waterpark")) return "waterpark slide";
      if (category.toLowerCase().includes("budaya") || name.toLowerCase().includes("kecak")) return "bali dance";
      return "bali attraction";
    }

    if (loading) {
        return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
    }
    if (!experience) {
        return <div className="container mx-auto p-6 text-center text-destructive"><AlertTriangle className="h-12 w-12 mx-auto mb-4" /><p className="text-xl">Detail tiket pengalaman tidak tersedia.</p><Button onClick={() => router.push('/experiences')} className="mt-4">Kembali</Button></div>;
    }

    return (
        <div className="container mx-auto p-6">
            <Button onClick={() => router.push('/experiences')} variant="outline" className="mb-6">
                <ArrowLeft className="w-5 h-5 mr-2" /> Kembali ke Daftar Tiket
            </Button>
            <Card className="overflow-hidden shadow-xl">
                <Image
                    src={experience.imageUrl || `https://placehold.co/800x400.png`}
                    alt={experience.name}
                    width={800}
                    height={400}
                    className="w-full h-72 md:h-96 object-cover"
                    data-ai-hint={getAiHintForExperience(experience.category, experience.name)}
                    priority
                    onError={(e) => { (e.target as HTMLImageElement).src = `https://placehold.co/800x400/CBD5E0/4A5568?text=Not+Found`; }}
                />
                <CardContent className="p-6 md:p-10">
                    <Badge variant="secondary" className="mb-3 bg-pink-100 text-pink-700 border-pink-300">{experience.category}</Badge>
                    <h1 className="text-3xl md:text-4xl font-bold text-primary mb-2">{experience.name}</h1>
                    <p className="text-md text-muted-foreground mb-1">Lokasi: {experience.location}</p>
                    <p className="text-md text-muted-foreground mb-4">Durasi: {experience.duration}</p>
                    <p className="text-foreground text-lg mb-6 leading-relaxed">{experience.description}</p>
                    
                    <Card className="bg-muted/30 p-4 rounded-lg mb-6 border-border">
                       <CardHeader className="p-0 pb-3"><CardTitle className="text-xl text-foreground">Pesan Tiket</CardTitle></CardHeader>
                       <CardContent className="p-0 grid sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="visitDate">Tanggal Kunjungan</Label>
                                <Input type="date" id="visitDate" value={visitDate} min={new Date().toISOString().split('T')[0]} onChange={(e: ChangeEvent<HTMLInputElement>) => setVisitDate(e.target.value)} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="quantity">Jumlah Tiket</Label>
                                <Input type="number" id="quantity" value={quantity} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuantity(parseInt(e.target.value))} min="1" className="mt-1" />
                            </div>
                        </CardContent>
                        <p className="text-xl font-semibold text-foreground my-3">Harga per Tiket: Rp {experience.price.toLocaleString('id-ID')}</p>
                        <p className="text-2xl font-bold text-accent my-4">Total Estimasi: Rp {(experience.price * quantity).toLocaleString('id-ID')}</p>
                    </Card>
                    <Button 
                        onClick={() => { if (!currentUser || currentUser.isAnonymous) { toast({ description: "Silakan login untuk memesan." }); router.push('/auth'); } else { setIsBookingModalOpen(true); }}} 
                        disabled={bookingLoading} 
                        size="lg"
                        className="w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                        Pesan Tiket Ini
                    </Button>
                </CardContent>
            </Card>
            <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="Konfirmasi Pemesanan Tiket">
                <p className="text-foreground mb-2">Anda akan memesan: <strong>{experience.name}</strong></p>
                <p className="text-foreground mb-2">Tanggal Kunjungan: <strong>{new Date(visitDate).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></p>
                <p className="text-foreground mb-2">Jumlah Tiket: <strong>{quantity}</strong></p>
                <p className="text-foreground mb-4 text-lg">Total Harga: <strong>Rp {(experience.price * quantity).toLocaleString('id-ID')}</strong></p>
                <div className="flex justify-end space-x-3">
                    <Button variant="outline" onClick={() => setIsBookingModalOpen(false)} disabled={bookingLoading}>Batal</Button>
                    <Button onClick={handleBookExperience} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={bookingLoading}>
                        {bookingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {bookingLoading ? 'Memproses...' : 'Ya, Pesan Sekarang'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default ExperienceDetailPage;
