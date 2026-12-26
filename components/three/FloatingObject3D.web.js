import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/*
 * Crafted 3D architectural instruments for the landing page:
 *   compass - Swiss-style brass Vastu surveying compass with 32-point painted rose & glass lens
 *   grid    - Beveled Vastu Purusha Mandala tiles rippling radially around a glowing Brahmasthan
 *   gyro    - Graduated brass armillary sphere with orbiting Aya/Vyaya/Yoni spheres
 *   doc     - Fanned architectural blueprint folio with crisp mini floor plan & brass binder clip
 * Preserves exact smooth cursor-tracking tilt and pauses automatically when off-screen.
 */

const BRASS = '#C89B45';
const BRASS_DARK = '#9C752C';

function brassMat(color = BRASS, roughness = 0.24) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.88, roughness });
}

function makeCompassDialTexture({ ink = '#7A182B', dial = '#FAF8F3', accent = BRASS, north = '#B84230' }) {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Smooth matte enamel face
  ctx.fillStyle = dial;
  ctx.fillRect(0, 0, size, size);

  // Delicate radial shading around the inner bezel edge
  const edge = ctx.createRadialGradient(cx, cy, 175, cx, cy, 256);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);

  // Outer brass chapter track & thin inner ring
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 168, 0, Math.PI * 2);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Minimal hairline cardinal crosshair
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 148); ctx.lineTo(cx, cy + 148);
  ctx.moveTo(cx - 148, cy); ctx.lineTo(cx + 148, cy);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Razor-sharp precision degree ticks (60 crisp ticks)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isCardinal = i % 15 === 0;
    const isMajor = i % 5 === 0;
    const rOut = 222;
    const rIn = isCardinal ? 196 : isMajor ? 204 : 212;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.strokeStyle = i === 0 ? north : (isCardinal ? accent : ink);
    ctx.lineWidth = isCardinal ? 4.5 : isMajor ? 2.4 : 1.2;
    ctx.globalAlpha = isCardinal ? 1 : isMajor ? 0.65 : 0.35;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Clean architectural cardinal letters (N, E, S, W)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "IBM Plex Mono", "DM Sans", sans-serif';
  [
    ['N', -Math.PI / 2, north],
    ['E', 0, ink],
    ['S', Math.PI / 2, ink],
    ['W', Math.PI, ink],
  ].forEach(([txt, a, color]) => {
    const r = 132;
    ctx.fillStyle = color;
    ctx.fillText(txt, cx + Math.cos(a) * r, cy + Math.sin(a) * r + 2);
  });

  // Subtle brass index dots at intercardinals (NE, SE, SW, NW)
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 4 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 132, cy + Math.sin(a) * 132, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildCompass({ green, beige, isDark }) {
  const g = new THREE.Group();

  // Sleek lathe-turned rounded machined brass case (single continuous luxury profile)
  const profile = [
    new THREE.Vector2(0, -0.18),
    new THREE.Vector2(1.22, -0.18),
    new THREE.Vector2(1.36, -0.12),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.40, 0.14),
    new THREE.Vector2(1.32, 0.22),
    new THREE.Vector2(1.21, 0.22),
    new THREE.Vector2(1.18, 0.11),
    new THREE.Vector2(0, 0.11),
  ];
  const casing = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 80),
    new THREE.MeshStandardMaterial({
      color: isDark ? '#CBD5E1' : '#243B53',
      metalness: isDark ? 0.85 : 0.72,
      roughness: 0.26,
    })
  );
  g.add(casing);

  // Subtle recessed dark-slate shadow groove on outer wall
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.405, 0.018, 12, 80),
    new THREE.MeshStandardMaterial({
      color: isDark ? '#627D98' : '#102A43',
      metalness: 0.65,
      roughness: 0.35,
    })
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.02;
  g.add(band);

  // Clean high-contrast enamel dial face (sleek slate & silver, zero muddy gold)
  const dialTex = makeCompassDialTexture({
    ink: isDark ? '#E2ECF5' : '#7A182B',
    dial: isDark ? '#0E1C2B' : '#FAF9F6',
    accent: isDark ? '#94A3B8' : '#334E68',
    north: '#C24130',
  });
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(1.185, 80),
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.65, metalness: 0.02 })
  );
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.118;
  g.add(face);

  // Ultra-clean tapered architectural magnetic needle (slight elevation over dial)
  const needle = new THREE.Group();
  needle.position.y = 0.165;

  const makeTip = (len, width, color) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, len);
    shape.lineTo(width, 0);
    shape.lineTo(-width, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    geo.center();
    geo.rotateX(-Math.PI / 2);
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness: 0.28, roughness: 0.24 }));
  };

  const north = makeTip(0.86, 0.095, '#C24130');
  north.position.z = -0.43;
  const south = makeTip(0.86, 0.095, isDark ? '#CBD5E1' : '#7A182B');
  south.rotation.y = Math.PI;
  south.position.z = 0.43;

  // Machined brushed steel central pivot cap
  const hubRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.125, 0.048, 36),
    new THREE.MeshStandardMaterial({ color: isDark ? '#CBD5E1' : '#486581', metalness: 0.85, roughness: 0.22 })
  );
  const hubPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 24, 24),
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', metalness: 0.9, roughness: 0.16 })
  );
  hubPin.position.y = 0.024;
  needle.add(north, south, hubRing, hubPin);
  g.add(needle);

  // Crisp brushed silver top bezel highlight ring
  const bevel = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.018, 12, 80),
    new THREE.MeshStandardMaterial({ color: isDark ? '#E2E8F0' : '#BCCCDC', metalness: 0.9, roughness: 0.18 })
  );
  bevel.rotation.x = Math.PI / 2;
  bevel.position.y = 0.22;
  g.add(bevel);

  // Upright showcase angle so dial & needle read effortlessly while maintaining 3D depth
  g.rotation.x = 0.68;

  return {
    group: g,
    update(t) {
      // Smooth damped magnetic settle onto North, then calm alive float
      needle.rotation.y = Math.sin(t * 2.1) * 0.85 * Math.exp(-t * 0.55) + Math.sin(t * 0.8) * 0.04;
      g.rotation.z = Math.sin(t * 0.5) * 0.025;
    },
  };
}

