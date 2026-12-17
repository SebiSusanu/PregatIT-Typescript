import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMatchState, matchReducer } from './gameReducer.ts';

describe('matchReducer turn and state transitions', () => {
  it('returns a distinct state object reference on reducer calls', () => {
    const initial = createMatchState(['Alex', 'Mara']);
    const afterRoll = matchReducer(initial, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 5 });

    assert.notEqual(afterRoll, initial);
    assert.notEqual(afterRoll.competitors, initial.competitors);
    assert.notEqual(afterRoll.competitors[0], initial.competitors[0]);
    assert.notEqual(afterRoll.competitors[0]?.rolls, initial.competitors[0]?.rolls);
  });

  it('starts on index 0 with matchStarted false', () => {
    const state = createMatchState(['Alex', 'Mara']);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.matchStarted, false);
    assert.equal(state.competitors.length, 2);
  });

  it('throws if a competitor tries to roll out of turn', () => {
    const state = createMatchState(['Alex', 'Mara']);
    assert.throws(
      () => matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 2, pins: 4 }),
      /not this competitor turn/,
    );
  });

  it('throws if knocked pins exceed standing pins', () => {
    let state = createMatchState(['Alex', 'Mara']);
    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 7 });

    assert.throws(
      () => matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 4 }),
      /Invalid pin count/,
    );
  });

  it('keeps turn on same competitor on partial frame and switches after second roll', () => {
    let state = createMatchState(['Alex', 'Mara']);
    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 3 });
    assert.equal(state.currentIndex, 0);
    assert.equal(state.matchStarted, true);

    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 5 });
    assert.equal(state.currentIndex, 1);
  });

  it('passes turn immediately when a strike is thrown', () => {
    const state = createMatchState(['Alex', 'Mara']);
    const next = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 10 });
    assert.equal(next.currentIndex, 1);
  });

  it('passes turn after completing a spare across two rolls', () => {
    let state = createMatchState(['Alex', 'Mara']);
    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 6 });
    assert.equal(state.currentIndex, 0);

    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 4 });
    assert.equal(state.currentIndex, 1);
  });

  it('supports renaming and dropping players cleanly', () => {
    let state = createMatchState(['Alex', 'Mara', 'Darius']);
    state = matchReducer(state, { type: 'SET_NAME', competitorId: 2, name: 'Ioana' });
    assert.equal(state.competitors[1]?.name, 'Ioana');

    state = matchReducer(state, { type: 'DROP_PLAYER', competitorId: 2 });
    assert.equal(state.competitors.length, 2);
    assert.deepEqual(state.competitors.map((c) => c.name), ['Alex', 'Darius']);
  });

  it('throws when rolling after a competitor has already finished 10 frames', () => {
    let state = createMatchState(['Alex']);
    for (let i = 0; i < 12; i++) {
      state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 10 });
    }

    assert.throws(
      () => matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 5 }),
      /Invalid pin count for current standing pins\./,
    );
  });

  it('keeps state unchanged when reverting with no rolls or wrong competitorId', () => {
    const initial = createMatchState(['Alex', 'Mara']);
    const afterEmptyRevert = matchReducer(initial, { type: 'REVERT_LAST_ROLL', competitorId: 1 });
    assert.deepEqual(afterEmptyRevert.competitors[0]?.rolls, []);

    const afterWrongIdRevert = matchReducer(afterEmptyRevert, {
      type: 'REVERT_LAST_ROLL',
      competitorId: 999,
    });
    assert.deepEqual(afterWrongIdRevert, afterEmptyRevert);
  });

  it('reverts turn back to previous player and resets matchStarted when last roll is undone', () => {
    let state = createMatchState(['Alex', 'Mara']);
    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 10 });
    assert.equal(state.currentIndex, 1);
    assert.equal(state.matchStarted, true);

    state = matchReducer(state, { type: 'REVERT_LAST_ROLL', competitorId: 1 });
    assert.deepEqual(state.competitors[0]?.rolls, []);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.matchStarted, false);
  });

  it('supports joining before start, locking join after start, reverting roll, and resetting', () => {
    let state = createMatchState(['Alex']);
    assert.throws(
      () => matchReducer(state, { type: 'JOIN_PLAYER', name: '   ' }),
      /cannot be blank/,
    );

    state = matchReducer(state, { type: 'JOIN_PLAYER', name: 'Darius' });
    assert.equal(state.competitors.length, 2);

    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 6 });
    const blockedJoin = matchReducer(state, { type: 'JOIN_PLAYER', name: 'Tudor' });
    assert.equal(blockedJoin.competitors.length, 2);

    state = matchReducer(state, { type: 'REVERT_LAST_ROLL', competitorId: 1 });
    assert.deepEqual(state.competitors[0]?.rolls, []);

    state = matchReducer(state, { type: 'SUBMIT_ROLL', competitorId: 1, pins: 10 });
    state = matchReducer(state, { type: 'RESET_MATCH' });
    assert.equal(state.matchStarted, false);
    assert.equal(state.currentIndex, 0);
    assert.ok(state.competitors.every((c) => c.rolls.length === 0));
  });
});