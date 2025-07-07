import { useState } from 'react';
import type { CreatePlayerData } from '@/types';

interface UsePlayerFormReturn {
  pseudo: string;
  setPseudo: (pseudo: string) => void;
  photo: string | null;
  setPhoto: (photo: string | null) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  error: string;
  setError: (error: string) => void;
  createPlayerData: () => CreatePlayerData;
  isValid: boolean;
  resetForm: () => void;
}

export function usePlayerForm(): UsePlayerFormReturn {
  const [pseudo, setPseudo] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const createPlayerData = (): CreatePlayerData => ({
    name: pseudo,
    photoUrl: photo || undefined,
  });

  const isValid = pseudo.trim().length > 0;

  const resetForm = () => {
    setPseudo('');
    setPhoto(null);
    setLoading(false);
    setError('');
  };

  return {
    pseudo,
    setPseudo,
    photo,
    setPhoto,
    loading,
    setLoading,
    error,
    setError,
    createPlayerData,
    isValid,
    resetForm,
  };
} 