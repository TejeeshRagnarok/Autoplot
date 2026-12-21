/**
 * Floors: one building, several independently edited floors that share the
 * plot and the world coordinate system.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createRoom, createWall, createDoor, applySiteChange } from '../components/editor/layoutModel.js';
import {
  addFloor, carryUpperFloors, chainElevations, ensureFloors, findConnectedStair, getActiveFloor, getFloorData,
  getFloorLayout, getFloors, listStairConnections, mapOtherFloors, matchConnectedStair, moveFloor,
  removeFloor, renameFloor, setStairDestination, stairAlignment, switchFloor, syncConnectedStair,
  toGroundActive, updateFloorProps, GROUND_FLOOR_ID,
} from '../components/editor/floors.js';
import { cutWall, moveWallBody, setWallThickness } from '../components/editor/wallOps.js';
import { normalizeLoadedLayout } from '../components/editor/projectStorage.js';
import { generateLayoutSVG, generateFloorScheduleSVG } from '../components/editor/exportUtils.js';
import { buildMultiPageJpegPdf } from '../components/editor/pdfWriter.js';
import { buildFixture } from './fixtures.mjs';

const json = (v) => JSON.parse(JSON.stringify(v));
const byId = (list, id) => list.find((e) => e.id === id);

/** Ground floor = the 9-room fixture; First and Second floors added on top. */
function building() {
  let l = ensureFloors(buildFixture());
  const first = addFloor(l, { mode: 'structure' });
  l = first.layout;
  const second = addFloor(l, { mode: 'blank' });
  l = second.layout;
  return { l, ground: GROUND_FLOOR_ID, first: first.floor.id, second: second.floor.id };
}

test('a project starts with a Ground floor holding the existing plan', () => {
  const base = buildFixture();
  const l = ensureFloors(base);
  assert.equal(getFloors(l).length, 1);
  assert.equal(getActiveFloor(l).name, 'Ground Floor');
  assert.equal(getActiveFloor(l).shortName, 'G');
  assert.deepEqual(l.walls, base.walls, 'the plan is untouched');
  assert.deepEqual(ensureFloors(l).floors, l.floors, 'running it again changes nothing');
});

test('First and Second floors are added on top with names, levels and the chosen content', () => {
  const { l, first, second } = building();
  const floors = getFloors(l);
  assert.deepEqual(floors.map((f) => f.name), ['Ground Floor', 'First Floor', 'Second Floor']);
  assert.deepEqual(floors.map((f) => f.shortName), ['G', '1F', '2F']);
  assert.deepEqual(floors.map((f) => f.elevation), [0, 10, 20]);
  const ground = getFloorData(l, GROUND_FLOOR_ID);
  const one = getFloorData(l, first);
  // Same footprint: the exterior walls at the same coordinates, as new objects
  const ext = ground.walls.filter((w) => w.type === 'exterior');
  assert.equal(one.walls.length, ext.length);
  assert.deepEqual(one.walls.map(({ id, ...w }) => w), ext.map(({ id, ...w }) => w));
  assert.ok(one.walls.every((w) => !ground.walls.some((g) => g.id === w.id)), 'new ids');
  assert.equal(one.rooms.length, 0);
  const two = getFloorData(l, second);
  assert.equal(two.walls.length, 0);
  assert.ok(two.dimensions.some((d) => d.id === 'dim-plot-width'), 'blank floor still shows the plot dimensions');
});

test('each floor keeps its own room layout across switches', () => {
  let { l, first, second } = building();
  l = switchFloor(l, first);
  l = { ...l, rooms: [createRoom({ id: 'bed-1f', name: 'Bedroom 1F', x: 2, y: 4, width: 12, length: 12 })] };
  l = switchFloor(l, second);
  l = { ...l, rooms: [createRoom({ id: 'terrace', name: 'Terrace', x: 2, y: 4, width: 26, length: 32 })] };
  l = switchFloor(l, GROUND_FLOOR_ID);
  assert.equal(l.rooms.length, 9, 'ground floor rooms are back at the top level');
  assert.deepEqual(getFloorData(l, first).rooms.map((r) => r.id), ['bed-1f']);
  assert.deepEqual(getFloorData(l, second).rooms.map((r) => r.id), ['terrace']);
  // A full round trip changes nothing
  const before = json(l);
  const back = switchFloor(switchFloor(switchFloor(l, second), first), GROUND_FLOOR_ID);
  assert.deepEqual(json(back.walls), before.walls);
  assert.deepEqual(json(getFloorData(back, first)), json(getFloorData(before, first)));
});