function buildGrid({ green, beige, isDark }) {
  const g = new THREE.Group();
  const baseColor = isDark ? '#4F1522' : '#7A182B';
  const palette = isDark
    ? ['#802033', '#2A4E6E', '#395E7C', '#243E57', BRASS, '#30506C', '#1A3147', '#2B4C6A', '#3D6282']
    : ['#1F3B57', '#35597A', '#557A96', '#D4CCB8', BRASS, '#C8BBA0', '#274766', '#466A87', '#7A182B'];

  const tiles = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const isCentre = i === 4;
      const mat = isCentre
        ? brassMat('#EBDCC3', 0.18)
        : new THREE.MeshStandardMaterial({ color: palette[i], roughness: 0.36, metalness: 0.22 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1, 0.74), mat);
      m.position.set((c - 1) * 0.84, 0, (r - 1) * 0.84);
      const dist = Math.hypot(c - 1, r - 1);
      m.userData = { dist, isCentre };

      // Crisp chamfered brass trim on top of each tile
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(m.geometry),
        new THREE.LineBasicMaterial({ color: isCentre ? '#FFF3C4' : (isDark ? '#7EA6CE' : '#FFFFFF'), transparent: true, opacity: isCentre ? 0.85 : 0.35 })
      );
      m.add(edge);
      g.add(m);
      tiles.push(m);
    }
  }

  // Architectural plinth with brass inlay frame
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 0.14, 2.86),
    new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.55, metalness: 0.25 })
  );
  plinth.position.y = -0.07;
  g.add(plinth);

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.96, 0.04, 2.96)),
    new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.8 })
  );
  frame.position.y = 0.01;
  g.add(frame);

  // Delicate floating brass ring orbiting above Brahmasthan
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 12, 64), brassMat('#E5C57B', 0.15));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.25;
  g.add(halo);

  g.rotation.x = 0.62;
  g.rotation.y = Math.PI / 4;

  return {
    group: g,
    update(t) {
      tiles.forEach((m) => {
        const wave = Math.sin(t * 2.0 - m.userData.dist * 1.15) * 0.5 + 0.5;
        const h = m.userData.isCentre ? 0.65 + wave * 0.5 : 0.24 + wave * 0.72;
        m.scale.y = h;
        m.position.y = h / 2;
      });
      halo.position.y = 1.38 + Math.sin(t * 2.0) * 0.1;
      halo.rotation.z = t * 0.4;
      g.rotation.y = Math.PI / 4 + t * 0.24;
    },
  };
}

