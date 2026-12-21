/**
 * AutoPlot Floors
 *
 * One building project holds several floors. Every floor has its own walls,
 * rooms, doors, windows, staircases, columns, dimensions, annotations and CAD
 * entities; the plot, setbacks and plot walls belong to the site and are shared.
 * All floors use the same world coordinates (feet from the plot origin), so a
 * point means the same place on every floor.
 *
 * STORAGE
 * -------
 *   layout.floors        [{ id, name, shortName, elevation, floorHeight,
 *                           ceilingHeight, slabThickness, notes, data, workspace }]
 *                         ordered bottom to top; floors[0] is the Ground floor.
 *   layout.activeFloorId the floor being edited.
 *
 * The ACTIVE floor's geometry lives in the layout's usual top-level lists
 * (layout.walls, layout.rooms, ...) and its `data` is null. That is what lets
 * every existing tool, the inspector, validation and undo work unchanged: they
 * only ever see one floor. Every other floor keeps its geometry in `data`.
 * Switching floors moves the lists across; nothing is merged or recomputed, so
 * a floor that is not being edited cannot change.
 *
 * The editor shows exactly one floor at a time: each floor is its own
 * workspace (canvas, zoom / pan, tool, selection, undo history), and nothing
 * from another floor is ever drawn on it. `workspace` holds the floor's saved
 * view ({ viewport }).
 *
 * Everything here is pure: layout in, new layout out.
 */

import { generateUniqueId, syncPlotDimensions } from './layoutModel.js';
import { normalizeStaircase } from './staircaseGeometry.js';

/** The per-floor geometry lists. */
export const FLOOR_LISTS = ['walls', 'rooms', 'doors', 'windows', 'staircases', 'columns', 'parking', 'utilities', 'dimensions', 'annotations', 'cadEntities'];

const ID_PREFIX = {
  walls: 'wall', rooms: 'room', doors: 'door', windows: 'win', staircases: 'stair', columns: 'col',
  parking: 'parking', utilities: 'util', dimensions: 'dim', annotations: 'anno', cadEntities: 'ent',
};

