<<<<<<< Updated upstream
import { useState } from 'react';
import './App.css';

type Player = 'X' | 'O';
type SquareValue = Player | null;

type SquareProps = {
  value: SquareValue;
  onSquareClick: () => void;
};

type BoardProps = {
  xIsNext: boolean;
  squares: SquareValue[];
  onPlay: (nextSquares: SquareValue[]) => void;
};

function Square({ value, onSquareClick }: SquareProps) {
  return (
    <button type="button" className="square" onClick={onSquareClick}>
      {value}
    </button>
  );
}

function Board({ xIsNext, squares, onPlay }: BoardProps) {
  function handleClick(i: number) {
    if (calculateWinner(squares) || squares[i]) {
      return;
    }
    const nextSquares = squares.slice();
    if (xIsNext) {
      nextSquares[i] = 'X';
    } else {
      nextSquares[i] = 'O';
    }
    onPlay(nextSquares);
  }

  const winner = calculateWinner(squares);
  let status: string;
  if (winner) {
    status = 'Winner: ' + winner;
  } else {
    status = 'Next player: ' + (xIsNext ? 'X' : 'O');
  }

  return (
    <>
      <div className="status">{status}</div>
      <div className="board-row">
        <Square value={squares[0]} onSquareClick={() => handleClick(0)} />
        <Square value={squares[1]} onSquareClick={() => handleClick(1)} />
        <Square value={squares[2]} onSquareClick={() => handleClick(2)} />
      </div>
      <div className="board-row">
        <Square value={squares[3]} onSquareClick={() => handleClick(3)} />
        <Square value={squares[4]} onSquareClick={() => handleClick(4)} />
        <Square value={squares[5]} onSquareClick={() => handleClick(5)} />
      </div>
      <div className="board-row">
        <Square value={squares[6]} onSquareClick={() => handleClick(6)} />
        <Square value={squares[7]} onSquareClick={() => handleClick(7)} />
        <Square value={squares[8]} onSquareClick={() => handleClick(8)} />
      </div>
    </>
=======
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
>>>>>>> Stashed changes
  );
}

export default function Game() {
  const [history, setHistory] = useState<SquareValue[][]>([
    Array<SquareValue>(9).fill(null),
  ]);
  const [currentMove, setCurrentMove] = useState<number>(0);
  const xIsNext: boolean = currentMove % 2 === 0;
  const currentSquares: SquareValue[] = history[currentMove];

  function handlePlay(nextSquares: SquareValue[]) {
    const nextHistory = [...history.slice(0, currentMove + 1), nextSquares];
    setHistory(nextHistory);
    setCurrentMove(nextHistory.length - 1);
  }

  function jumpTo(nextMove: number) {
    setCurrentMove(nextMove);
  }

  const moves = history.map((_squares: SquareValue[], move: number) => {
    let description: string;
    if (move > 0) {
      description = 'Go to move #' + move;
    } else {
      description = 'Go to game start';
    }
    return (
      <li key={move}>
        <button type="button" onClick={() => jumpTo(move)}>
          {description}
        </button>
      </li>
    );
  });

  return (
    <div className="game">
      <div className="game-board">
        <Board xIsNext={xIsNext} squares={currentSquares} onPlay={handlePlay} />
      </div>
      <div className="game-info">
        <ol>{moves}</ol>
      </div>
    </div>
  );
}

function calculateWinner(squares: SquareValue[]): Player | null {
  const lines: [number, number, number][] = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
}