test('editing walls on the Ground floor leaves the other floors unchanged', () => {
  const { l, first, second } = building();
  const before = json(l.floors);
  // Cut a wall and drag one piece: a real edit that is never clamped by rooms
  const mid = (w) => ({ x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 });
  const wall = l.walls.find((w) => w.type !== 'exterior' && !cutWall(l, w.id, mid(w)).reason);
  const cut = cutWall(l, wall.id, mid(wall));
  const moved = moveWallBody(cut.layout, cut.segments[0].id, 1, 1).layout;
  assert.notDeepEqual(json(moved.walls), json(l.walls));
  assert.deepEqual(json(moved.floors), before);
  assert.deepEqual(json(getFloorData(moved, first)), json(getFloorData(l, first)));
  assert.deepEqual(json(getFloorData(moved, second)), json(getFloorData(l, second)));
});

test('wall thickness is changed independently on each floor', () => {
  let { l, first } = building();
  l = switchFloor(l, first);
  const w = l.walls[0];
  const res = setWallThickness(l, w.id, 6);
  assert.equal(res.reason, null);
  l = switchFloor(res.layout, GROUND_FLOOR_ID);
  assert.equal(byId(getFloorData(l, first).walls, w.id).thicknessInches, 6);
  const groundTwin = l.walls.find((g) => g.x1 === w.x1 && g.y1 === w.y1 && g.x2 === w.x2 && g.y2 === w.y2);
  assert.equal(groundTwin.thicknessInches, 9, 'the Ground floor wall at the same place keeps its thickness');
});

test('cutting a wall on one floor leaves the other floors unchanged', () => {
  let { l, first } = building();
  l = switchFloor(l, first);
  const groundBefore = json(getFloorData(l, GROUND_FLOOR_ID));
  const w = l.walls[0];
  const res = cutWall(l, w.id, { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 });
  assert.equal(res.reason, null);
  assert.equal(res.layout.walls.length, l.walls.length + 1);
  assert.deepEqual(json(getFloorData(res.layout, GROUND_FLOOR_ID)), groundBefore);
});

test('staircases connect floors; editing one end never moves the other until asked', () => {
  let { l, first } = building();
  const stair = l.staircases[0];
  let res = setStairDestination(l, stair.id, first);
  l = res.layout;
  const src = byId(l.staircases, stair.id);
  assert.equal(src.connectsToFloorId, first);
  assert.ok(src.linkId);
  assert.equal(findConnectedStair(l, src), null, 'nothing placed on the First floor yet');
  assert.equal(listStairConnections(l)[0].alignment.aligned, false);

  // Explicitly place it on the First floor
  res = syncConnectedStair(l, stair.id);
  assert.equal(res.created, true);
  l = res.layout;
  const partner = findConnectedStair(l, byId(l.staircases, stair.id));
  assert.equal(partner.floorId, first);
  assert.equal(partner.stair.connectsFromFloorId, GROUND_FLOOR_ID);
  assert.ok(stairAlignment(byId(l.staircases, stair.id), partner.stair).aligned);

  // Moving the Ground floor staircase does not move the First floor one
  l = { ...l, staircases: l.staircases.map((s) => (s.id === stair.id ? { ...s, x: s.x + 1.5 } : s)) };
  const after = findConnectedStair(l, byId(l.staircases, stair.id));
  assert.equal(after.stair.x, partner.stair.x);
  const al = stairAlignment(byId(l.staircases, stair.id), after.stair);
  assert.deepEqual(al.differences, ['position']);
  assert.equal(al.dx, -1.5);

  // ...until the user updates the connected staircase
  l = syncConnectedStair(l, stair.id).layout;
  assert.ok(stairAlignment(byId(l.staircases, stair.id), findConnectedStair(l, byId(l.staircases, stair.id)).stair).aligned);
  assert.equal(getFloorData(l, first).staircases.length, 1, 'updated in place, not duplicated');

  // From the First floor the arrival staircase can be matched back
  l = switchFloor(l, first);
  const arrival = l.staircases[0];
  l = { ...l, staircases: [{ ...arrival, width: arrival.width + 1 }] };
  assert.equal(stairAlignment(l.staircases[0], findConnectedStair(l, l.staircases[0]).stair).aligned, false);
  l = matchConnectedStair(l, arrival.id).layout;
  assert.ok(stairAlignment(l.staircases[0], findConnectedStair(l, l.staircases[0]).stair).aligned);
});

