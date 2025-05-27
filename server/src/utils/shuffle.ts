/**
 * Mélange un tableau de façon aléatoire (algorithme Fisher-Yates)
 * @param array Tableau à mélanger
 * @returns Nouveau tableau mélangé
 */
export function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
} 