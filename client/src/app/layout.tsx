import '../styles/globals.css';
import type { ReactNode } from 'react';
import { SocketProvider } from '@/context/SocketContext';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-neutral-50 min-h-screen">
        <SocketProvider>
          {children}
        </SocketProvider>
      </body>
    </html>
  );
} 