import '../styles/globals.css';
import type { ReactNode } from 'react';
import { SocketProvider } from '@/context/SocketContext';
import NetworkStatusHandler from './NetworkStatusHandler';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-neutral-50 min-h-screen">
        <SocketProvider>
          <NetworkStatusHandler />
          {children}
        </SocketProvider>
      </body>
    </html>
  );
} 