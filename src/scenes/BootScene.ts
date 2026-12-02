import Phaser from 'phaser';
import { assetUrl } from '../data/loader';
import { getContext } from '../systems/context';
import { applyAccessibility } from '../systems/accessibility';
import { audio } from '../systems/audio';
import { setClickHook } from '../systems/ui';

export class BootScene extends Phaser.Scene {
  private missing: string[] = [];
  private bar!: Phaser.GameObjects.Graphics;

  constructor() { super('BootScene'); }

  preload(): void {
    const ctx = getContext(this);
    this.cameras.main.setBackgroundColor('#101822');
    this.bar = this.add.graphics();
    this.drawBar(0);
    this.load.on('progress', (v: number) => this.drawBar(v));
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.missing.push(file.key);
      console.warn(`[ENGAGEMENT] ressource manquante : ${file.key}`);
    });

    this.load.image('title-bg', assetUrl('backgrounds/title.png'));
    for (const room of ctx.data.rooms) {
      this.load.image(`room:${room.id}`, assetUrl(`backgrounds/${room.image}.png`));
    }
    this.load.spritesheet('teacher_f', assetUrl('sprites/teacher_f.png'), { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet('teacher_m', assetUrl('sprites/teacher_m.png'), { frameWidth: 32, frameHeight: 48 });
    for (const student of ctx.data.students) {
      this.load.spritesheet(`sprite:${student.id}`, assetUrl(`sprites/${student.sprite}.png`), { frameWidth: 32, frameHeight: 48 });
      this.load.image(`portrait:${student.id}`, assetUrl(`portraits/${student.portrait}.png`));
    }
  }

  private drawBar(value: number): void {
    const { width, height } = this.scale;
    this.bar.clear();
    this.bar.fillStyle(0x223344, 1);
    this.bar.fillRect(width / 2 - 120, height / 2 + 12, 240, 10);
    this.bar.fillStyle(0xc25c6c, 1);
    this.bar.fillRect(width / 2 - 118, height / 2 + 14, 236 * value, 6);
  }

  create(): void {
    const ctx = getContext(this);
    applyAccessibility(ctx.state.settings);
    audio.init(ctx.state.settings);
    audio.startMusic();
    audio.applySettings(ctx.state.settings);
    setClickHook(() => audio.play('blip'));
    for (const key of ['teacher_f', 'teacher_m', ...ctx.data.students.map((s) => `sprite:${s.id}`)]) {
      this.createAnimations(key);
    }
    this.registry.set('missingAssets', this.missing);
    this.time.delayedCall(120, () => this.scene.start('TitleScene'));
  }

  private createAnimations(key: string): void {
    const make = (name: string, frames: number[], rate: number, repeat = -1): void => {
      if (this.anims.exists(`${key}:${name}`)) return;
      this.anims.create({
        key: `${key}:${name}`,
        frames: frames.map((frame) => ({ key, frame })),
        frameRate: rate,
        repeat,
      });
    };
    make('walk-down', [0, 1, 2], 7);
    make('walk-left', [3, 4, 5], 7);
    make('walk-right', [6, 7, 8], 7);
    make('walk-up', [9, 10, 11], 7);
    make('write', [12, 13], 3);
    make('speak', [14, 14], 3);
    make('sit', [18], 2);
    make('sit-write', [18, 19], 3);
    make('sit-read', [20], 2);
    make('sit-think', [21], 2);
    make('sit-talk', [22], 3);
  }
}
