import Phaser from 'phaser';
import { getContext, persist } from '../systems/context';
import { getGameData } from '../systems/context';
import { audio } from '../systems/audio';
import { GameInput } from '../systems/input';
import { button, h, showWorldHud } from '../ui/dom';
import type { Room, RoomHotspot } from '../interfaces/types';

interface SeatManifest { seats?: Record<string, [number, number][]> }

/** Le décor est dessiné en 640×360 ; le canvas 1280×720 l'affiche à zoom entier ×2. */
const WORLD_SCALE = 2;
/** Centre de table → assise de la chaise : le bas du sprite tombe 16 px avant le plateau. */
const SEAT_BOTTOM_OFFSET_Y = -16;

export class RoomScene extends Phaser.Scene {
  private roomId = 'ulis';
  private gameInput!: GameInput;
  private player!: Phaser.Physics.Arcade.Sprite;
  private hotspots: { hotspot: RoomHotspot; marker: Phaser.GameObjects.Graphics }[] = [];
  private npcs: { studentId: string; sprite: Phaser.GameObjects.Sprite }[] = [];
  private prompt = '';

  constructor() { super('RoomScene'); }

  init(data: { room?: string }): void {
    this.roomId = data?.room && getGameData().rooms.some((r) => r.id === data.room) ? data.room : 'ulis';
  }

  create(): void {
    const ctx = getContext(this);
    const room = ctx.data.rooms.find((r) => r.id === this.roomId) ?? ctx.data.rooms[0];
    const { width, height } = this.scale;
    const viewWidth = width / WORLD_SCALE;
    const viewHeight = height / WORLD_SCALE;
    this.cameras.main.setZoom(WORLD_SCALE).centerOn(viewWidth / 2, viewHeight / 2);
    this.physics.world.setBounds(0, 0, viewWidth, viewHeight);
    this.cameras.main.setBackgroundColor('#101820');
    this.add.image(viewWidth / 2, viewHeight / 2, `room:${room.id}`).setDisplaySize(viewWidth, viewHeight);

    // Points interactifs : repères discrets dans le décor, libellés dans la zone HUD extérieure.
    for (const hotspot of room.hotspots) {
      const g = this.add.graphics();
      g.fillStyle(0xeec783, 0.75);
      g.fillCircle(hotspot.x + hotspot.width / 2, hotspot.y + hotspot.height / 2, 4);
      g.lineStyle(1, 0x0e1620, 0.9);
      g.strokeCircle(hotspot.x + hotspot.width / 2, hotspot.y + hotspot.height / 2, 5);
      g.setDepth(5);
      this.hotspots.push({ hotspot, marker: g });
    }

    // Élèves assis, centrés derrière leur table : aucun élément flottant.
    const manifest = ctx.data.manifest as SeatManifest;
    const seats = manifest.seats?.[room.id] ?? this.defaultSeats(room.id);
    const seatedIds = ctx.data.students.slice(0, seats.length).map((s) => s.id);
    for (const [i, seat] of seats.entries()) {
      const studentId = seatedIds[i];
      if (!studentId) continue;
      const sprite = this.add.sprite(seat[0], seat[1] + SEAT_BOTTOM_OFFSET_Y, `sprite:${studentId}`, 18)
        .setOrigin(0.5, 1).setDepth(6);
      const pose = i % 4 === 0 ? 'sit-write' : i % 3 === 0 ? 'sit-read' : 'sit';
      sprite.play(`sprite:${studentId}:${pose}`, true);
      this.npcs.push({ studentId, sprite });
    }

    this.player = this.physics.add.sprite(320, 320, ctx.state.avatar, 0).setOrigin(0.5, 1).setDepth(10);
    this.player.setCollideWorldBounds(true);
    (this.player.body as Phaser.Physics.Arcade.Body).setSize(18, 20).setOffset(7, 28);
    this.gameInput = new GameInput(this, ctx.state.settings);
    ctx.state.currentRoom = room.id;
    void persist();

    this.buildHud(room);

    this.events.once('shutdown', () => { this.hotspots = []; this.npcs = []; });
  }

  private defaultSeats(roomId: string): [number, number][] {
    if (roomId === 'classe') return Array.from({ length: 20 }, (_, i) => [92 + (i % 4) * 132, 150 + Math.floor(i / 4) * 56] as [number, number]);
    if (roomId === 'ulis') return Array.from({ length: 8 }, (_, i) => [112 + (i % 4) * 144, 176 + Math.floor(i / 4) * 96] as [number, number]);
    if (roomId === 'techno') return Array.from({ length: 6 }, (_, i) => [128 + (i % 3) * 192, 182 + Math.floor(i / 3) * 96] as [number, number]);
    if (roomId === 'professeurs') return [[216, 214], [424, 214]];
    if (roomId === 'neuro') return [[168, 262], [472, 262]];
    if (roomId === 'bibliotheque') return [[232, 258], [408, 258]];
    return [];
  }