test('floor properties, rename, visibility and reorder', () => {
  let { l, first, second } = building();
  l = renameFloor(l, first, '  Family Level ');
  assert.equal(getFloors(l)[1].name, 'Family Level');
  l = updateFloorProps(l, first, { floorHeight: 11, ceilingHeight: 9.5, slabThickness: 0.5, notes: 'Balcony on east', bogus: 1 });
  const f1 = getFloors(l)[1];
  assert.deepEqual([f1.floorHeight, f1.ceilingHeight, f1.slabThickness, f1.notes, f1.bogus], [11, 9.5, 0.5, 'Balcony on east', undefined]);
  assert.equal(chainElevations(getFloors(l))[2].elevation, 21);

  // Each floor is its own drawing: the one being edited exposes only its own objects
  const onFirst = switchFloor(l, first);
  const firstIds = new Set(onFirst.walls.map((w) => w.id));
  assert.ok(getFloorData(onFirst, GROUND_FLOOR_ID).walls.every((w) => !firstIds.has(w.id)));
  assert.equal(getFloorData(onFirst, second).walls.length, 0);

  assert.ok(moveFloor(l, GROUND_FLOOR_ID, 1).reason, 'the Ground floor stays at the bottom');
  const moved = moveFloor(l, second, -1);
  assert.equal(moved.reason, null);
  assert.deepEqual(getFloors(moved.layout).map((f) => f.id), [GROUND_FLOOR_ID, second, first]);
  assert.deepEqual(getFloors(moved.layout).map((f) => f.elevation), [0, 10, 20]);
});

test('deleting a floor removes only that floor and clears links to it', () => {
  let { l, first, second } = building();
  l = setStairDestination(l, l.staircases[0].id, first).layout;
  l = syncConnectedStair(l, l.staircases[0].id).layout;
  assert.ok(removeFloor(l, GROUND_FLOOR_ID).reason);
  // Deleting the floor being edited moves to the one below
  const onFirst = switchFloor(l, first);
  const res = removeFloor(onFirst, first);
  assert.equal(res.reason, null);
  assert.deepEqual(getFloors(res.layout).map((f) => f.id), [GROUND_FLOOR_ID, second]);
  assert.equal(res.layout.activeFloorId, GROUND_FLOOR_ID);
  assert.equal(res.layout.staircases[0].connectsToFloorId, undefined, 'link to the deleted floor is cleared');
  assert.equal(res.layout.rooms.length, 9);
  assert.equal(getFloors(res.layout)[1].elevation, 10, 'levels close up');
});

test('a full copy of a floor gets new ids and keeps doors on their copied walls', () => {
  let l = ensureFloors(buildFixture());
  l = { ...l, walls: [createWall({ id: 'w1', x1: 2, y1: 4, x2: 28, y2: 4 })], doors: [createDoor({ id: 'd1', x: 10, y: 4, width: 3, wallId: 'w1' })] };
  const res = addFloor(l, { mode: 'copy' });
  const data = getFloorData(res.layout, res.floor.id);
  assert.notEqual(data.walls[0].id, 'w1');
  assert.equal(data.doors.length, 1);
  assert.equal(data.doors[0].wallId, data.walls[0].id);
  assert.equal(data.rooms.length, 9);
});

