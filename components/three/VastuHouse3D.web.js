import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/*
 * Interactive 3D hero for the website.
 *
 * Tells the product story in one scene:
 *   plot rises -> Vastu Purusha Mandala grid draws -> compass settles on North ->
 *   rooms drop into their Vastu zones -> walls rise -> glass roof lands ->
 *   energy particles flow in from the North-East (Ishanya) corner.
 * Scrolling flattens the house back into a top-down 2D blueprint, which is what
 * the planner produces. Hovering a room explains why it sits in that zone.
 */

const HALF = 6;
const WALL_H = 2.4;
const WALL_T = 0.18;
const LINES = [-6, -2, 2, 6]; // 3x3 zone boundaries (x: west->east, z: north->south)
const DOOR = 1.2;

// col: 0 = West, 1 = Centre, 2 = East | row: 0 = North, 1 = Centre, 2 = South
const ROOMS = [
  { id: 'guest', col: 0, row: 0, en: 'Guest Bedroom', te: 'అతిథి గది', zone: 'North-West · Vayu', why: 'Air zone: movement, guests and visitors.', color: '#CBD9C2' },
  { id: 'living', col: 1, row: 0, en: 'Living Hall', te: 'హాల్', zone: 'North · Kubera', why: 'Direction of wealth: open, welcoming spaces.', color: '#E8D6A4' },
  { id: 'pooja', col: 2, row: 0, en: 'Pooja Room', te: 'పూజ గది', zone: 'North-East · Ishanya', why: 'Sacred corner where positive energy enters the plot.', color: '#D6B154' },
  { id: 'dining', col: 0, row: 1, en: 'Dining', te: 'భోజన గది', zone: 'West · Varuna', why: 'Zone of gain and nourishment.', color: '#B9CDB0' },
  { id: 'centre', col: 1, row: 1, en: 'Brahmasthan', te: 'బ్రహ్మస్థానం', zone: 'Centre · Brahma', why: 'Keep the centre open, free of walls and weight.', color: null },
  { id: 'entrance', col: 2, row: 1, en: 'Entrance Foyer', te: 'ప్రవేశం', zone: 'East · Indra', why: 'Sunrise direction: the main door for new beginnings.', color: '#DCCDAF' },
  { id: 'master', col: 0, row: 2, en: 'Master Bedroom', te: 'మాస్టర్ బెడ్‌రూమ్', zone: 'South-West · Nairutya', why: 'Heavy, stable ground for the head of the house.', color: '#C9B593' },
  { id: 'store', col: 1, row: 2, en: 'Store & Bath', te: 'స్టోర్ & బాత్', zone: 'South · Yama', why: 'Suited to heavy storage and service rooms.', color: '#DED5C5' },
  { id: 'kitchen', col: 2, row: 2, en: 'Kitchen', te: 'వంటగది', zone: 'South-East · Agneya', why: 'Fire corner: the ideal place to cook.', color: '#DDAF95' },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, start, dur) => clamp01((t - start) / dur);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const INTRO_END = 5.2;

