import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { AccountStatusBanner } from '@/components/AccountStatusBanner';
import { FontLoader } from '@/components/FontLoader';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SerpentBackdrop } from '@/components/SerpentBackdrop';

export const metadata: Metadata = {
  title: 'InterXI FC · Milano Eternal | Clubes Pro',
  description:
    'Plataforma oficial de InterXI FC. Historia, trofeos, ligas, partidos en vivo y telemetría individual.',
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
          <SerpentBackdrop />
          <Navbar />
          <main className="relative z-10 flex-1 pt-16 sm:pt-20">
            <AccountStatusBanner />
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
