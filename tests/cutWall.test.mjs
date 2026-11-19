/**
 * Cut Wall: a wall is split into two independent walls that can each be
 * selected and moved on their own.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultLayout, createWall, createDoor, createWindow } from '../components/editor/layoutModel.js';
import { cutWall, resolveWallCut, moveWallBody, getOpeningHost, MIN_WALL_LENGTH } from '../components/editor/wallOps.js';
import { transformSelection, makeTranslate } from '../components/editor/cadCommands.js';
import { HistoryManager } from '../components/editor/historyManager.js';
import { normalizeLoadedLayout } from '../components/editor/projectStorage.js';
import { buildFixture, byId } from './fixtures.mjs';

const almost = (a, b, tol = 1e-4) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const len = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
const wallsById = (l) => new Map(l.walls.map((w) => [w.id, w]));

function plan(...walls) {
  const l = createDefaultLayout({ siteWidth: 60, siteLength: 60 });
  l.walls = walls;
  l.rooms = [];
  l.doors = [];
  l.windows = [];
  return l;
}
const horizontal = () => createWall({ id: 'h', type: 'exterior', x1: 10, y1: 10, x2: 30, y2: 10, thicknessInches: 9, color: '#123456' });
const vertical = () => createWall({ id: 'v', x1: 40, y1: 5, x2: 40, y2: 25, thicknessInches: 4.5 });

test('cuts a horizontal wall at its midpoint into two walls with new unique ids', () => {
  const l = plan(horizontal());
  const res = cutWall(l, 'h', { x: 20.3, y: 10.2 }, { tolerance: 0.5 });
  assert.equal(res.reason, null);
  assert.equal(res.cut.kind, 'midpoint');
  const [a, b] = res.segments;
  assert.equal(res.layout.walls.length, 2);
  assert.ok(!res.layout.walls.some((w) => w.id === 'h'), 'the original wall is replaced');
  assert.notEqual(a.id, b.id);
  assert.deepEqual([a.x1, a.y1, a.x2, a.y2], [10, 10, 20, 10]);
  assert.deepEqual([b.x1, b.y1, b.x2, b.y2], [20, 10, 30, 10]);
  assert.deepEqual(res.created, [{ type: 'wall', id: a.id }, { type: 'wall', id: b.id }]);
});

test('cuts a vertical wall at a typed distance from the end nearest the pointer', () => {
  const l = plan(vertical());
  // Pointer near the start (y=5): 6 ft from the start
  let res = cutWall(l, 'v', { x: 40, y: 8 }, { distance: 6 });
  assert.equal(res.reason, null);
  assert.equal(res.segments[0].y2, 11);
  // Pointer near the end (y=25): 6 ft from the end
  res = cutWall(l, 'v', { x: 40, y: 22 }, { distance: 6 });
  assert.equal(res.segments[0].y2, 19);
  assert.equal(res.segments[0].x2, 40);
  almost(len(res.segments[1]), 6);
});

test('cuts near an endpoint, but never leaves a piece shorter than the minimum', () => {
  const l = plan(horizontal());
  const ok = cutWall(l, 'h', { x: 10.5, y: 10 });
  assert.equal(ok.reason, null);
  almost(len(ok.segments[0]), 0.5);
  almost(len(ok.segments[1]), 19.5);
  const tooClose = cutWall(l, 'h', { x: 10 + MIN_WALL_LENGTH / 2, y: 10 });
  assert.ok(tooClose.reason);
  assert.equal(tooClose.layout, l, 'nothing changes when the cut is refused');
});

test('snaps to the grid along the wall, and to a wall that meets it', () => {
  const tee = createWall({ id: 't', x1: 17.5, y1: 10, x2: 17.5, y2: 20 });
  const l = plan(horizontal(), tee);
  assert.equal(resolveWallCut(l, 'h', { x: 13.4, y: 10 }, { step: 1 }).s, 3);
  const j = resolveWallCut(l, 'h', { x: 17.8, y: 10 }, { step: 1, tolerance: 0.5 });
  assert.equal(j.kind, 'junction');
  assert.equal(j.point.x, 17.5);
});

test('both pieces keep every property of the original wall and meet exactly', () => {
  const original = { ...horizontal(), isLocked: false, layer: 'A-WALL', hidden: false, style: 'brick', name: 'North' };
  const l = plan(original);
  const [a, b] = cutWall(l, 'h', { x: 14, y: 10 }).segments;
  for (const seg of [a, b]) {
    for (const k of ['type', 'thickness', 'thicknessInches', 'color', 'layer', 'hidden', 'style', 'name']) {
      assert.deepEqual(seg[k], original[k], `${k} preserved`);
    }
  }
  // Same line, no gap and no overlap
  assert.deepEqual({ x: a.x2, y: a.y2 }, { x: b.x1, y: b.y1 });
  almost(len(a) + len(b), len(original));
  assert.equal(a.y1, 10); assert.equal(b.y2, 10);
});

test('the first piece moves on its own; the second does not move', () => {
  const corner = createWall({ id: 'c', x1: 30, y1: 10, x2: 30, y2: 30 });
  const l = plan(horizontal(), corner);
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  const [a, b] = cut.segments;
  const moved = moveWallBody(cut.layout, a.id, 3, 7).layout;
  const m = wallsById(moved);
  assert.deepEqual([m.get(a.id).x1, m.get(a.id).y1, m.get(a.id).x2, m.get(a.id).y2], [13, 17, 23, 17]);
  assert.deepEqual(m.get(b.id), b, 'the other piece is untouched');
  assert.deepEqual(m.get('c'), corner, 'unrelated walls are untouched');
  assert.equal(m.get(a.id).thicknessInches, 9);
});

test('the second piece moves on its own, then both end up in different places', () => {
  const l = plan(horizontal());
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  const [p, q] = cut.segments;
  let next = moveWallBody(cut.layout, q.id, 5, -4).layout;
  assert.deepEqual(wallsById(next).get(p.id), p);
  next = moveWallBody(next, p.id, -2, 8).layout;
  const m = wallsById(next);
  assert.deepEqual([m.get(p.id).x1, m.get(p.id).y1, m.get(p.id).x2, m.get(p.id).y2], [8, 18, 18, 18]);
  assert.deepEqual([m.get(q.id).x1, m.get(q.id).y1, m.get(q.id).x2, m.get(q.id).y2], [25, 6, 35, 6]);
});

test('the Move tool moves one piece only', () => {
  const l = plan(horizontal());
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  const [a, b] = cut.segments;
  const res = transformSelection(cut.layout, [{ type: 'wall', id: b.id }], makeTranslate(0, 12));
  const m = wallsById(res.layout);
  assert.deepEqual(m.get(a.id), a);
  assert.equal(m.get(b.id).y1, 22);
  assert.equal(m.get(b.id).x1, 20);
});

test('a cut room-boundary wall moves without resizing rooms or moving the other piece', () => {
  const l = buildFixture();
  const host = getOpeningHost(byId(l.windows, 'w-master'), l.walls).wall;
  const cut = cutWall(l, host.id, { x: (host.x1 + host.x2) / 2 + 4, y: host.y1 });
  assert.equal(cut.reason, null);
  const [a, b] = cut.segments;
  const moved = moveWallBody(cut.layout, b.id, 0, -1.5).layout;
  assert.deepEqual(moved.rooms, l.rooms, 'rooms keep their size and position');
  const m = wallsById(moved);
  assert.deepEqual(m.get(a.id), a);
  for (const w of l.walls) if (w.id !== host.id) assert.deepEqual(m.get(w.id), w, `${w.id} untouched`);
});

test('doors and windows are re-hosted on their piece, never duplicated, and travel with it', () => {
  const wall = horizontal();
  const l = plan(wall);
  l.doors = [createDoor({ id: 'd1', x: 13, y: 10, width: 3, wallId: 'h' })];
  l.windows = [createWindow({ id: 'w1', x: 26, y: 10, width: 4, wallId: 'h' })];
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  const [a, b] = cut.segments;
  assert.equal(cut.layout.doors.length, 1);
  assert.equal(cut.layout.windows.length, 1);
  assert.equal(cut.layout.doors[0].wallId, a.id);
  assert.equal(cut.layout.windows[0].wallId, b.id);
  assert.deepEqual([cut.layout.doors[0].x, cut.layout.doors[0].y], [13, 10], 'openings do not shift');
  const moved = moveWallBody(cut.layout, b.id, 0, 5).layout;
  assert.deepEqual([moved.windows[0].x, moved.windows[0].y], [26, 15], 'window follows its piece');
  assert.deepEqual([moved.doors[0].x, moved.doors[0].y], [13, 10], 'door stays with the other piece');
});

test('a cut through a door or window is refused', () => {
  const l = plan(horizontal());
  l.doors = [createDoor({ id: 'd1', x: 20, y: 10, width: 3, wallId: 'h' })];
  const res = cutWall(l, 'h', { x: 20.5, y: 10 });
  assert.match(res.reason, /door/);
  assert.equal(res.layout, l);
  // Right beside the door is fine
  assert.equal(cutWall(l, 'h', { x: 21.5, y: 10 }).reason, null);
});

test('a locked wall cannot be cut', () => {
  const l = plan({ ...horizontal(), isLocked: true });
  assert.match(cutWall(l, 'h', { x: 20, y: 10 }).reason, /locked/);
});

test('one cut is one undo step; each move is its own step', () => {
  const l = plan(horizontal());
  const history = new HistoryManager(l);
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  history.pushState(cut.layout);
  const [a, b] = cut.segments;
  const movedA = moveWallBody(cut.layout, a.id, 0, 4).layout;
  history.pushState(movedA);
  const movedB = moveWallBody(movedA, b.id, 0, -4).layout;
  history.pushState(movedB);

  assert.deepEqual(history.undo().walls.map((w) => w.id), [a.id, b.id]);
  assert.equal(wallsById(history.getCurrent()).get(a.id).y1, 14, 'undo of the second move keeps the first');
  assert.equal(wallsById(history.undo()).get(a.id).y1, 10);
  const restored = history.undo();
  assert.deepEqual(restored.walls.map((w) => w.id), ['h'], 'undo restores the single original wall');
  assert.deepEqual(history.redo().walls.map((w) => w.id), [a.id, b.id], 'redo restores both pieces');
});

test('pieces and their positions survive save and reload', () => {
  const l = plan(horizontal());
  const cut = cutWall(l, 'h', { x: 20, y: 10 });
  const [a, b] = cut.segments;
  const moved = moveWallBody(cut.layout, b.id, 4, 6).layout;
  const reopened = normalizeLoadedLayout(JSON.parse(JSON.stringify(moved)));
  const m = wallsById(reopened);
  assert.equal(reopened.walls.length, 2);
  assert.deepEqual(m.get(a.id), wallsById(moved).get(a.id));
  assert.deepEqual(m.get(b.id), wallsById(moved).get(b.id));
  // Still independent after reload
  const again = moveWallBody(reopened, a.id, 1, 0).layout;
  assert.deepEqual(wallsById(again).get(b.id), m.get(b.id));
});

test('ordinary walls keep their existing drag behaviour', () => {
  const corner = createWall({ id: 'c', x1: 30, y1: 10, x2: 30, y2: 30 });
  const l = plan(horizontal(), corner);
  const moved = wallsById(moveWallBody(l, 'h', 0, 3).layout);
  assert.equal(moved.get('c').y1, 13, 'a joined wall still follows an uncut wall');
});
