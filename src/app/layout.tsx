import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { AccountStatusBanner } from '@/components/AccountStatusBanner';
import { FontLoader } from '@/components/FontLoader';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SerpentBackdrop } from '@/components/SerpentBackdrop';
import { RealtimeSync } from '@/components/RealtimeSync';

export const metadata: Metadata = {
  title: 'InterXI FC · Milano Eternal | Clubes Pro',
  description:
    'Plataforma oficial de InterXI FC. Historia, trofeos, ligas, partidos en vivo y telemetría individual.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark h-full antialiased">
      <body className="relative flex min-h-full flex-col bg-[#07080b] text-[#f4f4f6]">
        <FontLoader />
        <AuthProvider>
          <RealtimeSync />
          <SerpentBackdrop />
          <Navbar />
          <main className="relative z-10 w-full flex-1 overflow-x-clip pt-16 sm:pt-20">
            <AccountStatusBanner />
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
