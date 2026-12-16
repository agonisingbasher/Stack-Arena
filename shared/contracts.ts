export type Locale = "pt-BR" | "en" | "es" | "fr";
export type Options = readonly [string, string, string, string];
export interface Prompt {
  id: string;
  text: string;
  options: Options;
}
export interface Player {
  id: string;
  name: string;
  points: number;
}
export interface Room {
  code: string;
  hostId: string;
  players: Player[];
  state: "lobby" | "playing" | "finished";
}
export interface Round {
  id: string;
  opensAt: string;
  closesAt: string;
  prompt: Prompt;
}
export interface Submission {
  roundId: string;
  option: number;
}
export interface Reveal {
  roundId: string;
  correct: number;
  ranking: Player[];
}
