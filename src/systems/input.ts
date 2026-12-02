import Phaser from 'phaser';
import type { Settings } from '../interfaces/types';

/** Commandes simplifiées : flèches/ZQSD, E, Échap, H. Tout le reste est accessible par boutons. */
export class GameInput {
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene, settings: Settings) {
    const keyboard = scene.input.keyboard;
    const codes = (name: string): string[] => {
      if (name === 'up') return [settings.keys.up ?? 'UP', 'W', 'Z'];
      if (name === 'down') return [settings.keys.down ?? 'DOWN', 'S'];
      if (name === 'left') return [settings.keys.left ?? 'LEFT', 'Q', 'A'];
      if (name === 'right') return [settings.keys.right ?? 'RIGHT', 'D'];
      return [settings.keys[name] ?? name];
    };
    const map: Record<string, Phaser.Input.Keyboard.Key[]> = {};
    for (const name of ['up', 'down', 'left', 'right', 'interact', 'pause', 'help']) {
      map[name] = codes(name)
        .map((code) => keyboard?.addKey(code, false, true) ?? undefined)
        .filter((key): key is Phaser.Input.Keyboard.Key => Boolean(key));
    }
    this.keys = map;
  }

  down(name: string): boolean {
    return this.keys[name]?.some((key) => key.isDown) ?? false;
  }

  just(name: string): boolean {
    return this.keys[name]?.some((key) => Phaser.Input.Keyboard.JustDown(key)) ?? false;
  }

  /** Déplacement normalisé, compatible ZQSD et flèches. */
  vector(): { x: number; y: number } {
    const x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    const y = (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }
}
