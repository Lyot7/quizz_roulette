import '../styles/globals.css';
import type { ReactNode } from 'react';
import { SocketProvider } from '@/context/SocketContext';
import NetworkStatusHandler from './NetworkStatusHandler';
import RegisterServiceWorker from '@/components/RegisterServiceWorker';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#2563eb" />
      </head>
      <body className="bg-neutral-50 min-h-screen">
        <SocketProvider>
          <NetworkStatusHandler />
          {children}
          <RegisterServiceWorker />
        </SocketProvider>
      </body>
    </html>
  );
} 