import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useSocket } from "../../hooks/useSocket";
// @ts-ignore
import type { Player } from "@/types/game";
// @ts-ignore
import type { Question } from "@/types/quiz";

export default function RoomPage() {
  const router = useRouter();
  const { roomId } = router.query;
  const socket = useSocket();
  const [players, setPlayers] = useState<Player[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [totalQuestions, setTotalQuestions] = useState<number>(0);
  const [isMaster, setIsMaster] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    if (!socket || !roomId) return;
    socket.on("players_update", (players: Player[]) => {
      setPlayers(players);
      // Le MJ est le premier joueur (créateur de la room)
      if (players.length > 0 && players[0].id === socket.id) {
        setIsMaster(true);
      } else {
        setIsMaster(false);
      }
    });
    socket.emit("get_players", roomId);
    socket.on("question", (payload: { question: Question; index: number; total: number }) => {
      setQuestion(payload.question);
      setQuestionIndex(payload.index);
      setTotalQuestions(payload.total);
    });
    return () => {
      socket.off("players_update");
      socket.off("question");
    };
  }, [socket, roomId]);

  const handleStartGame = () => {
    if (socket && roomId) {
      socket.emit("start_game", roomId);
    }
  };

  const handleAnswer = (answerIndex: number) => {
    if (!socket || !roomId || !question || answered) return;
    setSelectedAnswer(answerIndex);
    setAnswered(true);
    socket.emit("answer_question", roomId, questionIndex, answerIndex);
  };

  return (
    <div>
      <h2>Room : {roomId}</h2>
      <h3>Joueurs :</h3>
      <ul>
        {players.map((p) => (
          <li key={p.id}>
            {p.photoUrl && <img src={p.photoUrl} alt={p.name} style={{ width: 32, borderRadius: 4, marginRight: 8 }} />}
            {p.name} ({p.points} pts)
          </li>
        ))}
      </ul>
      {isMaster && !question && (
        <button onClick={handleStartGame} style={{ marginTop: 24 }}>Démarrer la partie</button>
      )}
      {question && (
        <div style={{ marginTop: 32 }}>
          <h3>Question {questionIndex + 1} / {totalQuestions}</h3>
          <div style={{ fontWeight: "bold", marginBottom: 16 }}>{question.question}</div>
          <ul>
            {question.answers.map((a: Question["answers"][number], i: number) => (
              <li key={i} style={{ marginBottom: 8 }}>
                <button
                  onClick={() => handleAnswer(i)}
                  disabled={answered}
                  style={{
                    background: selectedAnswer === i ? '#bde0fe' : undefined,
                    fontWeight: selectedAnswer === i ? 'bold' : undefined
                  }}
                >
                  {a.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
} 