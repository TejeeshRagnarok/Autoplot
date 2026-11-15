import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/*
 * Small animated 3D objects tied to what the site does:
 *   compass - brass Vastu compass, needle swings and settles on North
 *   grid    - 3x3 Vastu mandala tiles rising in a wave (auto-layout)
 *   gyro    - armillary rings turning around a centre (Aya-Vyaya maths)
 *   doc     - stack of blueprint report pages fanning open (PDF reports)
 * Each object leans toward the pointer and pauses when off-screen.
 */

const BRASS = '#C8A24A';

function brassMat(color = BRASS) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.28 });
}

function buildCompass({ green, beige }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 0.22, 64), brassMat());
  g.add(body);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.03, 64), new THREE.MeshStandardMaterial({ color: beige, roughness: 0.7 }));
  face.position.y = 0.12;
  g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 16, 80), brassMat('#B38D33'));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.14;
  g.add(rim);
  // 8 direction points (Vastu's eight directions)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const major = i % 2 === 0;
    const pt = new THREE.Mesh(
      new THREE.ConeGeometry(major ? 0.14 : 0.09, major ? 0.62 : 0.4, 4),
      new THREE.MeshStandardMaterial({ color: major ? green : '#8A9A86', roughness: 0.5 })
    );
    pt.rotation.z = -Math.PI / 2;
    const holder = new THREE.Group();
    holder.rotation.y = -a;
    pt.position.set(major ? 0.72 : 0.68, 0.15, 0);
    pt.scale.y = 1;
    holder.add(pt);
    g.add(holder);
  }
  const needle = new THREE.Group();
  needle.position.y = 0.24;
  const north = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 4), new THREE.MeshStandardMaterial({ color: '#B5452B', roughness: 0.4 }));
  north.rotation.x = -Math.PI / 2;
  north.position.z = -0.42;
  const south = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 4), new THREE.MeshStandardMaterial({ color: green, roughness: 0.4 }));
  south.rotation.x = Math.PI / 2;
  south.position.z = 0.42;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), brassMat());
  needle.add(north, south, pin);
  g.add(needle);
  g.rotation.x = 0.95;
  return {
    group: g,
    update(t) {
      // swing with decay, then a gentle living wobble
      needle.rotation.y = Math.sin(t * 2.4) * 1.2 * Math.exp(-t * 0.45) + Math.sin(t * 0.9) * 0.06;
      g.rotation.z = Math.sin(t * 0.5) * 0.08;
    },
  };
}

function buildGrid({ green, beige }) {
  const g = new THREE.Group();
  const shades = ['#2F5D3F', '#4C7A55', '#6E9468', '#C9B593', BRASS, '#D9C9A8', '#3E6B4A', '#A9B8A4', '#1F3D2B'];
  const tiles = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const isCentre = i === 4;
      const mat = isCentre ? brassMat() : new THREE.MeshStandardMaterial({ color: shades[i], roughness: 0.55 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1, 0.78), mat);
      m.position.set((c - 1) * 0.86, 0, (r - 1) * 0.86);
      m.userData.phase = (r + c) * 0.55;
      g.add(m);
      tiles.push(m);
    }
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.8), new THREE.MeshStandardMaterial({ color: beige, roughness: 0.8 }));
  base.position.y = -0.06;
  g.add(base);
  g.rotation.x = 0.62;
  g.rotation.y = Math.PI / 4;
  return {
    group: g,
    update(t) {
      tiles.forEach((m) => {
        const h = 0.25 + (Math.sin(t * 1.8 - m.userData.phase) * 0.5 + 0.5) * 0.75;
        m.scale.y = h;
        m.position.y = h / 2;
      });
      g.rotation.y = Math.PI / 4 + t * 0.25;
    },
  };
}

function buildGyro({ green }) {
  const g = new THREE.Group();
  const rings = [1.25, 1.0, 0.76].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 16, 96), i === 1 ? new THREE.MeshStandardMaterial({ color: green, metalness: 0.4, roughness: 0.35 }) : brassMat());
    g.add(m);
    return m;
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ color: green, roughness: 0.3, metalness: 0.3, flatShading: true }));
  g.add(core);
  // orbiting beads = the Aya, Vyaya, Yoni values
  const beads = [0, 1, 2].map(() => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), brassMat('#E2C277'));
    g.add(b);
    return b;
  });
  return {
    group: g,
    update(t) {
      rings[0].rotation.set(t * 0.6, t * 0.3, 0);
      rings[1].rotation.set(Math.PI / 2, t * 0.8, t * 0.2);
      rings[2].rotation.set(t * 0.9, Math.PI / 3, t * 0.5);
      core.rotation.set(t * 0.4, t * 0.7, 0);
      beads.forEach((b, i) => {
        const a = t * (1.1 + i * 0.35) + (i * Math.PI * 2) / 3;
        b.position.set(Math.cos(a) * 1.0, Math.sin(a * 0.7) * 0.4, Math.sin(a) * 1.0);
      });
    },
  };
}

