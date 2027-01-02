import { describe, expect, it } from 'vitest';
import { clampOpening, roomOf } from './room';

describe('prostorija', () => {
  it('L kuhinja leži na zidovima A i B, otvor ne izlazi iz zida', () => {
    const room = roomOf({ kind: 'l', length: 3000, sideLength: 2400 } as any);
    expect(room.x0 + room.width).toBe(3000);
    expect(clampOpening(room, 'window', { wall: 'A', pos: 99999 }).pos).toBe(room.width - 1200);
  });
});
