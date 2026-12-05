export interface EditHistoryState<T> {
  present: T | null
  past: T[]
  future: T[]
  lastMerge: { key: string; at: number } | null
}

export type EditHistoryAction<T> =
  | { type: 'replace'; value: T | null }
  | {
      type: 'update'
      update: (current: T | null) => T | null
      mergeKey?: string
      at?: number
    }
  | { type: 'undo' }
  | { type: 'redo' }

export const MAX_EDIT_HISTORY = 50
const MERGE_WINDOW_MS = 1_200

export function createEditHistoryState<T>(): EditHistoryState<T> {
  return { present: null, past: [], future: [], lastMerge: null }
}

export function editHistoryReducer<T>(
  state: EditHistoryState<T>,
  action: EditHistoryAction<T>,
): EditHistoryState<T> {
  if (action.type === 'replace') {
    if (state.present === action.value && state.past.length === 0 && state.future.length === 0) {
      return state
    }
    return {
      present: action.value,
      past: [],
      future: [],
      lastMerge: null,
    }
  }

  if (action.type === 'update') {
    if (state.present === null) return state
    const next = action.update(state.present)
    if (next === state.present) return state
    if (next === null) {
      return { present: null, past: [], future: [], lastMerge: null }
    }

    const at = action.at ?? 0
    const mergePrevious =
      action.mergeKey !== undefined &&
      state.lastMerge !== null &&
      state.lastMerge.key === action.mergeKey &&
      at >= state.lastMerge.at &&
      at - state.lastMerge.at <= MERGE_WINDOW_MS
    const past = mergePrevious
      ? state.past
      : [...state.past, state.present].slice(-MAX_EDIT_HISTORY)

    return {
      present: next,
      past,
      future: [],
      lastMerge: action.mergeKey ? { key: action.mergeKey, at } : null,
    }
  }

  if (action.type === 'undo') {
    if (state.past.length === 0 || state.present === null) return state
    const previous = state.past[state.past.length - 1]
    return {
      present: previous,
      past: state.past.slice(0, -1),
      future: [state.present, ...state.future],
      lastMerge: null,
    }
  }

  if (state.future.length === 0 || state.present === null) return state
  const next = state.future[0]
  return {
    present: next,
    past: [...state.past, state.present].slice(-MAX_EDIT_HISTORY),
    future: state.future.slice(1),
    lastMerge: null,
  }
}
