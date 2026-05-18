import {
  computeState,
  createGame,
  recordFail,
  recordPass,
  recordScore,
  reorderForWinner,
  undoLast,
  isValidScore,
  FAIL_PENALTY_POINTS,
} from './game';

const makeGame = (
  opts: { allowNegativeScores?: boolean; entryScore?: number } = {},
) =>
  createGame({
    id: 'g1',
    targetScore: 5000,
    allowNegativeScores: opts.allowNegativeScores ?? true,
    entryScore: opts.entryScore ?? 0,
    players: [
      { id: 'a', name: 'Alice' },
      { id: 'b', name: 'Bob' },
    ],
    now: 1,
  });

describe('isValidScore', () => {
  it('accepts positive multiples of 50 up to 5000', () => {
    expect(isValidScore(50)).toBe(true);
    expect(isValidScore(5000)).toBe(true);
  });

  it('rejects 0, negatives, non-multiples and too-high', () => {
    expect(isValidScore(0)).toBe(false);
    expect(isValidScore(-50)).toBe(false);
    expect(isValidScore(75)).toBe(false);
    expect(isValidScore(5050)).toBe(false);
  });
});

describe('recordScore', () => {
  it('adds points to the current player and advances turn', () => {
    const g = recordScore(makeGame(), 200);
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(200);
    expect(g.currentTurnIndex).toBe(1);
  });

  it('ignores invalid scores', () => {
    const g = recordScore(makeGame(), 75);
    expect(g.rounds).toHaveLength(0);
  });

  it('marks winner when reaching target', () => {
    let g = makeGame();
    g = recordScore(g, 5000); // alice scores 5000, plays first
    expect(g.winnerId).toBe('a');
    expect(g.finishedAt).toBeDefined();
  });
});

describe('recordFail', () => {
  it('increments consecutive fails for current player', () => {
    let g = makeGame();
    g = recordFail(g); // alice fail
    g = recordFail(g); // bob fail
    let derived = computeState(g);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(1);
    expect(derived.byPlayerId.b.consecutiveFails).toBe(1);
  });

  it('applies -1500 penalty after 3 consecutive fails and resets counter', () => {
    let g = makeGame();
    // Alice fails 3 times in a row (need to come back to her between Bob's turns)
    g = recordFail(g); // alice fail #1 -> turn=bob
    g = recordFail(g); // bob fail
    g = recordFail(g); // alice fail #2 -> turn=bob
    g = recordFail(g); // bob fail
    g = recordFail(g); // alice fail #3 -> triggers penalty
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(FAIL_PENALTY_POINTS);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(0);
  });

  it('floors score at 0 when negatives are disallowed', () => {
    let g = makeGame({ allowNegativeScores: false });
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g); // alice 3rd fail -> penalty -1500, but floored
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(0);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(0);
  });

  it('applies full -1500 below 0 when negatives allowed', () => {
    let g = makeGame({ allowNegativeScores: true });
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g);
    g = recordFail(g);
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(-1500);
  });

  it('successful score between fails breaks the streak', () => {
    let g = makeGame();
    g = recordFail(g); // alice fail
    g = recordFail(g); // bob fail
    g = recordScore(g, 100); // alice scores -> resets her fail counter
    g = recordFail(g); // bob fail
    g = recordFail(g); // alice fail (only 1 in a row now)
    const derived = computeState(g);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(1);
    expect(derived.byPlayerId.a.score).toBe(100);
  });
});

describe('entry score', () => {
  it('ignores a score below entry threshold for a not-yet-entered player', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordScore(g, 500); // alice 500 < 600 -> ignored
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(0);
    expect(derived.byPlayerId.a.entered).toBe(false);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(0);
  });

  it('counts a score at or above entry threshold and marks entered', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordScore(g, 600);
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(600);
    expect(derived.byPlayerId.a.entered).toBe(true);
  });

  it('once entered, lower scores count', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordScore(g, 650); // alice enters
    g = recordScore(g, 600); // bob enters
    g = recordScore(g, 100); // alice now counts even though under 600
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(750);
    expect(derived.byPlayerId.a.entered).toBe(true);
  });

  it('sub-entry score still resets consecutive fails', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordFail(g); // alice fail
    g = recordFail(g); // bob fail
    g = recordScore(g, 200); // alice scores 200, ignored but not a fail
    const derived = computeState(g);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(0);
    expect(derived.byPlayerId.a.score).toBe(0);
  });
});

describe('reorderForWinner', () => {
  const p = (id: string) => ({ id, name: id });
  it('places the winner first and preserves cyclic order', () => {
    const players = [p('a'), p('b'), p('c'), p('d')];
    expect(reorderForWinner(players, 'b').map((x) => x.id)).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
    expect(reorderForWinner(players, 'd').map((x) => x.id)).toEqual([
      'd',
      'a',
      'b',
      'c',
    ]);
  });

  it('returns the same list when winner is already first or absent', () => {
    const players = [p('a'), p('b'), p('c')];
    expect(reorderForWinner(players, 'a')).toBe(players);
    expect(reorderForWinner(players, 'zz')).toBe(players);
  });
});

describe('recordPass', () => {
  it('advances turn without adding points or fails', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordPass(g); // alice passes
    expect(g.currentTurnIndex).toBe(1);
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(0);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(0);
    expect(derived.byPlayerId.a.entered).toBe(false);
  });

  it('does not reset existing consecutive-fails counter', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordFail(g); // alice fail #1
    g = recordFail(g); // bob fail
    g = recordPass(g); // alice passes -> counter stays at 1
    const derived = computeState(g);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(1);
  });

  it('undoLast removes a pass and rewinds turn', () => {
    let g = makeGame({ entryScore: 600 });
    g = recordPass(g);
    g = undoLast(g);
    expect(g.rounds).toHaveLength(0);
    expect(g.currentTurnIndex).toBe(0);
  });
});

describe('undoLast', () => {
  it('removes the last score and rewinds turn', () => {
    let g = makeGame();
    g = recordScore(g, 200);
    g = undoLast(g);
    expect(g.rounds).toHaveLength(0);
    expect(g.currentTurnIndex).toBe(0);
    expect(computeState(g).byPlayerId.a.score).toBe(0);
  });

  it('removes a fail and rewinds turn', () => {
    let g = makeGame();
    g = recordFail(g);
    g = undoLast(g);
    expect(g.rounds).toHaveLength(0);
    expect(g.currentTurnIndex).toBe(0);
  });

  it('undoing a penalty also undoes the triggering fail', () => {
    let g = makeGame();
    g = recordFail(g); // alice fail #1
    g = recordFail(g); // bob fail
    g = recordFail(g); // alice fail #2
    g = recordFail(g); // bob fail
    g = recordFail(g); // alice fail #3 + penalty (turn advances once -> bob)
    expect(g.rounds.at(-1)?.type).toBe('penalty');
    g = undoLast(g);
    const derived = computeState(g);
    expect(derived.byPlayerId.a.score).toBe(0);
    expect(derived.byPlayerId.a.consecutiveFails).toBe(2);
  });

  it('undoing a winning score clears the win', () => {
    let g = makeGame();
    g = recordScore(g, 5000);
    expect(g.winnerId).toBe('a');
    g = undoLast(g);
    expect(g.winnerId).toBeUndefined();
    expect(g.finishedAt).toBeUndefined();
  });
});
