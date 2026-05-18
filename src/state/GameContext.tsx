import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Game,
  Player,
  computeState,
  createGame as createGameFn,
  recordFail as recordFailFn,
  recordPass as recordPassFn,
  recordScore as recordScoreFn,
  reorderForWinner,
  undoLast as undoLastFn,
} from '../domain/game';

const STORAGE_KEY_CURRENT = '@5000/currentGame';
const STORAGE_KEY_HISTORY = '@5000/history';
const STORAGE_KEY_LAST_PLAYERS = '@5000/lastPlayers';
const PERSIST_DEBOUNCE_MS = 250;

type State = {
  hydrated: boolean;
  current: Game | null;
  history: Game[];
  lastPlayers: Player[];
};

type Action =
  | {
      type: 'hydrate';
      current: Game | null;
      history: Game[];
      lastPlayers: Player[];
    }
  | { type: 'create'; game: Game }
  | { type: 'replace'; game: Game | null }
  | { type: 'archive'; game: Game }
  | { type: 'discard' }
  | { type: 'clearHistory' }
  | { type: 'deleteFromHistory'; gameId: string };

const initial: State = {
  hydrated: false,
  current: null,
  history: [],
  lastPlayers: [],
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return {
        hydrated: true,
        current: action.current,
        history: action.history,
        lastPlayers: action.lastPlayers,
      };
    case 'create':
      return {
        ...state,
        current: action.game,
        lastPlayers: action.game.players,
      };
    case 'replace':
      return { ...state, current: action.game };
    case 'archive': {
      const lastPlayers = action.game.winnerId
        ? reorderForWinner(action.game.players, action.game.winnerId)
        : action.game.players;
      return {
        ...state,
        current: null,
        history: [action.game, ...state.history],
        lastPlayers,
      };
    }
    case 'discard':
      return { ...state, current: null };
    case 'clearHistory':
      return { ...state, history: [] };
    case 'deleteFromHistory':
      return {
        ...state,
        history: state.history.filter((g) => g.id !== action.gameId),
      };
    default:
      return state;
  }
}

type GameContextValue = {
  state: State;
  derived: ReturnType<typeof computeState> | null;
  createGame: (
    players: Player[],
    targetScore: number,
    entryScore: number,
    allowNegativeScores: boolean,
  ) => void;
  updateAllowNegativeScores: (value: boolean) => void;
  updateEntryScore: (value: number) => void;
  recordScore: (points: number) => void;
  recordFail: () => void;
  recordPass: () => void;
  undo: () => void;
  updatePlayers: (players: Player[]) => void;
  updateTarget: (target: number) => void;
  discardCurrent: () => void;
  archiveCurrent: () => void;
  clearHistory: () => void;
  deleteFromHistory: (gameId: string) => void;
};

const GameContext = createContext<GameContextValue | null>(null);

