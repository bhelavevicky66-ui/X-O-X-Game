
export type Player = 'X' | 'O' | null;

export enum GameMode {
  CLASSIC = 'CLASSIC',
  TIMED = 'TIMED',
  CHALLENGE = 'CHALLENGE'
}

export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD'
}

export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  LOBBY = 'LOBBY'
}

export interface GameState {
  board: Player[];
  blocked: number[];
  size: number;
  winner: Player | 'DRAW';
  winningPath: number[] | null;
  turn: Player;
  timeLeft: number;
  status: GameStatus;
  isAiGame: boolean;
  difficulty: Difficulty;
  mode: GameMode;
}

export interface Stats {
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  bestStreak: number;
}
