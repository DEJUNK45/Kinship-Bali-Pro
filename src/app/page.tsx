"use client";

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { MapPinned, Car, Building, Ticket, ShieldCheck, Clock, Heart } from 'lucide-react';

const HomePage = () => {
  const { currentUser } = useAuth();

  const getUserShortName = () => {
    if (currentUser) {
      if (currentUser.displayName) { return currentUser.displayName; }
      if (currentUser.email) { return currentUser.email.split('@')[0]; }
    }
    return 'Tamu';
  };

  const serviceButtons = [
    { href: '/tours', label: 'Tur & Wisata', Icon: MapPinned, className: "bg-primary hover:bg-primary/90 text-primary-foreground" },
    { href: '/shuttle', label: 'Pesan Shuttle', Icon: Car, className: "bg-purple-500 hover:bg-purple-600 text-white" },
    { href: '/hotels', label: 'Cari Hotel', Icon: Building, className: "bg-teal-500 hover:bg-teal-600 text-white" },
    { href: '/car-rentals', label: 'Sewa Mobil', Icon: Car, className: "bg-orange-500 hover:bg-orange-600 text-white" },
    { href: '/experiences', label: 'Tiket Pengalaman', Icon: Ticket, className: "bg-pink-500 hover:bg-pink-600 text-white col-span-2 sm:col-span-1 lg:col-span-1" },
  ];

  const featureCards = [
    { Icon: ShieldCheck, title: "Lengkap & Terpadu", description: "Tur, shuttle, hotel, sewa mobil, hingga tiket atraksi dalam satu platform.", iconColor: "text-primary" },
    { Icon: Clock, title: "Pemesanan Mudah & Cepat", description: "Proses booking yang simpel dan aman untuk semua layanan.", iconColor: "text-purple-500" },
    { Icon: Heart, title: "Layanan Terbaik & Terpercaya", description: "Mitra profesional dan dukungan pelanggan yang siap membantu.", iconColor: "text-pink-500" },
  ];

  return (
    <div className="container mx-auto p-0 sm:p-6 text-center">
      <header className="bg-gradient-to-r from-primary via-purple-600 to-pink-600 text-white py-16 sm:py-20 px-6 rounded-b-lg sm:rounded-lg shadow-xl mb-12 transform transition-all duration-500 hover:scale-[1.02]">
        <h1 className="text-4xl sm:text-5xl font-bold mb-4 animate-fade-in-down">Selamat Datang di Kinship Bali!</h1>
        <p className="text-lg sm:text-xl mb-8 animate-fade-in-up">Semua Kebutuhan Perjalanan Anda di Bali, dalam Satu Aplikasi.</p>
        {currentUser && !currentUser.isAnonymous && (
          <p className="text-lg mb-6 animate-fade-in-up">Halo, {getUserShortName()}!</p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 max-w-4xl mx-auto">
          {serviceButtons.map(({ href, label, Icon, className }) => (
            <Button key={href} asChild className={`${className} font-semibold py-3 px-4 rounded-lg shadow-md hover:shadow-lg transition-all text-xs sm:text-sm transform hover:scale-105 h-auto min-h-[60px] flex flex-col justify-center items-center`}>
              <Link href={href}>
                <Icon className="h-5 w-5 mb-1 sm:h-6 sm:w-6" />
                {label}
              </Link>
            </Button>
          ))}
        </div>
      </header>

      <section className="mb-12 px-4">
        <h2 className="text-3xl font-semibold text-foreground mb-8">Mengapa Memilih Kinship Bali?</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {featureCards.map(({ Icon, title, description, iconColor }) => (
            <div key={title} className="bg-card p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow transform hover:-translate-y-1">
              <Icon className={`w-16 h-16 ${iconColor} mx-auto mb-4`} strokeWidth={1.5} />
              <h3 className="text-xl font-semibold text-card-foreground mb-2">{title}</h3>
              <p className="text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
