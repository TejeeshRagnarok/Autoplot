/**
 * AutoPlot per-floor Undo / Redo
 *
 * Every floor has its own undo and redo stack. Ctrl+Z on the First floor
 * undoes the last change made on the First floor, never something done on the
 * Ground floor, and switching floors is not an undo step.
 *
 * Each step is stored as { before, after } full layouts. Undo does not simply
 * restore `before` (other floors may have been edited since); it MERGES:
 * every part of the building (each floor's geometry, each floor's properties,
 * the plot and site) is put back to `before` only if it is still exactly as
 * that step left it (`after`). Parts changed later elsewhere are kept, so
 * undoing on one floor can never wipe out work on another. Redo is the same
 * merge in the other direction.
 *
 * The public API matches HistoryManager (pushState, beginDrag,
 * updateDuringDrag, endDrag, cancelDrag, undo, redo, canUndo, canRedo,
 * getCurrent, reset), so the canvas, inspector and tool strip use it unchanged.
 * Floor switches and view preferences go through setCurrent().
 */

import { FLOOR_LISTS, getFloorData } from './floors.js';
import { cloneLayout, syncPlotDimensions } from './layoutModel.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isPlotDim = (d) => !!d?.axis || d?.id === 'dim-plot-width' || d?.id === 'dim-plot-length';
// View preferences: never part of an undo step.
const PREF_KEYS = new Set(['showReferenceFloors', 'referenceDetail', 'showStairGuides', 'lastActiveFloorId']);
const SINGLE = '__single';

/** Floor geometry for comparison: plot dimension annotations follow the shared plot, so they are left out. */
const comparable = (data) => ({ ...data, dimensions: (data.dimensions || []).filter((d) => !isPlotDim(d)) });
const metaOf = (f) => {
  if (!f) return null;
  // The saved view (zoom / pan) is not an edit.
  const { data, visible, workspace, ...meta } = f;
  return meta;
};

function split(layout) {
  const { floors, activeFloorId, ...rest } = layout;
  const shared = Object.fromEntries(Object.entries(rest).filter(([k]) => !FLOOR_LISTS.includes(k)));
  const list = floors?.length ? floors : [{ id: SINGLE }];
  return {
    shared,
    order: list.map((f) => f.id),
    floors: new Map(list.map((f) => [f.id, { rec: f, data: f.id === SINGLE ? Object.fromEntries(FLOOR_LISTS.map((k) => [k, layout[k] || []])) : getFloorData(layout, f.id) }])),
  };
}

/**
 * Move `current` from `base` towards `target`, part by part, where `current`
 * still equals `base`. Returns the new layout and how many parts had to be
 * left alone because they were changed later.
 */
export function mergeStep(current, target, base) {
  const C = split(current);
  const T = split(target);
  const B = split(base);
  let conflicts = 0;

  // Site and project settings (plot, setbacks, title, ...)
  const shared = { ...C.shared };
  for (const k of new Set([...Object.keys(C.shared), ...Object.keys(T.shared), ...Object.keys(B.shared)])) {
    if (PREF_KEYS.has(k)) continue;
    if (same(C.shared[k], B.shared[k])) {
      if (T.shared[k] === undefined) delete shared[k];
      else shared[k] = T.shared[k];
    } else if (!same(T.shared[k], B.shared[k])) conflicts += 1;
  }

  // Floors: existence, properties and geometry, each on its own
  const out = new Map();
  for (const id of new Set([...C.order, ...T.order])) {
    const c = C.floors.get(id);
    const t = T.floors.get(id);
    const b = B.floors.get(id);
    if (c && t) {
      let meta = metaOf(c.rec);
      if (same(metaOf(c.rec), metaOf(b?.rec))) meta = metaOf(t.rec);
      else if (!same(metaOf(t.rec), metaOf(b?.rec))) conflicts += 1;
      let data = c.data;
      if (b && same(comparable(c.data), comparable(b.data))) data = t.data;
      else if (!b || !same(comparable(t.data), comparable(b.data))) {
        if (!same(comparable(t.data), comparable(c.data))) conflicts += 1;
      }
      out.set(id, { rec: { ...meta, workspace: c.rec.workspace }, data });
    } else if (c && !t) {
      // Created by this step: removed again only if nobody has touched it since.
      if (b && same(metaOf(c.rec), metaOf(b.rec)) && same(comparable(c.data), comparable(b.data))) continue;
      if (b) conflicts += 1;
      out.set(id, c);
    } else if (!c && t && !b) {
      // Removed by this step: bring it back.
      out.set(id, t);
    }
  }

  const order = [...T.order.filter((id) => out.has(id)), ...C.order.filter((id) => out.has(id) && !T.order.includes(id))];
  const activeId = out.has(current.activeFloorId) ? current.activeFloorId
    : (out.has(target.activeFloorId) ? target.activeFloorId : order[0]);

  const activeData = out.get(activeId)?.data || {};
  const next = { ...shared, ...Object.fromEntries(FLOOR_LISTS.map((k) => [k, activeData[k] || []])) };
  if (order[0] !== SINGLE) {
    next.floors = order.map((id) => {
      const { rec, data } = out.get(id);
      return { ...rec, data: id === activeId ? null : data };
    });
    next.activeFloorId = activeId;
  }
  for (const k of PREF_KEYS) if (current[k] !== undefined) next[k] = current[k];
  return { layout: syncPlotDimensions(next), conflicts };
}

