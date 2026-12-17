import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMatchState, matchReducer } from './gameReducer.ts';

describe('matchReducer turn and state transitions', () => {
  it('returns a distinct state object reference on reducer calls', () => {
    const initial = createMatchState(['Ana', 'Mihai']);
    const afterRoll = matchReducer(initial, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 5,
    });

    assert.notEqual(afterRoll, initial);
    assert.notEqual(afterRoll.competitors, initial.competitors);
    assert.notEqual(afterRoll.competitors[0], initial.competitors[0]);
    assert.notEqual(
      afterRoll.competitors[0]?.rolls,
      initial.competitors[0]?.rolls,
    );
  });

  it('starts on index 0 with matchStarted false', () => {
    const state = createMatchState(['Ana', 'Mihai']);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.matchStarted, false);
    assert.equal(state.competitors.length, 2);
  });

  it('throws if a competitor tries to roll out of turn', () => {
    const state = createMatchState(['Ana', 'Mihai']);
    assert.throws(
      () =>
        matchReducer(state, {
          type: 'SUBMIT_ROLL',
          competitorId: 2,
          pins: 4,
        }),
      /not this competitor turn/,
    );
  });

  it('throws if knocked pins exceed standing pins', () => {
    let state = createMatchState(['Ana', 'Mihai']);
    state = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 7,
    });

    assert.throws(
      () =>
        matchReducer(state, {
          type: 'SUBMIT_ROLL',
          competitorId: 1,
          pins: 4,
        }),
      /Invalid pin count/,
    );
  });

  it('keeps turn on same competitor on partial frame and switches after second roll', () => {
    let state = createMatchState(['Ana', 'Mihai']);
    state = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 3,
    });
    assert.equal(state.currentIndex, 0);
    assert.equal(state.matchStarted, true);

    state = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 5,
    });
    assert.equal(state.currentIndex, 1);
  });

  it('passes turn immediately when a strike is thrown', () => {
    const state = createMatchState(['Ana', 'Mihai']);
    const next = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 10,
    });
    assert.equal(next.currentIndex, 1);
  });

  it('supports joining before start, locking join after start, reverting roll, and resetting', () => {
    let state = createMatchState(['Ana']);
    assert.throws(
      () => matchReducer(state, { type: 'JOIN_PLAYER', name: '   ' }),
      /cannot be blank/,
    );

    state = matchReducer(state, { type: 'JOIN_PLAYER', name: 'Elena' });
    assert.equal(state.competitors.length, 2);

    state = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 6,
    });
    const blockedJoin = matchReducer(state, {
      type: 'JOIN_PLAYER',
      name: 'Paul',
    });
    assert.equal(blockedJoin.competitors.length, 2);

    state = matchReducer(state, {
      type: 'REVERT_LAST_ROLL',
      competitorId: 1,
    });
    assert.deepEqual(state.competitors[0]?.rolls, []);

    state = matchReducer(state, {
      type: 'SUBMIT_ROLL',
      competitorId: 1,
      pins: 10,
    });
    state = matchReducer(state, { type: 'RESET_MATCH' });
    assert.equal(state.matchStarted, false);
    assert.equal(state.currentIndex, 0);
    assert.ok(state.competitors.every((c) => c.rolls.length === 0));
  });
});