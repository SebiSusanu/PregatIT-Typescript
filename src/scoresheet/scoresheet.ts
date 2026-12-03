export type Roll = number;

export type FrameSheet = {
  marks: string[];
  total: number | null;
};

export function sheet(rolls: number[]): FrameSheet[] {
  const frames: FrameSheet[] = [];
  let i = 0;
  let total = 0;

  for (let frame = 0; frame < 10; frame++) {
    const r1 = rolls[i];
    if (r1 === undefined) {
      frames.push({ marks: [], total: null });
      continue;
    }

    const r2 = rolls[i + 1];
    const r3 = rolls[i + 2];

    if (frame === 9) {
      const marks = [r1 === 10 ? 'X' : r1.toString()];
      if (r2 !== undefined) {
        marks.push(r1 !== 10 && r1 + r2 === 10 ? '/' : r2 === 10 ? 'X' : String(r2));
      }
      if (r3 !== undefined) {
        const spare3 = r1 === 10 && r2 !== undefined && r2 < 10 && r2 + r3 === 10;
        marks.push(spare3 ? '/' : r3 === 10 ? 'X' : String(r3));
      }
      total += r1 + (r2 ?? 0) + (r3 ?? 0);
      frames.push({ marks, total });
      break;
    }

    if (r1 === 10) {
      total += 10 + (r2 ?? 0) + (r3 ?? 0);
      frames.push({ marks: ['X'], total });
      i += 1;
    } else if (r2 !== undefined && r1 + r2 === 10) {
      total += 10 + (r3 ?? 0);
      frames.push({ marks: [String(r1), '/'], total });
      i += 2;
    } else {
      total += r1 + (r2 ?? 0);
      frames.push({
        marks: r2 === undefined ? [String(r1)] : [String(r1), String(r2)],
        total,
      });
      i += r2 === undefined ? 1 : 2;
    }
  }

  return frames;
}

export function pinsLeft(rolls: number[]): number | null {
  let i = 0;
  for (let frame = 0; frame < 9; frame++) {
    const first = rolls[i];
    if (first === undefined) return 10;
    if (first === 10) {
      i += 1;
      continue;
    }
    const second = rolls[i + 1];
    if (second === undefined) return 10 - first;
    i += 2;
  }

  const [r1, r2, r3] = [rolls[i], rolls[i + 1], rolls[i + 2]];
  if (r1 === undefined) return 10;
  if (r2 === undefined) return r1 === 10 ? 10 : 10 - r1;
  if (r3 !== undefined || (r1 !== 10 && r1 + r2 !== 10)) return null;
  return r1 === 10 && r2 !== undefined && r2 < 10 ? 10 - r2 : 10;
}

export function maxScore(rolls: number[]): number {
  const sim = [...rolls];
  for (let next = pinsLeft(sim); next !== null; next = pinsLeft(sim)) {
    sim.push(next);
  }
  let last = 0;
  for (const frame of sheet(sim)) {
    if (frame.total !== null) last = frame.total;
  }
  return last;
}