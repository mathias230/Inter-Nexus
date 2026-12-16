import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { AccountStatusBanner } from '@/components/AccountStatusBanner';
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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="relative flex min-h-full flex-col bg-[#07080b] text-[#f4f4f6]">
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