function makeLabelTexture(text, { fg, bg, border }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = '600 44px system-ui, -apple-system, "Segoe UI", "Noto Sans Telugu", sans-serif';
  const w = Math.min(500, ctx.measureText(text).width + 56);
  const x = (512 - w) / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, 24, w, 80, 40);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLetterTexture(letter, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// Unique wall segments on the 3x3 zone lines, with door gaps on inner walls
// and the main door on the East wall of the entrance foyer.
function buildWallSegments() {
  const segs = [];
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
  return segs;
}

export default function VastuHouse3D({ brand = '#1F3D2B', accent = '#C8A24A', isDark = false, language = 'en', height = 560 }) {
  const mountRef = useRef(null);
  const tooltipRef = useRef(null);
  const playedRef = useRef(false);
  const [hovered, setHovered] = useState(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const isTe = language === 'te';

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
    const target = new THREE.Vector3(0, -0.2, 0);

    const bg = new THREE.Color(isDark ? '#000000' : '#F3EDE2');
    const brandColor = new THREE.Color(brand);
    const accentColor = new THREE.Color(accent);

    // ---------- Lights ----------
    scene.add(new THREE.HemisphereLight(0xffffff, isDark ? 0x111122 : 0xe9dcc4, isDark ? 0.8 : 1.6));
    const sun = new THREE.DirectionalLight(0xfff3df, isDark ? 1.6 : 2.2);
    sun.position.set(10, 18, 6); // morning sun from the East
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const rim = new THREE.PointLight(accentColor, isDark ? 40 : 18, 30);
    rim.position.set(7, 4, -7); // warm glow at Ishanya (NE)
    scene.add(rim);

    // ---------- Ground shadow ----------
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ opacity: isDark ? 0.5 : 0.16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.62;
    ground.receiveShadow = true;
    scene.add(ground);

    // ---------- House group (everything that rises with the plot) ----------
    const house = new THREE.Group();
    scene.add(house);

    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(HALF * 2 + 0.8, 0.6, HALF * 2 + 0.8),
      new THREE.MeshStandardMaterial({ color: isDark ? '#1b1b22' : '#D9C9A8', roughness: 0.9 })
    );
    plot.position.y = -0.3;
    plot.receiveShadow = true;
    plot.castShadow = true;
    house.add(plot);

    // Mandala grid: 9x9 padas
    const gridMat = new THREE.LineBasicMaterial({ color: brandColor, transparent: true, opacity: 0 });
    const gridLines = [];
    for (let i = 0; i <= 9; i++) {
      const p = -HALF + (i * HALF * 2) / 9;
      [true, false].forEach((horizontal) => {
        const g = new THREE.BufferGeometry().setFromPoints(
          horizontal ? [new THREE.Vector3(-HALF, 0, 0), new THREE.Vector3(HALF, 0, 0)] : [new THREE.Vector3(0, 0, -HALF), new THREE.Vector3(0, 0, HALF)]
        );
        const line = new THREE.Line(g, gridMat);
        line.position.set(horizontal ? 0 : p, 0.012, horizontal ? p : 0);
        line.userData = { horizontal, delay: 0.7 + i * 0.07 };
        house.add(line);
        gridLines.push(line);
      });
    }

    // Room floor tiles + labels
    const tiles = [];
    const labels = [];
    const labelColors = isDark
      ? { fg: '#F9FAFB', bg: 'rgba(18,18,18,0.88)', border: 'rgba(251,191,36,0.55)' }
      : { fg: '#1F3D2B', bg: 'rgba(251,248,242,0.95)', border: 'rgba(31,61,43,0.25)' };
    ROOMS.forEach((room, i) => {
      const x0 = LINES[room.col];
      const z0 = LINES[room.row];
      const cx = x0 + 2;
      const cz = z0 + 2;
      let tile;
      if (room.color) {
        const c = new THREE.Color(room.color);
        if (isDark) c.lerp(bg, 0.6);
        tile = new THREE.Mesh(
          new THREE.PlaneGeometry(3.8, 3.8),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: accentColor, emissiveIntensity: 0 })
        );
      } else {
        // Brahmasthan: open courtyard with a glowing ring
        tile = new THREE.Mesh(
          new THREE.RingGeometry(1.1, 1.35, 64),
          new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.6, side: THREE.DoubleSide })
        );
      }
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(cx, 0.025, cz);
      tile.receiveShadow = true;
      tile.scale.setScalar(0.001);
      tile.userData = { room, delay: 1.5 + i * 0.12, hover: 0 };
      house.add(tile);
      tiles.push(tile);

      const tex = makeLabelTexture(isTe ? room.te : room.en, labelColors);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
      sprite.scale.set(3.6, 0.9, 1);
      const baseY = room.color ? WALL_H + 0.9 : 1.3;
      sprite.position.set(cx, baseY, cz);
      sprite.userData = { baseY, delay: 2.2 + i * 0.1 };
      sprite.renderOrder = 10;
      house.add(sprite);
      labels.push(sprite);
    });

    // Brahmasthan light column
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 6, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    beam.position.y = 3;
    house.add(beam);

    // Walls
    const wallGeo = new THREE.BoxGeometry(1, 1, 1);
    const wallMat = new THREE.MeshStandardMaterial({ color: isDark ? '#2B2B35' : '#FBF6EC', roughness: 0.6 });
    const capMat = new THREE.MeshStandardMaterial({ color: brandColor, roughness: 0.4, emissive: brandColor, emissiveIntensity: isDark ? 0.35 : 0.05 });
    const walls = [];
    buildWallSegments().forEach((s) => {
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
      cap.scale.set(sx + 0.02, 0.06, sz + 0.02);
      cap.position.set(x, 0, z);
      // Build order: heavy South-West first, light North-East last (Vastu practice)
      const order = (x - z + 12) / 24; // 0 at SW .. 1 at NE
      wall.userData = { delay: 2.6 + order * 1.2 };
      house.add(wall);
      house.add(cap);
      walls.push({ wall, cap });
    });

    // Glass roof
    const roofMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, roughness: 0.1, metalness: 0.1, depthWrite: false });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.5, 0.1, HALF * 2 + 0.5), roofMat);
    const roofEdgeMat = new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0 });
    const roofEdges = new THREE.LineSegments(new THREE.EdgesGeometry(roof.geometry), roofEdgeMat);
    roof.add(roofEdges);
    house.add(roof);

    // ---------- Compass ring ----------
    const compass = new THREE.Group();
    compass.position.y = -0.58;
    scene.add(compass);
    const ringMat = new THREE.MeshBasicMaterial({ color: brandColor, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(9.3, 9.42, 160), ringMat);
    ring.rotation.x = -Math.PI / 2;
    compass.add(ring);
    const tickMat = new THREE.MeshBasicMaterial({ color: brandColor, transparent: true, opacity: 0 });
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 9 === 0;
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.06, major ? 0.7 : 0.32), tickMat);
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      const r = major ? 8.95 : 9.1;
      tick.position.set(Math.sin(a) * r, 0.002, -Math.cos(a) * r);
      compass.add(tick);
    }
    const letterSprites = [];
    [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]].forEach(([l, a]) => {
      const color = l === 'N' ? (isDark ? '#FBBF24' : '#B5452B') : isDark ? '#E5E7EB' : '#1F3D2B';
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLetterTexture(l, color), transparent: true, opacity: 0, depthWrite: false }));
      s.scale.set(1.2, 1.2, 1);
      s.position.set(Math.sin(a) * 10.4, 0.6, -Math.cos(a) * 10.4);
      compass.add(s);
      letterSprites.push(s);
    });

    // ---------- Energy particles: NE -> SW ----------
    const PCOUNT = 380;
    const pPos = new Float32Array(PCOUNT * 3);
    const pSeed = [];
    for (let i = 0; i < PCOUNT; i++) {
      pSeed.push({ phase: Math.random(), speed: 0.05 + Math.random() * 0.08, off: (Math.random() - 0.5) * 9, y: 0.3 + Math.random() * 3.2, wob: Math.random() * Math.PI * 2 });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: accentColor,
      size: 0.22,
      map: makeDotTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);
    const diag = new THREE.Vector3(-1, 0, 1).normalize(); // NE -> SW
    const perp = new THREE.Vector3(1, 0, 1).normalize();

    // ---------- Sizing ----------
    let radius = 28;
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      radius = Math.max(30, 12.2 / Math.tan(hHalf));
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(mount);
    else window.addEventListener('resize', resize);

    // ---------- Input ----------
    const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false, ndc: new THREE.Vector2(), clientX: 0, clientY: 0 };
    const onMove = (e) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointer.inside = pointer.x >= -1 && pointer.x <= 1 && pointer.y >= -1 && pointer.y <= 1;
      pointer.ndc.set(pointer.x, -pointer.y);
      pointer.clientX = e.clientX - rect.left;
      pointer.clientY = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    mount.addEventListener('pointerleave', onLeave);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0 })
      : null;
    if (io) io.observe(mount);

    // The page scrolls inside a container, so flatten relative to its top edge
    let scrollParent = null;
    for (let el = mount.parentElement; el && el !== document.body; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') { scrollParent = el; break; }
    }

    // ---------- Loop ----------
    const raycaster = new THREE.Raycaster();
    let t = playedRef.current || reduceMotion ? INTRO_END + 1 : 0;
    let idle = 0;
    let scrollP = 0;
    let hoveredId = null;
    let last = performance.now();
    let raf = 0;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible) return;
      t += dt;
      if (t > INTRO_END) playedRef.current = true;
      if (!reduceMotion) idle += dt;

      // Scroll progress: 0 while the stage sits in view, 1 once it has mostly scrolled past
      const rect = mount.getBoundingClientRect();
      const viewTop = scrollParent ? scrollParent.getBoundingClientRect().top : 0;
      const rawP = clamp01((viewTop + 40 - rect.top) / (rect.height * 0.75));
      scrollP += (rawP - scrollP) * Math.min(1, dt * 6);
      const flat = easeInOutCubic(scrollP);

      pointer.sx += ((pointer.inside ? pointer.x : 0) - pointer.sx) * Math.min(1, dt * 3);
      pointer.sy += ((pointer.inside ? pointer.y : 0) - pointer.sy) * Math.min(1, dt * 3);

      // Plot rise
      const rise = easeOutBack(seg(t, 0, 1.1));
      house.position.y = -5 * (1 - rise);
      house.rotation.y = (1 - easeOutCubic(seg(t, 0, 2.2))) * -0.9;

      // Grid draw
      gridMat.opacity = 0.18 + 0.12 * seg(t, 0.7, 1) + flat * 0.4;
      gridLines.forEach((line) => {
        const k = easeOutCubic(seg(t, line.userData.delay, 0.6)) || 0.0001;
        if (line.userData.horizontal) line.scale.set(k, 1, 1);
        else line.scale.set(1, 1, k);
      });

      // Compass: spin and settle on North
      const cs = seg(t, 0.4, 2.4);
      compass.rotation.y = (1 - easeOutCubic(cs)) * Math.PI * 3;
      const co = easeOutCubic(seg(t, 0.4, 0.8));
      ringMat.opacity = co * 0.55;
      tickMat.opacity = co * 0.45;
      letterSprites.forEach((s) => { s.material.opacity = co; });

      // Tiles + hover
      raycaster.setFromCamera(pointer.ndc, camera);
      let newHover = null;
      if (pointer.inside && t > 2.6) {
        const hit = raycaster.intersectObjects(tiles, false)[0];
        if (hit) newHover = hit.object.userData.room.id;
      }
      if (newHover !== hoveredId) {
        hoveredId = newHover;
        setHovered(newHover ? ROOMS.find((r) => r.id === newHover) : null);
        mount.style.cursor = newHover ? 'pointer' : 'default';
      }
      if (tooltipRef.current && hoveredId) {
        tooltipRef.current.style.transform = `translate(${pointer.clientX + 16}px, ${pointer.clientY + 16}px)`;
      }
      tiles.forEach((tile) => {
        const d = tile.userData;
        const k = Math.max(0.001, easeOutBack(seg(t, d.delay, 0.6)));
        d.hover += ((d.room.id === hoveredId ? 1 : 0) - d.hover) * Math.min(1, dt * 10);
        tile.scale.setScalar(k * (1 + d.hover * 0.04));
        tile.position.y = 0.025 + d.hover * 0.12;
        if (d.room.color) tile.material.emissiveIntensity = d.hover * 0.35;
        else tile.material.emissiveIntensity = 0.5 + Math.sin(idle * 2.2) * 0.3;
      });

      // Walls rise (and sink back to a plan view on scroll)
      const wallFlat = 1 - flat * 0.92;
      walls.forEach(({ wall, cap }) => {
        const k = easeOutCubic(seg(t, wall.userData.delay, 0.7));
        const h = Math.max(0.001, WALL_H * k * wallFlat);
        wall.scale.y = h;
        wall.position.y = h / 2;
        cap.position.y = h + 0.03;
        cap.visible = k > 0.01;
      });

      // Labels float above rooms
      labels.forEach((s) => {
        const k = easeOutCubic(seg(t, s.userData.delay + 1.2, 0.6));
        s.material.opacity = k;
        const baseY = s.userData.baseY * wallFlat + 0.6 * flat;
        s.position.y = baseY + Math.sin(idle * 1.4 + s.position.x) * 0.08;
      });

      // Brahmasthan beam
      beam.material.opacity = easeOutCubic(seg(t, 3.4, 1)) * (0.07 + Math.sin(idle * 2.2) * 0.03) * (1 - flat);

      // Roof: drops in, lifts away when flattening
      const rk = easeOutCubic(seg(t, 3.9, 0.9));
      roof.position.y = WALL_H + 0.05 + (1 - rk) * 7 + flat * 6;
      roofMat.opacity = rk * (isDark ? 0.04 : 0.06) * (1 - flat);
      roofEdgeMat.opacity = rk * 0.8 * (1 - flat);
      roof.visible = roofEdgeMat.opacity > 0.01;

      // Particles
      const po = easeOutCubic(seg(t, 3.2, 1.2)) * (1 - flat * 0.6);
      pMat.opacity = po * 0.9;
      for (let i = 0; i < PCOUNT; i++) {
        const s = pSeed[i];
        const u = (s.phase + idle * s.speed) % 1; // 0 at NE edge -> 1 at SW edge
        const along = (u - 0.5) * 22;
        const wob = Math.sin(u * 6 + s.wob) * 0.6;
        pPos[i * 3] = diag.x * along + perp.x * (s.off + wob);
        pPos[i * 3 + 1] = s.y + Math.sin(u * Math.PI) * 0.8;
        pPos[i * 3 + 2] = diag.z * along + perp.z * (s.off + wob);
      }
      pGeo.attributes.position.needsUpdate = true;

      // Camera: cinematic sweep in, idle sway, mouse parallax, top-down on scroll
      const intro = easeInOutCubic(seg(t, 0, 4.2));
      const sway = Math.sin(idle * 0.18) * 0.28;
      // Blueprint view turns North-up (camera due South)
      const az = THREE.MathUtils.lerp(Math.PI / 4 + sway + pointer.sx * 0.35, 0, flat) + (1 - intro) * 1.4;
      const el = THREE.MathUtils.lerp(0.62, 1.48, flat) + (1 - intro) * 0.25 - pointer.sy * 0.12 * (1 - flat);
      const r = radius * (1 + (1 - intro) * 0.45) * (1 + flat * 0.05);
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
      window.removeEventListener('pointermove', onMove);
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
      renderer.forceContextLoss(); // free the GPU context now, not at GC
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [brand, accent, isDark, isTe]);

  const glow = isDark ? 'rgba(251,191,36,0.10)' : 'rgba(31,61,43,0.10)';
  const pill = {
    background: isDark ? 'rgba(18,18,18,0.85)' : 'rgba(251,248,242,0.92)',
    border: `1px solid ${isDark ? '#2D2D2D' : '#E2D7C3'}`,
    color: isDark ? '#D1D5DB' : '#1F3D2B',
    borderRadius: 999,
    padding: '6px 12px',
    fontSize: 12,
    fontWeight: 600,
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    backdropFilter: 'blur(6px)',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
  };

  if (webglFailed) return null;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        background: `radial-gradient(ellipse 60% 55% at 50% 55%, ${glow}, transparent 70%)`,
        touchAction: 'pan-y',
      }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Animated 3D model of a Vastu-compliant house" role="img" />

      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, flexWrap: 'wrap', pointerEvents: 'none' }}>
        <span style={pill}>{isTe ? 'గదిపై హోవర్ చేయండి' : 'Hover a room to see its Vastu zone'}</span>
        <span style={pill}>{isTe ? 'స్క్రోల్ చేస్తే 2D బ్లూప్రింట్' : 'Scroll to flatten into a 2D blueprint'}</span>
      </div>

      <div
        ref={tooltipRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          pointerEvents: 'none',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.18s ease',
          maxWidth: 240,
          background: isDark ? '#121212' : '#FBF8F2',
          border: `1px solid ${isDark ? '#3a3a3a' : '#E2D7C3'}`,
          borderRadius: 12,
          padding: '10px 12px',
          boxShadow: '0 12px 32px rgba(31,61,43,0.18)',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        {hovered && (
          <>
            <div style={{ fontSize: 11, fontWeight: 700, color: brand, letterSpacing: 0.3, marginBottom: 2 }}>{hovered.zone}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#F9FAFB' : '#1E2A22', marginBottom: 4 }}>{isTe ? hovered.te : hovered.en}</div>
            <div style={{ fontSize: 12.5, lineHeight: '18px', color: isDark ? '#9CA3AF' : '#5F6A5E' }}>{hovered.why}</div>
          </>
        )}
      </div>
    </div>
  );
}
