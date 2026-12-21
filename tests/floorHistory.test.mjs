/**
 * Independent floors: blank / copied new floors, and undo / redo kept
 * separately for every floor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createRoom, createDoor, createWindow, applySiteChange, createStaircase } from '../components/editor/layoutModel.js';
import {
  addFloor, ensureFloors, getFloorData, getFloors, mapOtherFloors, removeFloor, switchFloor, toGroundActive, GROUND_FLOOR_ID,
} from '../components/editor/floors.js';
import { FloorHistory, mergeStep } from '../components/editor/floorHistory.js';
import { buildWall, setWallThickness, cutWall } from '../components/editor/wallOps.js';
import { normalizeLoadedLayout } from '../components/editor/projectStorage.js';
import { buildFixture } from './fixtures.mjs';

const json = (v) => JSON.parse(JSON.stringify(v));
const byId = (list, id) => list.find((e) => e.id === id);

/** Mimics the editor: every edit is pushed, every floor switch is setCurrent. */
function session() {
  const start = ensureFloors(buildFixture());
  const h = new FloorHistory(start);
  let l = start;
  const api = {
    get layout() { return l; },
    h,
    edit(fn) { l = fn(l); h.pushState(l); return l; },
    go(id) { l = switchFloor(l, id); h.setCurrent(l); return l; },
    undo() { l = h.undo(); return l; },
    redo() { l = h.redo(); return l; },
    addFloor(opts) {
      const res = addFloor(l, opts);
      l = switchFloor(res.layout, res.floor.id);
      h.pushState(l);
      return res.floor.id;
    },
  };
  return api;
}

const room = (id, name, x, y, w, len) => createRoom({ id, name, x, y, width: w, length: len });

test('a new floor can start completely blank - nothing is copied from the Ground floor', () => {
  const s = session();
  const groundBefore = json(getFloorData(s.layout, GROUND_FLOOR_ID));
  const second = s.addFloor({ mode: 'blank' });
  const d = getFloorData(s.layout, second);
  for (const k of ['walls', 'rooms', 'doors', 'windows', 'staircases', 'columns', 'parking', 'utilities', 'annotations', 'cadEntities']) {
    assert.equal(d[k].length, 0, `${k} is empty`);
  }
  assert.ok(d.dimensions.every((x) => x.axis), 'only the plot dimensions');
  assert.deepEqual(json(getFloorData(s.layout, GROUND_FLOOR_ID)), groundBefore, 'the Ground floor is unchanged');
});

test('a new floor can copy any existing floor, not just the one being edited', () => {
  const s = session();
  const first = s.addFloor({ mode: 'blank' });
  s.edit((l) => ({ ...l, rooms: [room('fam', 'Family Living', 2, 4, 14, 12)] }));
  // While on the First floor, copy the Ground floor for the Second floor
  const second = s.addFloor({ mode: 'copy', baseFloorId: GROUND_FLOOR_ID });
  const d = getFloorData(s.layout, second);
  assert.equal(d.rooms.length, 9);
  assert.ok(d.rooms.every((r) => !getFloorData(s.layout, GROUND_FLOOR_ID).rooms.some((g) => g.id === r.id)), 'independent objects');
  assert.deepEqual(getFloorData(s.layout, first).rooms.map((r) => r.id), ['fam']);
});

