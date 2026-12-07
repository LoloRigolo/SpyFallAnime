"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { assignRoles, assignRolesInfiltre, getThemeDescription } from "@/lib/gameLogic";
import type { GameMode, PlayerRole } from "@/types/game";

export default function GamePage() {
  const router = useRouter();
  const [roles, setRoles] = useState<PlayerRole[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>("infiltre");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [allRevealed, setAllRevealed] = useState(false);
  const [themeDesc, setThemeDesc] = useState("");

  useEffect(() => {
    // Réinitialiser tous les états à chaque nouvelle partie
    setCurrentIndex(0);
    setRevealed(false);
    setShowInfo(false);
    setAllRevealed(false);
    setThemeDesc("");
    setRoles([]);

    const rawPlayers = sessionStorage.getItem("spyfall_players");
    const rawMode = sessionStorage.getItem("spyfall_mode") as GameMode | null;
    if (!rawPlayers) { window.location.href = "/"; return; }

    const players: string[] = JSON.parse(rawPlayers);
    const mode: GameMode = rawMode ?? "infiltre";
    setGameMode(mode);

    const assignedRoles = assignRoles(players, mode);
    setRoles(assignedRoles);
    sessionStorage.setItem("spyfall_roles", JSON.stringify(assignedRoles));

    if (mode === "infiltre") {
      const themeId = assignedRoles[0]?.animeId ?? "";
      setThemeDesc(getThemeDescription(themeId));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // [] = une seule exécution au montage, garantit un état propre

  const currentPlayer = roles[currentIndex];

  const handleReveal = () => {
    setRevealed(true);
    setShowInfo(false);
  };

  const handleNext = () => {
    setRevealed(false);
    setShowInfo(false);
    if (currentIndex + 1 >= roles.length) {
      setAllRevealed(true);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleChangeTheme = () => {
    const rawPlayers = sessionStorage.getItem("spyfall_players");
    if (!rawPlayers) return;
    const players: string[] = JSON.parse(rawPlayers);
    const currentThemeId = roles[0]?.animeId;
    const newRoles = assignRolesInfiltre(players, currentThemeId);
    setRoles(newRoles);
    sessionStorage.setItem("spyfall_roles", JSON.stringify(newRoles));
    const newThemeId = newRoles[0]?.animeId ?? "";
    setThemeDesc(getThemeDescription(newThemeId));
    // Reset reveal state to let everyone re-read their card
    setCurrentIndex(0);
    setRevealed(false);
    setShowInfo(false);
    setAllRevealed(false);
  };

  if (roles.length === 0) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex items-center justify-center">
        <div className="text-white text-xl animate-pulse">Chargement...</div>
      </main>
    );
  }

  // Écran "tous prêts"
  if (allRevealed) {
    const isInfiltre = gameMode === "infiltre";
    const animeName = roles.find((r) => r.animeName)?.animeName ?? "";
    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          <div className="text-6xl mb-4">🎮</div>
          <h2 className="text-3xl font-black text-white mb-2">Tout le monde est prêt !</h2>

          {isInfiltre && (
            <div className="bg-white/10 rounded-2xl px-5 py-4 border border-white/20 mb-5">
              <p className="text-purple-300 text-xs uppercase tracking-widest font-semibold mb-1">
                Univers de la partie
              </p>
              <p className="text-white font-black text-xl">{animeName}</p>
              {themeDesc && (
                <p className="text-white/50 text-xs mt-1">{themeDesc}</p>
              )}
            </div>
          )}

          <div className="bg-white/10 rounded-2xl p-5 border border-white/20 mb-4 text-left">
            <p className="text-white font-semibold mb-3 text-sm uppercase tracking-widest">
              Comment jouer
            </p>
            <ul className="text-white/70 text-sm space-y-2">
              {isInfiltre ? (
                <>
                  <li>🎭 Chacun joue un personnage de <strong className="text-white">{animeName}</strong></li>
                  <li>🕵️ Un joueur joue un personnage <strong className="text-white">différent</strong> des autres sans le savoir</li>
                  <li>❓ Posez des questions sur votre personnage à tour de rôle</li>
                  <li>🔍 Repérez celui dont les réponses ne collent pas avec les vôtres</li>
                  <li>🗳️ Votez pour désigner l&apos;infiltré</li>
                </>
              ) : (
                <>
                  <li>🌐 Chaque innocent a un perso dans un anime secret</li>
                  <li>🕵️ L&apos;imposteur <strong className="text-white">ne sait rien</strong> de l&apos;univers</li>
                  <li>❓ Posez des questions à tour de rôle</li>
                  <li>🗳️ Votez pour désigner l&apos;imposteur</li>
                </>
              )}
            </ul>
          </div>

          <div className="bg-white/5 rounded-2xl p-4 border border-white/10 mb-5 text-left">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Points</p>
            <div className="text-white/80 text-sm space-y-1">
              <p>🏆 Infiltré non trouvé → <span className="text-yellow-400 font-bold">+2 pts</span></p>
              <p>🏆 Infiltré trouvé → <span className="text-green-400 font-bold">+1 pt</span> à chaque innocent</p>
              <p>🏆 Infiltré devine le perso → <span className="text-purple-400 font-bold">+4 pts</span> bonus</p>
            </div>
          </div>

          {isInfiltre && (
            <button
              onClick={handleChangeTheme}
              className="w-full py-3 rounded-2xl mb-3 font-semibold text-sm bg-white/5 border border-white/15 text-white/60 hover:bg-white/10 hover:text-white/80 transition-all"
            >
              🔄 Changer de thème — quelqu&apos;un ne connaît pas cet univers
            </button>
          )}

          <button
            onClick={() => router.push("/vote")}
            className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30 transition-all"
          >
            Passer au vote →
          </button>
        </div>
      </main>
    );
  }

  const isInfiltre = gameMode === "infiltre";

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Progress */}
        <div className="flex gap-1.5 mb-8 justify-center">
          {roles.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full flex-1 transition-all ${
                i < currentIndex ? "bg-purple-500" : i === currentIndex ? "bg-purple-300" : "bg-white/20"
              }`}
            />
          ))}
        </div>

        {!revealed && (
          <div className="text-center">
            <div className="text-6xl mb-6">🙈</div>
            <h2 className="text-2xl font-black text-white mb-2">C&apos;est le tour de</h2>
            <p className="text-4xl font-black text-purple-300 mb-6">
              {currentPlayer?.playerName}
            </p>
            <p className="text-white/60 mb-8 text-sm">
              Les autres ne regardent pas !<br />
              Passez le téléphone à {currentPlayer?.playerName}.
            </p>
            <button
              onClick={handleReveal}
              className="w-full py-5 rounded-2xl font-black text-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-purple-500/30 transition-all"
            >
              Voir mon rôle 👁️
            </button>
          </div>
        )}

        {revealed && currentPlayer && (
          <div>
            {/* MODE INFILTRÉ — carte identique pour tous, pas de badge "infiltré" */}
            {isInfiltre && (
              <div>
                <div className="bg-indigo-900/40 border border-indigo-400/40 rounded-3xl p-6 mb-4">
                  <div className="flex justify-between items-center mb-5">
                    <span className="text-indigo-400 text-xs font-semibold uppercase tracking-widest">
                      🎭 Ton personnage
                    </span>
                    <span className="text-indigo-300 text-sm font-bold">
                      {currentPlayer.animeName}
                    </span>
                  </div>

                  <h3 className="text-white font-black text-3xl text-center mb-6">
                    {currentPlayer.personnageNom}
                  </h3>

                  {/* Bouton Info unique */}
                  <button
                    onClick={() => setShowInfo(!showInfo)}
                    className="w-full bg-white/10 hover:bg-white/15 rounded-2xl p-4 text-left transition-all border border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-purple-300 font-bold text-xs uppercase tracking-widest">
                        📋 Info
                      </span>
                      <span className="text-white/40 text-xs">
                        {showInfo ? "▲ cacher" : "▼ voir"}
                      </span>
                    </div>
                    {showInfo && (
                      <p className="text-white/80 text-sm leading-relaxed mt-3">
                        {currentPlayer.proche_perso}
                      </p>
                    )}
                  </button>
                </div>

                <p className="text-white/30 text-xs text-center mb-5">
                  Mémorise bien ton personnage, puis cache l&apos;écran avant de passer le téléphone.
                </p>
              </div>
            )}

            {/* MODE CLASSIQUE — Imposteur */}
            {!isInfiltre && currentPlayer.isImposter && (
              <div>
                <div className="bg-red-900/40 border border-red-500/40 rounded-3xl p-8 mb-4 text-center">
                  <div className="text-6xl mb-4">🕵️</div>
                  <div className="inline-block bg-red-500/20 border border-red-400/50 rounded-full px-4 py-1 mb-4">
                    <span className="text-red-300 font-bold text-sm uppercase tracking-widest">
                      IMPOSTEUR
                    </span>
                  </div>
                  <h3 className="text-white font-black text-2xl mb-3">Tu es l&apos;espion !</h3>
                  <p className="text-white/70 text-sm leading-relaxed">
                    {currentPlayer.proche_perso}
                  </p>
                </div>
                <p className="text-white/40 text-xs text-center mb-5">
                  Reste discret. Écoute les indices des autres pour deviner l&apos;univers.
                </p>
              </div>
            )}

            {/* MODE CLASSIQUE — Innocent */}
            {!isInfiltre && !currentPlayer.isImposter && (
              <div>
                <div className="bg-indigo-900/40 border border-indigo-400/40 rounded-3xl p-6 mb-4">
                  <div className="flex justify-between items-center mb-5">
                    <span className="text-indigo-400 text-xs font-semibold uppercase tracking-widest">
                      🎭 Ton personnage
                    </span>
                    <span className="text-indigo-300 text-sm font-bold">
                      {currentPlayer.animeName}
                    </span>
                  </div>
                  <h3 className="text-white font-black text-3xl text-center mb-6">
                    {currentPlayer.personnageNom}
                  </h3>
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowInfo(showInfo ? false : true)}
                      className="w-full bg-white/10 hover:bg-white/15 rounded-2xl p-4 text-left transition-all border border-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-purple-300 font-bold text-xs uppercase tracking-widest">
                          🧩 Proche Perso
                        </span>
                        <span className="text-white/40 text-xs">
                          {showInfo ? "▲ cacher" : "▼ voir"}
                        </span>
                      </div>
                      {showInfo && (
                        <p className="text-white/80 text-sm leading-relaxed mt-3">
                          {currentPlayer.proche_perso}
                        </p>
                      )}
                    </button>
                    <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                      <span className="text-green-300 font-bold text-xs uppercase tracking-widest block mb-2">
                        🌐 Proche Groupe
                      </span>
                      <p className="text-white/60 text-sm leading-relaxed">
                        {currentPlayer.proche_groupe}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={handleNext}
              className="w-full py-4 rounded-2xl font-black text-lg bg-white/15 hover:bg-white/20 text-white active:scale-[0.98] transition-all border border-white/20"
            >
              {currentIndex + 1 >= roles.length ? "Commencer ✅" : "Passer au suivant →"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