export const GROUND_FLOOR_ID = 'floor-ground';
const ORDINALS = ['Ground', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

/** Default name and short label for the floor at `level` (0 = ground). */
export function defaultFloorName(level) {
  const word = ORDINALS[level] || `Level ${level}`;
  return { name: `${word} Floor`, shortName: level === 0 ? 'G' : `${level}F` };
}

// Defaults in feet: 10' floor to floor, 9' clear ceiling, 5" slab.
export const FLOOR_DEFAULTS = { floorHeight: 10, ceilingHeight: 9, slabThickness: 5 / 12 };

const clone = (o) => JSON.parse(JSON.stringify(o));
const round4 = (v) => Math.round(v * 10000) / 10000;
const isPlotDim = (d) => !!d?.axis || d?.id === 'dim-plot-width' || d?.id === 'dim-plot-length';

function createFloor(level, fields = {}) {
  return {
    id: fields.id || generateUniqueId('floor'),
    ...defaultFloorName(level),
    elevation: 0,
    ...FLOOR_DEFAULTS,
    notes: '',
    data: null,
    ...fields,
  };
}

const pickLists = (src) => Object.fromEntries(FLOOR_LISTS.map((k) => [k, Array.isArray(src?.[k]) ? src[k] : []]));

/** Give an older single-floor layout its Ground floor. Already-floored layouts pass through. */
export function ensureFloors(layout) {
  if (!layout) return layout;
  if (Array.isArray(layout.floors) && layout.floors.length) {
    const active = layout.floors.some((f) => f.id === layout.activeFloorId) ? layout.activeFloorId : layout.floors[0].id;
    // The active floor's geometry is top-level; a stray copy in `data` would go stale.
    const floors = layout.floors.map((f) => (f.id === active ? { ...f, data: null } : { ...f, data: f.data ? pickLists(f.data) : pickLists({}) }));
    return { ...layout, floors, activeFloorId: active };
  }
  return {
    ...layout,
    floors: [createFloor(0, { id: GROUND_FLOOR_ID })],
    activeFloorId: GROUND_FLOOR_ID,
  };
}

export const getFloors = (layout) => layout?.floors || [];
export const getFloor = (layout, id) => getFloors(layout).find((f) => f.id === id) || null;
export const getActiveFloor = (layout) => getFloor(layout, layout?.activeFloorId) || getFloors(layout)[0] || null;
export const getFloorIndex = (layout, id) => getFloors(layout).findIndex((f) => f.id === id);
export const isGroundFloor = (layout, id) => getFloorIndex(layout, id) === 0;

/** A floor's geometry lists, wherever they are stored. */
export function getFloorData(layout, floorId) {
  if (!layout) return pickLists({});
  if (floorId === layout.activeFloorId || !getFloors(layout).length) return pickLists(layout);
  const f = getFloor(layout, floorId);
  return pickLists(f?.data);
}

/**
 * A complete single-floor layout for one floor: the site plus that floor's
 * geometry. Used for rendering reference floors and for export; it carries
 * `floorName` / `floorInfo` for title blocks.
 */
export function getFloorLayout(layout, floorId) {
  const floor = getFloor(layout, floorId);
  const { floors, activeFloorId, showReferenceFloors, referenceDetail, showStairGuides, lastActiveFloorId, ...site } = layout;
  const view = { ...site, ...clone(getFloorData(layout, floorId)) };
  if (floor) {
    view.floorName = floor.name;
    view.floorInfo = {
      id: floor.id, name: floor.name, shortName: floor.shortName, elevation: floor.elevation,
      floorHeight: floor.floorHeight, ceilingHeight: floor.ceilingHeight, slabThickness: floor.slabThickness, notes: floor.notes,
    };
  }
  return syncPlotDimensions(view);
}

/**
 * Edit another floor's geometry directly (used by explicit cross-floor actions
 * such as "update connected staircase"). `fn` gets that floor's lists and
 * returns the new lists.
 */
export function updateFloorData(layout, floorId, fn) {
  if (floorId === layout.activeFloorId) return { ...layout, ...fn(clone(getFloorData(layout, floorId))) };
  return {
    ...layout,
    floors: layout.floors.map((f) => (f.id === floorId ? { ...f, data: pickLists(fn(clone(pickLists(f.data)))) } : f)),
  };
}

/**
 * Make `floorId` the floor being edited. The current floor's lists are stored
 * on its record and the target's are brought to the top level, untouched apart
 * from the plot dimension annotations, which always follow the shared plot.
 */
export function switchFloor(layout, floorId) {
  const target = getFloor(layout, floorId);
  if (!target || floorId === layout.activeFloorId) return layout;
  const current = pickLists(layout);
  const incoming = pickLists(target.data);
  const floors = layout.floors.map((f) => {
    if (f.id === layout.activeFloorId) return { ...f, data: current };
    if (f.id === floorId) return { ...f, data: null };
    return f;
  });
  const next = { ...layout, ...clone(incoming), floors, activeFloorId: floorId };
  return syncPlotDimensions(next);
}

/** The layout as the rest of the app expects it: the Ground floor at the top level. */
export function toGroundActive(layout) {
  if (!getFloors(layout).length) return layout;
  const ground = layout.floors[0].id;
  const next = switchFloor(layout, ground);
  return { ...next, lastActiveFloorId: layout.activeFloorId };
}

/** Recompute elevations bottom-up from each floor's floor-to-floor height. */
export function chainElevations(floors) {
  let elevation = Number(floors[0]?.elevation) || 0;
  return floors.map((f, i) => {
    if (i > 0) elevation = round4(elevation + (Number(floors[i - 1].floorHeight) || FLOOR_DEFAULTS.floorHeight));
    return i === 0 ? f : { ...f, elevation };
  });
}

/** Fresh ids for copied geometry, with openings and links re-pointed at the copies. */
function copyFloorData(data, { only = null } = {}) {
  const src = clone(data);
  const out = pickLists({});
  const wallIds = new Map();
  for (const key of FLOOR_LISTS) {
    for (const el of src[key] || []) {
      if (only && !only(key, el)) continue;
      if (key === 'dimensions' && isPlotDim(el)) { out.dimensions.push(el); continue; }
      const id = generateUniqueId(ID_PREFIX[key]);
      if (key === 'walls') wallIds.set(el.id, id);
      out[key].push({ ...el, id });
    }
  }
  for (const key of ['doors', 'windows']) {
    out[key] = out[key].filter((o) => !o.wallId || wallIds.has(o.wallId)).map((o) => (o.wallId ? { ...o, wallId: wallIds.get(o.wallId) } : o));
  }
  return out;
}

/**
 * Add a floor on top of the building.
 * @param {'blank'|'structure'|'copy'} mode
 *   blank      only the plot dimensions
 *   structure  the exterior walls and columns of `baseFloorId` (same footprint)
 *   copy       a full copy of `baseFloorId` with new ids
 */
export function addFloor(layout, { mode = 'structure', baseFloorId = null, name = null } = {}) {
  const floors = getFloors(layout);
  const level = floors.length;
  const top = floors[floors.length - 1];
  const base = baseFloorId || top.id;
  const baseData = getFloorData(layout, base);
  let data;
  if (mode === 'copy') data = copyFloorData(baseData);
  else if (mode === 'structure') {
    data = copyFloorData(baseData, { only: (key, el) => (key === 'walls' && el.type === 'exterior') || key === 'columns' || (key === 'dimensions' && isPlotDim(el)) });
  } else {
    data = { ...pickLists({}), dimensions: clone(baseData.dimensions.filter(isPlotDim)) };
  }
  // A copied staircase is not linked to anything until the user links it.
  data.staircases = data.staircases.map(({ linkId, connectsToFloorId, connectsFromFloorId, ...s }) => s);
  const floor = createFloor(level, {
    workspace: null,
    elevation: round4((Number(top.elevation) || 0) + (Number(top.floorHeight) || FLOOR_DEFAULTS.floorHeight)),
    floorHeight: top.floorHeight ?? FLOOR_DEFAULTS.floorHeight,
    ceilingHeight: top.ceilingHeight ?? FLOOR_DEFAULTS.ceilingHeight,
    slabThickness: top.slabThickness ?? FLOOR_DEFAULTS.slabThickness,
    data,
  });
  if (name) floor.name = name;
  return { layout: { ...layout, floors: [...floors, floor] }, floor };
}

export function updateFloorProps(layout, floorId, patch) {
  const allowed = ['name', 'shortName', 'elevation', 'floorHeight', 'ceilingHeight', 'slabThickness', 'notes'];
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)));
  if (typeof clean.name === 'string') clean.name = clean.name.trim() || getFloor(layout, floorId)?.name;
  return { ...layout, floors: getFloors(layout).map((f) => (f.id === floorId ? { ...f, ...clean } : f)) };
}

