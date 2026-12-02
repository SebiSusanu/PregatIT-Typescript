export type Roll = number;

export type FrameSheet = {
  marks: string[];
  total: number | null;
};

const MAX_PINS = 10;
const TOTAL_FRAMES = 10;

function isStrike(roll: number | undefined): roll is number {
  return roll === MAX_PINS;
}

function frameScoreUpTo(rolls: number[], targetFrameIndex: number): number | null {
  if (rolls.length === 0) {
    return null;
  }

  let score = 0;
  let rollIndex = 0;

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const first = rolls[rollIndex];
    if (first === undefined) {
      return frame > targetFrameIndex ? score : null;
    }

    if (frame < TOTAL_FRAMES - 1) {
      if (isStrike(first)) {
        const bonus1 = rolls[rollIndex + 1] ?? 0;
        const bonus2 = rolls[rollIndex + 2] ?? 0;
        score += MAX_PINS + bonus1 + bonus2;
        rollIndex += 1;
      } else {
        const second = rolls[rollIndex + 1];
        if (second === undefined) {
          score += first;
          rollIndex += 1;
        } else if (first + second === MAX_PINS) {
          const bonus1 = rolls[rollIndex + 2] ?? 0;
          score += MAX_PINS + bonus1;
          rollIndex += 2;
        } else {
          score += first + second;
          rollIndex += 2;
        }
      }
    } else {
      const r2 = rolls[rollIndex + 1] ?? 0;
      const r3 = rolls[rollIndex + 2] ?? 0;
      score += first + r2 + r3;
      rollIndex += 3;
    }

    if (frame === targetFrameIndex) {
      return score;
    }
  }

  return score;
}

function frameMarks(frameRolls: number[], isTenthFrame: boolean): string[] {
  if (frameRolls.length === 0) {
    return [];
  }

  if (!isTenthFrame) {
    const r1 = frameRolls[0];
    const r2 = frameRolls[1];
    if (r1 === undefined) {
      return [];
    }
    if (r1 === MAX_PINS) {
      return ['X'];
    }
    if (r2 === undefined) {
      return [String(r1)];
    }
    if (r1 + r2 === MAX_PINS) {
      return [String(r1), '/'];
    }
    return [String(r1), String(r2)];
  }

  const marks: string[] = [];
  const r1 = frameRolls[0];
  const r2 = frameRolls[1];
  const r3 = frameRolls[2];

  if (r1 !== undefined) {
    marks.push(r1 === MAX_PINS ? 'X' : String(r1));
  }

  if (r1 !== undefined && r2 !== undefined) {
    if (r1 === MAX_PINS) {
      marks.push(r2 === MAX_PINS ? 'X' : String(r2));
    } else if (r1 + r2 === MAX_PINS) {
      marks.push('/');
    } else {
      marks.push(String(r2));
    }
  }

  if (r3 !== undefined) {
    if (r3 === MAX_PINS) {
      marks.push('X');
    } else if (
      r1 === MAX_PINS &&
      r2 !== undefined &&
      r2 < MAX_PINS &&
      r2 + r3 === MAX_PINS
    ) {
      marks.push('/');
    } else {
      marks.push(String(r3));
    }
  }

  return marks;
}

export function sheet(rolls: number[]): FrameSheet[] {
  const frames: FrameSheet[] = [];
  let rollIndex = 0;

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const isTenth = frame === TOTAL_FRAMES - 1;
    let sliceRolls: number[] = [];

    if (!isTenth) {
      const r1 = rolls[rollIndex];
      if (r1 !== undefined) {
        if (r1 === MAX_PINS) {
          sliceRolls = [r1];
          rollIndex += 1;
        } else {
          const r2 = rolls[rollIndex + 1];
          sliceRolls = r2 !== undefined ? [r1, r2] : [r1];
          rollIndex += r2 !== undefined ? 2 : 1;
        }
      }
    } else {
      sliceRolls = rolls.slice(rollIndex, rollIndex + 3);
      rollIndex += sliceRolls.length;
    }

    frames.push({
      marks: frameMarks(sliceRolls, isTenth),
      total: frameScoreUpTo(rolls, frame),
    });
  }

  return frames;
}

export function pinsLeft(rolls: number[]): number | null {
  let rollIndex = 0;

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const isTenth = frame === TOTAL_FRAMES - 1;

    if (!isTenth) {
      const r1 = rolls[rollIndex];
      if (r1 === undefined) {
        return MAX_PINS;
      }
      if (r1 === MAX_PINS) {
        rollIndex += 1;
        continue;
      }
      const r2 = rolls[rollIndex + 1];
      if (r2 === undefined) {
        return MAX_PINS - r1;
      }
      rollIndex += 2;
    } else {
      const r1 = rolls[rollIndex];
      if (r1 === undefined) {
        return MAX_PINS;
      }
      const r2 = rolls[rollIndex + 1];
      if (r2 === undefined) {
        return r1 === MAX_PINS ? MAX_PINS : MAX_PINS - r1;
      }
      const bonusAllowed = r1 === MAX_PINS || r1 + r2 === MAX_PINS;
      if (!bonusAllowed) {
        return null;
      }
      const r3 = rolls[rollIndex + 2];
      if (r3 === undefined) {
        if (r1 === MAX_PINS && r2 < MAX_PINS) {
          return MAX_PINS - r2;
        }
        return MAX_PINS;
      }
      return null;
    }
  }

  return null;
}

export function maxScore(rolls: number[]): number {
  const remaining = pinsLeft(rolls);
  if (remaining === null) {
    return frameScoreUpTo(rolls, TOTAL_FRAMES - 1) ?? 0;
  }

  const simulated = [...rolls];
  while (true) {
    const nextPins = pinsLeft(simulated);
    if (nextPins === null) {
      break;
    }
    simulated.push(nextPins);
  }

  return frameScoreUpTo(simulated, TOTAL_FRAMES - 1) ?? 0;
}