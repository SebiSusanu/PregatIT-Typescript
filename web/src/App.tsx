import { useMemo, useState } from 'react';
import { pinsLeft } from '../../src/scoresheet/scoresheet';
import { Scoresheet } from './Scoresheet';
import './App.css';

const PIN_BUTTONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function App() {
  const [rolls, setRolls] = useState<number[]>([]);

  const standing = useMemo(() => pinsLeft(rolls), [rolls]);
  const gameOver = useMemo(() => standing === null, [standing]);

  function handleRoll(pins: number) {
    if (standing === null || pins > standing) {
      return;
    }
    setRolls([...rolls, pins]);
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
      <Scoresheet lane={1} name="The cat" rolls={rolls} />

      <div className="controls">
        <div className="pin-buttons">
          {PIN_BUTTONS.map((pins) => {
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
          <button
            type="button"
            onClick={handleUndo}
            disabled={rolls.length === 0}
          >
            Undo
          </button>
          <button type="button" onClick={handleNewGame}>
            New game
          </button>
        </div>
      </div>
    </main>
  );
}