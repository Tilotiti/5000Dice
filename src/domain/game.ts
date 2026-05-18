export const SCORE_STEP = 50;
export const MAX_ROUND_SCORE = 5000;
export const FAIL_PENALTY_THRESHOLD = 3;
export const FAIL_PENALTY_POINTS = -1500;
export const DEFAULT_TARGET = 5000;
export const DEFAULT_ENTRY_SCORE = 600;

export type Player = {
  id: string;
  name: string;
};

export type Round =
  | { type: 'score'; playerId: string; points: number }
  | { type: 'fail'; playerId: string }
  | { type: 'penalty'; playerId: string; points: number }
  | { type: 'pass'; playerId: string };

export type Game = {
  id: string;
  createdAt: number;
  finishedAt?: number;
  targetScore: number;
  entryScore: number;
  allowNegativeScores: boolean;
  players: Player[];
  currentTurnIndex: number;
  rounds: Round[];
  winnerId?: string;
};

export type PlayerState = {
  player: Player;
  score: number;
  consecutiveFails: number;
  entered: boolean;
  lastRound?: Round;
};

export type DerivedState = {
  byPlayerId: Record<string, PlayerState>;
  currentPlayer: Player | undefined;
  winnerId: string | undefined;
};

export function computeState(game: Game): DerivedState {
  const byPlayerId: Record<string, PlayerState> = {};
  const entryScore = game.entryScore ?? 0;
  for (const player of game.players) {
    byPlayerId[player.id] = {
      player,
      score: 0,
      consecutiveFails: 0,
      entered: entryScore <= 0,
    };
  }

  let winnerId: string | undefined;
  for (const round of game.rounds) {
    const playerState = byPlayerId[round.playerId];
    if (!playerState) continue;
    playerState.lastRound = round;

    if (round.type === 'score') {
      // Entry rule: if not entered, the round score only counts if it
      // reaches the entry threshold in a single round. Otherwise it's
      // ignored (no points, no fail).
      if (!playerState.entered && round.points < entryScore) {
        playerState.consecutiveFails = 0;
      } else {
        playerState.entered = true;
        playerState.score += round.points;
        playerState.consecutiveFails = 0;
        if (!winnerId && playerState.score >= game.targetScore) {
          winnerId = playerState.player.id;
        }
      }
    } else if (round.type === 'fail') {
      playerState.consecutiveFails += 1;
    } else if (round.type === 'penalty') {
      playerState.score += round.points;
      const allowNegative = game.allowNegativeScores ?? true;
      if (!allowNegative && playerState.score < 0) {
        playerState.score = 0;
      }
      playerState.consecutiveFails = 0;
    } else if (round.type === 'pass') {
      // Voluntary pass for a not-yet-entered player.
      // No points, no fail, consecutive-fails counter unchanged.
    }
  }

  const currentPlayer = game.players[game.currentTurnIndex];
  return { byPlayerId, currentPlayer, winnerId: winnerId ?? game.winnerId };
}

export function isValidScore(points: number): boolean {
  return (
    Number.isFinite(points) &&
    points > 0 &&
    points <= MAX_ROUND_SCORE &&
    points % SCORE_STEP === 0
  );
}

export function nextTurnIndex(game: Game): number {
  if (game.players.length === 0) return 0;
  return (game.currentTurnIndex + 1) % game.players.length;
}

/**
 * Reorders a player list so the winner plays first in the next game,
 * preserving the cyclic order of the others.
 * Example: [A, B, C] with winner=B → [B, C, A].
 */
export function reorderForWinner(
  players: Player[],
  winnerId: string,
): Player[] {
  const idx = players.findIndex((p) => p.id === winnerId);
  if (idx <= 0) return players;
  return [...players.slice(idx), ...players.slice(0, idx)];
}

export function createGame(params: {
  id: string;
  players: Player[];
  targetScore: number;
  entryScore?: number;
  allowNegativeScores?: boolean;
  now?: number;
}): Game {
  return {
    id: params.id,
    createdAt: params.now ?? Date.now(),
    targetScore: params.targetScore,
    entryScore: params.entryScore ?? DEFAULT_ENTRY_SCORE,
    allowNegativeScores: params.allowNegativeScores ?? true,
    players: params.players,
    currentTurnIndex: 0,
    rounds: [],
  };
}

export function recordScore(game: Game, points: number): Game {
  if (game.finishedAt) return game;
  if (!isValidScore(points)) return game;
  const playerId = game.players[game.currentTurnIndex]?.id;
  if (!playerId) return game;
  const next: Game = {
    ...game,
    rounds: [...game.rounds, { type: 'score', playerId, points }],
    currentTurnIndex: nextTurnIndex(game),
  };
  const derived = computeState({ ...next, currentTurnIndex: game.currentTurnIndex });
  if (derived.winnerId) {
    return { ...next, winnerId: derived.winnerId, finishedAt: Date.now() };
  }
  return next;
}

export function recordPass(game: Game): Game {
  if (game.finishedAt) return game;
  const playerId = game.players[game.currentTurnIndex]?.id;
  if (!playerId) return game;
  return {
    ...game,
    rounds: [...game.rounds, { type: 'pass', playerId }],
    currentTurnIndex: nextTurnIndex(game),
  };
}

export function recordFail(game: Game): Game {
  if (game.finishedAt) return game;
  const playerId = game.players[game.currentTurnIndex]?.id;
  if (!playerId) return game;
  const newRounds: Round[] = [...game.rounds, { type: 'fail', playerId }];

  const failsInARow = countTrailingFails(newRounds, playerId);
  if (failsInARow >= FAIL_PENALTY_THRESHOLD) {
    newRounds.push({ type: 'penalty', playerId, points: FAIL_PENALTY_POINTS });
  }

  return {
    ...game,
    rounds: newRounds,
    currentTurnIndex: nextTurnIndex(game),
  };
}

function countTrailingFails(rounds: Round[], playerId: string): number {
  let count = 0;
  for (let i = rounds.length - 1; i >= 0; i -= 1) {
    const round = rounds[i];
    if (round.playerId !== playerId) continue;
    if (round.type === 'fail') count += 1;
    else break;
  }
  return count;
}

export function undoLast(game: Game): Game {
  if (game.rounds.length === 0) return game;
  const newRounds = [...game.rounds];
  const last = newRounds[newRounds.length - 1];
  newRounds.pop();
  // If the last round was an auto-emitted penalty, also pop the triggering fail.
  if (last?.type === 'penalty') {
    const previous = newRounds[newRounds.length - 1];
    if (previous?.type === 'fail' && previous.playerId === last.playerId) {
      newRounds.pop();
    }
  }
  const removedAdvanced = last?.type !== 'penalty';
  const newIndex = removedAdvanced
    ? (game.currentTurnIndex - 1 + game.players.length) % game.players.length
    : game.currentTurnIndex;
  return {
    ...game,
    rounds: newRounds,
    currentTurnIndex: newIndex,
    finishedAt: undefined,
    winnerId: undefined,
  };
}

export function canUndo(game: Game): boolean {
  return game.rounds.length > 0;
}
