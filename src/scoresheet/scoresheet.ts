export type Roll = number;

export type FrameSheet = {
  marks: string[];
  total: number | null;
};

const MAX_PINS = 10;
const TOTAL_FRAMES = 10;

const symbol = (pins: number) => (pins === MAX_PINS ? 'X' : String(pins));

function formatFrame(r1: number, r2?: number, r3?: number, isTenth = false): string[] {
  if (!isTenth) {
    if (r1 === MAX_PINS) return ['X'];
    if (r2 === undefined) return [String(r1)];
    return [String(r1), r1 + r2 === MAX_PINS ? '/' : String(r2)];
  }

  const marks = [symbol(r1)];
  if (r2 !== undefined) {
    marks.push(r1 !== MAX_PINS && r1 + r2 === MAX_PINS ? '/' : symbol(r2));
  }
  if (r3 !== undefined) {
    const spareOnThird =
      r1 === MAX_PINS && r2 !== undefined && r2 < MAX_PINS && r2 + r3 === MAX_PINS;
    marks.push(spareOnThird ? '/' : symbol(r3));
  }
  return marks;
}

export function sheet(rolls: number[]): FrameSheet[] {
  const frames: FrameSheet[] = [];
  let i = 0;
  let total = 0;

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const r1 = rolls[i];
    if (r1 === undefined) {
      frames.push({ marks: [], total: null });
      continue;
    }

    const r2 = rolls[i + 1];
    const r3 = rolls[i + 2];

    if (frame === TOTAL_FRAMES - 1) {
      total += r1 + (r2 ?? 0) + (r3 ?? 0);
      frames.push({ marks: formatFrame(r1, r2, r3, true), total });
      break;
    }

    if (r1 === MAX_PINS) {
      total += MAX_PINS + (r2 ?? 0) + (r3 ?? 0);
      frames.push({ marks: ['X'], total });
      i += 1;
    } else if (r2 !== undefined && r1 + r2 === MAX_PINS) {
      total += MAX_PINS + (r3 ?? 0);
      frames.push({ marks: [String(r1), '/'], total });
      i += 2;
    } else {
      total += r1 + (r2 ?? 0);
      frames.push({ marks: formatFrame(r1, r2), total });
      i += r2 === undefined ? 1 : 2;
    }
  }

  while (frames.length < TOTAL_FRAMES) {
    frames.push({ marks: [], total: null });
  }
  return frames;
}

export function pinsLeft(rolls: number[]): number | null {
  let i = 0;
  for (let frame = 0; frame < TOTAL_FRAMES - 1; frame++) {
    const first = rolls[i];
    if (first === undefined) return MAX_PINS;
    if (first === MAX_PINS) {
      i += 1;
      continue;
    }
    const second = rolls[i + 1];
    if (second === undefined) return MAX_PINS - first;
    i += 2;
  }

  const [r1, r2, r3] = [rolls[i], rolls[i + 1], rolls[i + 2]];
  if (r1 === undefined) return MAX_PINS;
  if (r2 === undefined) return r1 === MAX_PINS ? MAX_PINS : MAX_PINS - r1;
  if (r3 !== undefined || (r1 !== MAX_PINS && r1 + r2 !== MAX_PINS)) return null;
  return r1 === MAX_PINS && r2 !== undefined && r2 < MAX_PINS ? MAX_PINS - r2 : MAX_PINS;
}

export function maxScore(rolls: number[]): number {
  const sim = [...rolls];
  for (let next = pinsLeft(sim); next !== null; next = pinsLeft(sim)) {
    sim.push(next);
  }
  let lastTotal = 0;
  for (const frame of sheet(sim)) {
    if (frame.total !== null) lastTotal = frame.total;
  }
  return lastTotal;
}