function buildGyro({ green, isDark }) {
  const g = new THREE.Group();
  const slateColor = isDark ? '#5C85AD' : '#7A182B';
  const rings = [
    { r: 1.28, tube: 0.044, mat: brassMat(BRASS, 0.18) },
    { r: 1.02, tube: 0.038, mat: new THREE.MeshStandardMaterial({ color: slateColor, metalness: 0.55, roughness: 0.28 }) },
    { r: 0.76, tube: 0.032, mat: brassMat('#E2C06E', 0.16) },
  ].map(({ r, tube, mat }) => {
    const ring = new THREE.Group();
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 18, 96), mat));
    // Subtle precision vernier beads on each ring
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.SphereGeometry(tube * 1.35, 12, 12), brassMat('#F0D48C', 0.15));
      tick.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      ring.add(tick);
    }
    g.add(ring);
    return ring;
  });

  // Central spindle axis
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.3, 12), brassMat(BRASS_DARK, 0.22));
  axis.rotation.z = Math.PI / 6;
  g.add(axis);

  // Faceted architectural crystal core
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({ color: green || '#7A182B', roughness: 0.22, metalness: 0.55, flatShading: true })
  );
  core.add(new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry), new THREE.LineBasicMaterial({ color: '#E8C97E', transparent: true, opacity: 0.8 })));
  g.add(core);

  // Orbiting Aya, Vyaya, Yoni nodes
  const beads = [0, 1, 2].map(() => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 20), brassMat('#F0D48C', 0.12));
    g.add(b);
    return b;
  });

  return {
    group: g,
    update(t) {
      rings[0].rotation.set(t * 0.45, t * 0.28, 0.15);
      rings[1].rotation.set(Math.PI / 2 + Math.sin(t * 0.5) * 0.2, t * 0.65, t * 0.18);
      rings[2].rotation.set(t * 0.72, Math.PI / 3, t * 0.42);
      core.rotation.set(t * 0.35, t * 0.6, 0);
      beads.forEach((b, i) => {
        const a = t * (0.95 + i * 0.28) + (i * Math.PI * 2) / 3;
        b.position.set(Math.cos(a) * 1.06, Math.sin(a * 0.8 + i) * 0.38, Math.sin(a) * 1.06);
      });
    },
  };
}

function makePageTexture({ ink = '#7A182B', paper = '#FCFBF8', accent = BRASS }) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 412;
  const ctx = c.getContext('2d');

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 320, 412);

  // Subtle blueprint drafting grid inside page
  ctx.strokeStyle = 'rgba(122, 24, 43,0.06)';
  ctx.lineWidth = 1;
  for (let x = 20; x < 300; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 385); ctx.stroke();
  }
  for (let y = 60; y < 390; y += 20) {
    ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(300, y); ctx.stroke();
  }

  // Outer drafting border
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(16, 16, 288, 380);

  // Title header block
  ctx.fillStyle = ink;
  ctx.fillRect(16, 16, 288, 46);
  ctx.fillStyle = accent;
  ctx.fillRect(32, 33, 86, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(228, 35, 58, 7);

  // Mini precision floor plan
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 86, 236, 174);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 86); ctx.lineTo(120, 260);
  ctx.moveTo(198, 86); ctx.lineTo(198, 260);
  ctx.moveTo(42, 166); ctx.lineTo(278, 166);
  ctx.stroke();

  // Brass NE highlight corner (Pooja / Ishanya)
  ctx.fillStyle = 'rgba(200,155,69,0.42)';
  ctx.fillRect(200, 88, 76, 76);

  // Subtle floor plan dimension lines
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(42, 278); ctx.lineTo(278, 278);
  ctx.moveTo(42, 272); ctx.lineTo(42, 284);
  ctx.moveTo(278, 272); ctx.lineTo(278, 284);
  ctx.stroke();

  // Structured specification summary rows
  ctx.fillStyle = 'rgba(122, 24, 43,0.22)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(42, 304 + i * 20, i === 3 ? 132 : 236 - i * 18, 7);
  }
  ctx.fillStyle = accent;
  ctx.fillRect(42, 304, 40, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildDoc({ green, isDark }) {
  const g = new THREE.Group();
  const ink = isDark ? '#7A182B' : (green || '#7A182B');
  const tex = makePageTexture({ ink, paper: '#FCFBF8', accent: BRASS });
  const edge = new THREE.MeshStandardMaterial({ color: '#E6DEC8', roughness: 0.72 });

  const pages = [0, 1, 2].map((i) => {
    const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.04 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.0, 0.032), [edge, edge, edge, edge, front, edge]);
    const pivot = new THREE.Group();
    pivot.position.set(-0.78, 0, -i * 0.095);
    m.position.x = 0.78;
    pivot.add(m);
    g.add(pivot);
    return pivot;
  });

  // Sculpted brushed-brass drafting binder clip
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.14), brassMat(BRASS, 0.2));
  clip.position.set(0, 1.01, 0.02);
  g.add(clip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 32, Math.PI), brassMat('#E8C97E', 0.16));
  handle.position.set(0, 1.08, 0.02);
  g.add(handle);

  g.rotation.set(-0.14, -0.42, 0.04);

  return {
    group: g,
    update(t) {
      const open = (Math.sin(t * 1.1) * 0.5 + 0.5) * 0.58;
      pages.forEach((p, i) => {
        p.rotation.y = -open * (2 - i) * 0.44;
      });
      g.position.y = Math.sin(t * 1.25) * 0.06;
    },
  };
}

