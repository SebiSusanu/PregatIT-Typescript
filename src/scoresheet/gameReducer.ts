import { completedFramesCount, pinsLeft, type Roll } from './scoresheet.ts';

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

export function createMatchState(names: string[] = DEFAULT_ROSTER): TurnState {
  return {
    competitors: names.map((raw, idx) => ({
      id: idx + 1,
      name: raw.trim() || `Player ${idx + 1}`,
      rolls: [],
    })),
    currentIndex: 0,
    matchStarted: false,
  };
}

function findNextTurnIndex(competitors: Competitor[], fromIndex: number, allowSame = false): number {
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
      if (state.matchStarted) return state;

      const trimmed = action.name.trim();
      if (!trimmed) {
        throw new Error('Competitor name cannot be blank.');
      }

      const nextId = state.competitors.reduce((maxId, c) => Math.max(maxId, c.id), 0) + 1;

      return {
        ...state,
        competitors: [...state.competitors, { id: nextId, name: trimmed, rolls: [] }],
      };
    }

    case 'RESET_MATCH': {
      return {
        ...state,
        competitors: state.competitors.map((c) => ({ ...c, rolls: [] })),
        currentIndex: 0,
        matchStarted: false,
      };
    }

    case 'SET_NAME': {
      const trimmed = action.name.trim();
      return {
        ...state,
        competitors: state.competitors.map((c) =>
          c.id === action.competitorId ? { ...c, name: trimmed } : c,
        ),
      };
    }

    case 'DROP_PLAYER': {
      if (state.competitors.length <= 1) return state;

      const targetIdx = state.competitors.findIndex((c) => c.id === action.competitorId);
      if (targetIdx === -1) return state;

      const remaining = state.competitors.filter((c) => c.id !== action.competitorId);
      const safeBase = Math.min(targetIdx, remaining.length - 1);
      const nextIndex = findNextTurnIndex(remaining, safeBase, true);

      return {
        competitors: remaining,
        currentIndex: nextIndex,
        matchStarted: remaining.some((c) => c.rolls.length > 0),
      };
    }

    case 'SUBMIT_ROLL': {
      const active = state.competitors[state.currentIndex];
      if (!active || active.id !== action.competitorId) {
        throw new Error('Action rejected: not this competitor turn.');
      }

      const standing = pinsLeft(active.rolls);
      if (standing === null || !isValidPinCount(action.pins) || action.pins > standing) {
        throw new Error('Invalid pin count for current standing pins.');
      }

      const beforeFrames = completedFramesCount(active.rolls);
      const updatedRolls: Roll[] = [...active.rolls, action.pins];
      const afterFrames = completedFramesCount(updatedRolls);
      const finishedNow = pinsLeft(updatedRolls) === null;

      const nextCompetitors = state.competitors.map((c) =>
        c.id === action.competitorId ? { ...c, rolls: updatedRolls } : c,
      );

      const turnFinished = afterFrames > beforeFrames || finishedNow;
      const nextIndex = turnFinished
        ? findNextTurnIndex(nextCompetitors, state.currentIndex, false)
        : state.currentIndex;

      return {
        competitors: nextCompetitors,
        currentIndex: nextIndex,
        matchStarted: true,
      };
    }

    case 'REVERT_LAST_ROLL': {
      const targetIdx = state.competitors.findIndex((c) => c.id === action.competitorId);
      const target = targetIdx >= 0 ? state.competitors[targetIdx] : undefined;
      if (!target || target.rolls.length === 0) return state;

      const nextRolls = target.rolls.slice(0, -1);
      const nextCompetitors = state.competitors.map((c) =>
        c.id === action.competitorId ? { ...c, rolls: nextRolls } : c,
      );

      const nextIndex = pinsLeft(nextRolls) !== null ? targetIdx : state.currentIndex;

      return {
        competitors: nextCompetitors,
        currentIndex: nextIndex,
        matchStarted: nextCompetitors.some((c) => c.rolls.length > 0),
      };
    }

    default:
      return state;
  }
}