test('every floor survives save, reload and reopen on the floor last edited', () => {
  let { l, first } = building();
  const groundWalls = json(l.walls);
  l = switchFloor(l, first);
  l = { ...l, rooms: [createRoom({ id: 'bed-1f', name: 'Bedroom', x: 2, y: 4, width: 12, length: 12 })] };
  const saved = toGroundActive(l);
  assert.equal(saved.activeFloorId, GROUND_FLOOR_ID, 'the rest of the app always reads the Ground floor');
  assert.equal(saved.lastActiveFloorId, first);
  assert.equal(saved.rooms.length, 9);

  const reloaded = ensureFloors(normalizeLoadedLayout(json(saved)));
  const reopened = switchFloor(reloaded, reloaded.lastActiveFloorId);
  assert.deepEqual(reopened.rooms.map((r) => r.id), ['bed-1f']);
  assert.equal(getFloors(reopened).length, 3);
  assert.deepEqual(json(getFloorData(reopened, GROUND_FLOOR_ID).walls), groundWalls);
});

test('regenerating the Ground floor keeps the upper floors', () => {
  const { l, first } = building();
  const regenerated = carryUpperFloors(buildFixture(), toGroundActive(l));
  assert.equal(getFloors(regenerated).length, 3);
  assert.equal(regenerated.activeFloorId, GROUND_FLOOR_ID);
  assert.deepEqual(json(getFloorData(regenerated, first)), json(getFloorData(l, first)));
});

test('a setback change applied to every floor keeps the floors aligned', () => {
  const { l, first } = building();
  const change = { setbacks: { ...l.plot.setbacks, west: l.plot.setbacks.west + 1 } };
  const res = applySiteChange(l, change);
  const all = mapOtherFloors(res.nextLayout, (fl) => applySiteChange(fl, change));
  const groundExt = all.layout.walls.filter((w) => w.type === 'exterior').map(({ id, ...w }) => w);
  const firstExt = getFloorData(all.layout, first).walls.map(({ id, ...w }) => w);
  assert.deepEqual(json(firstExt.sort((a, b) => a.x1 - b.x1 || a.y1 - b.y1)), json(groundExt.sort((a, b) => a.x1 - b.x1 || a.y1 - b.y1)));
});

test('exports name the floor; the drawing package lists every floor', () => {
  let { l, first } = building();
  l = renameFloor(l, first, 'First Floor');
  const sheet = generateLayoutSVG(getFloorLayout(l, first), 'ft-in', {});
  assert.match(sheet, /FIRST FLOOR/);
  assert.match(sheet, /FIRST FLOOR · Level \+10/);
  const ground = generateLayoutSVG(getFloorLayout(l, GROUND_FLOOR_ID), 'ft-in', {});
  assert.match(ground, /GROUND FLOOR/);
  const cover = generateFloorScheduleSVG(l, 'ft-in');
  for (const name of ['Ground Floor', 'First Floor', 'Second Floor']) assert.ok(cover.includes(name), name);
  assert.match(cover, /SHEET INDEX/);
  // Plot dims always follow the shared plot on every floor's sheet
  assert.ok(getFloorLayout(l, first).dimensions.some((d) => d.id === 'dim-plot-length'));
});

test('a multi-page PDF has one page per sheet', () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
  const page = { jpeg, pixelWidth: 10, pixelHeight: 5, pageWidthPt: 100, pageHeightPt: 50 };
  const pdf = new TextDecoder('latin1').decode(buildMultiPageJpegPdf({ pages: [page, page, { ...page, pageWidthPt: 200 }], title: 'x' }));
  assert.match(pdf, /\/Type \/Pages \/Kids \[3 0 R 6 0 R 9 0 R\] \/Count 3/);
  assert.equal((pdf.match(/\/Type \/Page /g) || []).length, 3);
  assert.match(pdf, /MediaBox \[0 0 200\.00 50\.00\]/);
  assert.match(pdf, /\/Info 12 0 R/);
  assert.match(pdf, /%%EOF\n$/);
});

test('staircases created later are unlinked copies, not hidden links', () => {
  let { l } = building();
  l = setStairDestination(l, l.staircases[0].id, getFloors(l)[1].id).layout;
  const copy = addFloor(l, { mode: 'copy', baseFloorId: GROUND_FLOOR_ID });
  const data = getFloorData(copy.layout, copy.floor.id);
  assert.equal(data.staircases.length, 1);
  assert.equal(data.staircases[0].linkId, undefined);
  assert.equal(data.staircases[0].connectsToFloorId, undefined);
});
