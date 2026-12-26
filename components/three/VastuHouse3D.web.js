import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/*
 * Interactive 3D Architectural Vastu House Hero.
 *
 * - Responsive camera framing: computes BOTH vertical and horizontal FOV fit so
 *   the house, compass ring, and cardinal letters stay framed on every screen size.
 * - Clean View Toggle ('3D' <-> '2D Blueprint'): smoothly morphs between an
 *   angled architectural cutaway (drag to orbit, hover/tap rooms) and a crisp
 *   North-up top-down blueprint with floor-seated room labels and door swing arcs.
 * - Subtle scroll parallax without forcing the house off-screen before flattening.
 */

const HALF = 6;
const WALL_H = 2.4;
const WALL_T = 0.18;
const LINES = [-6, -2, 2, 6]; // 3x3 zone boundaries (x: west->east, z: north->south)
const DOOR = 1.2;

// col: 0 = West, 1 = Centre, 2 = East | row: 0 = North, 1 = Centre, 2 = South
const ROOMS = [
  { id: 'guest', col: 0, row: 0, en: 'Guest Bedroom', te: 'అతిథి గది', zone: 'North-West · Vayu', why: 'Air zone: movement, guests and visitors.', color: '#CFDAD6' },
  { id: 'living', col: 1, row: 0, en: 'Living Hall', te: 'హాల్', zone: 'North · Kubera', why: 'Direction of wealth: open, welcoming spaces.', color: '#E9DFC9' },
  { id: 'pooja', col: 2, row: 0, en: 'Pooja Room', te: 'పూజ గది', zone: 'North-East · Ishanya', why: 'Sacred corner where positive energy enters the plot.', color: '#DFC582' },
  { id: 'dining', col: 0, row: 1, en: 'Dining', te: 'భోజన గది', zone: 'West · Varuna', why: 'Zone of gain and nourishment.', color: '#C7D3DF' },
  { id: 'centre', col: 1, row: 1, en: 'Brahmasthan', te: 'బ్రహ్మస్థానం', zone: 'Centre · Brahma', why: 'Keep the centre open, free of walls and weight.', color: null },
  { id: 'entrance', col: 2, row: 1, en: 'Entrance Foyer', te: 'ప్రవేశం', zone: 'East · Indra', why: 'Sunrise direction: the main door for new beginnings.', color: '#DED6C6' },
  { id: 'master', col: 0, row: 2, en: 'Master Bedroom', te: 'మాస్టర్ బెడ్‌రూమ్', zone: 'South-West · Nairutya', why: 'Heavy, stable ground for the head of the house.', color: '#C9BBAE' },
  { id: 'store', col: 1, row: 2, en: 'Store & Bath', te: 'స్టోర్ & బాత్', zone: 'South · Yama', why: 'Suited to heavy storage and service rooms.', color: '#D8D4CC' },
  { id: 'kitchen', col: 2, row: 2, en: 'Kitchen', te: 'వంటగది', zone: 'South-East · Agneya', why: 'Fire corner: the ideal place to cook.', color: '#DFC2B0' },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, start, dur) => clamp01((t - start) / dur);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x) => {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const INTRO_END = 4.6;

function makePillLabelTexture(text, { fg, bg, border }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.font = '600 40px "DM Sans", "Noto Sans Telugu", system-ui, -apple-system, sans-serif';
  const w = Math.min(492, ctx.measureText(text).width + 52);
  const x = (512 - w) / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, 18, w, 76, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 58);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Flat blueprint label printed right on each room floor tile for crisp top-down view
function makeFloorPlanLabelTexture(title, zoneShort, { fg, subFg }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // Subtle architectural cross tick inside room corners
  ctx.strokeStyle = subFg;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 3;
  const pad = 28;
  const tick = 24;
  // corners
  ctx.beginPath();
  ctx.moveTo(pad, pad + tick); ctx.lineTo(pad, pad); ctx.lineTo(pad + tick, pad);
  ctx.moveTo(512 - pad - tick, pad); ctx.lineTo(512 - pad, pad); ctx.lineTo(512 - pad, pad + tick);
  ctx.moveTo(pad, 512 - pad - tick); ctx.lineTo(pad, 512 - pad); ctx.lineTo(pad + tick, 512 - pad);
  ctx.moveTo(512 - pad - tick, 512 - pad); ctx.lineTo(512 - pad, 512 - pad); ctx.lineTo(512 - pad, 512 - pad - tick);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Wrap title cleanly if it has 2 words
  const words = title.split(' ');
  const fontSize = title.length > 14 ? 42 : 48;
  ctx.font = `700 ${fontSize}px "DM Sans", "Noto Sans Telugu", system-ui, sans-serif`;
  if (words.length >= 2 && ctx.measureText(title).width > 390) {
    const mid = Math.ceil(words.length / 2);
    const l1 = words.slice(0, mid).join(' ');
    const l2 = words.slice(mid).join(' ');
    ctx.fillText(l1, 256, 224);
    ctx.fillText(l2, 256, 274);
  } else {
    ctx.fillText(title, 256, 240);
  }

  ctx.fillStyle = subFg;
  ctx.font = '600 28px "IBM Plex Mono", "Noto Sans Telugu", monospace';
  ctx.fillText(zoneShort.toUpperCase(), 256, 336);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLetterTexture(letter, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 160, 160);
  ctx.font = '700 72px "IBM Plex Mono", system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 80, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeDotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// Unique wall segments on the 3x3 zone lines, with door gaps on inner walls
// and the main door on the East wall of the entrance foyer.
function buildWallSegments() {
  const segs = [];
  const doors = [];
  const pushPieces = (a, b, fixed, horizontal, outer, isMainDoor) => {
    const len = b - a;
    const gap = outer ? (isMainDoor ? 1.6 : 0) : DOOR;
    if (gap === 0) {
      segs.push({ a, b, fixed, horizontal });
      return;
    }
    const piece = (len - gap) / 2;
    segs.push({ a, b: a + piece, fixed, horizontal });
    segs.push({ a: b - piece, b, fixed, horizontal });
    const mid = (a + b) / 2;
    doors.push({
      x: horizontal ? mid : fixed,
      z: horizontal ? fixed : mid,
      horizontal,
      width: gap,
      isMainDoor,
    });
  };
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      pushPieces(LINES[c], LINES[c + 1], LINES[r], true, r === 0 || r === 3, false);
    }
  }
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 3; r++) {
      pushPieces(LINES[r], LINES[r + 1], LINES[c], false, c === 0 || c === 3, c === 3 && r === 1);
    }
  }
  return { segs, doors };
}

