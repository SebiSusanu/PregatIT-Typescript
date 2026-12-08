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
}

type GameAction =
  | { type: 'ROLL'; playerId: number; pins: number }
  | { type: 'UNDO'; playerId: number }
  | { type: 'RENAME'; playerId: number; name: string }
  | { type: 'ADD_PLAYER'; name?: string }
  | { type: 'REMOVE_PLAYER'; playerId: number }
  | { type: 'NEW_GAME'; names?: string[] };

const ALL_PINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getCurrentScore(rolls: number[]): number {
  let last = 0;
  for (const frame of sheet(rolls)) {
    if (frame.total !== null) {
      last = frame.total;
    }
  }
  return last;
}

function createPlayers(names: string[]): PlayerState[] {
  return names.map((name, index) => ({
    id: index + 1,
    name,
    rolls: [],
  }));
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ROLL': {
      return {
        players: state.players.map((player) => {
          if (player.id !== action.playerId) return player;
          const standing = pinsLeft(player.rolls);
          if (standing === null || action.pins < 0 || action.pins > standing) {
            return player;
          }
          return { ...player, rolls: [...player.rolls, action.pins] };
        }),
      };
    }

    case 'UNDO': {
      return {
        players: state.players.map((player) =>
          player.id === action.playerId
            ? { ...player, rolls: player.rolls.slice(0, -1) }
            : player,
        ),
      };
    }

    case 'RENAME': {
      return {
        players: state.players.map((player) =>
          player.id === action.playerId ? { ...player, name: action.name } : player,
        ),
      };
    }

    case 'ADD_PLAYER': {
      const nextId =
        state.players.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      const name = action.name?.trim() || `Player ${nextId}`;
      return {
        players: [...state.players, { id: nextId, name, rolls: [] }],
      };
    }

    case 'REMOVE_PLAYER': {
      if (state.players.length <= 1) return state;
      return {
        players: state.players.filter((player) => player.id !== action.playerId),
      };
    }

    case 'NEW_GAME': {
      const names =
        action.names ??
        state.players.map((p, idx) => p.name.trim() || `Player ${idx + 1}`);
      return {
        players: createPlayers(names),
      };
    }

    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => ({
    players: createPlayers(['Player 1', 'Player 2']),
  }));

  const playerSummaries = useMemo(() => {
    return state.players.map((player, index) => {
      const standing = pinsLeft(player.rolls);
      const isFinished = standing === null;
      const totalScore = getCurrentScore(player.rolls);
      const displayName = player.name.trim() || `Player ${index + 1}`;
      return {
        ...player,
        displayName,
        standing,
        isFinished,
        totalScore,
      };
    });
  }, [state.players]);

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
      const winnerNames = gameOutcome.winners.map((w) => w.displayName).join(', ');
      return `Draw! Co-winners: ${winnerNames} (${topScore} pts)`;
    }

    const winnerName = gameOutcome.winners[0]?.displayName ?? 'Player';
    return `Winner: ${winnerName} with ${topScore} pts!`;
  }, [gameOutcome]);

  useEffect(() => {
    document.title = resultBanner ? `Bowling — ${resultBanner}` : 'Bowling Scoresheet';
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
                {player.standing === null ? 'Finished (10 frames)' : player.standing}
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
                const disabled = player.standing === null || pins > player.standing;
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
                disabled={player.isFinished}
                onClick={() => handleRandomRoll(player.id, player.standing)}
              >
                Roll ball (random)
              </button>
              <button
                type="button"
                disabled={player.rolls.length === 0}
                onClick={() => dispatch({ type: 'UNDO', playerId: player.id })}
              >
                Undo
              </button>
              <button
                type="button"
                disabled={playerSummaries.length <= 1}
                onClick={() => dispatch({ type: 'REMOVE_PLAYER', playerId: player.id })}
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