export const renameFloor = (layout, floorId, name) => updateFloorProps(layout, floorId, { name });

/** Move an upper floor up (+1) or down (-1). The Ground floor stays the base of the building. */
export function moveFloor(layout, floorId, dir) {
  const floors = [...getFloors(layout)];
  const i = floors.findIndex((f) => f.id === floorId);
  const j = i + dir;
  if (i <= 0 || j <= 0 || j >= floors.length) return { layout, reason: i === 0 ? 'The Ground floor is the base of the building and stays at the bottom.' : 'That floor cannot move further.' };
  [floors[i], floors[j]] = [floors[j], floors[i]];
  return { layout: { ...layout, floors: chainElevations(floors) }, reason: null };
}

/** Remove a floor. Staircase links that pointed at it are cleared; the Ground floor cannot be removed. */
export function removeFloor(layout, floorId) {
  const floors = getFloors(layout);
  const i = floors.findIndex((f) => f.id === floorId);
  if (i < 0) return { layout, reason: 'Floor not found.' };
  if (i === 0) return { layout, reason: 'The Ground floor cannot be deleted.' };
  let next = layout;
  if (layout.activeFloorId === floorId) next = switchFloor(next, floors[i - 1].id);
  next = { ...next, floors: chainElevations(next.floors.filter((f) => f.id !== floorId)) };
  for (const f of next.floors) {
    next = updateFloorData(next, f.id, (d) => ({
      ...d,
      staircases: d.staircases.map((s) => {
        if (s.connectsToFloorId !== floorId && s.connectsFromFloorId !== floorId) return s;
        const { linkId, connectsToFloorId, connectsFromFloorId, ...rest } = s;
        const keep = {};
        if (connectsToFloorId && connectsToFloorId !== floorId) Object.assign(keep, { linkId, connectsToFloorId });
        if (connectsFromFloorId && connectsFromFloorId !== floorId) Object.assign(keep, { linkId, connectsFromFloorId });
        return { ...rest, ...keep };
      }),
    }));
  }
  return { layout: next, reason: null };
}

