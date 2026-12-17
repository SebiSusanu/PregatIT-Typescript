import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  completedFramesCount,
  pinsLeft,
  remainingPotential,
  sheet,
  type FrameEntry,
  type Roll,
} from './scoresheet.ts';
import { score } from '../bowling/bowling.ts';

describe('scoresheet pure helpers', () => {
  it('returns 10 empty frames when there are no rolls', () => {
    const result: FrameEntry[] = sheet([]);
    assert.equal(result.length, 10);
    assert.ok(result.every((f) => f.marks.length === 0 && f.total === null));
    assert.equal(completedFramesCount([]), 0);
  });

  it('formats single roll, open frame, spare and strike properly', () => {
    assert.deepEqual(sheet([6])[0], { marks: ['6'], total: null });
    assert.deepEqual(sheet([4, 3])[0], { marks: ['4', '3'], total: 7 });
    assert.deepEqual(sheet([7, 3, 5])[0], { marks: ['7', '/'], total: 15 });
    assert.deepEqual(sheet([10, 2, 6])[0], { marks: ['X'], total: 18 });
  });

  it('keeps first frame open after 5 until second roll arrives', () => {
    const frames = sheet([5]);
    assert.deepEqual(frames[0], { marks: ['5'], total: null });
    assert.deepEqual(frames[1], { marks: [], total: null });
  });

  it('tracks completedFramesCount across open frames, spares, and strikes', () => {
    assert.equal(completedFramesCount([4]), 0);
    assert.equal(completedFramesCount([4, 3]), 1);
    assert.equal(completedFramesCount([10]), 1);
    assert.equal(completedFramesCount([10, 6, 4]), 2);
    assert.equal(completedFramesCount(Array(12).fill(10)), 10);
  });

  it('handles 10th frame combinations including spare and strike bonuses', () => {
    const filler: Roll[] = Array(18).fill(0);
    assert.deepEqual(sheet([...filler, 10, 10, 4])[9]?.marks, ['X', 'X', '4']);
    assert.deepEqual(sheet([...filler, 6, 4, 10])[9]?.marks, ['6', '/', 'X']);
    assert.deepEqual(sheet([...filler, 10, 3, 7])[9]?.marks, ['X', '3', '/']);
  });

  it('computes pinsLeft across frames, 10th frame bonus rolls, and returns null on finished games', () => {
    const filler: Roll[] = Array(18).fill(0);

    assert.equal(pinsLeft([]), 10);
    assert.equal(pinsLeft([3]), 7);
    assert.equal(pinsLeft([3, 7]), 10);
    assert.equal(pinsLeft([10]), 10);

    // 10th frame bonus rolls still have pins standing until the final roll
    assert.equal(pinsLeft([...filler, 6, 4]), 10);
    assert.equal(pinsLeft([...filler, 10]), 10);
    assert.equal(pinsLeft([...filler, 10, 4]), 6);

    assert.equal(pinsLeft(Array(20).fill(0)), null);
    assert.equal(pinsLeft(Array(12).fill(10)), null);
  });

  it('computes remainingPotential up to 300 on empty rolls and equals score when done', () => {
    assert.equal(remainingPotential([]), 300);

    const perfectGame: Roll[] = Array(12).fill(10);
    assert.equal(remainingPotential(perfectGame), 300);
    assert.equal(score(perfectGame), 300);

    const fullGame: Roll[] = [
      5, 5, 4, 5, 8, 2, 10, 0, 10, 10, 6, 2, 10, 4, 6, 10, 10, 6,
    ];
    assert.equal(pinsLeft(fullGame), null);
    assert.equal(remainingPotential(fullGame), score(fullGame));
  });
});