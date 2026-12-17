import {
  completedFramesCount,
  pinsLeft,
  type Roll,
} from './scoresheet.ts';

export interface Competitor {
  id: number;
  name: string;
  rolls: Roll[];
}

export interface TurnState {
  competitors: Competitor[];
  currentIndex: number;
  matchStarted: boolean;
}

export type MatchAction =
  | { type: 'SUBMIT_ROLL'; competitorId: number; pins: number }
  | { type: 'REVERT_LAST_ROLL'; competitorId: number }
  | { type: 'SET_NAME'; competitorId: number; name: string }
  | { type: 'JOIN_PLAYER'; name: string }
  | { type: 'DROP_PLAYER'; competitorId: number }
  | { type: 'RESET_MATCH' };

const DEFAULT_ROSTER = ['Player 1', 'Player 2'];

function isValidPinCount(value: number): value is Roll {
  return Number.isInteger(value) && value >= 0 && value <= 10;
}

function cloneCompetitors(competitors: Competitor[]): Competitor[] {
  return competitors.map((c) => ({
    id: c.id,
    name: c.name,
    rolls: [...c.rolls],
  }));
}

function rebuildState(
  competitors: Competitor[],
  currentIndex: number,
  matchStarted: boolean,
): TurnState {
  return {
    competitors: cloneCompetitors(competitors),
    currentIndex,
    matchStarted,
  };
}

function hasAnyRolls(competitors: Competitor[]): boolean {
  return competitors.some((c) => c.rolls.length > 0);
}

export function createMatchState(names: string[] = DEFAULT_ROSTER): TurnState {
  const competitors: Competitor[] = names.map((raw, idx) => ({
    id: idx + 1,
    name: raw.trim() || `Player ${idx + 1}`,
    rolls: [],
  }));

  return rebuildState(competitors, 0, false);
}

function findNextTurnIndex(
  competitors: Competitor[],
  fromIndex: number,
  allowSame = false,
): number {
  if (competitors.length === 0) return 0;

  const start = allowSame ? 0 : 1;
  for (let step = start; step < competitors.length + start; step++) {
    const candidate = (fromIndex + step) % competitors.length;
    const entry = competitors[candidate];
    if (entry && pinsLeft(entry.rolls) !== null) {
      return candidate;
    }
  }

  return Math.min(fromIndex, competitors.length - 1);
}

export function matchReducer(state: TurnState, action: MatchAction): TurnState {
  switch (action.type) {
    case 'JOIN_PLAYER': {
      if (state.matchStarted) {
        return rebuildState(
          state.competitors,
          state.currentIndex,
          state.matchStarted,
        );
      }
      const trimmed = action.name.trim();
      if (!trimmed) {
        throw new Error('Competitor name cannot be blank.');
      }

      const nextId =
        state.competitors.reduce((acc, c) => Math.max(acc, c.id), 0) + 1;

      const updated: Competitor[] = [
        ...cloneCompetitors(state.competitors),
        { id: nextId, name: trimmed, rolls: [] },
      ];

      return rebuildState(updated, state.currentIndex, state.matchStarted);
    }

    case 'RESET_MATCH': {
      const resetCompetitors: Competitor[] = state.competitors.map((c) => ({
        id: c.id,
        name: c.name,
        rolls: [],
      }));

      return rebuildState(resetCompetitors, 0, false);
    }

    case 'SET_NAME': {
      const normalizedName = action.name.trim();
      const updated: Competitor[] = state.competitors.map((c) => ({
        id: c.id,
        name: c.id === action.competitorId ? normalizedName : c.name,
        rolls: [...c.rolls],
      }));

      return rebuildState(updated, state.currentIndex, state.matchStarted);
    }

    case 'DROP_PLAYER': {
      if (state.competitors.length <= 1) {
        return rebuildState(
          state.competitors,
          state.currentIndex,
          state.matchStarted,
        );
      }

      const targetIdx = state.competitors.findIndex(
        (c) => c.id === action.competitorId,
      );
      if (targetIdx === -1) {
        return rebuildState(
          state.competitors,
          state.currentIndex,
          state.matchStarted,
        );
      }

      const remaining: Competitor[] = cloneCompetitors(
        state.competitors.filter((c) => c.id !== action.competitorId),
      );
      const safeBase = Math.min(targetIdx, remaining.length - 1);
      const nextIdx = findNextTurnIndex(remaining, safeBase, true);

      return rebuildState(
        remaining,
        nextIdx,
        hasAnyRolls(remaining),
      );
    }

    case 'SUBMIT_ROLL': {
      const active = state.competitors[state.currentIndex];
      if (!active || active.id !== action.competitorId) {
        throw new Error('Action rejected: not this competitor turn.');
      }

      const standing = pinsLeft(active.rolls);
      if (
        standing === null ||
        !isValidPinCount(action.pins) ||
        action.pins > standing
      ) {
        throw new Error('Invalid pin count for current standing pins.');
      }

      const beforeFrames = completedFramesCount(active.rolls);
      const updatedRolls: Roll[] = [...active.rolls, action.pins];
      const afterFrames = completedFramesCount(updatedRolls);
      const finishedNow = pinsLeft(updatedRolls) === null;

      const nextCompetitors: Competitor[] = state.competitors.map((c) => ({
        id: c.id,
        name: c.name,
        rolls: c.id === action.competitorId ? [...updatedRolls] : [...c.rolls],
      }));

      const turnFinished = afterFrames > beforeFrames || finishedNow;
      const nextIndex = turnFinished
        ? findNextTurnIndex(nextCompetitors, state.currentIndex, false)
        : state.currentIndex;

      return rebuildState(nextCompetitors, nextIndex, true);
    }

    case 'REVERT_LAST_ROLL': {
      const targetIdx = state.competitors.findIndex(
        (c) => c.id === action.competitorId,
      );
      const target = targetIdx >= 0 ? state.competitors[targetIdx] : undefined;
      if (!target) {
        return rebuildState(
          state.competitors,
          state.currentIndex,
          state.matchStarted,
        );
      }
      if (target.rolls.length === 0) {
        return rebuildState(
          state.competitors,
          state.currentIndex,
          state.matchStarted,
        );
      }

      const nextCompetitors: Competitor[] = state.competitors.map((c) => ({
        id: c.id,
        name: c.name,
        rolls: c.id === action.competitorId ? c.rolls.slice(0, -1) : [...c.rolls],
      }));

      const revertedCompetitor = nextCompetitors[targetIdx];
      const nextIndex =
        revertedCompetitor && pinsLeft(revertedCompetitor.rolls) !== null
          ? targetIdx
          : state.currentIndex;

      return rebuildState(
        nextCompetitors,
        nextIndex,
        hasAnyRolls(nextCompetitors),
      );
    }

    default:
      return rebuildState(
        state.competitors,
        state.currentIndex,
        state.matchStarted,
      );
  }
}