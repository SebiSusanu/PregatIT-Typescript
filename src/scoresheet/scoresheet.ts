import { score } from '../bowling/bowling.ts';

export const TOTAL_FRAMES = 10;
export type Roll = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface FrameEntry {
  marks: string[];
  total: number | null;
}

function formatTenthFrameMarks(tenthRolls: Roll[]): string[] {
  const r1 = tenthRolls[0];
  const r2 = tenthRolls[1];
  const r3 = tenthRolls[2];
  const marks: string[] = [];

  if (r1 !== undefined) {
    marks.push(r1 === 10 ? 'X' : String(r1));
  }
  if (r2 !== undefined) {
    if (r1 === 10) {
      marks.push(r2 === 10 ? 'X' : String(r2));
    } else if (r1 !== undefined && r1 + r2 === 10) {
      marks.push('/');
    } else {
      marks.push(String(r2));
    }
  }
  if (r3 !== undefined) {
    if (r1 === 10 && r2 !== undefined && r2 < 10 && r2 + r3 === 10) {
      marks.push('/');
    } else {
      marks.push(r3 === 10 ? 'X' : String(r3));
    }
  }

  return marks;
}

export function sheet(rolls: Roll[]): FrameEntry[] {
  const frames: FrameEntry[] = [];
  let cursor = 0;
  let runningTotal = 0;

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx++) {
    if (cursor >= rolls.length) {
      frames.push({ marks: [], total: null });
      continue;
    }

    if (frameIdx < TOTAL_FRAMES - 1) {
      const first = rolls[cursor];
      if (first === undefined) {
        frames.push({ marks: [], total: null });
        continue;
      }

      if (first === 10) {
        const nextA = rolls[cursor + 1];
        const nextB = rolls[cursor + 2];
        const total =
          nextA !== undefined && nextB !== undefined
            ? (runningTotal += 10 + nextA + nextB)
            : null;
        frames.push({ marks: ['X'], total });
        cursor += 1;
      } else {
        const second = rolls[cursor + 1];
        if (second === undefined) {
          frames.push({ marks: [String(first)], total: null });
          cursor += 1;
        } else {
          const spare = first + second === 10;
          const marks = [String(first), spare ? '/' : String(second)];

          let total: number | null = null;
          if (spare) {
            const bonus = rolls[cursor + 2];
            if (bonus !== undefined) {
              runningTotal += 10 + bonus;
              total = runningTotal;
            }
          } else {
            runningTotal += first + second;
            total = runningTotal;
          }

          frames.push({ marks, total });
          cursor += 2;
        }
      }
    } else {
      const tenthRolls = rolls.slice(cursor);
      const r1 = tenthRolls[0];
      const r2 = tenthRolls[1];
      const marks = formatTenthFrameMarks(tenthRolls);

      const needsThird =
        r1 === 10 || (r1 !== undefined && r2 !== undefined && r1 + r2 === 10);
      const completedTenth = needsThird
        ? tenthRolls.length >= 3
        : tenthRolls.length >= 2;

      let total: number | null = null;
      if (completedTenth) {
        const sum = tenthRolls
          .slice(0, needsThird ? 3 : 2)
          .reduce<number>((acc, val) => acc + val, 0);
        runningTotal += sum;
        total = runningTotal;
      }

      frames.push({ marks, total });
    }
  }

  return frames;
}

export function pinsLeft(rolls: number[]): number | null {
  let cursor = 0;

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES - 1; frameIdx++) {
    if (cursor >= rolls.length) {
      return 10;
    }
    const first = rolls[cursor];
    if (first === undefined) {
      return 10;
    }
    if (first === 10) {
      cursor += 1;
    } else {
      const second = rolls[cursor + 1];
      if (second === undefined) {
        return 10 - first;
      }
      cursor += 2;
    }
  }

  const tenth = rolls.slice(cursor);
  const a = tenth[0];
  const b = tenth[1];

  if (a === undefined) return 10;
  if (b === undefined) return a === 10 ? 10 : 10 - a;
  if (tenth.length === 2) {
    if (a === 10) return b === 10 ? 10 : 10 - b;
    if (a + b === 10) return 10;
    return null;
  }

  return null;
}

export function isGameFinished(rolls: number[]): boolean {
  return pinsLeft(rolls) === null;
}

export function remainingPotential(rolls: Roll[]): number {
  const copy: Roll[] = [...rolls];
  let standing = pinsLeft(copy);
  while (standing !== null && standing >= 0 && standing <= 10) {
    copy.push(standing as Roll);
    standing = pinsLeft(copy);
  }
  return score(copy);
}

export function completedFramesCount(rolls: Roll[]): number {
  const frames = sheet(rolls);
  let done = 0;

  for (let i = 0; i < TOTAL_FRAMES - 1; i++) {
    const f = frames[i];
    if (f && (f.marks[0] === 'X' || f.marks.length === 2)) {
      done++;
    }
  }

  return isGameFinished(rolls) ? TOTAL_FRAMES : done;
}