test('a completely different Second floor: walls, door, window, staircase - Ground floor untouched', () => {
  const s = session();
  const groundBefore = json(getFloorData(s.layout, GROUND_FLOOR_ID));
  const second = s.addFloor({ mode: 'blank' });
  const w1 = buildWall({ x: 2, y: 4 }, { x: 28, y: 4 }, { id: 'sf-n', type: 'exterior', thicknessInches: 9 });
  const w2 = buildWall({ x: 15, y: 4 }, { x: 15, y: 20 }, { id: 'sf-mid', thicknessInches: 4.5 });
  s.edit((l) => ({ ...l, walls: [w1, w2] }));
  s.edit((l) => ({ ...l, rooms: [room('office', 'Home Office', 2, 4, 13, 12), room('gym', 'Gym', 15, 4, 13, 12), room('terrace', 'Open Terrace', 2, 20, 26, 16)] }));
  s.edit((l) => ({ ...l, doors: [createDoor({ id: 'sf-d', x: 15, y: 10, width: 3, wallId: 'sf-mid' })], windows: [createWindow({ id: 'sf-w', x: 8, y: 4, width: 4, wallId: 'sf-n' })] }));
  s.edit((l) => ({ ...l, staircases: [createStaircase({ id: 'sf-st', x: 20, y: 24, width: 3.5, stairType: 'straight' })] }));
  s.go(GROUND_FLOOR_ID);
  assert.deepEqual(json(getFloorData(s.layout, GROUND_FLOOR_ID)), groundBefore);
  s.go(second);
  assert.deepEqual(s.layout.rooms.map((r) => r.name), ['Home Office', 'Gym', 'Open Terrace']);
  assert.equal(s.layout.walls.length, 2);
  assert.equal(s.layout.doors[0].wallId, 'sf-mid');
  // Editing the Second floor leaves the Ground floor alone
  s.edit((l) => setWallThickness(l, 'sf-mid', 6).layout);
  s.edit((l) => cutWall(l, 'sf-n', { x: 20, y: 4 }).layout);
  assert.deepEqual(json(getFloorData(s.layout, GROUND_FLOOR_ID)), groundBefore);
  // ... and the layouts survive save and reopen
  const reopened = ensureFloors(normalizeLoadedLayout(json(toGroundActive(s.layout))));
  assert.deepEqual(getFloorData(reopened, second).rooms.map((r) => r.name), ['Home Office', 'Gym', 'Open Terrace']);
  assert.equal(getFloorData(reopened, second).walls.length, 3);
  assert.deepEqual(json(getFloorData(reopened, GROUND_FLOOR_ID)), groundBefore);
});

test('undo and redo are separate for each floor', () => {
  const s = session();
  const wallId = s.layout.walls[0].id;
  s.edit((l) => setWallThickness(l, wallId, 5).layout); // Ground floor step
  const first = s.addFloor({ mode: 'blank' });
  s.edit((l) => ({ ...l, rooms: [room('b1', 'Bedroom 1', 2, 4, 12, 12)] })); // First floor step
  s.edit((l) => ({ ...l, rooms: [...l.rooms, room('b2', 'Bedroom 2', 14, 4, 12, 12)] }));

  // On the First floor, undo only touches the First floor
  s.undo();
  assert.deepEqual(s.layout.rooms.map((r) => r.id), ['b1']);
  assert.equal(byId(getFloorData(s.layout, GROUND_FLOOR_ID).walls, wallId).thicknessInches, 5, 'Ground floor edit is not undone');

  // Switching floors is not a step; the Ground floor has its own history
  s.go(GROUND_FLOOR_ID);
  assert.ok(s.h.canUndo());
  s.undo();
  assert.equal(byId(s.layout.walls, wallId).thicknessInches, 9, 'Ground floor edit undone on the Ground floor');
  assert.deepEqual(getFloorData(s.layout, first).rooms.map((r) => r.id), ['b1'], 'First floor untouched by Ground floor undo');
  assert.equal(s.h.canUndo(), false);
  s.redo();
  assert.equal(byId(s.layout.walls, wallId).thicknessInches, 5);

  // Back on the First floor its redo is still waiting
  s.go(first);
  assert.ok(s.h.canRedo());
  s.redo();
  assert.deepEqual(s.layout.rooms.map((r) => r.id), ['b1', 'b2']);
});

test('undoing an old Ground floor edit never wipes later work on another floor', () => {
  const s = session();
  const first = s.addFloor({ mode: 'blank' });
  s.go(GROUND_FLOOR_ID);
  s.edit((l) => ({ ...l, rooms: l.rooms.map((r, i) => (i === 0 ? { ...r, name: 'Renamed' } : r)) }));
  s.go(first);
  s.edit((l) => ({ ...l, rooms: [room('late', 'Later room', 2, 4, 10, 10)] }));
  s.go(GROUND_FLOOR_ID);
  s.undo();
  assert.notEqual(s.layout.rooms[0].name, 'Renamed');
  assert.deepEqual(getFloorData(s.layout, first).rooms.map((r) => r.id), ['late']);
  assert.equal(s.h.lastConflicts, 0);
});

