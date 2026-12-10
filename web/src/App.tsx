import { useEffect, useMemo, useReducer } from 'react';
import { pinsLeft, sheet } from '../../src/scoresheet/scoresheet';
import { Scoresheet } from './Scoresheet';
import './App.css';

interface PlayerState {
  id: number;
  name: string;
  rolls: number[];
}

interface GameState {
  players: PlayerState[];
  currentPlayerIndex: number;
  isSimulating: boolean;
}

type GameAction =
  | { type: 'ROLL'; playerId: number; pins: number }
  | { type: 'START_SIMULATION' }
  | { type: 'STOP_SIMULATION' }
  | { type: 'RANDOM_STEP' }
  | { type: 'UNDO'; playerId: number }
  | { type: 'RENAME'; playerId: number; name: string }
  | { type: 'ADD_PLAYER'; name?: string }
  | { type: 'REMOVE_PLAYER'; playerId: number }
  | { type: 'NEW_GAME'; names?: string[] };

const ALL_PINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SIMULATION_DELAY_MS = 400;

function getCurrentScore(rolls: number[]): number {
  let last = 0;
  for (const frame of sheet(rolls)) {
    if (frame.total !== null) {
      last = frame.total;
    }
  }
  return last;
}

function getCompletedFramesCount(rolls: number[]): number {
  const frames = sheet(rolls);
  let completed = 0;

  for (let i = 0; i < 9; i++) {
    const frame = frames[i];
    if (frame && (frame.marks[0] === 'X' || frame.marks.length >= 2)) {
      completed++;
    }
  }

  if (pinsLeft(rolls) === null) {
    completed = 10;
  }

  return completed;
}

function getNextActivePlayerIndex(
  players: PlayerState[],
  fromIndex: number,
  includeCurrent = false,
): number {
  if (players.length === 0) return 0;

  const startOffset = includeCurrent ? 0 : 1;
  for (
    let offset = startOffset;
    offset < players.length + startOffset;
    offset++
  ) {
    const idx = (fromIndex + offset) % players.length;
    if (pinsLeft(players[idx].rolls) !== null) {
      return idx;
    }
  }

  return Math.min(fromIndex, players.length - 1);
}

function createPlayers(names: string[]): PlayerState[] {
  return names.map((name, index) => ({
    id: index + 1,
    name,
    rolls: [],
  }));
}