export default function VastuHouse3D({ brand = '#7A182B', accent = '#8B1E32', isDark = false, language = 'en', height = 560 }) {
  const mountRef = useRef(null);
  const tooltipRef = useRef(null);
  const playedRef = useRef(false);
  const viewModeRef = useRef('3d');
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'blueprint'
  const [hovered, setHovered] = useState(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const isTe = language === 'te';

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof window === 'undefined') return undefined;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      setWebglFailed(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 220);
    const target = new THREE.Vector3(0, 0, 0);

    const bg = new THREE.Color(isDark ? '#3E0F1A' : '#F2E9DA');
    const brandColor = new THREE.Color(brand);
    const accentColor = new THREE.Color(accent);
    const inkColor = new THREE.Color(isDark ? '#DCE8F5' : '#7A182B');

    // ---------- Lighting ----------
    scene.add(new THREE.HemisphereLight(0xffffff, isDark ? 0x0f1f30 : 0xe6dfd0, isDark ? 0.9 : 1.55));
    const sun = new THREE.DirectionalLight(0xfff6e8, isDark ? 1.5 : 2.1);
    sun.position.set(12, 20, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    const rim = new THREE.PointLight(accentColor, isDark ? 36 : 16, 30);
    rim.position.set(7.5, 4.5, -7.5);
    scene.add(rim);

    // ---------- Ground contact shadow ----------
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.ShadowMaterial({ opacity: isDark ? 0.42 : 0.13 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.68;
    ground.receiveShadow = true;
    scene.add(ground);

    // ---------- House Group ----------
    const house = new THREE.Group();
    scene.add(house);

    // Architectural stepped plinth base
    const plotMat = new THREE.MeshStandardMaterial({ color: isDark ? '#152536' : '#E5DDD0', roughness: 0.88 });
    const plot = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.9, 0.56, HALF * 2 + 0.9), plotMat);
    plot.position.y = -0.28;
    plot.receiveShadow = true;
    plot.castShadow = true;
    house.add(plot);

    const plinthEdgeMat = new THREE.LineBasicMaterial({ color: inkColor, transparent: true, opacity: isDark ? 0.35 : 0.25 });
    const plotEdges = new THREE.LineSegments(new THREE.EdgesGeometry(plot.geometry), plinthEdgeMat);
    plotEdges.position.y = -0.28;
    house.add(plotEdges);

    // Subtle secondary drafting mat beneath plot
    const matPlane = new THREE.Mesh(
      new THREE.BoxGeometry(HALF * 2 + 2.4, 0.1, HALF * 2 + 2.4),
      new THREE.MeshStandardMaterial({ color: isDark ? '#0E1C2B' : '#EAE4D8', roughness: 0.92 })
    );
    matPlane.position.y = -0.61;
    matPlane.receiveShadow = true;
    house.add(matPlane);

    // Mandala grid: 9x9 padas
    const gridMat = new THREE.LineBasicMaterial({ color: inkColor, transparent: true, opacity: 0 });
    const gridLines = [];
    for (let i = 0; i <= 9; i++) {
      const p = -HALF + (i * HALF * 2) / 9;
      [true, false].forEach((horizontal) => {
        const g = new THREE.BufferGeometry().setFromPoints(
          horizontal
            ? [new THREE.Vector3(-HALF, 0, 0), new THREE.Vector3(HALF, 0, 0)]
            : [new THREE.Vector3(0, 0, -HALF), new THREE.Vector3(0, 0, HALF)]
        );
        const line = new THREE.Line(g, gridMat);
        line.position.set(horizontal ? 0 : p, 0.015, horizontal ? p : 0);
        line.userData = { horizontal, delay: 0.6 + i * 0.06 };
        house.add(line);
        gridLines.push(line);
      });
    }

    // Room floor tiles + exact raycast hit volumes (fixes picking through walls!)
    const tiles = [];
    const hitTargets = [];
    const hitMeshes = [];
    const pillSprites = [];
    const floorLabels = [];
    const pillColors = isDark
      ? { fg: '#EDF2F7', bg: 'rgba(62, 15, 26, 0.88)', border: 'rgba(235, 220, 195, 0.50)' }
      : { fg: '#7A182B', bg: 'rgba(255, 255, 255, 0.94)', border: 'rgba(122, 24, 43, 0.22)' };
    const floorLabelColors = isDark
      ? { fg: '#F1F5F9', subFg: '#EBDCC3' }
      : { fg: '#7A182B', subFg: '#58101E' };

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitBoxGeo = new THREE.BoxGeometry(3.96, 1, 3.96);

    ROOMS.forEach((room, i) => {
      const x0 = LINES[room.col];
      const z0 = LINES[room.row];
      const cx = x0 + 2;
      const cz = z0 + 2;

      let tile;
      if (room.color) {
        const c = new THREE.Color(room.color);
        if (isDark) c.lerp(bg, 0.56);
        tile = new THREE.Mesh(
          new THREE.PlaneGeometry(3.82, 3.82),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, emissive: accentColor, emissiveIntensity: 0 })
        );
      } else {
        // Brahmasthan open courtyard ring
        tile = new THREE.Mesh(
          new THREE.RingGeometry(1.05, 1.3, 64),
          new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.45, side: THREE.DoubleSide })
        );
      }
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(cx, 0.025, cz);
      tile.receiveShadow = true;
      tile.scale.setScalar(0.001);
      tile.userData = { room, delay: 1.3 + i * 0.1, hover: 0 };
      house.add(tile);
      tiles.push(tile);

      // Solid invisible hit prism per room so raycasting picks the FRONT room,
      // never passing through walls into a room behind it (e.g. Kitchen -> Dining).
      const hitMesh = new THREE.Mesh(hitBoxGeo, hitMat);
      hitMesh.position.set(cx, WALL_H / 2, cz);
      hitMesh.scale.set(1, WALL_H, 1);
      hitMesh.userData = { room };
      house.add(hitMesh);
      hitMeshes.push(hitMesh);
      hitTargets.push(hitMesh);

      // Floating compact label for 3D perspective mode
      const pillTex = makePillLabelTexture(isTe ? room.te : room.en, pillColors);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: pillTex, transparent: true, opacity: 0, depthWrite: false }));
      sprite.scale.set(3.2, 0.7, 1);
      const baseY = room.color ? WALL_H + 0.65 : 1.05;
      sprite.position.set(cx, baseY, cz);
      sprite.userData = { baseY, delay: 2.0 + i * 0.08 };
      sprite.renderOrder = 10;
      house.add(sprite);
      pillSprites.push(sprite);

      // Flat architectural drafting label for Top-Down Blueprint mode
      const zoneShort = room.zone.split('·')[0].trim();
      const flTex = makeFloorPlanLabelTexture(isTe ? room.te : room.en, zoneShort, floorLabelColors);
      const flMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 3.6),
        new THREE.MeshBasicMaterial({ map: flTex, transparent: true, opacity: 0, depthWrite: false })
      );
      flMesh.rotation.x = -Math.PI / 2;
      flMesh.position.set(cx, 0.045, cz);
      flMesh.renderOrder = 6;
      house.add(flMesh);
      floorLabels.push(flMesh);
    });

    // Crisp animated hover selection border frame seated directly on the floor
    const hoverFramePts = [
      new THREE.Vector3(-1.92, 0, -1.92),
      new THREE.Vector3(1.92, 0, -1.92),
      new THREE.Vector3(1.92, 0, 1.92),
      new THREE.Vector3(-1.92, 0, 1.92),
      new THREE.Vector3(-1.92, 0, -1.92),
    ];
    const hoverFrameMat = new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const hoverFrame = new THREE.Line(new THREE.BufferGeometry().setFromPoints(hoverFramePts), hoverFrameMat);
    hoverFrame.position.y = 0.075;
    hoverFrame.renderOrder = 12;
    house.add(hoverFrame);

    // Subtle 2D Blueprint CAD drafting lines (dimension ticks + blueprint outer border + sweep beam)
    const bpGroup = new THREE.Group();
    bpGroup.position.y = 0.032;
    house.add(bpGroup);

    const bpLineMat = new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const addLine = (x1, z1, x2, z2, mat = bpLineMat) => {
      const l = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x2, 0, z2)]),
        mat
      );
      bpGroup.add(l);
      return l;
    };
    const bpInkMat = new THREE.LineBasicMaterial({ color: inkColor, transparent: true, opacity: 0 });
    // South & West architectural extension dimension lines
    const dOff = HALF + 1.15;
    addLine(-HALF, dOff, HALF, dOff, bpInkMat); // horizontal overall width line
    addLine(-HALF, HALF + 0.45, -HALF, dOff + 0.28, bpInkMat);
    addLine(HALF, HALF + 0.45, HALF, dOff + 0.28, bpInkMat);
    // 3 zone ticks along bottom
    LINES.forEach((v) => {
      addLine(v - 0.16, dOff + 0.16, v + 0.16, dOff - 0.16, bpLineMat);
    });
    // West overall depth line
    addLine(-dOff, -HALF, -dOff, HALF, bpInkMat);
    addLine(-HALF - 0.45, -HALF, -dOff - 0.28, -HALF, bpInkMat);
    addLine(-HALF - 0.45, HALF, -dOff - 0.28, HALF, bpInkMat);
    LINES.forEach((v) => {
      addLine(-dOff - 0.16, v + 0.16, -dOff + 0.16, v - 0.16, bpLineMat);
    });

    // Subtle animated cyanotype/brass scanline sweeping North -> South in 2D Blueprint mode
    const scanBeamMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 0.6, 0.45), scanBeamMat);
    scanBeam.rotation.x = -Math.PI / 2;
    scanBeam.position.set(0, 0.06, -HALF);
    scanBeam.renderOrder = 8;
    house.add(scanBeam);

    // Subtle Brahmasthan light column (visible only in 3D mode)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 5.2, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    beam.position.y = 2.6;
    house.add(beam);

    // Walls & crisp blueprint caps
    const { segs, doors } = buildWallSegments();
    const wallGeo = new THREE.BoxGeometry(1, 1, 1);
    const wallMat = new THREE.MeshStandardMaterial({ color: isDark ? '#1D334A' : '#FFFFFF', roughness: 0.62 });
    const capMat = new THREE.MeshStandardMaterial({ color: brandColor, roughness: 0.38, emissive: brandColor, emissiveIntensity: isDark ? 0.25 : 0.04 });
    const walls = [];
    segs.forEach((s) => {
      const len = s.b - s.a + WALL_T;
      const mid = (s.a + s.b) / 2;
      const wall = new THREE.Mesh(wallGeo, wallMat);
      const cap = new THREE.Mesh(wallGeo, capMat);
      const sx = s.horizontal ? len : WALL_T;
      const sz = s.horizontal ? WALL_T : len;
      const x = s.horizontal ? mid : s.fixed;
      const z = s.horizontal ? s.fixed : mid;
      wall.scale.set(sx, 0.001, sz);
      wall.position.set(x, 0, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      cap.scale.set(sx + 0.025, 0.07, sz + 0.025);
      cap.position.set(x, 0, z);
      const order = (x - z + 12) / 24;
      wall.userData = { delay: 2.2 + order * 1.0 };
      house.add(wall);
      house.add(cap);
      walls.push({ wall, cap });
    });

    // Architectural door-swing quarter arcs (crisp in Blueprint mode!)
    const doorArcMat = new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const doorArcs = [];
    doors.forEach((d) => {
      const r = d.width * 0.86;
      const pts = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * (Math.PI / 2);
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      // Door leaf line
      pts.push(new THREE.Vector3(0, 0, 0));
      pts.push(new THREE.Vector3(r, 0, 0));
      const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), doorArcMat);
      arc.position.set(d.x - (d.horizontal ? d.width / 2 : 0), 0.05, d.z - (d.horizontal ? 0 : d.width / 2));
      if (!d.horizontal) arc.rotation.y = Math.PI / 2;
      house.add(arc);
      doorArcs.push(arc);
    });

    // Subtle Glass Roof Cutaway
    const roofMat = new THREE.MeshStandardMaterial({ color: isDark ? '#93C5FD' : '#FFFFFF', transparent: true, opacity: 0, roughness: 0.14, metalness: 0.1, depthWrite: false });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.44, 0.08, HALF * 2 + 0.44), roofMat);
    const roofEdgeMat = new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const roofEdges = new THREE.LineSegments(new THREE.EdgesGeometry(roof.geometry), roofEdgeMat);
    roof.add(roofEdges);
    house.add(roof);

    // ---------- Precision Compass Ring ----------
    const compass = new THREE.Group();
    compass.position.y = -0.58;
    scene.add(compass);
    const ringMat = new THREE.MeshBasicMaterial({ color: inkColor, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(8.95, 9.08, 160), ringMat);
    ring.rotation.x = -Math.PI / 2;
    compass.add(ring);
    const ringOuterMat = new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const ringOuter = new THREE.Mesh(new THREE.RingGeometry(9.32, 9.38, 160), ringOuterMat);
    ringOuter.rotation.x = -Math.PI / 2;
    compass.add(ringOuter);

    const tickMat = new THREE.MeshBasicMaterial({ color: inkColor, transparent: true, opacity: 0 });
    const tickMajorMat = new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 9 === 0;
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(major ? 0.09 : 0.045, major ? 0.65 : 0.28),
        major ? tickMajorMat : tickMat
      );
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      const r = major ? 8.6 : 8.78;
      tick.position.set(Math.sin(a) * r, 0.002, -Math.cos(a) * r);
      compass.add(tick);
    }

    const letterSprites = [];
    [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]].forEach(([l, a]) => {
      const color = l === 'N' ? (isDark ? '#EBDCC3' : '#8B1E32') : (isDark ? '#E2E8F0' : '#7A182B');
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeLetterTexture(l, color),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
        })
      );
      s.renderOrder = 12;
      s.scale.set(1.42, 1.42, 1);
      s.position.set(Math.sin(a) * 10.75, 0.72, -Math.cos(a) * 10.75);
      compass.add(s);
      letterSprites.push(s);
    });

    // Subtle North indicator pointer triangle inside compass ring
    const northPtrGeo = new THREE.ConeGeometry(0.32, 0.72, 3);
    northPtrGeo.rotateX(-Math.PI / 2);
    const northPtrMat = new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const northPtr = new THREE.Mesh(northPtrGeo, northPtrMat);
    northPtr.position.set(0, 0.08, -7.85);
    compass.add(northPtr);

    // ---------- Calm NE -> SW Energy Flow Particles ----------
    const PCOUNT = 220;
    const pPos = new Float32Array(PCOUNT * 3);
    const pSeed = [];
    for (let i = 0; i < PCOUNT; i++) {
      pSeed.push({ phase: Math.random(), speed: 0.045 + Math.random() * 0.06, off: (Math.random() - 0.5) * 8.6, y: 0.4 + Math.random() * 2.8, wob: Math.random() * Math.PI * 2 });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: accentColor,
      size: 0.19,
      map: makeDotTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);
    const diag = new THREE.Vector3(-1, 0, 1).normalize();
    const perp = new THREE.Vector3(1, 0, 1).normalize();

    // ---------- True Responsive Camera Framing (ALL screen sizes) ----------
    let radius3D = 32;
    let radiusTop = 36;
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
      const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);

      // Fit full compass ring + N/E/S/W sprites (radius ~10.8) with generous margin
      const fitR = 11.8;
      const fitTopR = 11.4;
      const distV = fitR / Math.tan(vHalf);
      const distH = fitR / Math.tan(hHalf);
      radius3D = Math.max(distV, distH) * 0.94;
      radiusTop = Math.max(fitTopR / Math.tan(vHalf), fitTopR / Math.tan(hHalf)) * 1.03;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(mount);
    else window.addEventListener('resize', resize);

    // ---------- Pointer, Drag Orbit & Touch Inspection ----------
    const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false, ndc: new THREE.Vector2(), clientX: 0, clientY: 0 };
    const tooltipPos = { x: 0, y: 0, initialized: false };
    const orbit = { dragging: false, startX: 0, startY: 0, azOffset: 0, elOffset: 0, targetAz: 0, targetEl: 0 };
    const raycaster = new THREE.Raycaster();

    const getClampedTooltipTarget = (cx, cy) => {
      const w = mount.clientWidth || 320;
      const h = mount.clientHeight || 320;
      const tw = 236;
      const th = 112;
      const left = cx + 18 + tw > w - 12 ? Math.max(12, cx - tw - 14) : cx + 18;
      const top = cy + 18 + th > h - 64 ? Math.max(12, cy - th - 14) : cy + 18;
      return { left, top };
    };

    const isCompactScreen = () => window.innerWidth < 1024;
    let lastInteract = -10;
    let autoAz = 0;

    const onDown = (e) => {
      if (viewModeRef.current === 'blueprint') return;
      if (e.pointerType === 'mouse' || e.pointerType === 'touch' || e.pointerType === 'pen') {
        orbit.dragging = true;
        orbit.startX = e.clientX;
        orbit.startY = e.clientY;
        orbit.isTouch = e.pointerType === 'touch';
        lastInteract = idle;
        if (e.pointerType === 'mouse') mount.style.cursor = 'grabbing';
      }
    };

    const onMove = (e) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointer.inside = e.pointerType !== 'touch' && pointer.x >= -1 && pointer.x <= 1 && pointer.y >= -1 && pointer.y <= 1;
      pointer.ndc.set(pointer.x, -pointer.y);
      pointer.clientX = e.clientX - rect.left;
      pointer.clientY = e.clientY - rect.top;

      if (orbit.dragging) {
        const dx = e.clientX - orbit.startX;
        const dy = e.clientY - orbit.startY;
        orbit.startX = e.clientX;
        orbit.startY = e.clientY;
        lastInteract = idle;
        // On touch devices, let horizontal swipes orbit smoothly while vertical swipes keep scrolling the page
        if (orbit.isTouch) {
          if (Math.abs(dx) >= Math.abs(dy) * 0.6) {
            orbit.targetAz -= dx * 0.011;
          }
        } else {
          orbit.targetAz -= dx * 0.008;
          orbit.targetEl = THREE.MathUtils.clamp(orbit.targetEl + dy * 0.005, -0.25, 0.55);
        }
      }
    };

    const onUp = () => {
      orbit.dragging = false;
      orbit.isTouch = false;
      lastInteract = idle;
      mount.style.cursor = hoveredId ? 'pointer' : (viewModeRef.current === '3d' ? 'grab' : 'default');
    };

    const onLeave = () => {
      pointer.inside = false;
      orbit.dragging = false;
      orbit.isTouch = false;
    };

    mount.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    mount.addEventListener('pointerleave', onLeave);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.02 })
      : null;
    if (io) io.observe(mount);

    let scrollParent = null;
    for (let el = mount.parentElement; el && el !== document.body; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') { scrollParent = el; break; }
    }

    // Cache bounding rect & track active scrolling to eliminate per-frame layout thrashing
    let cachedTop = 0;
    let cachedHeight = mount.clientHeight || 400;
    let cachedViewTop = 0;
    let isScrolling = false;
    let scrollTimer = null;
    const refreshBounds = () => {
      const r = mount.getBoundingClientRect();
      cachedTop = r.top;
      cachedHeight = r.height || 400;
      cachedViewTop = scrollParent ? scrollParent.getBoundingClientRect().top : 0;
    };
    refreshBounds();
    const onScroll = () => {
      refreshBounds();
      isScrolling = true;
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { isScrolling = false; }, 120);
    };
    const scrollTarget = scrollParent || window;
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refreshBounds, { passive: true });

    // ---------- Animation Loop ----------
    let t = playedRef.current || reduceMotion ? INTRO_END + 1 : 0;
    let idle = 0;
    let flatMix = 0; // 0 = 3D perspective, 1 = crisp top-down 2D blueprint
    let hoveredId = null;
    let last = performance.now();
    let raf = 0;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Keep rendering continuously on mobile/tablet so the 3D blueprint animates smoothly during scroll;
      // pause only when offscreen (or during desktop scroll when not dragging).
      if (!visible || (!isCompactScreen() && isScrolling && !orbit.dragging)) return;
      t += dt;
      if (t > INTRO_END) playedRef.current = true;
      if (!reduceMotion) idle += dt;

      // Subtle scroll tilt nudge using cached rect (zero forced layout inside rAF!)
      const scrollNudge = clamp01((cachedViewTop - cachedTop) / (cachedHeight * 1.1)) * 0.35;

      const targetFlat = viewModeRef.current === 'blueprint' ? 1 : scrollNudge;
      flatMix += (targetFlat - flatMix) * Math.min(1, dt * 5.2);
      const flat = easeInOutCubic(clamp01(flatMix));
      const wallFlatPreview = 1 - flat * 0.88;

      // Smooth orbit damping
      if (viewModeRef.current === 'blueprint') {
        orbit.targetAz *= 0.85;
        orbit.targetEl *= 0.85;
      }
      orbit.azOffset += (orbit.targetAz - orbit.azOffset) * Math.min(1, dt * 7);
      orbit.elOffset += (orbit.targetEl - orbit.elOffset) * Math.min(1, dt * 7);

      pointer.sx += ((pointer.inside && !orbit.dragging ? pointer.x : 0) - pointer.sx) * Math.min(1, dt * 3);
      pointer.sy += ((pointer.inside && !orbit.dragging ? pointer.y : 0) - pointer.sy) * Math.min(1, dt * 3);

      // Gentle entrance rise
      const rise = easeOutBack(seg(t, 0, 1.0));
      house.position.y = -4 * (1 - rise);
      house.rotation.y = (1 - easeOutCubic(seg(t, 0, 1.9))) * -0.55;

      // Mandala grid draws and strengthens cleanly in Blueprint mode
      gridMat.opacity = (0.14 + 0.1 * seg(t, 0.6, 1) + flat * 0.36);
      gridLines.forEach((line) => {
        const k = easeOutCubic(seg(t, line.userData.delay, 0.55)) || 0.0001;
        if (line.userData.horizontal) line.scale.set(k, 1, 1);
        else line.scale.set(1, 1, k);
      });

      // Compass settles smoothly on North
      const cs = seg(t, 0.3, 2.0);
      compass.rotation.y = (1 - easeOutCubic(cs)) * Math.PI * 1.5;
      const co = easeOutCubic(seg(t, 0.3, 0.75));
      ringMat.opacity = co * (0.42 + flat * 0.25);
      ringOuterMat.opacity = co * 0.55;
      tickMat.opacity = co * 0.4;
      tickMajorMat.opacity = co * 0.85;
      northPtrMat.opacity = co * 0.9;
      letterSprites.forEach((s) => { s.material.opacity = co; });

      // Sync invisible room hit volumes with current wall height (never pick through walls!)
      const activeWallH = Math.max(0.08, WALL_H * wallFlatPreview);
      hitMeshes.forEach((hm, idx) => {
        const room = ROOMS[idx];
        // Open Brahmasthan centre sits slightly lower so outer walls don't block it unintentionally
        const h = room.color ? activeWallH : Math.max(0.06, activeWallH * 0.35);
        hm.scale.y = h;
        hm.position.y = h / 2;
      });

      // Accurate raycast against solid room volumes (skipped while scrolling or on touch screens for 60fps smoothness)
      let newHover = hoveredId;
      if (!isScrolling && !isCompactScreen()) {
        raycaster.setFromCamera(pointer.ndc, camera);
        newHover = null;
        if (pointer.inside && !orbit.dragging && t > 2.0) {
          const hit = raycaster.intersectObjects(hitTargets, false)[0];
          if (hit) newHover = hit.object.userData.room.id;
        }
      }
      if (newHover !== hoveredId) {
        hoveredId = newHover;
        setHovered(newHover ? ROOMS.find((r) => r.id === newHover) : null);
        if (!orbit.dragging) mount.style.cursor = newHover ? 'pointer' : (viewModeRef.current === '3d' ? 'grab' : 'default');
      }
      if (hoveredId && tooltipRef.current) {
        const tgt = getClampedTooltipTarget(pointer.clientX, pointer.clientY);
        if (!tooltipPos.initialized) {
          tooltipPos.x = tgt.left;
          tooltipPos.y = tgt.top;
          tooltipPos.initialized = true;
        } else {
          const lerpK = Math.min(1, dt * 14);
          tooltipPos.x += (tgt.left - tooltipPos.x) * lerpK;
          tooltipPos.y += (tgt.top - tooltipPos.y) * lerpK;
        }
        tooltipRef.current.style.transform = `translate3d(${tooltipPos.x.toFixed(1)}px, ${tooltipPos.y.toFixed(1)}px, 0)`;
      } else {
        tooltipPos.initialized = false;
      }

      // Smoothly glide glowing floor border onto the hovered room
      if (hoveredId) {
        const hr = ROOMS.find((r) => r.id === hoveredId);
        const hcx = LINES[hr.col] + 2;
        const hcz = LINES[hr.row] + 2;
        hoverFrame.position.x += (hcx - hoverFrame.position.x) * Math.min(1, dt * 14);
        hoverFrame.position.z += (hcz - hoverFrame.position.z) * Math.min(1, dt * 14);
        hoverFrameMat.opacity += ((0.85 + Math.sin(idle * 4) * 0.15) - hoverFrameMat.opacity) * Math.min(1, dt * 12);
      } else {
        hoverFrameMat.opacity *= Math.max(0, 1 - dt * 12);
      }
      hoverFrame.visible = hoverFrameMat.opacity > 0.01;

      tiles.forEach((tile) => {
        const d = tile.userData;
        const k = Math.max(0.001, easeOutBack(seg(t, d.delay, 0.55)));
        d.hover += ((d.room.id === hoveredId ? 1 : 0) - d.hover) * Math.min(1, dt * 11);
        tile.scale.setScalar(k * (1 + d.hover * 0.032));
        tile.position.y = 0.025 + d.hover * (0.09 * (1 - flat * 0.65));
        if (d.room.color) tile.material.emissiveIntensity = d.hover * 0.28;
        else tile.material.emissiveIntensity = 0.38 + Math.sin(idle * 2.0) * 0.22;
      });

      // Walls smoothly drop into crisp architectural plan height in Blueprint mode
      const wallFlat = wallFlatPreview;
      walls.forEach(({ wall, cap }) => {
        const k = easeOutCubic(seg(t, wall.userData.delay, 0.65));
        const h = Math.max(0.001, WALL_H * k * wallFlat);
        wall.scale.y = h;
        wall.position.y = h / 2;
        cap.position.y = h + 0.035;
        cap.visible = k > 0.01;
      });

      // 2D Blueprint drafting dimension lines & animated scan beam
      const bpVis = clamp01((flat - 0.35) * 1.65);
      bpLineMat.opacity = bpVis * 0.78;
      bpInkMat.opacity = bpVis * 0.48;
      if (bpVis > 0.05) {
        const sweep = (idle * 0.24) % 1;
        scanBeam.position.z = -HALF + sweep * (HALF * 2);
        scanBeamMat.opacity = bpVis * Math.sin(sweep * Math.PI) * 0.12;
        scanBeam.visible = true;
      } else {
        scanBeam.visible = false;
      }

      // Door swing arcs sharpen in Blueprint mode
      doorArcMat.opacity = easeOutCubic(seg(t, 2.5, 0.7)) * (0.28 + flat * 0.68);

      // Pill labels fade OUT cleanly when flattening; flat floor-plan labels fade IN cleanly!
      const pillVis = clamp01(1 - flat * 1.9);
      const floorVis = clamp01((flat - 0.32) * 1.7);
      pillSprites.forEach((s) => {
        const k = easeOutCubic(seg(t, s.userData.delay + 0.7, 0.55));
        s.material.opacity = k * pillVis;
        s.visible = s.material.opacity > 0.01;
        s.position.y = s.userData.baseY * wallFlat + Math.sin(idle * 1.3 + s.position.x) * 0.05;
      });
      floorLabels.forEach((m) => {
        m.material.opacity = floorVis * 0.96;
        m.visible = m.material.opacity > 0.01;
      });

      // Brahmasthan beam fades cleanly in blueprint view
      beam.material.opacity = easeOutCubic(seg(t, 3.0, 0.9)) * (0.055 + Math.sin(idle * 2.0) * 0.02) * (1 - flat);

      // Glass roof
      const rk = easeOutCubic(seg(t, 3.3, 0.85));
      roof.position.y = WALL_H + 0.05 + (1 - rk) * 6 + flat * 5;
      roofMat.opacity = rk * (isDark ? 0.045 : 0.055) * (1 - flat);
      roofEdgeMat.opacity = rk * 0.65 * (1 - flat);
      roof.visible = roofEdgeMat.opacity > 0.01;

      // Energy flow particles
      const po = easeOutCubic(seg(t, 2.9, 1.0)) * (1 - flat * 0.82);
      pMat.opacity = po * 0.78;
      for (let i = 0; i < PCOUNT; i++) {
        const s = pSeed[i];
        const u = (s.phase + idle * s.speed) % 1;
        const along = (u - 0.5) * 21;
        const wob = Math.sin(u * 5 + s.wob) * 0.5;
        pPos[i * 3] = diag.x * along + perp.x * (s.off + wob);
        pPos[i * 3 + 1] = s.y + Math.sin(u * Math.PI) * 0.6;
        pPos[i * 3 + 2] = diag.z * along + perp.z * (s.off + wob);
      }
      pGeo.attributes.position.needsUpdate = true;

      // Camera: responsive orbit in 3D (smooth auto-rotation on mobile/tablet), razor-true North-up in Blueprint
      const intro = easeInOutCubic(seg(t, 0, 3.4));
      if (isCompactScreen() && !reduceMotion && !orbit.dragging && viewModeRef.current === '3d' && t > 0.6 && idle - lastInteract > 1.6) {
        autoAz += dt * 0.28 * (1 - flat);
      }
      const sway = isCompactScreen() ? 0 : Math.sin(idle * 0.16) * 0.18 * (1 - flat);
      const baseAz = Math.PI / 4 + sway + autoAz + orbit.azOffset + pointer.sx * 0.22 * (1 - flat);
      const az = THREE.MathUtils.lerp(baseAz, 0, flat) + (1 - intro) * 0.75;
      const baseEl = THREE.MathUtils.clamp(0.58 + orbit.elOffset - pointer.sy * 0.09 * (1 - flat), 0.34, 1.15);
      const el = THREE.MathUtils.lerp(baseEl, 1.545, flat) + (1 - intro) * 0.18;
      const r = THREE.MathUtils.lerp(radius3D, radiusTop, flat) * (1 + (1 - intro) * 0.26);

      camera.position.set(
        target.x + Math.sin(az) * Math.cos(el) * r,
        target.y + Math.sin(el) * r,
        target.z + Math.cos(az) * Math.cos(el) * r
      );
      camera.lookAt(target);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', refreshBounds);
      mount.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      mount.removeEventListener('pointerleave', onLeave);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      if (io) io.disconnect();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      });
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [brand, accent, isDark, isTe]);

  if (webglFailed) return null;

  const glow = isDark ? 'rgba(235, 220, 195,0.11)' : 'rgba(122, 24, 43,0.075)';
  const barBg = isDark ? 'rgba(79, 21, 34, 0.86)' : 'rgba(255, 255, 255, 0.90)';
  const barBorder = isDark ? 'rgba(235, 220, 195, 0.25)' : 'rgba(122, 24, 43, 0.14)';
  const activeBg = isDark ? accent : brand;
  const activeFg = isDark ? '#3E0F1A' : '#FFFFFF';
  const inactiveFg = isDark ? '#CBD5E1' : '#52606D';

  const modeBtn = (id, label) => {
    const active = viewMode === id;
    return (
      <button
        type="button"
        onClick={() => setViewMode(id)}
        style={{
          border: 'none',
          cursor: 'pointer',
          padding: '6px 14px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 600,
          fontFamily: '"DM Sans", "Noto Sans Telugu", system-ui, sans-serif',
          background: active ? activeBg : 'transparent',
          color: active ? activeFg : inactiveFg,
          transition: 'background 180ms ease, color 180ms ease',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: typeof height === 'number' ? `clamp(340px, ${height}px, 82vh)` : height,
        minHeight: 340,
        background: `radial-gradient(ellipse 62% 56% at 50% 50%, ${glow}, transparent 72%)`,
        touchAction: 'pan-y',
        userSelect: 'none',
      }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Animated 3D model of a Vastu-compliant house" role="img" />

      {/* Clean Responsive View Switcher (works identically on desktop, tablet & mobile) */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 14,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: 3,
            borderRadius: 999,
            background: barBg,
            border: `1px solid ${barBorder}`,
            boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.4)' : '0 6px 20px rgba(62, 15, 26,0.09)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            pointerEvents: 'auto',
          }}
        >
          {modeBtn('3d', isTe ? '3D వీక్షణ' : '3D View')}
          {modeBtn('blueprint', isTe ? '2D బ్లూప్రింట్' : '2D Blueprint')}
        </div>
      </div>

      {/* Clamped Animated Hover / Tap Tooltip */}
      <style>{`
        @keyframes apTipSwap {
          0% { opacity: 0; transform: translateY(6px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
      <div
        ref={tooltipRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          pointerEvents: 'none',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform, opacity',
          width: 236,
          maxWidth: 'calc(100% - 24px)',
          background: isDark ? 'rgba(79, 21, 34, 0.96)' : 'rgba(255, 255, 255, 0.97)',
          border: `1px solid ${isDark ? 'rgba(235, 220, 195,0.38)' : '#D5C3AA'}`,
          borderTop: `2.5px solid ${accent}`,
          borderRadius: 10,
          padding: '11px 14px',
          boxShadow: isDark ? '0 16px 36px rgba(0,0,0,0.48)' : '0 14px 32px rgba(62, 15, 26,0.14)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          fontFamily: '"DM Sans", "Noto Sans Telugu", system-ui, sans-serif',
        }}
      >
        {hovered && (
          <div
            key={hovered.id}
            style={{
              animation: 'apTipSwap 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  background: hovered.color || accent,
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.22)' : 'rgba(122, 24, 43,0.18)'}`,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 10, fontWeight: 600, color: accent, fontFamily: '"IBM Plex Mono", monospace', letterSpacing: 0.45, textTransform: 'uppercase' }}>
                {hovered.zone}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: isDark ? '#EDF2F7' : '#141D26', marginBottom: 3, fontFamily: '"Lora", "Noto Sans Telugu", Georgia, serif' }}>
              {isTe ? hovered.te : hovered.en}
            </div>
            <div style={{ fontSize: 12, lineHeight: '17px', color: isDark ? '#94A3B8' : '#52606D' }}>
              {hovered.why}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
