"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { GameMode } from "@/types/game";

export default function Home() {
  const router = useRouter();
  const [playerCount, setPlayerCount] = useState(3);
  const [playerNames, setPlayerNames] = useState<string[]>(["", "", ""]);
  const [gameMode, setGameMode] = useState<GameMode>("infiltre");

  const handleCountChange = (count: number) => {
    setPlayerCount(count);
    setPlayerNames((prev) => {
      const updated = [...prev];
      while (updated.length < count) updated.push("");
      return updated.slice(0, count);
    });
  };

  const handleNameChange = (index: number, value: string) => {
    setPlayerNames((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const handleStart = () => {
    const names = playerNames
      .slice(0, playerCount)
      .map((n, i) => n.trim() || `Joueur ${i + 1}`);
    sessionStorage.setItem("spyfall_players", JSON.stringify(names));
    sessionStorage.setItem("spyfall_mode", gameMode);
    sessionStorage.removeItem("spyfall_scores");
    router.push("/game");
  };

  const allFilled = playerNames
    .slice(0, playerCount)
    .every((n) => n.trim().length > 0);

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-white mb-2 tracking-tight">
            Spy<span className="text-purple-400">Fall</span>
          </h1>
          <p className="text-purple-300 text-lg font-medium">Anime Edition</p>
          <div className="mt-3 flex justify-center gap-1">
            {["⚔️", "🎭", "🕵️", "🎯", "🌸"].map((e, i) => (
              <span key={i} className="text-2xl">{e}</span>
            ))}
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-7 border border-white/20 shadow-2xl space-y-6">
          {/* Mode selector */}
          <div>
            <label className="text-white font-semibold text-sm uppercase tracking-widest mb-3 block">
              Mode de jeu
            </label>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setGameMode("infiltre")}
                className={`w-full text-left rounded-2xl p-4 border transition-all ${
                  gameMode === "infiltre"
                    ? "bg-purple-500/30 border-purple-400/70 shadow-lg shadow-purple-500/20"
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">🎭</span>
                  <div>
                    <p className={`font-black text-base ${gameMode === "infiltre" ? "text-white" : "text-white/70"}`}>
                      Infiltré
                      {gameMode === "infiltre" && (
                        <span className="ml-2 text-xs text-purple-300 font-normal bg-purple-500/20 px-2 py-0.5 rounded-full">
                          sélectionné
                        </span>
                      )}
                    </p>
                    <p className="text-white/50 text-xs mt-1 leading-relaxed">
                      Tous jouent des persos proches (ex: Akainu / Kuzan).
                      <span className="text-white/70"> Personne ne sait s&apos;il est l&apos;infiltré.</span>{" "}
                      Trouvez le perso différent !
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setGameMode("classique")}
                className={`w-full text-left rounded-2xl p-4 border transition-all ${
                  gameMode === "classique"
                    ? "bg-indigo-500/30 border-indigo-400/70 shadow-lg shadow-indigo-500/20"
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">🌐</span>
                  <div>
                    <p className={`font-black text-base ${gameMode === "classique" ? "text-white" : "text-white/70"}`}>
                      Classique
                      {gameMode === "classique" && (
                        <span className="ml-2 text-xs text-indigo-300 font-normal bg-indigo-500/20 px-2 py-0.5 rounded-full">
                          sélectionné
                        </span>
                      )}
                    </p>
                    <p className="text-white/50 text-xs mt-1 leading-relaxed">
                      Chaque innocent a un perso dans un anime secret.
                      <span className="text-white/70"> L&apos;imposteur le sait et doit se fondre dans la masse.</span>
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Player count */}
          <div>
            <label className="text-white font-semibold text-sm uppercase tracking-widest mb-3 block">
              Nombre de joueurs
            </label>
            <div className="flex gap-2">
              {[3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => handleCountChange(n)}
                  className={`flex-1 py-3 rounded-xl font-bold text-lg transition-all ${
                    playerCount === n
                      ? "bg-purple-500 text-white shadow-lg shadow-purple-500/40 scale-105"
                      : "bg-white/10 text-white/70 hover:bg-white/20"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Player names */}
          <div className="space-y-3">
            <label className="text-white font-semibold text-sm uppercase tracking-widest block">
              Noms des joueurs
            </label>
            {Array.from({ length: playerCount }).map((_, i) => (
              <div key={i} className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400 font-bold text-sm">
                  {i + 1}.
                </span>
                <input
                  type="text"
                  value={playerNames[i] || ""}
                  onChange={(e) => handleNameChange(i, e.target.value)}
                  placeholder={`Joueur ${i + 1}`}
                  maxLength={16}
                  className="w-full bg-white/10 text-white placeholder-white/30 border border-white/20 rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-purple-400 focus:bg-white/15 transition-all"
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleStart}
            disabled={!allFilled}
            className={`w-full py-4 rounded-2xl font-black text-lg tracking-wide transition-all ${
              allFilled
                ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30"
                : "bg-white/10 text-white/30 cursor-not-allowed"
            }`}
          >
            Lancer la partie →
          </button>
        </div>
      </div>
    </main>
  );
}