function applySingleRoll(
  state: GameState,
  playerId: number,
  pins: number,
): GameState {
  const activeIndex = getNextActivePlayerIndex(
    state.players,
    state.currentPlayerIndex,
    true,
  );
  const activePlayer = state.players[activeIndex];
  if (!activePlayer || activePlayer.id !== playerId) {
    return state;
  }

  const standing = pinsLeft(activePlayer.rolls);
  if (standing === null || pins < 0 || pins > standing) {
    return state;
  }

  const completedBefore = getCompletedFramesCount(activePlayer.rolls);
  const newRolls = [...activePlayer.rolls, pins];
  const completedAfter = getCompletedFramesCount(newRolls);
  const playerFinished = pinsLeft(newRolls) === null;

  const updatedPlayers = state.players.map((player) =>
    player.id === playerId ? { ...player, rolls: newRolls } : player,
  );

  const frameJustFinished = completedAfter > completedBefore || playerFinished;
  const nextIndex = frameJustFinished
    ? getNextActivePlayerIndex(updatedPlayers, activeIndex, false)
    : activeIndex;

  return {
    ...state,
    players: updatedPlayers,
    currentPlayerIndex: nextIndex,
  };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ROLL':
      return applySingleRoll(state, action.playerId, action.pins);

    case 'START_SIMULATION': {
      const allDone =
        state.players.length > 0 &&
        state.players.every((p) => pinsLeft(p.rolls) === null);

      if (allDone) {
        const names = state.players.map(
          (p, idx) => p.name.trim() || `Player ${idx + 1}`,
        );
        return {
          players: createPlayers(names),
          currentPlayerIndex: 0,
          isSimulating: true,
        };
      }

      return {
        ...state,
        currentPlayerIndex: getNextActivePlayerIndex(
          state.players,
          state.currentPlayerIndex,
          true,
        ),
        isSimulating: true,
      };
    }

    case 'STOP_SIMULATION':
      return {
        ...state,
        isSimulating: false,
      };

    case 'RANDOM_STEP': {
      const activeIndex = getNextActivePlayerIndex(
        state.players,
        state.currentPlayerIndex,
        true,
      );
      const activePlayer = state.players[activeIndex];
      if (!activePlayer) {
        return { ...state, isSimulating: false };
      }

      const standing = pinsLeft(activePlayer.rolls);
      if (standing === null) {
        return { ...state, isSimulating: false };
      }

      const knockedPins = Math.floor(Math.random() * (standing + 1));
      const rolledState = applySingleRoll(
        { ...state, currentPlayerIndex: activeIndex },
        activePlayer.id,
        knockedPins,
      );

      const nowAllFinished =
        rolledState.players.length > 0 &&
        rolledState.players.every((p) => pinsLeft(p.rolls) === null);

      return {
        ...rolledState,
        isSimulating: !nowAllFinished,
      };
    }

    case 'UNDO': {
      const updatedPlayers = state.players.map((player) =>
        player.id === action.playerId
          ? { ...player, rolls: player.rolls.slice(0, -1) }
          : player,
      );
      const undoIndex = updatedPlayers.findIndex(
        (p) => p.id === action.playerId,
      );
      return {
        players: updatedPlayers,
        currentPlayerIndex: undoIndex >= 0 ? undoIndex : 0,
        isSimulating: false,
      };
    }

    case 'RENAME': {
      return {
        ...state,
        players: state.players.map((player) =>
          player.id === action.playerId
            ? { ...player, name: action.name }
            : player,
        ),
      };
    }

    case 'ADD_PLAYER': {
      const nextId =
        state.players.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      const name = action.name?.trim() || `Player ${nextId}`;
      const updatedPlayers = [...state.players, { id: nextId, name, rolls: [] }];
      return {
        players: updatedPlayers,
        currentPlayerIndex: getNextActivePlayerIndex(
          updatedPlayers,
          state.currentPlayerIndex,
          true,
        ),
        isSimulating: false,
      };
    }

    case 'REMOVE_PLAYER': {
      if (state.players.length <= 1) return state;
      const filtered = state.players.filter(
        (player) => player.id !== action.playerId,
      );
      return {
        players: filtered,
        currentPlayerIndex: getNextActivePlayerIndex(
          filtered,
          Math.min(state.currentPlayerIndex, filtered.length - 1),
          true,
        ),
        isSimulating: false,
      };
    }

    case 'NEW_GAME': {
      const names =
        action.names ??
        state.players.map((p, idx) => p.name.trim() || `Player ${idx + 1}`);
      return {
        players: createPlayers(names),
        currentPlayerIndex: 0,
        isSimulating: false,
      };
    }

    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => ({
    players: createPlayers(['Player 1', 'Player 2']),
    currentPlayerIndex: 0,
    isSimulating: false,
  }));

  useEffect(() => {
    if (!state.isSimulating) return;

    const timer = window.setTimeout(() => {
      dispatch({ type: 'RANDOM_STEP' });
    }, SIMULATION_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [state.isSimulating, state]);

  const activeIndex = useMemo(
    () =>
      getNextActivePlayerIndex(state.players, state.currentPlayerIndex, true),
    [state.players, state.currentPlayerIndex],
  );

  const playerSummaries = useMemo(() => {
    return state.players.map((player, index) => {
      const standing = pinsLeft(player.rolls);
      const isFinished = standing === null;
      const totalScore = getCurrentScore(player.rolls);
      const displayName = player.name.trim() || `Player ${index + 1}`;
      const isTurn = !state.isSimulating && !isFinished && index === activeIndex;
      return {
        ...player,
        displayName,
        standing,
        isFinished,
        isTurn,
        totalScore,
      };
    });
  }, [state.players, state.isSimulating, activeIndex]);

  const gameOutcome = useMemo(() => {
    const allFinished =
      playerSummaries.length > 0 && playerSummaries.every((p) => p.isFinished);

    if (!allFinished) {
      return {
        allFinished: false,
        winners: [] as typeof playerSummaries,
        isTie: false,
      };
    }

    const topScore = Math.max(...playerSummaries.map((p) => p.totalScore));
    const winners = playerSummaries.filter((p) => p.totalScore === topScore);

    return {
      allFinished: true,
      winners,
      isTie: winners.length > 1,
    };
  }, [playerSummaries]);

  const resultBanner = useMemo(() => {
    if (!gameOutcome.allFinished) {
      return '';
    }

    const topScore = gameOutcome.winners[0]?.totalScore ?? 0;
    if (gameOutcome.isTie) {
      const winnerNames = gameOutcome.winners
        .map((w) => w.displayName)
        .join(', ');
      return `Draw! Co-winners: ${winnerNames} (${topScore} pts)`;
    }

    const winnerName = gameOutcome.winners[0]?.displayName ?? 'Player';
    return `Winner: ${winnerName} with ${topScore} pts!`;
  }, [gameOutcome]);

  useEffect(() => {
    document.title = resultBanner
      ? `Bowling — ${resultBanner}`
      : 'Bowling Scoresheet';
  }, [resultBanner]);

  function handleRandomRoll(playerId: number, standing: number | null) {
    if (standing === null) return;
    const knockedPins = Math.floor(Math.random() * (standing + 1));
    dispatch({ type: 'ROLL', playerId, pins: knockedPins });
  }

  function handleNewGame() {
    const names = state.players.map(
      (p, index) => p.name.trim() || `Player ${index + 1}`,
    );
    dispatch({ type: 'NEW_GAME', names });
  }

  return (
    <main className="alley">
      <h1>BOWLING SCORESHEET</h1>

      <div className="controls">
        <div className="actions">
          <button type="button" onClick={() => dispatch({ type: 'ADD_PLAYER' })}>
            Add player
          </button>
          {state.isSimulating ? (
            <button
              type="button"
              onClick={() => dispatch({ type: 'STOP_SIMULATION' })}
            >
              Stop simulation
            </button>
          ) : (
            <button
              type="button"
              onClick={() => dispatch({ type: 'START_SIMULATION' })}
            >
              Simulate random game
            </button>
          )}
          <button type="button" onClick={handleNewGame}>
            New game
          </button>
        </div>
      </div>

      <div className="boards">
        {playerSummaries.map((player, index) => (
          <section key={player.id} className="player-section">
            <div className="player-toolbar">
              <label>
                Name:{' '}
                <input
                  type="text"
                  value={player.name}
                  onChange={(e) =>
                    dispatch({
                      type: 'RENAME',
                      playerId: player.id,
                      name: e.target.value,
                    })
                  }
                />
              </label>
              <span>
                Pins standing:{' '}
                {player.standing === null
                  ? 'Finished (10 frames)'
                  : player.standing}
              </span>
              <span>Score: {player.totalScore}</span>
            </div>

            <Scoresheet
              lane={index + 1}
              name={player.displayName}
              rolls={player.rolls}
            />

            <div className="pin-buttons">
              {ALL_PINS.map((pins) => {
                const disabled =
                  !player.isTurn ||
                  player.standing === null ||
                  pins > player.standing;
                return (
                  <button
                    key={pins}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      dispatch({ type: 'ROLL', playerId: player.id, pins })
                    }
                  >
                    {pins}
                  </button>
                );
              })}
            </div>

            <div className="actions">
              <button
                type="button"
                disabled={!player.isTurn}
                onClick={() => handleRandomRoll(player.id, player.standing)}
              >
                Roll ball (random)
              </button>
              <button
                type="button"
                disabled={state.isSimulating || player.rolls.length === 0}
                onClick={() => dispatch({ type: 'UNDO', playerId: player.id })}
              >
                Undo
              </button>
              <button
                type="button"
                disabled={playerSummaries.length <= 1}
                onClick={() =>
                  dispatch({ type: 'REMOVE_PLAYER', playerId: player.id })
                }
              >
                Remove player
              </button>
            </div>
          </section>
        ))}
      </div>

      {gameOutcome.allFinished && (
        <section className="game-summary">
          <h2>Final Results</h2>
          {resultBanner && <p className="winner-banner">{resultBanner}</p>}
          <ul>
            {playerSummaries.map((player) => (
              <li key={player.id}>
                <strong>{player.displayName}</strong>: {player.totalScore} pts
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}