// Draws the overworld with Phaser: tiles, NPCs, the chest and the mage, with a tweened step and a
// camera that follows. It only renders. Input, dialogue and every rule live in React and src/world,
// so the canvas can be swapped out (and is mocked in tests).
import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { PORTRAITS } from '../../campaign/data';
import type { Mage } from '../../campaign/mage';
import { MAPS, QUESTS, REGION_QUEST, type MapDef } from '../../world/maps';
import { chestOpen, gateOpen, npcPos, tile, type WorldState } from '../../world/world';

const T = 32;
const COLORS: Record<string, number> = {
  '#': 0x2a2633, T: 0x1f4d2e, '~': 0x1d4a6b, H: 0x6b4a3a, '.': 0x3c5a34, ',': 0x8a7650, '*': 0x5a5a66, '=': 0x7a5a2e,
  '>': 0x8a7650, '<': 0x8a7650, '^': 0x8a7650, v: 0x8a7650,
};

interface View { world: WorldState; mage: Mage }

class WorldScene extends Phaser.Scene {
  view!: View;
  drawnKey = '';
  layer?: Phaser.GameObjects.Container;
  player?: Phaser.GameObjects.Text;
  constructor() { super('world'); }

  ready = false;

  create() {
    this.cameras.main.setBackgroundColor('#14121a');
    this.ready = true;          // isActive() is still false inside create()
    this.sync(this.view);
  }

  /** Redraws the map when it (or what changes on it) changes, and moves the mage. */
  sync(view: View) {
    this.view = view;
    if (!this.ready) return;
    const { world, mage } = view;
    const map = MAPS[world.map];
    const key = `${world.map}|${mage.cleared.join()}|${world.flags.join()}`;
    if (key !== this.drawnKey) {
      this.drawnKey = key;
      this.drawMap(map, view);
      this.player?.destroy();
      this.player = this.add.text(world.x * T + T / 2, world.y * T + T / 2, PORTRAITS[mage.portrait] ?? '@', {
        fontFamily: 'Georgia, serif', fontSize: '22px', color: '#ffe8a3', stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(10);
      this.cameras.main.setBounds(0, 0, map.rows[0]!.length * T, map.rows.length * T);
      this.cameras.main.startFollow(this.player, true, 0.2, 0.2);
    } else if (this.player) {
      // finish a step still in flight, so quick key presses never leave the mage between tiles
      for (const tween of this.tweens.getTweensOf(this.player)) tween.complete();
      this.tweens.add({ targets: this.player, x: world.x * T + T / 2, y: world.y * T + T / 2, duration: 110 });
    }
  }

  drawMap(map: MapDef, { world, mage }: View) {
    this.layer?.destroy();
    const layer = this.add.container(0, 0);
    const g = this.add.graphics();
    layer.add(g);
    map.rows.forEach((row, y) => [...row].forEach((_, x) => {
      let t = tile(map, x, y);
      if (t === '=' && gateOpen(map, mage, world)) t = ',';
      const px = x * T, py = y * T;
      g.fillStyle(COLORS[t] ?? 0x3c5a34).fillRect(px, py, T, T);
      if (t === 'T') g.fillStyle(0x2f7a45).fillCircle(px + T / 2, py + T / 2, T * 0.38);
      if (t === 'H') g.fillStyle(0x9a3b2f).fillTriangle(px, py + T / 2, px + T / 2, py + 2, px + T, py + T / 2);
      if (t === '~') g.fillStyle(0x2b6a96).fillRect(px + 4, py + 10, T - 8, 3);
      if (t === '*') g.fillStyle(world.flags.includes(QUESTS[REGION_QUEST[map.region]].flags.done) ? 0xffd36b : 0x8a8a99).fillCircle(px + T / 2, py + T / 2, T * 0.3);
      if (t === '=') g.fillStyle(0x3b2a14).fillRect(px + 4, py + 2, 4, T - 4).fillRect(px + T - 8, py + 2, 4, T - 4);
    }));
    if (map.chest && !chestOpen(world, map)) g.fillStyle(0xb8862e).fillRect(map.chest.x * T + 6, map.chest.y * T + 10, T - 12, T - 16);
    for (const npc of map.npcs) {
      const p = npcPos(npc, mage);
      const beaten = npc.encounter && mage.cleared.includes(npc.encounter);
      const color = npc.encounter ? (beaten ? '#9aa4b8' : '#ff8a7a') : npc.shop ? '#ffd36b' : '#cfe3ff';
      layer.add(this.add.text(p.x * T + T / 2, p.y * T + T / 2, npc.glyph, {
        fontFamily: 'Georgia, serif', fontSize: '20px', color, stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5));
    }
    this.layer = layer;
  }
}

export function PhaserView({ world, mage }: View) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<WorldScene | null>(null);

  useEffect(() => {
    const s = new WorldScene();
    s.view = { world, mage };
    scene.current = s;
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: host.current!, width: 640, height: 320, pixelArt: true,
      scene: s, banner: false, audio: { noAudio: true }, input: { keyboard: false },
    });
    return () => { game.destroy(true); scene.current = null; };
    // the game is created once; later views go through sync()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { scene.current?.sync({ world, mage }); }, [world, mage]);

  return <div ref={host} role="img" aria-label={`Map of ${MAPS[world.map].name}`} style={{ width: 640, maxWidth: '100%', margin: '0 auto' }} />;
}
