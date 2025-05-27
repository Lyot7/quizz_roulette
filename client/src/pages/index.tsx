import { useState, ChangeEvent } from "react";
import { useRouter } from "next/router";
import { useSocket } from "../hooks/useSocket";
// @ts-ignore
import type { Player } from "@/types/game";

export default function Home() {
  const [pseudo, setPseudo] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [roomId, setRoomId] = useState("");
  const socket = useSocket();
  const router = useRouter();

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateRoom = () => {
    if (socket && pseudo) {
      const player: Partial<Player> = {
        name: pseudo,
        photoUrl: photo || undefined,
      };
      socket.emit("create_room", player, (roomId: string) => {
        router.push(`/room/${roomId}`);
      });
    }
  };

  const handleJoinRoom = () => {
    if (socket && pseudo && roomId) {
      const player: Partial<Player> = {
        name: pseudo,
        photoUrl: photo || undefined,
      };
      socket.emit("join_room", roomId, player, (success: boolean) => {
        if (success) {
          router.push(`/room/${roomId}`);
        } else {
          alert("Impossible de rejoindre la room (ID incorrect ou room pleine)");
        }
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
      <input type="file" accept="image/*" onChange={handlePhotoChange} />
      {photo && <img src={photo} alt="Aperçu" style={{ width: 80, borderRadius: 8, margin: 8 }} />}
      <div style={{ marginTop: 24 }}>
        <button onClick={handleCreateRoom} disabled={!pseudo}>Créer une partie</button>
      </div>
      <div style={{ marginTop: 32 }}>
        <input
          value={roomId}
          onChange={e => setRoomId(e.target.value)}
          placeholder="ID de la room à rejoindre"
        />
        <button onClick={handleJoinRoom} disabled={!pseudo || !roomId}>Rejoindre une partie</button>
      </div>
    </div>
  );
} 