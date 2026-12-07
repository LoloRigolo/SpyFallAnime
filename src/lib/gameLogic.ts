import animesData from "@/data/animes.json";
import themesData from "@/data/themes.json";
import type { AnimesData, ThemesData, PlayerRole, GameState, GameMode } from "@/types/game";

const animes = animesData as AnimesData;
const themes = themesData as ThemesData;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mode Infiltré: n-1 joueurs ont le perso principal, 1 a le perso infiltré
// PERSONNE ne sait s'il est l'infiltré — toutes les cartes se ressemblent
export function assignRolesInfiltre(players: string[], excludeThemeId?: string): PlayerRole[] {
  const available = themes.themes.filter((t) => t.id !== excludeThemeId);
  const theme = available[Math.floor(Math.random() * available.length)];
  const imposterIndex = Math.floor(Math.random() * players.length);

  return players.map((name, i) => ({
    playerName: name,
    playerIndex: i,
    isImposter: i === imposterIndex,
    animeName: theme.anime,
    animeId: theme.id,
    personnageNom: i === imposterIndex ? theme.infiltre.nom : theme.principal.nom,
    proche_perso: i === imposterIndex ? theme.infiltre.info : theme.principal.info,
    proche_groupe: null,
  }));
}

// Mode Classique: chaque innocent a un perso différent, l'imposteur ne sait rien
export function assignRolesClassique(players: string[]): PlayerRole[] {
  const imposterIndex = Math.floor(Math.random() * players.length);
  const anime = animes.animes[Math.floor(Math.random() * animes.animes.length)];
  const shuffledPersonnages = shuffle(anime.personnages);

  let persoIndex = 0;
  return players.map((name, i) => {
    if (i === imposterIndex) {
      return {
        playerName: name,
        playerIndex: i,
        isImposter: true,
        proche_perso: animes.imposter.proche_perso,
        proche_groupe: null,
      };
    }
    const perso = shuffledPersonnages[persoIndex % shuffledPersonnages.length];
    persoIndex++;
    return {
      playerName: name,
      playerIndex: i,
      isImposter: false,
      animeName: anime.nom,
      animeId: anime.id,
      personnageNom: perso.nom,
      proche_perso: perso.proche_perso,
      proche_groupe: anime.proche_groupe,
    };
  });
}

export function assignRoles(players: string[], mode: GameMode): PlayerRole[] {
  return mode === "infiltre"
    ? assignRolesInfiltre(players)
    : assignRolesClassique(players);
}

export function calculateScores(
  state: GameState,
  votes: Record<string, string>,
  imposterGuess?: string
): Record<string, number> {
  const newScores = { ...state.scores };
  const imposterRole = state.roles.find((r) => r.isImposter);
  if (!imposterRole) return newScores;

  const imposterName = imposterRole.playerName;

  const voteCounts: Record<string, number> = {};
  Object.values(votes).forEach((voted) => {
    voteCounts[voted] = (voteCounts[voted] || 0) + 1;
  });

  const maxVotes = Math.max(...Object.values(voteCounts));
  const mostVoted = Object.entries(voteCounts)
    .filter(([, v]) => v === maxVotes)
    .map(([k]) => k);

  const imposterFound = mostVoted.length === 1 && mostVoted[0] === imposterName;

  if (!imposterFound) {
    newScores[imposterName] = (newScores[imposterName] || 0) + 2;
  } else {
    state.players.forEach((p) => {
      if (p !== imposterName) {
        newScores[p] = (newScores[p] || 0) + 1;
      }
    });
  }

  // Bonus +4 si l'infiltré devine correctement (peut s'ajouter dans les 2 cas)
  if (imposterGuess) {
    const correctTarget =
      state.gameMode === "infiltre"
        ? state.roles.find((r) => !r.isImposter)?.personnageNom
        : state.roles.find((r) => !r.isImposter)?.animeName;

    if (
      correctTarget &&
      imposterGuess.trim().toLowerCase() === correctTarget.trim().toLowerCase()
    ) {
      newScores[imposterName] = (newScores[imposterName] || 0) + 4;
    }
  }

  return newScores;
}

export function getAnimeList(): string[] {
  return animes.animes.map((a) => a.nom);
}

// Retourne les persos du même anime en priorité, complète avec d'autres si moins de 6
export function getThemeGuessOptions(themeId: string): string[] {
  const current = themes.themes.find((t) => t.id === themeId);
  if (!current) return [];

  // Tous les persos du même anime
  const pool: string[] = [];
  themes.themes
    .filter((t) => t.anime === current.anime)
    .forEach((t) => {
      pool.push(t.principal.nom);
      pool.push(t.infiltre.nom);
    });

  const unique = [...new Set(pool)];

  // Si moins de 6 options, compléter avec des persos d'autres animes
  if (unique.length < 6) {
    const others: string[] = [];
    themes.themes
      .filter((t) => t.anime !== current.anime)
      .forEach((t) => {
        others.push(t.principal.nom);
        others.push(t.infiltre.nom);
      });
    const extra = shuffle([...new Set(others)]).slice(0, 8 - unique.length);
    unique.push(...extra);
  }

  return shuffle(unique);
}

// Retourne la description du thème pour l'écran "tous prêts"
export function getThemeDescription(themeId: string): string {
  const theme = themes.themes.find((t) => t.id === themeId);
  return theme?.description ?? "";
}