const BUILDERS = { compass: buildCompass, grid: buildGrid, gyro: buildGyro, doc: buildDoc };

export default function FloatingObject3D({ kind = 'compass', size = 96, height, green = '#7A182B', beige = '#F2E9DA', isDark = false, style }) {
  const mountRef = useRef(null);
  const h = height || size;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof window === 'undefined') return undefined;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(mount.clientWidth || size, mount.clientHeight || h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, (mount.clientWidth || size) / (mount.clientHeight || h), 0.1, 50);
    camera.position.set(0, 0, kind === 'doc' ? 5.6 : kind === 'compass' ? 6.4 : 6.1);

    // Neutral cool studio lighting for crisp titanium/slate metal (zero yellow tint on compass)
    scene.add(new THREE.HemisphereLight(0xffffff, isDark ? 0x1e293b : 0x64748b, isDark ? 1.4 : 1.75));
    const key = new THREE.DirectionalLight(0xffffff, kind === 'compass' ? 2.5 : 2.6);
    key.position.set(3.5, 4.5, 5.5);
    scene.add(key);
    const fill = new THREE.PointLight(kind === 'compass' ? 0xdbeafe : 0xe5c57b, 14, 22);
    fill.position.set(-3.5, -1.5, 3.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xc9dceb, isDark ? 1.6 : 1.0);
    rim.position.set(-3, 4, -4);
    scene.add(rim);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(kind === 'compass' ? (isDark ? '#334155' : '#E2E8F0') : (isDark ? '#26384c' : '#ECE6DA'));
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTex;

    const obj = (BUILDERS[kind] || buildCompass)({ green, beige, isDark });
    const holder = new THREE.Group();
    holder.add(obj.group);
    scene.add(holder);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.02 }) : null;
    if (io) io.observe(mount);

    // Exact smooth cursor tracking (skipped when off-screen for zero scroll lag!)
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e) => {
      if (!visible) return;
      const r = mount.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / Math.max(200, r.width * 2);
      const ny = (e.clientY - (r.top + r.height / 2)) / Math.max(200, r.height * 2);
      pointer.x = Math.max(-1, Math.min(1, nx));
      pointer.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const resize = () => {
      const w = mount.clientWidth || size;
      const hh = mount.clientHeight || h;
      renderer.setSize(w, hh, false);
      camera.aspect = w / hh;
      camera.updateProjectionMatrix();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(mount);

    let t = reduceMotion ? 8 : 0;
    let last = performance.now();
    let raf = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible) return;
      if (!reduceMotion) t += dt;
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 4);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 4);
      obj.update(t);
      holder.rotation.y = pointer.sx * 0.7;
      holder.rotation.x = pointer.sy * 0.5;
      holder.position.y = reduceMotion ? 0 : Math.sin(t * 1.2) * 0.07;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [kind, green, beige, isDark]);

  return <div ref={mountRef} role="img" aria-label={`3D ${kind}`} style={{ width: size, height: h, ...style }} />;
}
