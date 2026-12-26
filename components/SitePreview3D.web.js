import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/*
 * Real Three.js 3D Architectural Site Model for InputModule's Live Site Preview.
 * Renders extruded plot slab, road strips, setback lines, 3D exterior & partition walls
 * with a real main door opening, open Brahmasthan ring, and live utility markers.
 * Reuses a single WebGL context and rebuilds only geometry when inputs change.
 */

const DIR_POS = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
  northeast: [1, -1],
  northwest: [-1, -1],
  southeast: [1, 1],
  southwest: [-1, 1],
};

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children.pop();
    child.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
}

function makeCardinalSprite(letter, color) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.font = '700 42px "IBM Plex Mono", sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(1.15, 1.15, 1);
  return s;
}

export default function SitePreview3D({
  siteW,
  siteL,
  east,
  west,
  north,
  south,
  roadDirection,
  siteFacing,
  mainDoorDirection,
  utilities,
  isDark,
  accent,
  primary,
  rotZ,
  rotX,
  autoOrbit,
  onRotChange,
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const modelGroupRef = useRef(null);
  const orbitRef = useRef({ az: -0.32, el: 0.66, auto: autoOrbit });
  const dragRef = useRef({ active: false, sx: 0, sy: 0, az: -0.32, el: 0.66 });

  // Keep orbit props synced smoothly
  useEffect(() => {
    orbitRef.current.auto = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    if (!dragRef.current.active && !autoOrbit) {
      orbitRef.current.az = THREE.MathUtils.degToRad(rotZ);
      orbitRef.current.el = THREE.MathUtils.degToRad(Math.max(12, Math.min(82, rotX)));
    }
  }, [rotZ, rotX, autoOrbit]);

  // Initialize Three.js WebGL stage once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof window === 'undefined') return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (_) {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const target = new THREE.Vector3(0, 0.55, 0);

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, isDark ? 0x162a3e : 0xe4ddd0, isDark ? 1.15 : 1.55);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff8ec, isDark ? 1.65 : 2.1);
    sun.position.set(10, 18, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(new THREE.Color(accent), isDark ? 0.9 : 0.45);
    rim.position.set(-8, 6, -8);
    scene.add(rim);

    // Soft contact shadow plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: isDark ? 0.42 : 0.14 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.36;
    ground.receiveShadow = true;
    scene.add(ground);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    sceneRef.current = { renderer, scene, camera, target };
    modelGroupRef.current = modelGroup;

    const resize = () => {
      const w = mount.clientWidth || 300;
      const h = mount.clientHeight || 240;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(mount);

    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.02 })
      : null;
    if (io) io.observe(mount);

    let last = performance.now();
    let raf = 0;
    let azSmooth = orbitRef.current.az;
    let elSmooth = orbitRef.current.el;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!visible) { last = now; return; }
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;

      if (orbitRef.current.auto && !dragRef.current.active) {
        orbitRef.current.az += dt * 0.36;
        if (orbitRef.current.az > Math.PI) orbitRef.current.az -= Math.PI * 2;
      }

      azSmooth += (orbitRef.current.az - azSmooth) * Math.min(1, dt * 8);
      elSmooth += (orbitRef.current.el - elSmooth) * Math.min(1, dt * 8);

      const dist = 16.2 / Math.max(0.72, Math.min(1.18, camera.aspect * 0.92));
      camera.position.set(
        target.x + Math.sin(azSmooth) * Math.cos(elSmooth) * dist,
        target.y + Math.sin(elSmooth) * dist,
        target.z + Math.cos(azSmooth) * Math.cos(elSmooth) * dist
      );
      camera.lookAt(target);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    const onDown = (e) => {
      dragRef.current = {
        active: true,
        sx: e.clientX,
        sy: e.clientY,
        az: orbitRef.current.az,
        el: orbitRef.current.el,
      };
      mount.style.cursor = 'grabbing';
      if (onRotChange) onRotChange({ auto: false });
      if (mount.setPointerCapture) {
        try { mount.setPointerCapture(e.pointerId); } catch (_) {}
      }
    };
    const onMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.sx;
      const dy = e.clientY - dragRef.current.sy;
      orbitRef.current.az = dragRef.current.az - dx * 0.011;
      orbitRef.current.el = THREE.MathUtils.clamp(dragRef.current.el + dy * 0.008, 0.22, 1.42);
      if (onRotChange) {
        const deg = Math.round(((THREE.MathUtils.radToDeg(orbitRef.current.az) + 180) % 360 + 360) % 360 - 180);
        onRotChange({ rotZ: deg, rotX: Math.round(THREE.MathUtils.radToDeg(orbitRef.current.el)), auto: false });
      }
    };
    const onUp = () => {
      dragRef.current.active = false;
      mount.style.cursor = 'grab';
    };

    mount.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    return () => {
      cancelAnimationFrame(raf);
      mount.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      clearGroup(modelGroup);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [isDark, accent, primary]);

  // Rebuild extruded 3D geometry smoothly whenever inputs change
  useEffect(() => {
    const group = modelGroupRef.current;
    if (!group) return;
    clearGroup(group);

    const maxSpan = 8.4;
    const scale = maxSpan / Math.max(siteW, siteL);
    const pw = siteW * scale;
    const pl = siteL * scale;

    const bLeft = -pw / 2 + west * scale;
    const bRight = pw / 2 - east * scale;
    const bTop = -pl / 2 + north * scale;
    const bBot = pl / 2 - south * scale;
    const bw = Math.max(0.8, bRight - bLeft);
    const bl = Math.max(0.8, bBot - bTop);
    const bcx = (bLeft + bRight) / 2;
    const bcz = (bTop + bBot) / 2;

    const wallH = 1.65;
    const extT = 0.16;
    const intT = 0.08;

    const inkHex = isDark ? '#DCE8F5' : '#7A182B';
    const accentColor = new THREE.Color(accent);
    const wallColor = isDark ? '#253D56' : '#FAF8F4';
    const wallCapColor = isDark ? '#EBDCC3' : (primary || '#7A182B');
    const floorColor = isDark ? '#15283C' : '#EFEAE0';
    const plotColor = isDark ? '#101F30' : '#DED6C7';

    // 1. Stepped Plot Plinth Base
    const plotGeo = new THREE.BoxGeometry(pw, 0.34, pl);
    const plotMesh = new THREE.Mesh(plotGeo, new THREE.MeshStandardMaterial({ color: plotColor, roughness: 0.9 }));
    plotMesh.position.y = -0.17;
    plotMesh.receiveShadow = true;
    plotMesh.castShadow = true;
    group.add(plotMesh);

    const plotEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(plotGeo),
      new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.65 })
    );
    plotEdges.position.y = -0.17;
    group.add(plotEdges);

    // 2. Road Strips matching exact ROAD_OPTIONS
    const road = (roadDirection || '').toLowerCase().trim();
    const roadMat = new THREE.MeshStandardMaterial({ color: isDark ? '#1E2D3D' : '#64748B', roughness: 0.95 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 });
    const addRoad = (w, l, x, z, horiz) => {
      const rm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, l), roadMat);
      rm.position.set(x, -0.3, z);
      rm.receiveShadow = true;
      group.add(rm);
      const count = 5;
      for (let i = 0; i < count; i++) {
        const t = -0.38 + (i / (count - 1)) * 0.76;
        const st = new THREE.Mesh(
          new THREE.PlaneGeometry(horiz ? w * 0.1 : 0.06, horiz ? 0.06 : l * 0.1),
          stripeMat
        );
        st.rotation.x = -Math.PI / 2;
        st.position.set(x + (horiz ? t * w : 0), -0.255, z + (horiz ? 0 : t * l));
        group.add(st);
      }
    };
    const rW = 1.05;
    if (road === 'north road' || road === 'corner e+n') addRoad(pw + 1.8, rW, 0, -pl / 2 - rW / 2 - 0.18, true);
    if (road === 'south road' || road === 'corner w+s') addRoad(pw + 1.8, rW, 0, pl / 2 + rW / 2 + 0.18, true);
    if (road === 'east road' || road === 'corner e+n') addRoad(rW, pl + 1.8, pw / 2 + rW / 2 + 0.18, 0, false);
    if (road === 'west road' || road === 'corner w+s') addRoad(rW, pl + 1.8, -pw / 2 - rW / 2 - 0.18, 0, false);

    // 3. Facing direction terracotta accent bar on plot boundary
    const facing = (siteFacing || 'North').toLowerCase().trim();
    const faceMat = new THREE.MeshBasicMaterial({ color: '#C24130' });
    const fBar = facing === 'north' || facing === 'south'
      ? new THREE.Mesh(new THREE.BoxGeometry(pw * 0.65, 0.07, 0.12), faceMat)
      : new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, pl * 0.65), faceMat);
    fBar.position.set(
      facing === 'east' ? pw / 2 : facing === 'west' ? -pw / 2 : 0,
      0.035,
      facing === 'south' ? pl / 2 : facing === 'north' ? -pl / 2 : 0
    );
    group.add(fBar);

    // 4. Raised Building Floor Slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.1, bl),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.8 })
    );
    slab.position.set(bcx, 0.05, bcz);
    slab.receiveShadow = true;
    group.add(slab);

    // Subtle NE (Ishanya) brass zone floor tint
    const neTile = new THREE.Mesh(
      new THREE.PlaneGeometry(bw / 3 - 0.06, bl / 3 - 0.06),
      new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: isDark ? 0.22 : 0.18 })
    );
    neTile.rotation.x = -Math.PI / 2;
    neTile.position.set(bcx + bw / 3, 0.105, bcz - bl / 3);
    group.add(neTile);

    // Open Brahmasthan center ring
    const bRing = new THREE.Mesh(
      new THREE.RingGeometry(Math.min(bw, bl) * 0.09, Math.min(bw, bl) * 0.12, 40),
      new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide })
    );
    bRing.rotation.x = -Math.PI / 2;
    bRing.position.set(bcx, 0.11, bcz);
    group.add(bRing);

    // Helper to build a real 3D wall + crisp top cap
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.62 });
    const capMat = new THREE.MeshStandardMaterial({ color: wallCapColor, roughness: 0.38, metalness: isDark ? 0.35 : 0.08 });
    const addWall = (w, h, l, x, z, isInt = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), wallMat);
      m.position.set(x, 0.1 + h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + (isInt ? 0 : 0.02), 0.06, l + (isInt ? 0 : 0.02)), capMat);
      cap.position.set(x, 0.1 + h + 0.03, z);
      group.add(cap);
    };

    // 5. Exterior 3D Walls with REAL carved Main Entrance Door opening!
    const door = (mainDoorDirection || 'North').toLowerCase().trim();
    const doorSide = door.includes('east') && !door.includes('north') && !door.includes('south') ? 'east'
      : door.includes('west') && !door.includes('north') && !door.includes('south') ? 'west'
        : door.includes('south') ? 'south' : 'north';
    const dGap = Math.min(1.05, Math.min(bw, bl) * 0.28);
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#C24130', roughness: 0.45 });

    const buildSplitEdge = (side) => {
      const horiz = side === 'north' || side === 'south';
      const len = horiz ? bw : bl;
      const fixed = side === 'north' ? bTop + extT / 2
        : side === 'south' ? bBot - extT / 2
          : side === 'west' ? bLeft + extT / 2
            : bRight - extT / 2;

      if (doorSide !== side) {
        addWall(horiz ? len : extT, wallH, horiz ? extT : len, horiz ? bcx : fixed, horiz ? fixed : bcz);
        return;
      }

      // Bias doorway slightly toward Vastu auspicious corner when corner door chosen
      let offset = 0;
      if (door === 'northeast' || door === 'southeast') offset = len * 0.24;
      if (door === 'northwest' || door === 'southwest') offset = -len * 0.24;
      const leftLen = Math.max(0.25, len / 2 + offset - dGap / 2);
      const rightLen = Math.max(0.25, len - leftLen - dGap);
      const start = (horiz ? bLeft : bTop);

      addWall(
        horiz ? leftLen : extT,
        wallH,
        horiz ? extT : leftLen,
        horiz ? start + leftLen / 2 : fixed,
        horiz ? fixed : start + leftLen / 2
      );
      addWall(
        horiz ? rightLen : extT,
        wallH,
        horiz ? extT : rightLen,
        horiz ? start + leftLen + dGap + rightLen / 2 : fixed,
        horiz ? fixed : start + leftLen + dGap + rightLen / 2
      );

      // Door threshold lintel bar (terracotta) + glowing doorway mat
      const dCenter = start + leftLen + dGap / 2;
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? dGap + 0.08 : extT + 0.05, 0.2, horiz ? extT + 0.05 : dGap + 0.08),
        doorFrameMat
      );
      lintel.position.set(horiz ? dCenter : fixed, 0.1 + wallH - 0.1, horiz ? fixed : dCenter);
      group.add(lintel);

      const threshold = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? dGap : extT + 0.16, 0.05, horiz ? extT + 0.16 : dGap),
        doorFrameMat
      );
      threshold.position.set(horiz ? dCenter : fixed, 0.125, horiz ? fixed : dCenter);
      group.add(threshold);
    };

    ['north', 'south', 'east', 'west'].forEach(buildSplitEdge);

    // 6. Clean Low Interior 3x3 Vastu Partition Walls (gives instant architectural interior feel!)
    const pH = wallH * 0.58;
    const x1 = bLeft + bw / 3;
    const x2 = bLeft + (bw * 2) / 3;
    const z1 = bTop + bl / 3;
    const z2 = bTop + (bl * 2) / 3;
    const segLenX = Math.max(0.2, bw / 3 - 0.35);
    const segLenZ = Math.max(0.2, bl / 3 - 0.35);

    // Short wing partitions leaving Brahmasthan center cleanly open
    if (bw > 2.6 && bl > 2.6) {
      addWall(intT, pH, segLenZ, x1, bTop + segLenZ / 2, true);
      addWall(intT, pH, segLenZ, x2, bTop + segLenZ / 2, true);
      addWall(intT, pH, segLenZ, x1, bBot - segLenZ / 2, true);
      addWall(intT, pH, segLenZ, x2, bBot - segLenZ / 2, true);
      addWall(segLenX, pH, intT, bLeft + segLenX / 2, z1, true);
      addWall(segLenX, pH, intT, bRight - segLenX / 2, z1, true);
      addWall(segLenX, pH, intT, bLeft + segLenX / 2, z2, true);
      addWall(segLenX, pH, intT, bRight - segLenX / 2, z2, true);
    }

    // 7. Live 3D Utility Blocks inside Setback Corners
    (utilities || []).forEach((u, idx) => {
      const k = (u.dir || '').toLowerCase().trim();
      const [dx, dz] = DIR_POS[k] || [0, 0];
      const ux = dx * (pw / 2 - 0.42) + (idx % 2 === 0 ? -0.18 : 0.18);
      const uz = dz * (pl / 2 - 0.42);
      const block = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, u.key === 'stairs' ? 0.48 : 0.22, 20),
        new THREE.MeshStandardMaterial({ color: u.color, roughness: 0.45, metalness: 0.15 })
      );
      block.position.set(ux, u.key === 'stairs' ? 0.24 : 0.11, uz);
      block.castShadow = true;
      group.add(block);
    });

    // 8. Cardinal N / E / S / W markers cleanly outside the plot
    const markDist = Math.max(pw, pl) / 2 + 1.55;
    [['N', 0, -markDist, '#C24130'], ['S', 0, markDist, inkHex], ['E', markDist, 0, inkHex], ['W', -markDist, 0, inkHex]].forEach(([l, x, z, col]) => {
      const s = makeCardinalSprite(l, col);
      s.position.set(x, 0.22, z);
      group.add(s);
    });
  }, [siteW, siteL, east, west, north, south, roadDirection, siteFacing, mainDoorDirection, utilities, isDark, accent, primary]);

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: 262,
        cursor: 'grab',
        touchAction: 'none',
        position: 'relative',
        zIndex: 2,
      }}
      role="img"
      aria-label="Interactive 3D walled site plan preview"
    />
  );
}