test('adding a floor is undone on that floor (only while it is untouched), and redone below', () => {
  const s = session();
  const added = s.addFloor({ mode: 'blank' });
  s.edit((l) => ({ ...l, rooms: [room('r', 'R', 2, 4, 10, 10)] }));
  s.undo(); // the room
  assert.equal(s.layout.activeFloorId, added);
  s.undo(); // the floor itself
  assert.deepEqual(getFloors(s.layout).map((f) => f.id), [GROUND_FLOOR_ID]);
  assert.equal(s.layout.activeFloorId, GROUND_FLOOR_ID);
  assert.ok(s.h.canRedo(), 'redo travels with you to the floor below');
  s.redo();
  assert.deepEqual(getFloors(s.layout).map((f) => f.id), [GROUND_FLOOR_ID, added]);
});

test('deleting a floor can be undone with its layout intact', () => {
  const s = session();
  const first = s.addFloor({ mode: 'blank' });
  s.edit((l) => ({ ...l, rooms: [room('keep', 'Keep me', 2, 4, 10, 10)] }));
  s.edit((l) => removeFloor(l, first).layout);
  assert.equal(s.layout.activeFloorId, GROUND_FLOOR_ID);
  assert.equal(getFloors(s.layout).length, 1);
  s.undo();
  assert.equal(getFloors(s.layout).length, 2);
  assert.deepEqual(getFloorData(s.layout, first).rooms.map((r) => r.id), ['keep']);
});

test('a site change undone later keeps floors that were edited since, and says so', () => {
  const s = session();
  const first = s.addFloor({ mode: 'structure', baseFloorId: GROUND_FLOOR_ID });
  s.go(GROUND_FLOOR_ID);
  const change = { setbacks: { ...s.layout.plot.setbacks, west: s.layout.plot.setbacks.west + 1 } };
  s.edit((l) => mapOtherFloors(applySiteChange(l, change).nextLayout, (fl) => applySiteChange(fl, change)).layout);
  s.go(first);
  s.edit((l) => ({ ...l, rooms: [room('after', 'After', 4, 6, 8, 8)] }));
  s.go(GROUND_FLOOR_ID);
  const before = s.layout.plot.setbacks.west;
  s.undo();
  assert.equal(s.layout.plot.setbacks.west, before - 1, 'the site change is undone');
  assert.deepEqual(getFloorData(s.layout, first).rooms.map((r) => r.id), ['after'], 'later First floor work is kept');
  assert.ok(s.h.lastConflicts > 0);
});

test('drags are one step on the floor they happen on', () => {
  const s = session();
  const first = s.addFloor({ mode: 'blank' });
  s.edit((l) => ({ ...l, rooms: [room('d', 'Drag me', 2, 4, 10, 10)] }));
  s.h.beginDrag();
  let l = s.layout;
  for (let i = 1; i <= 5; i++) { l = { ...l, rooms: [{ ...l.rooms[0], x: 2 + i }] }; s.h.updateDuringDrag(l); }
  s.h.endDrag(l);
  s.undo();
  assert.equal(s.layout.rooms[0].x, 2);
  assert.equal(s.layout.activeFloorId, first);
});

test('mergeStep restores a removed floor and leaves view settings alone', () => {
  const base = ensureFloors(buildFixture());
  const withFloor = addFloor(base, { mode: 'blank' }).layout;
  const removed = removeFloor(withFloor, getFloors(withFloor)[1].id).layout;
  const current = { ...removed, showReferenceFloors: false, referenceDetail: 'walls' };
  const res = mergeStep(current, withFloor, removed);
  assert.equal(getFloors(res.layout).length, 2);
  assert.equal(res.layout.showReferenceFloors, false);
  assert.equal(res.layout.referenceDetail, 'walls');
});

test('a floor workspace (saved zoom / pan) is not copied and is never an undo step', () => {
  const s = session();
  const ground = { ...s.layout, floors: s.layout.floors.map((f) => ({ ...f, workspace: { viewport: { scale: 30, panX: 5, panY: 6 } } })) };
  s.h.setCurrent(ground);
  const copy = addFloor(ground, { mode: 'copy', baseFloorId: GROUND_FLOOR_ID });
  assert.equal(copy.floor.workspace, null, 'a new floor opens fitted to the plot');
  const moved = { ...ground, floors: ground.floors.map((f) => ({ ...f, workspace: { viewport: { scale: 12, panX: 0, panY: 0 } } })) };
  const res = mergeStep(moved, ground, ground);
  assert.equal(res.conflicts, 0);
  assert.equal(res.layout.floors[0].workspace.viewport.scale, 12, 'the current view is kept by undo');
});