// ---------------------------------------------------------------------------
// Staircase continuity
// ---------------------------------------------------------------------------

/** Geometry fields copied when a connected staircase is updated to match. */
const STAIR_GEOMETRY = ['stairType', 'x', 'y', 'width', 'length', 'rotation', 'floorHeight', 'risers', 'treadDepth',
  'landingDepth', 'wellGap', 'flightWidth', 'direction', 'mirrored', 'firstFlightRisers', 'handrail'];
const ALIGN_TOL = 0.01; // ft

/**
 * Connect a staircase on the active floor to a destination floor (or clear
 * the connection with null). Only the link is recorded; no geometry changes
 * on either floor.
 */
export function setStairDestination(layout, stairId, destFloorId) {
  const stair = (layout.staircases || []).find((s) => s.id === stairId);
  if (!stair) return { layout, reason: 'Staircase not found.' };
  if (destFloorId === layout.activeFloorId) return { layout, reason: 'A staircase cannot connect a floor to itself.' };
  const patch = destFloorId
    ? { connectsToFloorId: destFloorId, linkId: stair.linkId || generateUniqueId('stairlink') }
    : { connectsToFloorId: null };
  return { layout: { ...layout, staircases: layout.staircases.map((s) => (s.id === stairId ? { ...s, ...patch } : s)) }, reason: null };
}

/** The staircase on the other floor that shares this one's link, with where it is. */
export function findConnectedStair(layout, stair) {
  if (!stair?.linkId) return null;
  const other = stair.connectsToFloorId || stair.connectsFromFloorId;
  if (!other || !getFloor(layout, other)) return null;
  const hit = getFloorData(layout, other).staircases.find((s) => s.linkId === stair.linkId && s.id !== stair.id);
  return hit ? { floorId: other, stair: hit } : null;
}

/** How a staircase and its connected partner differ (empty when aligned). */
export function stairAlignment(a, b) {
  if (!a || !b) return { aligned: false, differences: ['missing'] };
  const diffs = [];
  const num = (k) => Math.abs((Number(a[k]) || 0) - (Number(b[k]) || 0)) > ALIGN_TOL;
  if (num('x') || num('y')) diffs.push('position');
  if (num('width') || num('length')) diffs.push('size');
  if (num('rotation') || a.direction !== b.direction || !!a.mirrored !== !!b.mirrored) diffs.push('direction');
  if (a.stairType !== b.stairType) diffs.push('type');
  if (num('risers')) diffs.push('steps');
  if (num('landingDepth')) diffs.push('landing');
  return {
    aligned: diffs.length === 0,
    differences: diffs,
    dx: round4((Number(b.x) || 0) - (Number(a.x) || 0)),
    dy: round4((Number(b.y) || 0) - (Number(a.y) || 0)),
  };
}

/**
 * Explicitly make the connected staircase on the other floor match this one
 * (creating it there if it does not exist yet). Only that one staircase on the
 * other floor changes.
 */
