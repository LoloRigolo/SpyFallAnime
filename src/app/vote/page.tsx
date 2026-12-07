"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateScores, getAnimeList, getThemeGuessOptions } from "@/lib/gameLogic";
import type { GameMode, PlayerRole, GameState } from "@/types/game";

export default function VotePage() {
  const router = useRouter();
  const [players, setPlayers] = useState<string[]>([]);
  const [roles, setRoles] = useState<PlayerRole[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>("infiltre");
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [currentVoterIndex, setCurrentVoterIndex] = useState(0);

  // Phase: "voting" → "reveal" → "guess" → done
  const [phase, setPhase] = useState<"voting" | "reveal" | "guess">("voting");
  const [infiltreName, setInfiltreName] = useState("");
  const [infiltrePerso, setInfilrePerso] = useState("");
  const [principalPerso, setPrincipalPerso] = useState("");
  const [themeId, setThemeId] = useState("");
  const [imposterGuess, setImposterGuess] = useState("");
  const [imposterFound, setImposterFound] = useState(false);

  useEffect(() => {
    const rawPlayers = sessionStorage.getItem("spyfall_players");
    const rawRoles = sessionStorage.getItem("spyfall_roles");
    const rawMode = sessionStorage.getItem("spyfall_mode") as GameMode | null;
    if (!rawPlayers || !rawRoles) { router.push("/"); return; }

    const p: string[] = JSON.parse(rawPlayers);
    const r: PlayerRole[] = JSON.parse(rawRoles);
    const mode: GameMode = rawMode ?? "infiltre";

    setPlayers(p);
    setRoles(r);
    setGameMode(mode);

    const spy = r.find((x) => x.isImposter);
    const innocent = r.find((x) => !x.isImposter);
    if (spy) {
      setInfiltreName(spy.playerName);
      setInfilrePerso(spy.personnageNom ?? "");
      setThemeId(spy.animeId ?? "");
    }
    if (innocent) {
      setPrincipalPerso(innocent.personnageNom ?? "");
    }
  }, [router]);

  const currentVoter = players[currentVoterIndex];

  const handleVote = (suspected: string) => {
    if (votes[currentVoter] || suspected === currentVoter) return;
    setVotes((prev) => ({ ...prev, [currentVoter]: suspected }));
  };

  const handleNextVoter = () => {
    if (currentVoterIndex + 1 >= players.length) {
      // Calculer si l'infiltré est trouvé
      const updatedVotes = { ...votes };
      const voteCounts: Record<string, number> = {};
      Object.values(updatedVotes).forEach((v) => {
        voteCounts[v] = (voteCounts[v] || 0) + 1;
      });
      const max = Math.max(...Object.values(voteCounts));
      const topVoted = Object.entries(voteCounts).filter(([, v]) => v === max).map(([k]) => k);
      const found = topVoted.length === 1 && topVoted[0] === infiltreName;
      setImposterFound(found);
      setPhase("reveal");
    } else {
      setCurrentVoterIndex((i) => i + 1);
    }
  };

  const handleGoToGuess = () => setPhase("guess");

  const handleFinish = () => {
    const rawScores = sessionStorage.getItem("spyfall_scores");
    const prevScores: Record<string, number> = rawScores
      ? JSON.parse(rawScores)
      : Object.fromEntries(players.map((p) => [p, 0]));

    const gameState: GameState = {
      players,
      roles,
      currentRevealIndex: players.length,
      phase: "vote",
      scores: prevScores,
      gameMode,
    };

    const newScores = calculateScores(gameState, votes, imposterGuess || undefined);
    sessionStorage.setItem("spyfall_scores", JSON.stringify(newScores));
    sessionStorage.setItem(
      "spyfall_result",
      JSON.stringify({ votes, imposterGuess, imposterName: infiltreName, gameMode })
    );
    router.push("/results");
  };

  if (players.length === 0) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex items-center justify-center">
        <div className="text-white animate-pulse">Chargement...</div>
      </main>
    );
  }

  // Phase "reveal": on montre qui était l'infiltré après le vote
  if (phase === "reveal") {
    const voteCounts: Record<string, number> = {};
    Object.values(votes).forEach((v) => { voteCounts[v] = (voteCounts[v] || 0) + 1; });

    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="text-6xl mb-4">{imposterFound ? "🎉" : "😈"}</div>
            <h2 className="text-2xl font-black text-white mb-1">
              {imposterFound ? "L'infiltré est démasqué !" : "L'infiltré s'échappe !"}
            </h2>
          </div>

          {/* Résultat du vote — sans les rôles (révélés après la devinette) */}
          <div className="bg-white/10 rounded-3xl p-5 border border-white/20 mb-5">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Résultat du vote</p>
            {Object.entries(voteCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([name, count]) => (
                <div key={name} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                  <span className={`font-semibold ${name === infiltreName ? "text-red-300" : "text-white/70"}`}>
                    {name}
                  </span>
                  <span className="text-white/50 text-sm">{count} vote(s)</span>
                </div>
              ))}
          </div>

          {/* Invitation à deviner — sans révéler les persos */}
          <div className="bg-white/5 rounded-2xl p-4 border border-white/10 mb-5 text-center">
            <p className="text-white/60 text-sm">
              <span className="text-purple-300 font-bold">{infiltreName}</span>,
              c&apos;est toi l&apos;infiltré !<br />
              Avant de révéler les rôles, essaie de deviner quel personnage jouaient les autres.
            </p>
            <p className="text-white/40 text-xs mt-2">
              Bonne réponse = <span className="text-purple-300">+4 pts</span> bonus
            </p>
          </div>

          <button
            onClick={handleGoToGuess}
            className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30 transition-all"
          >
            {infiltreName}, tu avais deviné ? →
          </button>
        </div>
      </main>
    );
  }

  // Phase "guess": l'infiltré choisit le perso des autres
  if (phase === "guess") {
    const isInfiltre = gameMode === "infiltre";
    const guessOptions = isInfiltre ? getThemeGuessOptions(themeId) : getAnimeList();

    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center p-6 pt-10">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="text-5xl mb-3">🎯</div>
            <h2 className="text-2xl font-black text-white mb-1">{infiltreName}</h2>
            <p className="text-purple-300 text-base">
              {isInfiltre ? "Quel personnage jouaient les autres ?" : "Dans quel anime étions-nous ?"}
            </p>
            <p className="text-white/40 text-xs mt-1">
              Bonne réponse = <span className="text-purple-300">+4 pts</span> bonus
            </p>
          </div>

          {imposterGuess && (
            <div className="bg-purple-500/20 border border-purple-400/40 rounded-2xl px-4 py-3 mb-4 text-center">
              <span className="text-purple-200 font-bold">🎯 {imposterGuess}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 mb-6">
            {guessOptions.map((option) => (
              <button
                key={option}
                onClick={() => setImposterGuess((prev) => (prev === option ? "" : option))}
                className={`py-3 px-3 rounded-xl font-semibold text-sm transition-all border text-left ${
                  imposterGuess === option
                    ? "bg-purple-500/40 border-purple-400/70 text-white"
                    : "bg-white/10 border-white/15 text-white/70 hover:bg-white/20 hover:text-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <button
            onClick={handleFinish}
            className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30 transition-all"
          >
            {imposterGuess ? "Confirmer →" : "Passer sans deviner →"}
          </button>
        </div>
      </main>
    );
  }

  // Phase "voting"
  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex gap-1.5 mb-8 justify-center">
          {players.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full flex-1 transition-all ${
                i < currentVoterIndex ? "bg-green-500" : i === currentVoterIndex ? "bg-purple-300" : "bg-white/20"
              }`}
            />
          ))}
        </div>

        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🗳️</div>
          <h2 className="text-2xl font-black text-white mb-1">Vote</h2>
          <p className="text-purple-300 text-lg font-semibold">{currentVoter}</p>
          <p className="text-white/50 text-sm mt-1">
            Selon toi, qui jouait un personnage <span className="text-red-400">différent</span> ?
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {players
            .filter((p) => p !== currentVoter)
            .map((player) => {
              const isSelected = votes[currentVoter] === player;
              return (
                <button
                  key={player}
                  onClick={() => handleVote(player)}
                  disabled={!!votes[currentVoter]}
                  className={`w-full py-4 px-5 rounded-2xl font-bold text-lg transition-all border ${
                    isSelected
                      ? "bg-red-500/30 border-red-400/60 text-red-200 scale-[1.02]"
                      : votes[currentVoter]
                      ? "bg-white/5 border-white/10 text-white/30 cursor-not-allowed"
                      : "bg-white/10 border-white/20 text-white hover:bg-white/20 hover:scale-[1.01]"
                  }`}
                >
                  {isSelected ? `🎯 ${player}` : player}
                </button>
              );
            })}
        </div>

        {votes[currentVoter] && (
          <div className="text-center">
            <p className="text-white/60 text-sm mb-4">
              Vote pour <span className="text-red-400 font-bold">{votes[currentVoter]}</span>
            </p>
            <button
              onClick={handleNextVoter}
              className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl transition-all"
            >
              {currentVoterIndex + 1 >= players.length
                ? "Révéler l'infiltré →"
                : `Au tour de ${players[currentVoterIndex + 1]} →`}
            </button>
          </div>
        )}

        {!votes[currentVoter] && (
          <p className="text-white/30 text-xs text-center">
            {players.length - Object.keys(votes).length} joueur(s) restant(s)
          </p>
        )}
      </div>
    </main>
  );
}
