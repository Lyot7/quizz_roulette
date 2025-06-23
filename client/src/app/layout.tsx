import '../styles/globals.css';
import type { ReactNode } from 'react';
import { SocketProvider } from '@/context/SocketContext';
import { ToastProvider } from '@/components/Toast';
import NetworkStatusHandler from './NetworkStatusHandler';
// import RegisterServiceWorker from '@/components/RegisterServiceWorker';
import ConnectionStatus from '@/components/ConnectionStatus';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Roulette Russe Quiz',
  description: 'Un quiz multijoueur avec une touche de roulette russe',
  icons: {
    icon: '/favicon.ico',
    // apple: '/icons/favicon-for-public/web-app-manifest-192x192.png',
  },
  // manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        {/* <link rel="manifest" href="/manifest.json" /> */}
        {/* <meta name="theme-color" content="#2563eb" /> */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        {/* <link rel="apple-touch-icon" href="/icons/favicon-for-public/web-app-manifest-192x192.png" /> */}
      </head>
      <body className="bg-neutral-50 min-h-screen">
        <ToastProvider>
          <SocketProvider>
            <NetworkStatusHandler />
            <ConnectionStatus />
            {children}
            {/* <RegisterServiceWorker /> */}
          </SocketProvider>
        </ToastProvider>
      </body>
    </html>
  );
} 