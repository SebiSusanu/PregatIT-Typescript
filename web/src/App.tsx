import { useEffect, useMemo, useState } from 'react';
import { pinsLeft, sheet } from '../../src/scoresheet/scoresheet';
import './App.css';

const ALL_PINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FRAMES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getCurrentScore(rolls: number[]): number {
  let last = 0;
  for (const frame of sheet(rolls)) {
    if (frame.total !== null) {
      last = frame.total;
    }
  }
  return last;
}

export default function App() {
  const [name, setName] = useState('Player 1');
  const [rolls, setRolls] = useState<number[]>([]);

  const frames = useMemo(() => sheet(rolls), [rolls]);
  const standing = useMemo(() => pinsLeft(rolls), [rolls]);
  const isFinished = standing === null;
  const totalScore = useMemo(() => getCurrentScore(rolls), [rolls]);
  const displayName = name.trim() || 'Player 1';

  useEffect(() => {
    document.title = isFinished
      ? `Bowling — ${displayName}: ${totalScore} pts`
      : 'Bowling Scoresheet';
  }, [displayName, isFinished, totalScore]);

  function handleRoll(pins: number) {
    if (standing === null || pins < 0 || pins > standing) return;
    setRolls((prev) => [...prev, pins]);
  }

  function handleRandomRoll() {
    if (standing === null) return;
    const knockedPins = Math.floor(Math.random() * (standing + 1));
    handleRoll(knockedPins);
  }

  function handleUndo() {
    setRolls((prev) => prev.slice(0, -1));
  }

  function handleNewGame() {
    setRolls([]);
  }

  return (
    <main className="alley">
      <h1>BOWLING SCORESHEET</h1>

      <section className="player-section">
        <div className="player-toolbar">
          <label>
            Name:{' '}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <span>
            Pins standing: {standing === null ? 'Finished (10 frames)' : standing}
          </span>
          <span>Score: {totalScore}</span>
        </div>

        <table className="scoresheet">
          <thead>
            <tr>
              <th>Player</th>
              {FRAMES.map((frameNum) => (
                <th key={frameNum}>{frameNum}</th>
              ))}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{displayName}</td>
              {FRAMES.map((frameNum, idx) => {
                const frame = frames[idx];
                return (
                  <td key={frameNum}>
                    <div className="marks">{frame ? frame.marks.join(' ') : ''}</div>
                    <div className="frame-total">
                      {frame && frame.total !== null ? frame.total : ''}
                    </div>
                  </td>
                );
              })}
              <td>
                <strong>{totalScore}</strong>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="pin-buttons">
          {ALL_PINS.map((pins) => {
            const disabled = standing === null || pins > standing;
            return (
              <button
                key={pins}
                type="button"
                disabled={disabled}
                onClick={() => handleRoll(pins)}
              >
                {pins}
              </button>
            );
          })}
        </div>

        <div className="actions">
          <button type="button" disabled={isFinished} onClick={handleRandomRoll}>
            Roll ball (random)
          </button>
          <button type="button" disabled={rolls.length === 0} onClick={handleUndo}>
            Undo
          </button>
          <button type="button" onClick={handleNewGame}>
            New game
          </button>
        </div>
      </section>
    </main>
  );
}