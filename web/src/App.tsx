import {
  type FormEvent,
  type ReactElement,
  useEffect,
  useMemo,
  useReducer,
} from 'react';
import './App.css';
import { Scoresheet } from './Scoresheet.tsx';
import {
  createMatchState,
  matchReducer,
  type Competitor,
} from '../../src/scoresheet/gameReducer.ts';
import { isGameFinished, pinsLeft } from '../../src/scoresheet/scoresheet.ts';
import { score } from '../../src/bowling/bowling.ts';

export function App(): ReactElement {
  const [match, dispatch] = useReducer(matchReducer, undefined, () =>
    createMatchState(),
  );

  const isMatchOver: boolean = useMemo(
    () =>
      match.competitors.length > 0 &&
      match.competitors.every((c: Competitor): boolean =>
        isGameFinished(c.rolls),
      ),
    [match.competitors],
  );

  const activePlayerName: string =
    match.competitors[match.currentIndex]?.name ?? 'Player';

  const bestScore: number | null = useMemo(
    () =>
      isMatchOver
        ? Math.max(
            ...match.competitors.map((c: Competitor): number => score(c.rolls)),
          )
        : null,
    [isMatchOver, match.competitors],
  );

  const topCompetitors: Competitor[] = useMemo(
    () =>
      bestScore === null
        ? []
        : match.competitors.filter(
            (c: Competitor): boolean => score(c.rolls) === bestScore,
          ),
    [bestScore, match.competitors],
  );

  const outcomeMessage: string = !isMatchOver
    ? ''
    : topCompetitors.length > 1
      ? `Tie: ${topCompetitors.map((c: Competitor): string => c.name).join(', ')}`
      : `Winner: ${topCompetitors[0]?.name ?? 'None'}`;

  const standings = useMemo(
    () =>
      match.competitors
        .map((c: Competitor) => ({
          id: c.id,
          name: c.name,
          total: score(c.rolls),
        }))
        .sort((a, b) => b.total - a.total),
    [match.competitors],
  );

  useEffect((): void => {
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

  return (
    <main className="alley-container">
      <h1 className="ss-title">Bowling sheet</h1>

      <p className="match-status" aria-live="polite">
        {isMatchOver ? outcomeMessage : `Current turn: ${activePlayerName}`}
      </p>

      <form onSubmit={handleJoinSubmit} className="join-form">
        <label>
          New player{' '}
          <input name="competitorName" required disabled={match.matchStarted} />
        </label>
        <button type="submit" disabled={match.matchStarted}>
          Add player
        </button>
      </form>

      <div className="lanes-list">
        {match.competitors.map(
          (competitor: Competitor, idx: number): ReactElement => {
            const standing: number | null = pinsLeft(competitor.rolls);
            const done: boolean = isGameFinished(competitor.rolls);
            const hasTurn: boolean = match.currentIndex === idx && !done;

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
                      onChange={(e): void =>
                        dispatch({
                          type: 'SET_NAME',
                          competitorId: competitor.id,
                          name: e.currentTarget.value,
                        })
                      }
                    />
                  </label>
                  <span>
                    Pins standing:{' '}
                    {standing === null ? 'Finished (10 frames)' : standing}
                  </span>
                  <span>Score: {score(competitor.rolls)}</span>
                  {hasTurn && <span className="turn-badge">Your turn</span>}
                </div>

                <Scoresheet
                  lane={idx + 1}
                  name={competitor.name}
                  rolls={competitor.rolls}
                />

                <div className="lane-actions">
                  <button
                    type="button"
                    disabled={!hasTurn}
                    onClick={(): void => {
                      if (standing !== null) {
                        const randomPins = Math.floor(
                          Math.random() * (standing + 1),
                        );
                        dispatch({
                          type: 'SUBMIT_ROLL',
                          competitorId: competitor.id,
                          pins: randomPins,
                        });
                      }
                    }}
                  >
                    Random roll
                  </button>

                  {Array.from(
                    { length: (standing ?? 0) + 1 },
                    (_: unknown, pinValue: number): ReactElement => (
                      <button
                        key={pinValue}
                        type="button"
                        disabled={!hasTurn}
                        onClick={(): void =>
                          dispatch({
                            type: 'SUBMIT_ROLL',
                            competitorId: competitor.id,
                            pins: pinValue,
                          })
                        }
                      >
                        {pinValue}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={competitor.rolls.length === 0}
                    onClick={(): void =>
                      dispatch({
                        type: 'REVERT_LAST_ROLL',
                        competitorId: competitor.id,
                      })
                    }
                  >
                    Undo
                  </button>

                  <button
                    type="button"
                    disabled={match.competitors.length <= 1}
                    onClick={(): void =>
                      dispatch({
                        type: 'DROP_PLAYER',
                        competitorId: competitor.id,
                      })
                    }
                  >
                    Remove player
                  </button>
                </div>
              </section>
            );
          },
        )}
      </div>

      <div className="match-footer-actions">
        <button
          type="button"
          onClick={(): void => dispatch({ type: 'RESET_MATCH' })}
        >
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