function genId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [currentRaw, historyRaw, lastPlayersRaw] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_CURRENT),
          AsyncStorage.getItem(STORAGE_KEY_HISTORY),
          AsyncStorage.getItem(STORAGE_KEY_LAST_PLAYERS),
        ]);
        const current = currentRaw ? (JSON.parse(currentRaw) as Game) : null;
        const history = historyRaw ? (JSON.parse(historyRaw) as Game[]) : [];
        const lastPlayers = lastPlayersRaw
          ? (JSON.parse(lastPlayersRaw) as Player[])
          : current?.players ?? [];
        dispatch({ type: 'hydrate', current, history, lastPlayers });
      } catch {
        dispatch({
          type: 'hydrate',
          current: null,
          history: [],
          lastPlayers: [],
        });
      }
    })();
  }, []);

  const stateRef = useRef(state);
  stateRef.current = state;

  const flush = useCallback(() => {
    const s = stateRef.current;
    if (!s.hydrated) return;
    if (persistTimer.current) {
      clearTimeout(persistTimer.current);
      persistTimer.current = null;
    }
    AsyncStorage.multiSet([
      [STORAGE_KEY_CURRENT, JSON.stringify(s.current)],
      [STORAGE_KEY_HISTORY, JSON.stringify(s.history)],
      [STORAGE_KEY_LAST_PLAYERS, JSON.stringify(s.lastPlayers)],
    ]).catch(() => {});
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      flush();
    }, PERSIST_DEBOUNCE_MS);
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, [state, flush]);

  // Force a save when the app goes to background so we don't lose
  // the last action if the user kills the app within the debounce window.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'inactive') {
        flush();
      }
    });
    return () => sub.remove();
  }, [flush]);

  const createGame = useCallback(
    (
      players: Player[],
      targetScore: number,
      entryScore: number,
      allowNegativeScores: boolean,
    ) => {
      const game = createGameFn({
        id: genId(),
        players,
        targetScore,
        entryScore,
        allowNegativeScores,
      });
      dispatch({ type: 'create', game });
    },
    [],
  );

  const replace = useCallback((game: Game | null) => {
    dispatch({ type: 'replace', game });
  }, []);

  const updateAllowNegativeScores = useCallback(
    (value: boolean) => {
      if (!state.current) return;
      replace({ ...state.current, allowNegativeScores: value });
    },
    [state.current, replace],
  );

  const updateEntryScore = useCallback(
    (value: number) => {
      if (!state.current) return;
      replace({ ...state.current, entryScore: value });
    },
    [state.current, replace],
  );

  const recordScore = useCallback(
    (points: number) => {
      if (!state.current) return;
      const next = recordScoreFn(state.current, points);
      replace(next);
    },
    [state.current, replace],
  );

  const recordFail = useCallback(() => {
    if (!state.current) return;
    replace(recordFailFn(state.current));
  }, [state.current, replace]);

  const recordPass = useCallback(() => {
    if (!state.current) return;
    replace(recordPassFn(state.current));
  }, [state.current, replace]);

  const undo = useCallback(() => {
    if (!state.current) return;
    replace(undoLastFn(state.current));
  }, [state.current, replace]);

  const updatePlayers = useCallback(
    (players: Player[]) => {
      if (!state.current) return;
      const oldPlayers = state.current.players;
      const currentId = oldPlayers[state.current.currentTurnIndex]?.id;
      let nextIndex = players.findIndex((p) => p.id === currentId);
      if (nextIndex === -1) nextIndex = 0;
      replace({ ...state.current, players, currentTurnIndex: nextIndex });
    },
    [state.current, replace],
  );

  const updateTarget = useCallback(
    (target: number) => {
      if (!state.current) return;
      replace({ ...state.current, targetScore: target });
    },
    [state.current, replace],
  );

  const discardCurrent = useCallback(() => dispatch({ type: 'discard' }), []);

  const archiveCurrent = useCallback(() => {
    if (!state.current) return;
    dispatch({ type: 'archive', game: { ...state.current, finishedAt: Date.now() } });
  }, [state.current]);

  const clearHistory = useCallback(() => dispatch({ type: 'clearHistory' }), []);

  const deleteFromHistory = useCallback(
    (gameId: string) => dispatch({ type: 'deleteFromHistory', gameId }),
    [],
  );

  const derived = useMemo(
    () => (state.current ? computeState(state.current) : null),
    [state.current],
  );

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      derived,
      createGame,
      updateAllowNegativeScores,
      updateEntryScore,
      recordScore,
      recordFail,
      recordPass,
      undo,
      updatePlayers,
      updateTarget,
      discardCurrent,
      archiveCurrent,
      clearHistory,
      deleteFromHistory,
    }),
    [
      state,
      derived,
      createGame,
      updateAllowNegativeScores,
      updateEntryScore,
      recordScore,
      recordFail,
      recordPass,
      undo,
      updatePlayers,
      updateTarget,
      discardCurrent,
      archiveCurrent,
      clearHistory,
      deleteFromHistory,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
