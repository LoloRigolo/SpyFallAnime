export type GameMode = "infiltre" | "classique";

export interface Personnage {
  nom: string;
  proche_perso: string;
}

export interface Anime {
  id: string;
  nom: string;
  proche_groupe: string;
  personnages: Personnage[];
}

export interface ImposterData {
  nom: string;
  proche_perso: string;
  proche_groupe: null;
}

export interface AnimesData {
  animes: Anime[];
  imposter: ImposterData;
}

export interface Theme {
  id: string;
  anime: string;
  description: string;
  principal: { nom: string; info: string };
  infiltre: { nom: string; info: string };
}

export interface ThemesData {
  themes: Theme[];
}

export interface PlayerRole {
  playerName: string;
  playerIndex: number;
  isImposter: boolean;
  animeName?: string;
  animeId?: string;        // themeId for infiltré mode, animeId for classique
  personnageNom?: string;
  proche_perso: string;    // "info" in infiltré mode
  proche_groupe?: string | null;
}

export interface GameState {
  players: string[];
  roles: PlayerRole[];
  currentRevealIndex: number;
  phase: "setup" | "reveal" | "playing" | "vote" | "results";
  scores: Record<string, number>;
  gameMode: GameMode;
  votes?: Record<string, string>;
}
