"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameMode, PlayerRole } from "@/types/game";

interface ResultData {
  votes: Record<string, string>;
  imposterGuess: string;
  imposterName: string;
  gameMode: GameMode;
}

export default function ResultsPage() {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [result, setResult] = useState<ResultData | null>(null);
  const [roles, setRoles] = useState<PlayerRole[]>([]);
  const [players, setPlayers] = useState<string[]>([]);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const rawScores = sessionStorage.getItem("spyfall_scores");
    const rawResult = sessionStorage.getItem("spyfall_result");
    const rawRoles = sessionStorage.getItem("spyfall_roles");
    const rawPlayers = sessionStorage.getItem("spyfall_players");
    if (!rawScores || !rawResult || !rawPlayers) { router.push("/"); return; }

    setScores(JSON.parse(rawScores));
    setResult(JSON.parse(rawResult));
    if (rawRoles) setRoles(JSON.parse(rawRoles));
    setPlayers(JSON.parse(rawPlayers));
  }, [router]);

  if (!result) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex items-center justify-center">
        <div className="text-white animate-pulse">Chargement...</div>
      </main>
    );
  }

  const isInfiltre = result.gameMode === "infiltre";
  const spyRole = roles.find((r) => r.isImposter);
  const innocentRole = roles.find((r) => !r.isImposter);

  const truTarget = isInfiltre ? innocentRole?.personnageNom : innocentRole?.animeName;
  const truAnime = innocentRole?.animeName ?? "?";

  const voteCounts: Record<string, number> = {};
  Object.values(result.votes).forEach((v) => {
    voteCounts[v] = (voteCounts[v] || 0) + 1;
  });
  const maxVotes = Math.max(...Object.values(voteCounts));
  const mostVoted = Object.entries(voteCounts).filter(([, v]) => v === maxVotes).map(([k]) => k);
  const imposterFound = mostVoted.length === 1 && mostVoted[0] === result.imposterName;

  const guessedRight =
    result.imposterGuess &&
    truTarget &&
    result.imposterGuess.trim().toLowerCase() === truTarget.trim().toLowerCase();

  const sortedPlayers = [...players].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Résultat principal */}
        <div
          className={`rounded-3xl p-6 mb-5 text-center border ${
            imposterFound ? "bg-green-900/30 border-green-500/40" : "bg-red-900/30 border-red-500/40"
          }`}
        >
          <div className="text-5xl mb-3">{imposterFound ? "🎉" : "😈"}</div>
          <h2 className="text-2xl font-black text-white mb-1">
            {imposterFound ? "L'infiltré est démasqué !" : "L'infiltré s'échappe !"}
          </h2>
          <p className="text-white/70 text-sm mb-4">
            {result.imposterName} jouait{" "}
            <span className="text-red-300 font-bold">{spyRole?.personnageNom ?? "?"}</span>
            {isInfiltre && (
              <>
                {" "}· Les autres jouaient{" "}
                <span className="text-green-300 font-bold">{innocentRole?.personnageNom ?? "?"}</span>
              </>
            )}
            {!isInfiltre && (
              <>
                {" "}· Univers :{" "}
                <span className="text-purple-300 font-bold">{truAnime}</span>
              </>
            )}
          </p>

          {result.imposterGuess ? (
            <div className={`inline-block rounded-xl px-4 py-2 ${guessedRight ? "bg-purple-500/30 border border-purple-400/40" : "bg-white/5 border border-white/10"}`}>
              <span className={`text-sm font-semibold ${guessedRight ? "text-purple-200" : "text-white/40"}`}>
                {guessedRight
                  ? `🎯 Deviné : ${result.imposterGuess} (+4 pts)`
                  : `❌ Guess : ${result.imposterGuess}`}
              </span>
            </div>
          ) : (
            <span className="text-white/30 text-xs">L&apos;infiltré n&apos;a pas tenté de deviner</span>
          )}
        </div>

        {/* Classement */}
        <div className="bg-white/10 rounded-3xl p-6 border border-white/20 mb-5">
          <p className="text-white font-semibold text-sm uppercase tracking-widest mb-4">🏆 Classement</p>
          <div className="space-y-3">
            {sortedPlayers.map((player, rank) => {
              const isSpy = player === result.imposterName;
              const medal = rank === 0 ? "🥇" : rank === 1 ? "🥈" : rank === 2 ? "🥉" : "   ";
              return (
                <div
                  key={player}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 ${
                    isSpy ? "bg-red-500/20 border border-red-400/30" : "bg-white/5 border border-white/10"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl w-6">{medal}</span>
                    <span className="text-white font-semibold">{player}</span>
                    {isSpy && (
                      <span className="text-xs text-red-300 bg-red-500/20 px-2 py-0.5 rounded-full border border-red-400/30">
                        🕵️ infiltré
                      </span>
                    )}
                  </div>
                  <span className="text-2xl font-black text-purple-300">
                    {scores[player] ?? 0}
                    <span className="text-sm text-white/40 ml-1">pts</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Révélation des rôles — toujours visible ici (première révélation) */}
        <div className="bg-white/10 rounded-3xl p-5 border border-white/20 mb-5">
          <p className="text-white font-semibold text-sm uppercase tracking-widest mb-3">
            🎭 Qui jouait qui
          </p>
          {roles.map((r) => (
            <div
              key={r.playerName}
              className={`flex items-center justify-between rounded-2xl px-4 py-3 mb-2 last:mb-0 ${r.isImposter ? "bg-red-500/20 border border-red-400/30" : "bg-white/5 border border-white/10"}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-white font-bold">{r.playerName}</span>
                {r.isImposter && (
                  <span className="text-xs text-red-300 bg-red-500/20 px-2 py-0.5 rounded-full border border-red-400/30">
                    infiltré
                  </span>
                )}
              </div>
              <span className={`text-sm font-semibold ${r.isImposter ? "text-red-300" : "text-purple-300"}`}>
                {r.isImposter ? `🕵️ ${r.personnageNom ?? "?"}` : `🎭 ${r.personnageNom ?? "?"}`}
                {!isInfiltre && r.animeName && (
                  <span className="text-white/40 text-xs ml-1">· {r.animeName}</span>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Détails votes — collapsible */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full py-3 rounded-2xl bg-white/5 border border-white/10 text-white/60 text-sm font-semibold mb-4 hover:bg-white/10 transition-all"
        >
          {showDetails ? "▲ Masquer le détail des votes" : "▼ Voir le détail des votes"}
        </button>

        {showDetails && (
          <div className="bg-white/5 rounded-2xl p-5 border border-white/10 mb-5">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Votes</p>
            {Object.entries(result.votes).map(([voter, voted]) => (
              <div key={voter} className="flex items-center gap-2 text-sm mb-1">
                <span className="text-white/70 font-semibold">{voter}</span>
                <span className="text-white/30">→</span>
                <span className={`font-bold ${voted === result.imposterName ? "text-red-400" : "text-white/70"}`}>
                  {voted}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => {
              // window.location force un vrai rechargement : composant monté proprement, useEffect repart de zéro
              window.location.href = "/game";
            }}
            className="flex-1 py-4 rounded-2xl font-black text-base bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30 transition-all"
          >
            Rejouer 🔄
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem("spyfall_roles");
              sessionStorage.removeItem("spyfall_result");
              router.push("/");
            }}
            className="flex-1 py-4 rounded-2xl font-black text-base bg-white/15 hover:bg-white/20 text-white active:scale-[0.98] transition-all border border-white/20"
          >
            Nouveau jeu 🏠
          </button>
        </div>
      </div>
    </main>
  );
}
