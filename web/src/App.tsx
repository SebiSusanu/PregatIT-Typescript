import { type FormEvent, type ReactElement, useEffect, useMemo, useReducer } from 'react';
import './App.css';
import { Scoresheet } from './Scoresheet.tsx';
import { createMatchState, matchReducer, type Competitor, type TurnState } from '../../src/scoresheet/gameReducer.ts';
import { isGameFinished, pinsLeft, type Roll } from '../../src/scoresheet/scoresheet.ts';
import { score } from '../../src/bowling/bowling.ts';

function pickRandomPins(standing: number): Roll {
  return Math.floor(Math.random() * (standing + 1)) as Roll;
}

export function App(): ReactElement {
  const [match, dispatch] = useReducer(matchReducer, undefined, () => createMatchState());

  const isMatchOver =
    match.competitors.length > 0 && match.competitors.every((c) => isGameFinished(c.rolls));

  const standings = useMemo(
    () =>
      match.competitors
        .map((c) => ({ id: c.id, name: c.name, total: score(c.rolls) }))
        .sort((a, b) => b.total - a.total),
    [match.competitors],
  );

  const bestScore = isMatchOver && standings[0] ? standings[0].total : null;
  const winners = bestScore === null ? [] : standings.filter((s) => s.total === bestScore);

  const outcomeMessage = !isMatchOver
    ? ''
    : winners.length > 1
      ? `Tie: ${winners.map((w) => w.name).join(', ')}`
      : `Winner: ${winners[0]?.name ?? 'None'}`;

  const activePlayerName = match.competitors[match.currentIndex]?.name ?? 'Player';

  useEffect(() => {
    document.title = isMatchOver ? outcomeMessage : 'Bowling sheet';
  }, [isMatchOver, outcomeMessage]);

  function handleJoinSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    const rawName = new FormData(form).get('competitorName');
    if (typeof rawName === 'string' && rawName.trim()) {
      dispatch({ type: 'JOIN_PLAYER', name: rawName });
      form.reset();
    }
  }

  function handleSimulateMatch(): void {
    let simState: TurnState = match;
    let safety = 0;

    while (safety < 300) {
      safety++;
      const allDone =
        simState.competitors.length > 0 &&
        simState.competitors.every((c) => isGameFinished(c.rolls));
      if (allDone) break;

      const active = simState.competitors[simState.currentIndex];
      if (!active) break;

      const standing = pinsLeft(active.rolls);
      if (standing === null) break;

      const pins = pickRandomPins(standing);
      dispatch({ type: 'SUBMIT_ROLL', competitorId: active.id, pins });
      simState = matchReducer(simState, { type: 'SUBMIT_ROLL', competitorId: active.id, pins });
    }
  }

  return (
    <main className="alley-container">
      <h1 className="ss-title">Bowling sheet</h1>

      <p className="match-status" aria-live="polite">
        {isMatchOver ? outcomeMessage : `Current turn: ${activePlayerName}`}
      </p>

      <form onSubmit={handleJoinSubmit} className="join-form">
        <label>
          New player <input name="competitorName" required disabled={match.matchStarted} />
        </label>
        <button type="submit" disabled={match.matchStarted}>
          Add player
        </button>
      </form>

      <div className="lanes-list">
        {match.competitors.map((competitor: Competitor, idx: number): ReactElement => {
          const standing = pinsLeft(competitor.rolls);
          const done = isGameFinished(competitor.rolls);
          const hasTurn = match.currentIndex === idx && !done;

          return (
            <section
              key={competitor.id}
              className="lane-card"
              aria-current={hasTurn ? 'step' : undefined}
            >
              <div className="lane-header">
                <label>
                  Player name{' '}
                  <input
                    value={competitor.name}
                    disabled={done}
                    onChange={(e) =>
                      dispatch({
                        type: 'SET_NAME',
                        competitorId: competitor.id,
                        name: e.currentTarget.value,
                      })
                    }
                  />
                </label>
                <span>Pins standing: {standing === null ? 'Finished (10 frames)' : standing}</span>
                <span>Score: {score(competitor.rolls)}</span>
                {hasTurn && <span className="turn-badge">Your turn</span>}
              </div>

              <Scoresheet lane={idx + 1} name={competitor.name} rolls={competitor.rolls} />

              <div className="lane-actions">
                <button
                  type="button"
                  disabled={!hasTurn}
                  onClick={() => {
                    if (standing !== null) {
                      dispatch({
                        type: 'SUBMIT_ROLL',
                        competitorId: competitor.id,
                        pins: pickRandomPins(standing),
                      });
                    }
                  }}
                >
                  Random roll
                </button>

                {Array.from({ length: (standing ?? 0) + 1 }, (_, pinValue): ReactElement => (
                  <button
                    key={pinValue}
                    type="button"
                    disabled={!hasTurn}
                    onClick={() =>
                      dispatch({ type: 'SUBMIT_ROLL', competitorId: competitor.id, pins: pinValue })
                    }
                  >
                    {pinValue}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={competitor.rolls.length === 0}
                  onClick={() =>
                    dispatch({ type: 'REVERT_LAST_ROLL', competitorId: competitor.id })
                  }
                >
                  Undo
                </button>

                <button
                  type="button"
                  disabled={match.competitors.length <= 1}
                  onClick={() => dispatch({ type: 'DROP_PLAYER', competitorId: competitor.id })}
                >
                  Remove player
                </button>
              </div>
            </section>
          );
        })}
      </div>

      <div className="match-footer-actions">
        <button type="button" disabled={isMatchOver} onClick={handleSimulateMatch}>
          Simulate match
        </button>
        <button type="button" onClick={() => dispatch({ type: 'RESET_MATCH' })}>
          New match
        </button>
      </div>

      {isMatchOver && (
        <section aria-live="polite" className="final-standings">
          <h2>{outcomeMessage}</h2>
          <h3>Final scores</h3>
          <ol>
            {standings.map((entry) => (
              <li key={entry.id}>
                {entry.name}: {entry.total} points
                {entry.total === bestScore ? ' — winner' : ''}
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}

export default App;