  private buildHud(room: Room): void {
    const go = (key: string, payload?: object): void => { this.scene.start(key, payload); };
    const actions = h('div', { class: 'hud-actions' }, [
      button('Missions', () => go('MissionSelectScene'), { variant: 'primary' }),
      button('Définition', () => go('RoomDefinitionScene', { room: room.id })),
      button('Neurosciences', () => go('NeuroScene')),
      button('Outils', () => go('ToolsScene', { returnTo: 'RoomScene' })),
      button('Bibliothèque', () => go('LibraryScene', { returnTo: 'RoomScene' })),
      button('Bilan', () => go('BilanScene')),
    ]);
    showWorldHud(this, h('div', { class: 'ui-row', attrs: { style: 'width:100%;' } }, [
      h('span', { class: 'hud-title', text: room.titre }),
      h('span', { class: 'hud-text', attrs: { id: 'room-prompt' }, text: room.sousTitre }),
      actions,
    ]));
  }

  private setPrompt(text: string): void {
    if (text === this.prompt) return;
    this.prompt = text;
    const node = document.getElementById('room-prompt');
    if (node) node.textContent = text;
  }

  update(): void {
    const vector = this.gameInput.vector();
    this.player.setVelocity(vector.x * 112, vector.y * 112);
    this.player.setPosition(
      Phaser.Math.Clamp(this.player.x, 20, this.scale.width / WORLD_SCALE - 20),
      Phaser.Math.Clamp(this.player.y, 138, this.scale.height / WORLD_SCALE - 12),
    );
    if (vector.x || vector.y) {
      const anim = Math.abs(vector.x) > Math.abs(vector.y)
        ? (vector.x > 0 ? 'walk-right' : 'walk-left')
        : (vector.y > 0 ? 'walk-down' : 'walk-up');
      this.player.anims.play(`${this.player.texture.key}:${anim}`, true);
    } else {
      this.player.anims.stop();
      this.player.setFrame(0);
    }

    let closest: { label: string; action: () => void; distance: number } | null = null;
    for (const { hotspot } of this.hotspots) {
      const cx = hotspot.x + hotspot.width / 2;
      const cy = hotspot.y + hotspot.height / 2;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, cx, cy);
      if (distance < 52 && (!closest || distance < closest.distance)) {
        closest = { label: hotspot.label, distance, action: () => this.activate(hotspot) };
      }
    }
    for (const npc of this.npcs) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.sprite.x, npc.sprite.y);
      if (distance < 46 && (!closest || distance < closest.distance)) {
        closest = { label: `Parler avec ${getGameData().students.find((s) => s.id === npc.studentId)?.name ?? 'un élève'}`, distance, action: () => this.scene.start('DialogueScene', { studentId: npc.studentId, returnTo: 'RoomScene', room: this.roomId }) };
      }
    }
    this.setPrompt(closest ? `E — ${closest.label}` : getGameData().rooms.find((r) => r.id === this.roomId)?.sousTitre ?? '');
    if (this.gameInput.just('interact') && closest) {
      audio.play('validate');
      closest.action();
    }
    if (this.gameInput.just('pause')) this.scene.start('PauseScene', { room: this.roomId });
  }

  private activate(hotspot: RoomHotspot): void {
    const { action } = hotspot;
    if (action.type === 'situation' && action.target) this.scene.start('MissionScene', { situationId: action.target, from: 'RoomScene', room: this.roomId });
    else if (action.type === 'module') this.scene.start(action.target ? 'ModuleScene' : 'NeuroScene', action.target ? { moduleId: action.target, returnTo: 'RoomScene' } : { returnTo: 'RoomScene' });
    else if (action.type === 'room' && action.target) this.scene.start('RoomScene', { room: action.target });
    else if (action.type === 'roominfo') this.scene.start('RoomDefinitionScene', { room: this.roomId });
    else if (action.type === 'tool') this.scene.start('ToolsScene', { returnTo: 'RoomScene', toolId: action.target });
    else if (action.type === 'rewards') this.scene.start('RewardScene', { returnTo: 'RoomScene' });
    else if (action.type === 'neuromyth') this.scene.start('NeuromythScene', { returnTo: 'RoomScene' });
    else if (action.type === 'gallery') this.scene.start('GalleryScene', { returnTo: 'RoomScene' });
    else if (action.type === 'bilan') this.scene.start('BilanScene');
    else this.showInfo(hotspot);
  }

  private showInfo(hotspot: RoomHotspot): void {
    const node = document.getElementById('room-prompt');
    if (node) node.textContent = `${hotspot.label} — ${hotspot.description}`;
  }
}