export function syncConnectedStair(layout, stairId) {
  const stair = (layout.staircases || []).find((s) => s.id === stairId);
  if (!stair) return { layout, reason: 'Staircase not found.' };
  const other = stair.connectsToFloorId || stair.connectsFromFloorId;
  if (!other || !getFloor(layout, other)) return { layout, reason: 'Choose the floor this staircase connects to first.' };
  const linkId = stair.linkId || generateUniqueId('stairlink');
  const geometry = Object.fromEntries(STAIR_GEOMETRY.filter((k) => stair[k] !== undefined).map((k) => [k, stair[k]]));
  const role = stair.connectsToFloorId ? { connectsFromFloorId: layout.activeFloorId } : { connectsToFloorId: layout.activeFloorId };
  let createdId = null;
  let next = updateFloorData(layout, other, (d) => {
    const idx = d.staircases.findIndex((s) => s.linkId === linkId);
    if (idx >= 0) {
      const merged = normalizeStaircase({ ...d.staircases[idx], ...geometry, linkId, ...role });
      return { ...d, staircases: d.staircases.map((s, i) => (i === idx ? merged : s)) };
    }
    createdId = generateUniqueId('stair');
    const created = normalizeStaircase({ ...clone(stair), ...geometry, id: createdId, linkId, connectsToFloorId: null, connectsFromFloorId: null, ...role, isLocked: false });
    return { ...d, staircases: [...d.staircases, created] };
  });
  if (!stair.linkId) next = { ...next, staircases: next.staircases.map((s) => (s.id === stairId ? { ...s, linkId } : s)) };
  return { layout: next, reason: null, created: !!createdId };
}

/** Make this staircase match its connected partner on the other floor (changes only this floor). */
export function matchConnectedStair(layout, stairId) {
  const stair = (layout.staircases || []).find((s) => s.id === stairId);
  const partner = findConnectedStair(layout, stair);
  if (!partner) return { layout, reason: 'There is no connected staircase on the other floor yet.' };
  const geometry = Object.fromEntries(STAIR_GEOMETRY.filter((k) => partner.stair[k] !== undefined).map((k) => [k, partner.stair[k]]));
  const merged = normalizeStaircase({ ...stair, ...geometry });
  return { layout: { ...layout, staircases: layout.staircases.map((s) => (s.id === stairId ? merged : s)) }, reason: null };
}

/** Every staircase connection in the building, for schedules and checks. */
export function listStairConnections(layout) {
  const out = [];
  for (const f of getFloors(layout)) {
    for (const s of getFloorData(layout, f.id).staircases) {
      if (!s.connectsToFloorId) continue;
      const dest = getFloor(layout, s.connectsToFloorId);
      if (!dest) continue;
      const partner = getFloorData(layout, dest.id).staircases.find((t) => t.linkId === s.linkId && t.id !== s.id);
      out.push({ from: f, to: dest, stair: s, partner, alignment: stairAlignment(s, partner) });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Whole-building operations
// ---------------------------------------------------------------------------

/**
 * Apply a per-floor function to every floor except the active one, e.g. the
 * same site change. `fn(floorLayout)` returns a new single-floor layout.
 */
export function mapOtherFloors(layout, fn) {
  let next = layout;
  const results = [];
  for (const f of getFloors(layout)) {
    if (f.id === layout.activeFloorId) continue;
    const res = fn(getFloorLayout(layout, f.id), f);
    results.push({ floor: f, res });
    const out = res?.layout || res?.nextLayout || res;
    if (out && out !== true) next = updateFloorData(next, f.id, () => pickLists(out));
  }
  return { layout: next, results };
}

/**
 * Carry the upper floors of `saved` onto a freshly generated ground layout
 * (used when the generated plan is rebuilt from new inputs or reset).
 */
export function carryUpperFloors(generated, saved) {
  if (!saved || getFloors(saved).length < 2) return ensureFloors(generated);
  const ground = toGroundActive(ensureFloors(saved));
  const base = ensureFloors(generated);
  return {
    ...base,
    floors: [{ ...ground.floors[0], data: null }, ...ground.floors.slice(1).map((f) => ({ ...f, data: pickLists(f.data) }))],
    activeFloorId: ground.floors[0].id,
  };
}

/** Built-up area of one floor: the sum of its room areas, in sq ft. */
export function floorRoomArea(data) {
  return (data.rooms || []).reduce((sum, r) => sum + (Number(r.width) || 0) * (Number(r.length) || 0), 0);
}
