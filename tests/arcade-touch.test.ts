import { beforeEach, describe, expect, it } from 'vitest';
import blocks from '../src/scripts/arcade/games/blocks';
import { swipeDir } from '../src/scripts/arcade/gesture';
import type { Api, Game } from '../src/scripts/arcade/types';

describe('swipe direction', () => {
  it('ignores small movement and picks the longer axis', () => {
    expect(swipeDir(10, -20)).toBeNull();
    expect(swipeDir(30, 10)).toBe('ArrowRight');
    expect(swipeDir(-30, 10)).toBe('ArrowLeft');
    expect(swipeDir(10, 30)).toBe('ArrowDown');
    expect(swipeDir(10, -30)).toBe('ArrowUp');
  });
});

describe('Block Stack touch controls', () => {
  const CELL = 6;
  let game: Game;
  let rects: { x: number; y: number }[];
  let landed: number;

  beforeEach(() => {
    landed = 0;
    const ctx = {
      fillStyle: '',
      fillRect(x: number, y: number, w: number, h: number) {
        // Full-size board blocks only: skips the ghost, queue, and highlights.
        if (x >= 36 && w === 5 && h === 5 && this.fillStyle.startsWith('#')) rects.push({ x, y });
      },
    };
    const api = {
      ctx, held: new Set(), pressed: () => false, setScore: () => landed++, over: () => {},
      sound: { blip() {}, good() {}, bad() {} }, reduced: true,
    } as unknown as Api;
    do {
      game = blocks.create(api);
      touch([60, 20], [60, 20 + CELL * 3], 400); // bring the whole piece into view
    } while (piece().length !== 4 || isSquare()); // the O piece does not rotate
  });

  function piece() {
    rects = [];
    game.render();
    return rects.map(({ x, y }) => `${x},${y}`).sort();
  }
  const isSquare = () => new Set(rects.map((r) => r.x)).size === 2 && new Set(rects.map((r) => r.y)).size === 2;
  const left = () => (piece(), Math.min(...rects.map((r) => r.x)));

  function touch(from: [number, number], to: [number, number], ms: number) {
    game.pointer!(...from, 'down');
    game.update(ms);
    game.pointer!(...to, 'move');
    game.pointer!(...to, 'up');
  }

  it('drags the piece one column per cell, both ways', () => {
    const start = left();
    touch([60, 60], [60 + CELL * 2, 60], 50);
    expect(left()).toBe(start + CELL * 2);
    touch([60, 60], [60 - CELL * 3, 60], 50);
    expect(left()).toBe(start - CELL);
    expect(landed).toBe(0);
  });

  it('rotates on a tap', () => {
    const before = piece();
    touch([60, 60], [61, 61], 50);
    expect(piece()).not.toEqual(before);
    expect(landed).toBe(0);
  });

  it('drops on a quick flick down, but not on a slow drag', () => {
    touch([60, 20], [60, 20 + CELL * 4], 400);
    expect(landed).toBe(0);
    touch([60, 20], [60, 20 + CELL * 4], 100);
    expect(landed).toBe(1);
  });

  it('does nothing when the touch is cancelled', () => {
    const before = piece();
    game.pointer!(60, 60, 'down');
    game.pointer!(60, 60, 'cancel');
    game.pointer!(60, 60, 'up');
    expect(piece()).toEqual(before);
  });
});
