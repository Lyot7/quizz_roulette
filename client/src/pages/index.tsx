import { useState } from "react";
import { useRouter } from "next/router";
import { useSocket } from "../hooks/useSocket";
// @ts-ignore
import type { Player } from "@/types/game";

export default function Home() {
  const [pseudo, setPseudo] = useState("");
  const socket = useSocket();
  const router = useRouter();

  const handleCreateRoom = () => {
    if (socket && pseudo) {
      socket.emit("create_room", pseudo, (roomId: string) => {
        router.push(`/room/${roomId}`);
      });
    }
  };

  return (
    <div>
      <h1>Quiz Roulette Russe</h1>
      <input
        value={pseudo}
        onChange={e => setPseudo(e.target.value)}
        placeholder="Votre pseudo"
      />
      <button onClick={handleCreateRoom}>Créer une partie</button>
    </div>
  );
} 