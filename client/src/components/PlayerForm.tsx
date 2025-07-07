import React from 'react';
import { WebcamCapture } from './WebcamCapture';

interface PlayerFormProps {
  pseudo: string;
  setPseudo: (pseudo: string) => void;
  photo: string | null;
  setPhoto: (photo: string | null) => void;
  required?: boolean;
  className?: string;
}

export function PlayerForm({ 
  pseudo, 
  setPseudo, 
  photo, 
  setPhoto, 
  required = true,
  className = ""
}: PlayerFormProps) {
  return (
    <div className={`w-full bg-white rounded-lg shadow p-6 ${className}`}>
      <h2 className="text-xl font-semibold text-neutral-900 mb-4">Vos informations</h2>
      <div className="flex flex-col gap-4">
        <label className="font-medium text-neutral-700">
          Pseudo {required && '*'}
        </label>
        <input
          data-testid="pseudo-input"
          className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={pseudo}
          onChange={e => setPseudo(e.target.value)}
          placeholder="Votre pseudo"
          maxLength={20}
          required={required}
        />
        <label className="font-medium text-neutral-700 mt-4">
          Photo de profil (optionnel)
        </label>
        <WebcamCapture 
          onCapture={setPhoto} 
          onSkip={() => setPhoto(null)} 
        />
      </div>
    </div>
  );
} 