"use client";
import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSocket } from '@/hooks/useSocket';
import { useNotifications } from '@/hooks/useNotifications';
import type { Player, Question, PlayerRoundResult } from '@/types';
import { QuestionComponent } from '@/components/Question';
import { Button } from '@/components/Button';
import { NotificationPermission } from '@/components/NotificationPermission';
import { FaCrosshairs } from 'react-icons/fa';

// MESURES ANTI-TRICHE CÔTÉ CLIENT
const antiCheatMeasures = {
  // Désactiver les outils de développement
  disableDevTools: () => {
    if (typeof window !== 'undefined') {
      // Désactiver F12, Ctrl+Shift+I, Ctrl+U, Clic droit
      document.addEventListener('keydown', (e) => {
        if (e.key === 'F12' || 
            (e.ctrlKey && e.shiftKey && e.key === 'I') ||
            (e.ctrlKey && e.key === 'u')) {
          e.preventDefault();
          return false;
        }
      });
      
      // Désactiver le clic droit
      document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        return false;
      });
      
      // Désactiver la sélection de texte
      document.addEventListener('selectstart', (e) => {
        e.preventDefault();
        return false;
      });
      
      // Désactiver le copier-coller
      document.addEventListener('copy', (e) => {
        e.preventDefault();
        return false;
      });
    }
  },
  
  // Empêcher l'inspection des questions
  preventQuestionInspection: () => {
    if (typeof window !== 'undefined') {
      // Masquer les questions dans la console
      const originalLog = console.log;
      const originalWarn = console.warn;
      const originalError = console.error;
      
      console.log = (...args) => {
        const message = args.join(' ');
        if (message.includes('question') || message.includes('Question')) {
          return; // Ne pas afficher les logs contenant "question"
        }
        originalLog.apply(console, args);
      };
      
      console.warn = (...args) => {
        const message = args.join(' ');
        if (message.includes('question') || message.includes('Question')) {
          return;
        }
        originalWarn.apply(console, args);
      };
      
      console.error = (...args) => {
        const message = args.join(' ');
        if (message.includes('question') || message.includes('Question')) {
          return;
        }
        originalError.apply(console, args);
      };
    }
  },
  
  // Validation du temps de réponse
  validateResponseTime: (startTime: number) => {
    const responseTime = Date.now() - startTime;
    // Si la réponse est trop rapide (< 500ms), c'est suspect
    if (responseTime < 500) {
      console.warn('[ANTI-CHEAT] Response time too fast:', responseTime + 'ms');
      return false;
    }
    return true;
  }
};

