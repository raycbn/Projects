import { describe, expect, it } from 'vitest'
import {
  createEditHistoryState,
  editHistoryReducer,
  MAX_EDIT_HISTORY,
} from './editHistory'

describe('editHistoryReducer', () => {
  it('supports undo and redo without losing the current snapshot', () => {
    const initial = createEditHistoryState<string>()
    const first = editHistoryReducer(initial, { type: 'replace', value: 'A' })
    const second = editHistoryReducer(first, {
      type: 'update',
      update: () => 'B',
      at: 1,
    })

    const undone = editHistoryReducer(second, { type: 'undo' })
    expect(undone.present).toBe('A')
    expect(undone.future).toEqual(['B'])

    const redone = editHistoryReducer(undone, { type: 'redo' })
    expect(redone.present).toBe('B')
    expect(redone.past).toEqual(['A'])
    expect(redone.future).toEqual([])
  })

  it('clears the redo branch after a new edit', () => {
    const initial = editHistoryReducer(createEditHistoryState<string>(), {
      type: 'replace',
      value: 'A',
    })
    const changed = editHistoryReducer(initial, {
      type: 'update',
      update: () => 'B',
      at: 10,
    })
    const undone = editHistoryReducer(changed, { type: 'undo' })
    const branched = editHistoryReducer(undone, {
      type: 'update',
      update: () => 'C',
      at: 20,
    })

    expect(branched.present).toBe('C')
    expect(branched.future).toEqual([])
    expect(branched.past).toEqual(['A'])
  })

  it('merges consecutive updates from the same dragged waypoint', () => {
    const initial = editHistoryReducer(createEditHistoryState<number>(), {
      type: 'replace',
      value: 0,
    })
    const movedOnce = editHistoryReducer(initial, {
      type: 'update',
      update: () => 1,
      mergeKey: 'waypoint:start',
      at: 100,
    })
    const movedAgain = editHistoryReducer(movedOnce, {
      type: 'update',
      update: () => 2,
      mergeKey: 'waypoint:start',
      at: 900,
    })

    expect(movedAgain.present).toBe(2)
    expect(movedAgain.past).toEqual([0])
    expect(editHistoryReducer(movedAgain, { type: 'undo' }).present).toBe(0)
  })

  it('does not merge updates outside the drag window', () => {
    const initial = editHistoryReducer(createEditHistoryState<number>(), {
      type: 'replace',
      value: 0,
    })
    const movedOnce = editHistoryReducer(initial, {
      type: 'update',
      update: () => 1,
      mergeKey: 'waypoint:start',
      at: 100,
    })
    const movedLater = editHistoryReducer(movedOnce, {
      type: 'update',
      update: () => 2,
      mergeKey: 'waypoint:start',
      at: 2_000,
    })

    expect(movedLater.past).toEqual([0, 1])
  })

  it('caps the undo stack and ignores no-op changes', () => {
    let state = editHistoryReducer(createEditHistoryState<number>(), {
      type: 'replace',
      value: 0,
    })
    for (let value = 1; value <= MAX_EDIT_HISTORY + 10; value += 1) {
      state = editHistoryReducer(state, {
        type: 'update',
        update: () => value,
        at: value * 2_000,
      })
    }

    expect(state.past).toHaveLength(MAX_EDIT_HISTORY)
    expect(
      editHistoryReducer(state, { type: 'update', update: (current) => current }),
    ).toBe(state)
  })

  it('clears history when a different draft replaces the editing session', () => {
    let state = editHistoryReducer(createEditHistoryState<string>(), {
      type: 'replace',
      value: 'first',
    })
    state = editHistoryReducer(state, {
      type: 'update',
      update: () => 'edited',
      at: 1,
    })
    state = editHistoryReducer(state, { type: 'replace', value: 'second' })

    expect(state).toEqual({
      present: 'second',
      past: [],
      future: [],
      lastMerge: null,
    })
  })
})