export class FloorHistory {
  constructor(initialLayout, maxHistory = 50) {
    this.maxHistory = maxHistory;
    this.stacks = new Map(); // floorId -> { undo: [], redo: [] }
    this.current = initialLayout;
    this.isDragging = false;
    this.dragBefore = null;
    this.lastConflicts = 0;
  }

  floorKey(layout = this.current) {
    return layout?.activeFloorId || SINGLE;
  }

  stack(id = this.floorKey()) {
    if (!this.stacks.has(id)) this.stacks.set(id, { undo: [], redo: [] });
    return this.stacks.get(id);
  }

  reset(layout) {
    this.stacks.clear();
    this.current = layout;
    this.isDragging = false;
    this.dragBefore = null;
  }

  /** A change that is not an undo step on its own: switching floors, view toggles. */
  setCurrent(layout) {
    this.current = layout;
  }

  record(before, after) {
    if (same(before, after)) return;
    const s = this.stack(this.floorKey(after));
    // Snapshots are copies: a few helpers adjust the layout object they were given.
    s.undo.push({ before: cloneLayout(before), after: cloneLayout(after) });
    if (s.undo.length > this.maxHistory) s.undo.shift();
    s.redo = [];
  }

  beginDrag() {
    if (!this.isDragging) {
      this.isDragging = true;
      this.dragBefore = cloneLayout(this.current);
    }
  }

  updateDuringDrag(newLayout) {
    this.current = newLayout;
  }

  endDrag(finalLayout) {
    if (!this.isDragging) return;
    this.record(this.dragBefore, finalLayout);
    this.current = finalLayout;
    this.isDragging = false;
    this.dragBefore = null;
  }

  cancelDrag() {
    if (this.isDragging && this.dragBefore) this.current = this.dragBefore;
    this.isDragging = false;
    this.dragBefore = null;
    return this.current;
  }

  pushState(newLayout) {
    // An edit committed mid-drag still undoes back to before the drag started.
    const before = this.isDragging && this.dragBefore ? this.dragBefore : this.current;
    this.isDragging = false;
    this.dragBefore = null;
    this.record(before, newLayout);
    this.current = newLayout;
    return this.current;
  }

  canUndo() {
    return this.stack().undo.length > 0;
  }

  canRedo() {
    return this.stack().redo.length > 0;
  }

  undo() {
    if (this.isDragging || !this.canUndo()) return this.current;
    const s = this.stack();
    const step = s.undo.pop();
    const res = mergeStep(this.current, step.before, step.after);
    this.lastConflicts = res.conflicts;
    this.current = res.layout;
    // Undoing "add floor" returns to the floor below; its redo goes with it.
    this.stack().redo.push(step);
    return this.current;
  }

  redo() {
    if (this.isDragging || !this.canRedo()) return this.current;
    const s = this.stack();
    const step = s.redo.pop();
    const res = mergeStep(this.current, step.after, step.before);
    this.lastConflicts = res.conflicts;
    this.current = res.layout;
    this.stack().undo.push(step);
    return this.current;
  }

  getCurrent() {
    return this.current;
  }
}
