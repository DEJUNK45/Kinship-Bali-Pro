
"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, CurrentUser } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut, User, ShoppingBag, ChevronDown, HelpCircle, Building, Car, Ticket, MapPinned, SunMedium } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";


interface NavbarProps {
  openHelpdeskModal: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ openHelpdeskModal }) => {
  const { currentUser, logout } = useAuth();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/');
    } catch (error) {
      console.error("Error logging out:", error);
      // Potentially show a toast message for logout error
    }
  };

  const getUserShortName = () => {
    if (currentUser) {
      if (currentUser.displayName) { return currentUser.displayName; }
      if (currentUser.email) { return currentUser.email.split('@')[0]; }
    }
    return 'Profil';
  };
  
  const commonLinkClasses = "hover:text-accent-foreground transition-colors px-3 py-2 rounded-md text-sm font-medium";
  const mobileLinkClasses = "block px-3 py-2 rounded-md text-base font-medium text-foreground hover:bg-accent hover:text-accent-foreground";

  return (
    <nav className="bg-primary text-primary-foreground shadow-lg sticky top-0 z-40">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold hover:opacity-80 transition-opacity">
              Kinship Bali
            </Link>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-1">
              <Link href="/" className={commonLinkClasses}>Beranda</Link>
              <Link href="/tours" className={commonLinkClasses}><MapPinned className="inline-block mr-1 h-4 w-4" />Tur</Link>
              <Link href="/shuttle" className={commonLinkClasses}><Car className="inline-block mr-1 h-4 w-4" />Shuttle</Link>
              <Link href="/hotels" className={commonLinkClasses}><Building className="inline-block mr-1 h-4 w-4" />Hotel</Link>
              <Link href="/car-rentals" className={commonLinkClasses}><Car className="inline-block mr-1 h-4 w-4" />Sewa Mobil</Link>
              <Link href="/experiences" className={commonLinkClasses}><Ticket className="inline-block mr-1 h-4 w-4" />Tiket</Link>

              {currentUser && !currentUser.isAnonymous ? (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className={`${commonLinkClasses} flex items-center`}>
                        <ShoppingBag className="inline-block mr-1 h-4 w-4" />Pesanan Saya <ChevronDown className="ml-1 h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-popover text-popover-foreground">
                      <DropdownMenuItem asChild><Link href="/my-bookings/tours" className="w-full">Pesanan Tur</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href="/my-bookings/shuttle" className="w-full">Pesanan Shuttle</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href="/my-bookings/hotels" className="w-full">Pesanan Hotel</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href="/my-bookings/car-rentals" className="w-full">Pesanan Mobil</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href="/my-bookings/experiences" className="w-full">Pesanan Tiket</Link></DropdownMenuItem>
                       {currentUser.role === 'admin' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild><Link href="/admin" className="w-full text-primary">Dasbor Admin</Link></DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                       <Button variant="ghost" className={`${commonLinkClasses} flex items-center`}>
                        <User className="inline-block mr-1 h-4 w-4" />{getUserShortName()} <ChevronDown className="ml-1 h-4 w-4" />
                       </Button>
                    </DropdownMenuTrigger>
                     <DropdownMenuContent align="end" className="bg-popover text-popover-foreground">
                        <DropdownMenuItem asChild><Link href="/profile">Profil Saya</Link></DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="text-destructive-foreground bg-destructive hover:bg-destructive/90 cursor-pointer">
                           <LogOut className="mr-2 h-4 w-4" /> Keluar
                        </DropdownMenuItem>
                     </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground font-semibold py-2 px-4 rounded-lg shadow transition-transform transform hover:scale-105 text-sm">
                  <Link href="/auth">Masuk/Daftar</Link>
                </Button>
              )}
              <Button onClick={openHelpdeskModal} variant="ghost" size="icon" title="Bantuan" className="ml-2 text-primary-foreground hover:text-accent-foreground">
                <HelpCircle className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <div className="-mr-2 flex md:hidden">
            <Button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              variant="ghost"
              size="icon"
              className="inline-flex items-center justify-center p-2 rounded-md text-primary-foreground hover:text-accent-foreground focus:outline-none"
              aria-controls="mobile-menu"
              aria-expanded={isMobileMenuOpen}
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              ) : (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
              )}
            </Button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden absolute w-full bg-primary/95 backdrop-blur-sm shadow-lg z-30" id="mobile-menu">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link href="/" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Beranda</Link>
            <Link href="/tours" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Tur</Link>
            <Link href="/shuttle" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Shuttle</Link>
            <Link href="/hotels" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Hotel</Link>
            <Link href="/car-rentals" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Sewa Mobil</Link>
            <Link href="/experiences" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Tiket</Link>
            
            {currentUser && !currentUser.isAnonymous ? (
              <>
                <Link href="/my-bookings/tours" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Pesanan Tur</Link>
                <Link href="/my-bookings/shuttle" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Pesanan Shuttle</Link>
                <Link href="/my-bookings/hotels" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Pesanan Hotel</Link>
                <Link href="/my-bookings/car-rentals" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Pesanan Mobil</Link>
                <Link href="/my-bookings/experiences" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Pesanan Tiket</Link>
                {currentUser.role === 'admin' && <Link href="/admin" className={`${mobileLinkClasses} text-accent`} onClick={()=>setIsMobileMenuOpen(false)}>Dasbor Admin</Link>}
                <Link href="/profile" className={mobileLinkClasses} onClick={()=>setIsMobileMenuOpen(false)}>Profil ({getUserShortName()})</Link>
                <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className={`${mobileLinkClasses} text-destructive-foreground bg-destructive w-full text-left`}>Keluar</button>
              </>
            ) : (
              <Link href="/auth" className={`${mobileLinkClasses} bg-accent text-accent-foreground`} onClick={()=>setIsMobileMenuOpen(false)}>Masuk/Daftar</Link>
            )}
             <button onClick={() => {openHelpdeskModal(); setIsMobileMenuOpen(false);}} className={`${mobileLinkClasses} flex items-center`}><HelpCircle className="mr-2 h-5 w-5" /> Bantuan</button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