// Fonction utilitaire pour générer un CSV à partir d'un tableau d'objets
function exportStatsToCSV(data: any[], filename = 'stats.csv') {
  if (!data || !data.length) return;
  // Génère les lignes enrichies à partir des stats serveur
  const rows = data.map((p, i) => ({
    Classement: '', // sera rempli après tri
    Nom: p.name,
    'Points finaux': p.points,
    'Bonnes réponses': p.stats?.goodAnswers ?? '',
    'Mauvaises réponses': p.stats?.badAnswers ?? '',
    'Points gagnés': p.stats?.pointsGained ?? '',
    'Points perdus': p.stats?.pointsLost ?? '',
    'Temps de survie (round)': p.stats?.survivalRound ?? '',
    'Points donnés à des cibles': p.stats?.pointsGivenToTargets ?? '',
    'Éliminé': p.eliminated ? 'Oui' : 'Non',
  }));
  // Classement : tri par points, puis par survie
  rows.sort((a, b) => {
    if (a['Points finaux'] !== b['Points finaux']) return b['Points finaux'] - a['Points finaux'];
    return (b['Temps de survie (round)'] ?? 0) - (a['Temps de survie (round)'] ?? 0);
  });
  rows.forEach((row, i) => { row.Classement = String(i + 1); });
  const headers = Object.keys(rows[0]);
  const csvRows = [headers.join(',')];
  for (const row of rows) {
    const r = row as Record<string, any>;
    csvRows.push(headers.map(h => JSON.stringify(r[h] ?? '')).join(','));
  }
  const csvContent = csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params?.roomId;
  const { socket } = useSocket();
  const { notifyGameStarted, notifyElimination } = useNotifications();
  const router = useRouter();
  const [room, setRoom] = useState<{ players: Player[]; masterId: string; started: boolean; id: string } | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<{ question: Question; index: number; total: number } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; points: number; error?: string; rouletteChoiceNeeded?: boolean } | null>(null);
  const [rouletteResult, setRouletteResult] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState<{ reason: string; winner?: Player } | null>(null);
  const [roomClosed, setRoomClosed] = useState(false);
  const [timer, setTimer] = useState(20000); // en ms
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [phase, setPhase] = useState<'question' | 'results' | 'waiting'>('question');
  const [roundResults, setRoundResults] = useState<PlayerRoundResult[]>([]);
  const [currentResultIndex, setCurrentResultIndex] = useState(0);
  const [currentTargetId, setCurrentTargetId] = useState<string | null>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [targetRound, setTargetRound] = useState<number | null>(null);
  const [targetRevealedInCurrentAnimation, setTargetRevealedInCurrentAnimation] = useState(false);
  const [hasJoinedRoom, setHasJoinedRoom] = useState(false);
  const [hasShotTarget, setHasShotTarget] = useState(false);
  const [shotTargetName, setShotTargetName] = useState<string | null>(null);
  const [availableTargets, setAvailableTargets] = useState<{id: string, name: string, targetRound: number}[]>([]);
  const [masterChangeNotification, setMasterChangeNotification] = useState<{ newMasterName: string } | null>(null);
  const [questionSkipped, setQuestionSkipped] = useState<{ index: number; total: number; message: string } | null>(null);
  const [revealedEliminatedPlayers, setRevealedEliminatedPlayers] = useState<Set<string>>(new Set());
  const [eliminatedPlayersByRound, setEliminatedPlayersByRound] = useState<Map<string, number>>(new Map());
  const hasNotifiedGameStartRef = useRef(false);
  const [allTargets, setAllTargets] = useState<Map<string, {id: string, name: string, targetRound: number}>>(new Map());
  const [targetsRevealedInCurrentAnimation, setTargetsRevealedInCurrentAnimation] = useState<Set<string>>(new Set());
  const questionStartTimeRef = useRef<number>(0);
  const [pointsDoubledNotification, setPointsDoubledNotification] = useState<{ message: string; players: { id: string; name: string; points: number; status: string }[] } | null>(null);

  // Initialiser les mesures anti-triche au montage du composant
  useEffect(() => {
    antiCheatMeasures.disableDevTools();
    antiCheatMeasures.preventQuestionInspection();
  }, []);

  // Masquer automatiquement la notification de changement de MJ après 5 secondes
  useEffect(() => {
    if (masterChangeNotification) {
      const timeout = setTimeout(() => {
        setMasterChangeNotification(null);
      }, 5000);
      return () => clearTimeout(timeout);
    }
  }, [masterChangeNotification]);

  // Utiliser l'index de question du serveur comme round courant
  useEffect(() => {
    if (currentQuestion) {
      setCurrentRound(currentQuestion.index);
      // Enregistrer le temps de début de question pour validation anti-triche
      questionStartTimeRef.current = Date.now();
    }
  }, [currentQuestion]);

  useEffect(() => {
    if (!socket || !socket.emit || !roomId) return;
    
    // Vérifier si le joueur a rechargé la page en vérifiant s'il est déjà dans la room
    const checkIfPlayerInRoom = () => {
      socket.emit('get_players', roomId);
    };
    
    setMyId(socket.id || null);
    checkIfPlayerInRoom();
    
    const handleUpdate = (data: any) => {
      setRoom(data);
      // Log pour déboguer les boucliers
      if (data && data.players) {
        data.players.forEach((p: any) => {
          if (p.isTarget) {
            console.log(`[DEBUG Client Update] Player ${p.name} (${p.id}): isTarget=${p.isTarget}, hasShield=${p.hasShield}, points=${p.points}`);
          }
        });
      }
      // Si le joueur courant est bien dans la room, on considère qu'il a rejoint
      if (data && data.players && socket.id && data.players.some((p: any) => p.id === socket.id)) {
        setHasJoinedRoom(true);
      } else {
        // Le joueur n'est pas dans la room, probablement un rechargement de page
        console.log('[RoomPage] Joueur non trouvé dans la room, redirection vers l\'accueil');
        router.push('/');
        return;
      }
    };
    
    const handleMasterChanged = (data: { newMasterId: string; newMasterName: string }) => {
      console.log('[RoomPage] MJ changé:', data);
      // Mettre à jour l'état local si nécessaire
      if (room) {
        setRoom(prev => prev ? { ...prev, masterId: data.newMasterId } : prev);
      }
      setMasterChangeNotification({ newMasterName: data.newMasterName });
    };
    
    const handleQuestion = (data: { question: Question; index: number; total: number }) => {
      setCurrentQuestion(data);
      setAnswered(false);
      setLastResult(null);
      setRouletteResult(null);
      setGameOver(null);
      setQuestionSkipped(null);
      setRevealedEliminatedPlayers(new Set());
      setEliminatedPlayersByRound(new Map());
      setTargetRevealedInCurrentAnimation(false);
      setRoom(prev => prev ? { ...prev, started: true } : prev);
      
      // Notification de début de jeu (seulement pour la première question - index 0)
      if (!hasNotifiedGameStartRef.current && data.index === 0) {
        notifyGameStarted();
        hasNotifiedGameStartRef.current = true;
      }
    };
    const handleGameOver = (data: { reason: string; winner?: Player }) => {
      setGameOver(data);
      setCurrentQuestion(null);
    };
    const handleRoomClosed = () => {
      setRoomClosed(true);
      setTimeout(() => router.push('/'), 3000);
    };
    const handleRoundResults = (data: { results: PlayerRoundResult[] }) => {
      console.log('[Client] Round results received:', data.results);
      // Log pour déboguer le message "Tu deviens la cible"
      data.results.forEach(result => {
        if (result.rouletteResult === 'Tu deviens la cible !') {
          console.log(`[DEBUG Client] Joueur ${result.name} (${result.id}) a le message "Tu deviens la cible !"`);
        }
        // Log pour déboguer le bouclier
        if (result.isTarget) {
          console.log(`[DEBUG Client Shield] Player ${result.name} (${result.id}): isTarget=${result.isTarget}, hasShield=${result.hasShield}, correct=${result.correct}`);
        }
      });
      setRoundResults(data.results);
      setPhase('results');
      setCurrentResultIndex(-1);
    };
    const handleQuestionSkipped = (data: { index: number; total: number; message: string }) => {
      console.log('[RoomPage] Question skipped for eliminated player', data);
      setQuestionSkipped(data);
      setCurrentQuestion(null);
      setAnswered(false);
      setLastResult(null);
      setRouletteResult(null);
      setGameOver(null);
      setRoom(prev => prev ? { ...prev, started: true } : prev);
    };
    const handlePointsDoubled = (data: { message: string; players: { id: string; name: string; points: number; status: string }[] }) => {
      console.log('[RoomPage] Points doubled notification received:', data);
      setPointsDoubledNotification(data);
      
      // Masquer automatiquement la notification après 8 secondes
      setTimeout(() => {
        setPointsDoubledNotification(null);
      }, 8000);
    };
    socket.on('players_update', handleUpdate);
    socket.on('master_changed', handleMasterChanged);
    socket.on('question', handleQuestion);
    socket.on('question_skipped', handleQuestionSkipped);
    socket.on('game_over', handleGameOver);
    socket.on('room_closed', handleRoomClosed);
    socket.on('round_results', handleRoundResults);
    socket.on('points_doubled', handlePointsDoubled);
    return () => {
      socket.off('players_update', handleUpdate);
      socket.off('master_changed', handleMasterChanged);
      socket.off('question', handleQuestion);
      socket.off('question_skipped', handleQuestionSkipped);
      socket.off('game_over', handleGameOver);
      socket.off('room_closed', handleRoomClosed);
      socket.off('round_results', handleRoundResults);
      socket.off('points_doubled', handlePointsDoubled);
    };
  }, [socket, roomId]);

  // Gère le timer à chaque nouvelle question
  useEffect(() => {
    if (!currentQuestion || answered) {
      setTimer(20000);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    setTimer(20000);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(prev => {
        if (prev <= 50) {
          clearInterval(timerRef.current!);
          // Si le joueur n'a pas répondu, on simule une mauvaise réponse
          if (!answered) {
            setAnswered(true);
            if (socket && socket.emit && room) {
              socket.emit('answer_question', room.id, [], (result: { correct: boolean; points: number; error?: string }) => {
                setLastResult(result);
              });
            }
          }
          return 0;
        }
        return prev - 50;
      });
    }, 50);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestion, answered]);

  // Timeout initial de 2s avant le reveal du premier résultat
  useEffect(() => {
    if (phase === 'results' && roundResults.length > 0 && currentResultIndex === -1) {
      const timeout = setTimeout(() => {
        setCurrentResultIndex(0);
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [phase, roundResults, currentResultIndex]);

  // Animation d'incrémentation des résultats (après le timeout initial)
  useEffect(() => {
    if (phase === 'results' && roundResults.length > 0 && currentResultIndex >= 0) {
      // Si le joueur révélé à ce tour devient cible, on mémorise son ID et son round
      const revealed = roundResults[currentResultIndex];
      if (revealed && revealed.rouletteResult === 'Tu deviens la cible !') {
        console.log(`[DEBUG Animation] Joueur ${revealed.name} devient cible, mémorisation de l'ID: ${revealed.id}, round: ${revealed.targetRound}`);
        // Ajouter la nouvelle cible à la liste de toutes les cibles
        // Utiliser l'index de la question actuelle pour le targetRound
        const questionIndex = currentQuestion?.index || 0;
        setAllTargets(prev => new Map(prev).set(revealed.id, {
          id: revealed.id,
          name: revealed.name,
          targetRound: revealed.targetRound || questionIndex
        }));
        // Marquer cette cible comme révélée dans l'animation actuelle
        setTargetsRevealedInCurrentAnimation(prev => new Set([...prev, revealed.id]));
        setTargetRevealedInCurrentAnimation(true);
      }
      
      // Si le joueur révélé est éliminé, l'ajouter à la liste des éliminés révélés
      if (revealed && revealed.eliminated) {
        setRevealedEliminatedPlayers(prev => new Set([...prev, revealed.id]));
        setEliminatedPlayersByRound(prev => new Map(prev).set(revealed.id, currentRound));
        
        // Notification d'élimination si c'est le joueur courant
        if (revealed.id === myId) {
          notifyElimination();
        }
      }
      
      if (currentResultIndex < roundResults.length - 1) {
        const interval = setInterval(() => {
          setCurrentResultIndex(i => i + 1);
        }, 1500);
        return () => clearInterval(interval);
      } else {
        // Après la dernière animation, attendre 3s puis passer à la prochaine question
        const timeout = setTimeout(() => {
          setPhase('question');
          setRoundResults([]);
          setCurrentResultIndex(0);
          setTargetRevealedInCurrentAnimation(false);
          setTargetsRevealedInCurrentAnimation(new Set());
          // Incrémenter le round courant
          setCurrentRound(prev => prev + 1);
        }, 3000);
        return () => clearTimeout(timeout);
      }
    }
  }, [phase, roundResults, currentResultIndex, myId, notifyElimination, currentRound, currentQuestion]);

  // Réinitialiser l'état du tir sur la cible à chaque nouvelle question
  useEffect(() => {
    if (phase === 'question') {
      setHasShotTarget(false);
      setShotTargetName(null);
    }
  }, [phase]);

  // Mettre à jour les cibles disponibles à chaque round
  useEffect(() => {
    if (phase === 'question' && room && currentQuestion) {
      // Prendre en compte les cibles dans room.players ET les cibles mémorisées depuis les rounds précédents
      const targetsFromRoom = room.players
        .filter(p => p.isTarget && p.status === 'active')
        .map(p => ({ 
          id: p.id, 
          name: p.name, 
          targetRound: typeof (p as any).targetRound === 'number' ? (p as any).targetRound : currentQuestion.index
        }));
      
      // Ajouter toutes les cibles mémorisées qui ne sont pas déjà dans la liste
      const targets = [...targetsFromRoom];
      
      // Parcourir toutes les cibles mémorisées
      allTargets.forEach((memorizedTarget, targetId) => {
        // Vérifier si cette cible n'est pas déjà dans la liste des cibles de room
        if (!targets.some(t => t.id === targetId)) {
          // Vérifier si la cible est toujours dans room.players (même si inactive)
          const memorizedTargetFromRoom = room.players.find(p => p.id === targetId);
          
          if (memorizedTargetFromRoom) {
            // La cible est toujours dans room.players
            targets.push({ 
              id: memorizedTargetFromRoom.id, 
              name: memorizedTargetFromRoom.name, 
              targetRound: memorizedTarget.targetRound
            });
          } else {
            // La cible n'est plus dans room.players (éliminée ou inactive)
            // On la garde quand même pour permettre les tirs dans les rounds suivants
            targets.push({ 
              id: targetId, 
              name: memorizedTarget.name, 
              targetRound: memorizedTarget.targetRound
            });
          }
        }
      });
      
      setAvailableTargets(targets);
      console.log(`[Target] Available targets updated:`, targets, `currentQuestionIndex=${currentQuestion.index}`);
    }
  }, [phase, room, allTargets, currentQuestion]);

  // Calculer les résultats filtrés pour l'animation avec useMemo pour éviter les boucles infinies
  const filteredRoundResults = useMemo(() => {
    // Le serveur ne renvoie maintenant que les joueurs actifs et éliminés du round actuel
    return roundResults;
  }, [roundResults]);

  // Quitter la room (bouton ou navigation)
  const leaveRoom = () => {
    if (socket && roomId) {
      socket.emit('leave_room', roomId, () => {
        router.push('/');
      });
    } else {
      router.push('/');
    }
  };

  useEffect(() => {
    return () => {
      if (socket && roomId && hasJoinedRoom) {
        socket.emit('leave_room', roomId);
      }
    };
  }, [socket, roomId, hasJoinedRoom]);

  if (!room) {
    return <div className="flex items-center justify-center min-h-screen">Chargement...</div>;
  }

  const isMJ = myId && room.masterId === myId;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4 select-none">
      <main className="w-full max-w-xl flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Salle {room.id.toUpperCase()}</h1>
        
        {/* Notification de changement de MJ */}
        {masterChangeNotification && (
          <div className="w-full p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <p className="text-blue-800 font-medium">
              Le maître de jeu a changé ! {masterChangeNotification.newMasterName} est maintenant le MJ.
            </p>
            <button
              onClick={() => setMasterChangeNotification(null)}
              className="mt-2 text-blue-600 text-sm hover:text-blue-800"
            >
              Fermer
            </button>
          </div>
        )}
        
        {/* Notification de doublage des points */}
        {pointsDoubledNotification && (
          <div className="w-full p-6 bg-gradient-to-r from-yellow-400 to-orange-500 border-4 border-yellow-300 rounded-lg text-center shadow-lg animate-pulse">
            <h2 className="text-2xl font-bold text-white mb-4">
              {pointsDoubledNotification.message}
            </h2>
            <div className="bg-white bg-opacity-20 rounded-lg p-4 mb-4">
              <h3 className="text-lg font-semibold text-white mb-2">Nouveaux scores :</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {pointsDoubledNotification.players
                  .filter(player => player.status === 'active')
                  .map(player => (
                    <div key={player.id} className="bg-white bg-opacity-30 rounded p-2">
                      <div className="font-semibold text-white text-sm">{player.name}</div>
                      <div className="text-yellow-200 font-bold">{player.points} points</div>
                    </div>
                  ))}
              </div>
            </div>
            <button
              onClick={() => setPointsDoubledNotification(null)}
              className="bg-white bg-opacity-30 hover:bg-opacity-50 text-white font-semibold px-4 py-2 rounded transition-colors"
            >
              Fermer
            </button>
          </div>
        )}
        
        {roomClosed && (
          <div className="p-6 bg-white rounded-lg shadow text-center text-red-600 font-bold text-xl">
            La room a été fermée par le MJ. Retour à l'accueil...
          </div>
        )}
        {!room.started && (
          <div className="w-full flex flex-col items-center gap-4 mt-4">
            {/* Demande de permission pour les notifications */}
            <NotificationPermission 
              className="w-full"
              onPermissionGranted={() => {
                console.log('Permission de notifications accordée');
              }}
            />
            
            {isMJ ? (
              <button
                data-testid="start-game-button"
                className="px-6 py-3 rounded bg-green-600 text-white font-bold shadow hover:bg-green-700 transition"
                onClick={() => {
                  console.log('[MJ] Emitting start_game', room.id, socket);
                  socket && socket.emit && socket.emit('start_game', room.id);
                }}
              >
                Démarrer la partie
              </button>
            ) : (
              <div className="text-neutral-500 text-center">En attente du MJ pour démarrer la partie…</div>
            )}
          </div>
        )}
        {room.started && phase === 'question' && currentQuestion && (
          <>
            <div className="mb-2 w-full text-right">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                {currentQuestion.question.type === 'multiple' ? 'Choix multiples' : 'Choix unique'}
              </span>
            </div>
            {/* Barre de progression du timer (fluide) */}
            <div className="w-full h-3 bg-neutral-200 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-green-500 transition-all duration-50"
                style={{ width: `${(timer / 20000) * 100}%` }}
              />
            </div>
            {/* Affiche la question uniquement si pas encore répondu */}
            {!answered && (
              <QuestionComponent
                question={currentQuestion.question}
                index={currentQuestion.index}
                total={currentQuestion.total}
                onSubmit={selected => {
                  if (!socket || !socket.emit) return;
                  
                  // MESURE ANTI-TRICHE: Validation du temps de réponse
                  if (!antiCheatMeasures.validateResponseTime(questionStartTimeRef.current)) {
                    console.warn('[ANTI-CHEAT] Response time validation failed');
                    // On continue quand même mais on log pour surveillance
                  }
                  
                  setAnswered(true);
                  if (timerRef.current) clearInterval(timerRef.current);
                  socket.emit('answer_question', room.id, selected.map(String), (result: { correct: boolean; points: number; error?: string }) => {
                    setLastResult(result);
                    // Ici, on attendra l'event 'round_results' pour passer à la phase résultats
                  });
                }}
                disabled={answered}
              />
            )}
            {/* Affiche le résultat dès qu'on a répondu */}
            {lastResult && (
              <div className={`mt-4 text-center text-lg font-bold ${lastResult.correct ? 'text-green-600' : 'text-red-500'}`}>
                {lastResult.correct ? 'Bonne réponse !' : 'Mauvaise réponse.'}
                {lastResult.error && (
                  <span className="block text-red-400 text-sm mt-1">{lastResult.error}</span>
                )}
                {lastResult.rouletteChoiceNeeded && !rouletteResult && (
                  <div className="mt-4 flex flex-col gap-2 items-center">
                    <div className="text-base text-neutral-700 mb-2">Que veux-tu faire ?</div>
                    <div className="flex gap-4 flex-wrap justify-center">
                      {!hasShotTarget && (
                        <>
                          <Button 
                            data-testid="lose-1-point-button"
                            onClick={() => {
                            if (!socket || !socket.emit) return;
                            socket.emit('roulette_choice', room.id, 'lose1', (res: any) => {
                              setRouletteResult(res.rouletteResult || 'Tu as perdu 1 point.');
                              setLastResult(r => r ? { ...r, points: res.points } : r);
                            });
                          }} className="bg-red-500 hover:bg-red-600 text-white">Perdre 1 point</Button>
                          <Button 
                            data-testid="roulette-button"
                            onClick={() => {
                            if (!socket || !socket.emit) return;
                            socket.emit('roulette_choice', room.id, 'roulette', (res: any) => {
                              setRouletteResult('Et la sentence est irrévocable.');
                              setLastResult(r => r ? { ...r, points: res.points } : r);
                            });
                          }} className="bg-yellow-500 hover:bg-yellow-600 text-white">Jouer à la roulette russe</Button>
                          {/* Boutons Tirer sur les cibles : seulement si des cibles existent et ne sont pas le joueur courant */}
                          {availableTargets.length > 0 && availableTargets
                            .filter(target => {
                              // Vérifier si la cible est toujours active dans room.players
                              const targetPlayer = room.players.find(p => p.id === target.id);
                              const isTargetActive = targetPlayer && targetPlayer.status === 'active';
                              const isTargetEliminated = targetPlayer && targetPlayer.status === 'eliminated';
                              
                              // Pour les cibles mémorisées, on peut tirer même si elles ne sont plus actives
                              // MAIS on ne peut pas tirer sur les cibles éliminées
                              const canShoot = target.id !== myId && 
                                              !isTargetEliminated &&
                                              (isTargetActive || allTargets.has(target.id)) &&
                                              (target.targetRound === undefined || 
                                               (typeof target.targetRound === 'number' && currentQuestion?.index >= target.targetRound + 1));
                              
                              console.log(`[Target UI] Target ${target.name}: canShoot=${canShoot}, targetRound=${target.targetRound}, currentRound=${currentQuestion?.index}, isMe=${target.id === myId}, isActive=${isTargetActive}, isEliminated=${isTargetEliminated}, hasTargetRound=${typeof target.targetRound === 'number'}, allTargetsHas=${allTargets.has(target.id)}`);
                              
                              return canShoot;
                            })
                            .map(target => (
                              <Button
                                key={target.id}
                                data-testid="shoot-target-button"
                                onClick={() => {
                                  if (!socket || !socket.emit) return;
                                  console.log(`[Target UI] Shooting at target ${target.name}`);
                                  setHasShotTarget(true);
                                  setShotTargetName(target.name);
                                  socket.emit('roulette_choice', room.id, 'shoot', (res: any) => {
                                    console.log(`[Target UI] Shot result:`, res);
                                    setRouletteResult(res.rouletteResult || 'Tu as tiré sur la cible.');
                                    setLastResult(r => r ? { ...r, points: res.points } : r);
                                  }, target.id);
                                }}
                                className="bg-black hover:bg-gray-800 text-white"
                              >
                                <FaCrosshairs className="inline-block mr-2" />
                                Tirer sur {target.name}
                              </Button>
                            ))}
                        </>
                      )}
                      {hasShotTarget && shotTargetName && (
                        <div className="text-base text-neutral-700">
                          Vous avez tiré sur {shotTargetName}. En attente des autres joueurs...
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {rouletteResult && !lastResult.rouletteChoiceNeeded && (
                  <div className="mt-4 text-base text-yellow-700 font-semibold">{rouletteResult}</div>
                )}
              </div>
            )}
          </>
        )}
        {/* Message pour les joueurs éliminés */}
        {room.started && phase === 'question' && questionSkipped && (
          <div className="w-full flex flex-col items-center gap-4 mt-4">
            <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg text-center">
              <h2 className="text-xl font-bold text-gray-700 mb-2">Question {questionSkipped.index + 1}/{questionSkipped.total}</h2>
              <p className="text-gray-600 text-lg">{questionSkipped.message}</p>
              <p className="text-gray-500 text-sm mt-2">Attendez que les autres joueurs répondent pour voir les résultats.</p>
            </div>
          </div>
        )}
        {/* Animation des résultats de round */}
        {room.started && phase === 'results' && filteredRoundResults.length > 0 && (
          <div className="w-full flex flex-col items-center gap-6 mt-8">
            <h2 className="text-2xl font-bold text-neutral-800 mb-4">Résultats du round</h2>
            
            {/* Affichage des résultats du round actuel */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 w-full">
              {filteredRoundResults.map((result, idx) => {
                const animationIndex = idx;
                return (
                  <div
                    key={result.id}
                    className={[
                      'flex flex-col items-center rounded-lg shadow p-4 relative transition-all duration-500',
                      // Animation de reveal (scale + bordure colorée) UNIQUEMENT sur la card en cours de reveal
                      animationIndex === currentResultIndex
                        ? (
                          result.eliminated ? 'scale-110 border-4 border-gray-400' :
                          result.correct ? 'scale-110 border-4 border-green-700' :
                          (!result.correct && result.pointsAfter < result.pointsBefore) ? 'scale-110 border-4 border-red-700' :
                          (!result.correct && result.pointsAfter === result.pointsBefore) ? 'scale-110 border-4 border-gray-400' :
                          'scale-110 border-4 border-gray-300'
                        )
                        : '',
                      // Affichage neutre tant que pas révélé
                      (currentResultIndex === -1 || animationIndex > currentResultIndex) ? 'bg-white' :
                      // Cards déjà révélées (animationIndex < currentResultIndex) : couleur de fond/texte selon le résultat, PAS de scale/bordure
                      (animationIndex < currentResultIndex && result.eliminated) ? 'bg-gray-200 text-gray-400' :
                      (animationIndex < currentResultIndex && result.correct) ? 'bg-green-200' :
                      (animationIndex < currentResultIndex && !result.correct && result.pointsAfter < result.pointsBefore) ? 'bg-red-200' :
                      (animationIndex < currentResultIndex && !result.correct && result.pointsAfter === result.pointsBefore) ? 'bg-gray-100' :
                      // Card en cours de reveal (animationIndex === currentResultIndex) : couleur de fond/texte selon le résultat
                      (animationIndex === currentResultIndex && result.eliminated) ? 'bg-gray-200 text-gray-400' :
                      (animationIndex === currentResultIndex && result.correct) ? 'bg-green-200' :
                      (animationIndex === currentResultIndex && !result.correct && result.pointsAfter < result.pointsBefore) ? 'bg-red-200' :
                      (animationIndex === currentResultIndex && !result.correct && result.pointsAfter === result.pointsBefore) ? 'bg-gray-100' :
                      // Par défaut
                      'bg-white'
                    ].join(' ')}
                  >
                    <div className="relative">
                      {result.photoUrl ? (
                        <img src={result.photoUrl} alt={result.name} className="w-20 h-20 rounded-full object-cover mb-2 border-2 border-neutral-200" />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-neutral-200 flex items-center justify-center mb-2 text-neutral-400 text-3xl font-bold border-2 border-neutral-200">
                          <span>{result.name[0]?.toUpperCase() || '?'}</span>
                        </div>
                      )}
                      {(() => {
                        // Afficher l'icône de cible selon les règles suivantes :
                        // 1. Si c'est le round de révélation initial :
                        //    - Afficher seulement si cette cible spécifique a été révélée dans l'animation actuelle
                        // 2. Si c'est un round suivant :
                        //    - Afficher en permanence si c'est une cible mémorisée
                        const isInitialRevealRound = targetRevealedInCurrentAnimation;
                        const isTargetPlayer = !!result.isTarget || allTargets.has(result.id);
                        const isRevealedInCurrentAnimation = targetsRevealedInCurrentAnimation.has(result.id);
                        
                        let shouldShowTargetIcon = false;
                        
                        if (isInitialRevealRound) {
                          // Round de révélation initial : afficher seulement si cette cible a été révélée
                          shouldShowTargetIcon = isRevealedInCurrentAnimation;
                        } else {
                          // Rounds suivants : afficher en permanence si c'est une cible mémorisée
                          shouldShowTargetIcon = allTargets.has(result.id);
                        }
                        
                        return shouldShowTargetIcon ? (
                          <span className="absolute top-1 left-1 text-red-600 text-2xl drop-shadow-lg">
                            <FaCrosshairs />
                          </span>
                        ) : null;
                      })()}
                      {(() => {
                        // Afficher l'icône de bouclier si le joueur a un bouclier ET a été révélé dans l'animation
                        const isRevealed = animationIndex <= currentResultIndex;
                        const hasShield = !!result.hasShield;
                        const shouldShowShieldIcon = isRevealed && hasShield;
                        
                        // Log pour déboguer l'affichage du bouclier
                        if (result.isTarget) {
                          console.log(`[DEBUG Shield Display] Player ${result.name} (${result.id}): isTarget=${result.isTarget}, hasShield=${result.hasShield}, isRevealed=${isRevealed}, shouldShowShieldIcon=${shouldShowShieldIcon}, animationIndex=${animationIndex}, currentResultIndex=${currentResultIndex}`);
                        }
                        
                        return shouldShowShieldIcon ? (
                          <span className="absolute top-1 right-1 text-blue-600 text-xl drop-shadow-lg">
                            🛡️
                          </span>
                        ) : null;
                      })()}
                    </div>
                    <span className={`font-semibold text-lg text-center truncate w-full ${(currentResultIndex === -1 || animationIndex > currentResultIndex) ? 'text-neutral-800' : (result.eliminated ? 'text-gray-400' : 'text-neutral-800')}`}>{result.name}</span>
                    {currentResultIndex !== -1 && animationIndex <= currentResultIndex ? (
                      <>
                        <span className={`text-base mt-1 ${result.correct ? 'text-green-600' : (!result.correct && result.pointsAfter < result.pointsBefore) ? 'text-red-500' : 'text-gray-700'}`}>
                          {(() => {
                            let message = '';
                            if (result.eliminated && result.pointsAfter === 0) {
                              message = 'A quitté la partie';
                            } else if (result.correct) {
                              message = 'Bonne réponse';
                            } else if (result.rouletteResult) {
                              message = result.rouletteResult;
                            } else if (result.isTarget) {
                              message = 'Cible !';
                            } else if (result.pointsAfter < result.pointsBefore) {
                              message = 'Mauvaise réponse';
                            } else {
                              message = 'Roulette : rien ne se passe';
                            }
                            
                            // Log pour déboguer l'affichage
                            if (result.rouletteResult === 'Tu deviens la cible !') {
                              console.log(`[DEBUG Affichage] Joueur ${result.name} (${result.id}) affiche: "${message}"`);
                            }
                            
                            return message;
                          })()}
                        </span>
                        <span className={`text-base ${result.eliminated ? 'text-gray-400' : 'text-neutral-600'}`}>Points : {result.pointsAfter}</span>
                        {(() => {
                          // Afficher le texte "Bouclier actif" si le joueur a un bouclier ET a été révélé
                          const isRevealed = animationIndex <= currentResultIndex;
                          const hasShield = !!result.hasShield;
                          const shouldShowShieldText = isRevealed && hasShield;
                          
                          return shouldShowShieldText ? (
                            <span className="text-blue-600 text-sm font-semibold">🛡️ Bouclier actif</span>
                          ) : null;
                        })()}
                        {result.shotTargetThisRound && (
                          <span className="text-red-600 text-sm font-semibold">🎯 A tiré sur la cible</span>
                        )}
                      </>
                    ) : (
                      <span className="text-neutral-400 text-base mt-1">Points : {result.pointsBefore}</span>
                    )}
                  </div>
                );
              })}
            </div>
            
            {/* Section des joueurs éliminés des rounds précédents */}
            {(() => {
              // Trouver les joueurs éliminés qui ne sont pas dans les résultats du round actuel
              const eliminatedPlayersFromPreviousRounds = room.players.filter(player => 
                player.status === 'eliminated' && 
                !filteredRoundResults.some(result => result.id === player.id)
              );
              
              return eliminatedPlayersFromPreviousRounds.length > 0 ? (
                <div className="w-full mt-6">
                  <h3 className="text-lg font-semibold text-gray-600 mb-3 text-center">Joueurs éliminés</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 w-full">
                    {eliminatedPlayersFromPreviousRounds.map((player) => (
                      <div
                        key={player.id}
                        className="flex flex-col items-center rounded-lg shadow p-4 relative bg-gray-200 text-gray-400"
                      >
                        <div className="relative">
                          {player.photoUrl ? (
                            <img src={player.photoUrl} alt={player.name} className="w-20 h-20 rounded-full object-cover mb-2 border-2 border-gray-300" />
                          ) : (
                            <div className="w-20 h-20 rounded-full bg-gray-300 flex items-center justify-center mb-2 text-gray-500 text-3xl font-bold border-2 border-gray-300">
                              <span>{player.name[0]?.toUpperCase() || '?'}</span>
                            </div>
                          )}
                          {(player.isTarget || allTargets.has(player.id)) && (
                            <span className="absolute top-1 left-1 text-red-600 text-2xl drop-shadow-lg">
                              <FaCrosshairs />
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-lg text-center truncate w-full text-gray-400">{player.name}</span>
                        <span className="text-base text-gray-400 mt-1">Éliminé</span>
                        <span className="text-base text-gray-400">Points : {player.points}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null;
            })()}
          </div>
        )}
        {gameOver && phase !== 'results' && (
          <div className="mt-8 p-6 bg-white rounded-lg shadow text-center flex flex-col items-center gap-4">
            <div className="text-2xl font-bold text-neutral-900 mb-2">Fin de la partie</div>
            {gameOver.reason === 'draw' && Array.isArray((gameOver as any).names) ? (
              <div className="text-yellow-600 text-xl font-semibold">
                Égalité entre {(gameOver as any).names.join(', ')} !
              </div>
            ) : gameOver.winner ? (
              <div className="text-green-600 text-xl font-semibold">🏆 Gagnant : {gameOver.winner.name}</div>
            ) : (
              <div className="text-neutral-700 text-lg">{gameOver.reason === 'no_more_questions' ? 'Toutes les questions ont été posées.' : 'Fin de partie.'}</div>
            )}
            <div className="mt-4 text-neutral-500">Merci d'avoir joué !</div>
            <div className="flex gap-4 mt-6">
              <Button onClick={() => router.push('/')} className="bg-blue-600 hover:bg-blue-700 text-white">Retour à l'accueil</Button>
              <Button
                onClick={() => {
                  if (gameOver && Array.isArray((gameOver as any).allPlayerStats) && (gameOver as any).allPlayerStats.length > 0) {
                    exportStatsToCSV((gameOver as any).allPlayerStats, 'stats.csv');
                  } else if (roundResults && roundResults.length > 0) {
                    exportStatsToCSV(roundResults, 'stats.csv');
                  } else if (gameOver?.reason === 'draw' && Array.isArray((gameOver as any).names)) {
                    exportStatsToCSV((gameOver as any).names.map((name: string) => ({ name })), 'stats.csv');
                  } else if (gameOver?.winner) {
                    exportStatsToCSV([{ name: gameOver.winner.name, points: gameOver.winner.points }], 'stats.csv');
                  }
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white"
              >
                Exporter les stats (CSV)
              </Button>
            </div>
          </div>
        )}
        {/* Liste des joueurs : affichée avant le début OU hors phase question (mais PAS pendant les résultats) */}
        {(!room.started || (phase !== 'question' && phase !== 'results')) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 w-full mt-6">
            {room.players.map((player) => {
              // Affiche l'icône si le joueur est cible dans room.players OU si c'est une cible mémorisée
              // L'icône doit rester visible en permanence une fois que la cible a été révélée
              const isTarget = player.isTarget || allTargets.has(player.id);
              // Vérifier si le joueur a un bouclier (depuis room.players)
              const hasShield = !!(player as any).hasShield;
              
              // Log pour déboguer l'affichage des boucliers
              if (isTarget) {
                console.log(`[DEBUG Client Display] Player ${player.name} (${player.id}): isTarget=${isTarget}, hasShield=${hasShield}, player.hasShield=${(player as any).hasShield}`);
              }
              
              return (
                <div key={player.id} className="flex flex-col items-center bg-white rounded-lg shadow p-4 relative">
                  <div className="relative">
                    {player.photoUrl ? (
                      <img src={player.photoUrl} alt={player.name} className="w-20 h-20 rounded-full object-cover mb-2 border-2 border-neutral-200" />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-neutral-200 flex items-center justify-center mb-2 text-neutral-400 text-3xl font-bold border-2 border-neutral-200">
                        <span>{player.name[0]?.toUpperCase() || '?'}</span>
                      </div>
                    )}
                    {isTarget && (
                      <span className="absolute top-1 left-1 text-red-600 text-2xl drop-shadow-lg">
                        <FaCrosshairs />
                      </span>
                    )}
                    {hasShield && (
                      <span className="absolute top-1 right-1 text-blue-600 text-xl drop-shadow-lg">
                        🛡️
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-neutral-800 text-lg text-center truncate w-full">{player.name}</span>
                  <span data-testid="player-score" className="text-neutral-600 text-base mt-1">{player.points} point{player.points > 1 ? 's' : ''}</span>
                  {hasShield && (
                    <span className="text-blue-600 text-sm font-semibold">🛡️ Bouclier actif</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {/* Bouton Quitter la room, toujours visible en haut à droite */}
        <button
          className="absolute top-4 right-4 px-4 py-2 bg-neutral-200 rounded hover:bg-neutral-300 text-neutral-700 font-semibold shadow"
          onClick={leaveRoom}
        >
          Quitter la room
        </button>
      </main>
    </div>
  );
} 