import type Phaser from 'phaser';
import type { GameData, SaveState } from '../interfaces/types';

interface Context {
  data: GameData;
  state: SaveState;
  save(): Promise<void>;
}

let context: Context | null = null;

export function createContext(data: GameData, state: SaveState, save: () => Promise<void>): Context {
  context = { data, state, save };
  return context;
}

export function getContext(_scene?: Phaser.Scene): Context {
  if (!context) throw new Error('Contexte de jeu non initialisé.');
  return context;
}

export function getGameData(): GameData {
  return getContext().data;
}

export function getState(): SaveState {
  return getContext().state;
}

export async function persist(): Promise<void> {
  await getContext().save();
}
