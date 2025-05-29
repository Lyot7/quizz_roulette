import React from 'react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-md flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Mode hors-ligne</h1>
        <div className="p-6 bg-white rounded-lg shadow text-center text-neutral-700 font-medium text-lg">
          Cette application nécessite une connexion internet pour fonctionner.<br />
          Merci de vérifier votre connexion et de réessayer.
        </div>
      </main>
    </div>
  );
} 