function makePageTexture(green) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 330;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FBF8F2';
  ctx.fillRect(0, 0, 256, 330);
  ctx.fillStyle = green;
  ctx.fillRect(0, 0, 256, 46);
  ctx.fillStyle = BRASS;
  ctx.fillRect(18, 16, 70, 14);
  // mini floor plan
  ctx.strokeStyle = green;
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 70, 200, 150);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(95, 70); ctx.lineTo(95, 220);
  ctx.moveTo(160, 70); ctx.lineTo(160, 220);
  ctx.moveTo(28, 140); ctx.lineTo(228, 140);
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,162,74,0.45)';
  ctx.fillRect(162, 72, 64, 66);
  ctx.fillStyle = '#C9B593';
  for (let i = 0; i < 4; i++) ctx.fillRect(28, 242 + i * 20, 200 - i * 34, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildDoc({ green }) {
  const g = new THREE.Group();
  const tex = makePageTexture(green);
  const edge = new THREE.MeshStandardMaterial({ color: '#E9DFCB', roughness: 0.8 });
  const pages = [0, 1, 2].map((i) => {
    const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.94, 0.03), [edge, edge, edge, edge, front, edge]);
    const pivot = new THREE.Group();
    pivot.position.set(-0.75, 0, -i * 0.08);
    m.position.x = 0.75;
    pivot.add(m);
    g.add(pivot);
    return pivot;
  });
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.1), brassMat());
  clip.position.set(0, 0.98, 0.04);
  g.add(clip);
  g.rotation.set(-0.15, -0.45, 0.05);
  return {
    group: g,
    update(t) {
      const open = (Math.sin(t * 1.1) * 0.5 + 0.5) * 0.55;
      pages.forEach((p, i) => {
        p.rotation.y = -open * (2 - i) * 0.45;
      });
      g.position.y = Math.sin(t * 1.3) * 0.06;
    },
  };
}

const BUILDERS = { compass: buildCompass, grid: buildGrid, gyro: buildGyro, doc: buildDoc };

export default function FloatingObject3D({ kind = 'compass', size = 96, height, green = '#1F3D2B', beige = '#E9DFCB', isDark = false, style }) {
  const mountRef = useRef(null);
  const h = height || size;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof window === 'undefined') return undefined;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setSize(mount.clientWidth || size, mount.clientHeight || h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, (mount.clientWidth || size) / (mount.clientHeight || h), 0.1, 50);
    camera.position.set(0, 0, kind === 'doc' ? 5.6 : 6.2);

    scene.add(new THREE.HemisphereLight(0xfff8ec, isDark ? 0x111111 : 0x8a9a86, isDark ? 1.2 : 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 4, 5);
    scene.add(key);
    const fill = new THREE.PointLight(0xe2c277, 12, 20);
    fill.position.set(-3, -1, 3);
    scene.add(fill);
    // a simple gradient environment so brass reads as metal
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(isDark ? '#2a2a2a' : '#EFE6D3');
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTex;

    const obj = (BUILDERS[kind] || buildCompass)({ green, beige });
    const holder = new THREE.Group();
    holder.add(obj.group);
    scene.add(holder);

    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e) => {
      const r = mount.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / Math.max(200, r.width * 2);
      const ny = (e.clientY - (r.top + r.height / 2)) / Math.max(200, r.height * 2);
      pointer.x = Math.max(-1, Math.min(1, nx));
      pointer.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([en]) => { visible = en.isIntersecting; }) : null;
    if (io) io.observe(mount);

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
      holder.position.y = reduceMotion ? 0 : Math.sin(t * 1.2) * 0.08;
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
      renderer.forceContextLoss(); // free the GPU context now, not at GC
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [kind, green, beige, isDark]);

  return <div ref={mountRef} role="img" aria-label={`3D ${kind}`} style={{ width: size, height: h, ...style }} />;
}
