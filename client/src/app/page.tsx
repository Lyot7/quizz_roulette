import Link from 'next/link';
import { Button } from '@/components/Button';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-xl flex flex-col items-center gap-8">
        <h1 className="text-4xl font-bold text-neutral-900 text-center">Quiz Roulette Russe</h1>
        <p className="text-lg text-neutral-600 text-center max-w-md">
          Défiez vos amis dans un quiz multijoueur où chaque mauvaise réponse peut tout changer...<br />
          Serez-vous chanceux à la roulette russe ?
        </p>
        <div className="flex flex-col sm:flex-row gap-4 w-full mt-8">
          <Link href="/create" className="w-full">
            <Button className="w-full">Créer une partie</Button>
          </Link>
          <Link href="/join" className="w-full">
            <Button className="w-full">Rejoindre une partie</Button>
          </Link>
        </div>
      </main>
      <footer className="mt-12 text-neutral-400 text-xs">&copy; {new Date().getFullYear()} Quiz Roulette Russe</footer>
    </div>
  );
} 