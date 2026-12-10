import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { maxScore, pinsLeft, sheet } from './scoresheet.ts';

describe('scoresheet', () => {
  it('1. no rolls: ten frames, no marks, no totals', () => {
    const frames = sheet([]);
    assert.equal(frames.length, 10);
    for (const frame of frames) {
      assert.deepEqual(frame.marks, []);
      assert.equal(frame.total, null);
    }
  });

  it('2. 5: one mark, total 5', () => {
    const frames = sheet([5]);
    assert.deepEqual(frames[0], { marks: ['5'], total: 5 });
    assert.deepEqual(frames[1], { marks: [], total: null });
  });

  it('3. 4, 5 is 4 5. 5, 5 is 5 /. 10 is X', () => {
    assert.deepEqual(sheet([4, 5])[0], { marks: ['4', '5'], total: 9 });
    assert.deepEqual(sheet([5, 5])[0], { marks: ['5', '/'], total: 10 });
    assert.deepEqual(sheet([10])[0], { marks: ['X'], total: 10 });
  });

  it('4. 0, 10 is 0 /, not a strike', () => {
    const frames = sheet([0, 10]);
    assert.deepEqual(frames[0]?.marks, ['0', '/']);
    assert.notDeepEqual(frames[0]?.marks, ['X']);
  });

  it('5. the 10th frame: X X 5, 4 / X, X 4 /', () => {
    const prefix = Array<number>(18).fill(0);

    const f1 = sheet([...prefix, 10, 10, 5])[9];
    assert.deepEqual(f1?.marks, ['X', 'X', '5']);
    assert.equal(f1?.total, 25);

    const f2 = sheet([...prefix, 4, 6, 10])[9];
    assert.deepEqual(f2?.marks, ['4', '/', 'X']);
    assert.equal(f2?.total, 20);

    const f3 = sheet([...prefix, 10, 4, 6])[9];
    assert.deepEqual(f3?.marks, ['X', '4', '/']);
    assert.equal(f3?.total, 20);
  });

  it('6. game 1 from the picture: marks, totals and max score 179', () => {
    const rolls = [5, 5, 4, 5, 8, 2, 10, 0, 10, 10, 6, 2, 10, 4, 6, 10, 10];
    const frames = sheet(rolls);

    assert.deepEqual(frames[0], { marks: ['5', '/'], total: 14 });
    assert.deepEqual(frames[1], { marks: ['4', '5'], total: 23 });
    assert.deepEqual(frames[2], { marks: ['8', '/'], total: 43 });
    assert.deepEqual(frames[3], { marks: ['X'], total: 63 });
    assert.deepEqual(frames[4], { marks: ['0', '/'], total: 83 });
    assert.deepEqual(frames[5], { marks: ['X'], total: 101 });
    assert.deepEqual(frames[6], { marks: ['6', '2'], total: 109 });
    assert.deepEqual(frames[7], { marks: ['X'], total: 129 });
    assert.deepEqual(frames[8], { marks: ['4', '/'], total: 149 });
    assert.deepEqual(frames[9], { marks: ['X', 'X'], total: 169 });

    assert.equal(maxScore(rolls), 179);
  });

  it('7. maxScore of no rolls is 300, of a finished game it is the score', () => {
    assert.equal(maxScore([]), 300);

    const finishedGame = [
      5, 5, 4, 0, 8, 1, 10, 0, 10, 10, 10, 10, 4, 6, 10, 10, 5,
    ];
    assert.equal(maxScore(finishedGame), 186);
  });

  it('8. pinsLeft: 4 leaves 6, 4, 6 leaves 10, a finished game leaves null', () => {
    assert.equal(pinsLeft([4]), 6);
    assert.equal(pinsLeft([4, 6]), 10);

    const finishedGame = [
      5, 5, 4, 0, 8, 1, 10, 0, 10, 10, 10, 10, 4, 6, 10, 10, 5,
    ];
    assert.equal(pinsLeft(finishedGame), null);
  });
});