import React, { useState, useEffect, useRef } from 'react';
import { fontFamilies } from '../constants/theme';
import SitePreview3D from './SitePreview3D.web';

/*
 * Accurate, live read-only Architectural Site Plan & Orientation Preview.
 * Matches Canvas2D's proportional setback clamping, exact ROAD_OPTIONS parsing,
 * real North compass alignment, live main door opening, and utility placements.
 */

const DIRECTION_OFFSETS = {
  north: [0.5, 0.08],
  south: [0.5, 0.92],
  east: [0.92, 0.5],
  west: [0.08, 0.5],
  northeast: [0.89, 0.11],
  northwest: [0.11, 0.11],
  southeast: [0.89, 0.89],
  southwest: [0.11, 0.89],
};

function getCornerCoord(dirStr, bx, by, bw, bl, px, py, pw, pl, index = 0) {
  const key = (dirStr || '').toLowerCase().trim();
  const [rx, ry] = DIRECTION_OFFSETS[key] || [0.5, 0.5];
  // Place utility markers neatly inside the plot setback perimeter around their Vastu corner
  const jitter = (index % 2 === 0 ? -1 : 1) * (index > 0 ? 5 : 0);
  const x = px + rx * pw + (rx === 0.5 ? jitter : rx < 0.5 ? -0.5 : 0.5);
  const y = py + ry * pl + (ry === 0.5 ? jitter : 0);
  return {
    x: Math.max(px + 6, Math.min(px + pw - 6, x)),
    y: Math.max(py + 6, Math.min(py + pl - 6, y)),
  };
}

export default function SitePreviewPanel({ state, theme, isTe, onCalculate }) {
  const c = theme.colors;
  const isDark = theme.name === 'dark' || theme.name === 'crimson' || c.background === '#3E0F1A' || c.background === '#3E0F1A' || c.background === '#000000';
  const [view3D, setView3D] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [rotZ, setRotZ] = useState(-18);
  const [rotX, setRotX] = useState(38);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseZ: -18, baseX: 38 });
  const rafRef = useRef(0);

  // Smooth continuous 3D orbit toggle loop
  useEffect(() => {
    if (!view3D || !autoOrbit) return undefined;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active) {
        setRotZ((prev) => {
          const next = prev + dt * 18;
          return next > 180 ? next - 360 : next;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [view3D, autoOrbit]);

  const onStageDown = (e) => {
    if (!view3D) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseZ: rotZ,
      baseX: rotX,
    };
    setAutoOrbit(false);
    if (e.currentTarget.setPointerCapture) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    }
  };

  const onStageMove = (e) => {
    if (!dragRef.current.active || !view3D) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotZ(Math.round(dragRef.current.baseZ + dx * 0.55));
    setRotX(Math.max(10, Math.min(62, Math.round(dragRef.current.baseX - dy * 0.35))));
  };

  const onStageUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setAutoOrbit(false);
    setRotX(38);
    setRotZ(-18);
  };

  // Raw numeric dimensions
  const rawW = parseFloat(state.siteWidth);
  const rawL = parseFloat(state.siteLength);
  const siteW = Number.isFinite(rawW) && rawW >= 10 ? rawW : 30;
  const siteL = Number.isFinite(rawL) && rawL >= 10 ? rawL : 40;

  let east = Math.max(0, parseFloat(state.eastOpen) || 0);
  let west = Math.max(0, parseFloat(state.westOpen) || 0);
  let north = Math.max(0, parseFloat(state.northOpen) || 0);
  let south = Math.max(0, parseFloat(state.southOpen) || 0);

  // Mirror Canvas2D.js exact proportional setback clamping (min 10 ft building span)
  const minFoot = Math.min(10, siteW * 0.4, siteL * 0.4);
  if (west + east > siteW - minFoot) {
    const ratio = (siteW - minFoot) / Math.max(0.1, west + east);
    west *= ratio;
    east *= ratio;
  }
  if (north + south > siteL - minFoot) {
    const ratio = (siteL - minFoot) / Math.max(0.1, north + south);
    north *= ratio;
    south *= ratio;
  }

  const buildW = Math.max(0, siteW - east - west);
  const buildL = Math.max(0, siteL - north - south);
  const plotArea = Math.round(siteW * siteL);
  const buildArea = Math.round(buildW * buildL);
  const coverage = plotArea > 0 ? Math.min(100, Math.round((buildArea / plotArea) * 100)) : 0;
  const clamped = (Math.abs((parseFloat(state.eastOpen) || 0) - east) > 0.05)
    || (Math.abs((parseFloat(state.westOpen) || 0) - west) > 0.05)
    || (Math.abs((parseFloat(state.northOpen) || 0) - north) > 0.05)
    || (Math.abs((parseFloat(state.southOpen) || 0) - south) > 0.05);

  // SVG viewport math (centered drafting canvas 300 x 240)
  const VW = 300;
  const VH = 240;
  const maxW = 156;
  const maxH = 126;
  const scale = Math.min(maxW / siteW, maxH / siteL);
  const pw = siteW * scale;
  const pl = siteL * scale;
  const px = (VW - pw) / 2;
  const py = (VH - pl) / 2;

  const bx = px + west * scale;
  const by = py + north * scale;
  const bw = Math.max(8, buildW * scale);
  const bl = Math.max(8, buildL * scale);

  // Exact ROAD_OPTIONS matching (fixes "East Road"/"West Road" falsely triggering South!)
  const road = (state.roadDirection || '').toLowerCase().trim();
  const hasRoadN = road === 'north road' || road === 'corner e+n';
  const hasRoadS = road === 'south road' || road === 'corner w+s';
  const hasRoadE = road === 'east road' || road === 'corner e+n';
  const hasRoadW = road === 'west road' || road === 'corner w+s';

  // Facing direction edge indicator
  const facing = (state.siteFacing || 'North').toLowerCase().trim();

  // Main door opening on exact wall edge matching state.mainDoorDirection
  const door = (state.mainDoorDirection || 'North').toLowerCase().trim();
  const doorSpec = (() => {
    const gap = 11;
    if (door === 'northeast') return { x1: bx + bw * 0.72, y1: by, x2: bx + bw * 0.72 + gap, y2: by, arc: `M ${bx + bw * 0.72} ${by} A ${gap} ${gap} 0 0 0 ${bx + bw * 0.72 + gap} ${by + gap}` };
    if (door === 'northwest') return { x1: bx + bw * 0.14, y1: by, x2: bx + bw * 0.14 + gap, y2: by, arc: `M ${bx + bw * 0.14 + gap} ${by} A ${gap} ${gap} 0 0 1 ${bx + bw * 0.14} ${by + gap}` };
    if (door === 'southeast') return { x1: bx + bw * 0.72, y1: by + bl, x2: bx + bw * 0.72 + gap, y2: by + bl, arc: `M ${bx + bw * 0.72} ${by + bl} A ${gap} ${gap} 0 0 1 ${bx + bw * 0.72 + gap} ${by + bl - gap}` };
    if (door === 'southwest') return { x1: bx + bw * 0.14, y1: by + bl, x2: bx + bw * 0.14 + gap, y2: by + bl, arc: `M ${bx + bw * 0.14 + gap} ${by + bl} A ${gap} ${gap} 0 0 0 ${bx + bw * 0.14} ${by + bl - gap}` };
    if (door === 'east') return { x1: bx + bw, y1: by + bl * 0.42, x2: bx + bw, y2: by + bl * 0.42 + gap, arc: `M ${bx + bw} ${by + bl * 0.42} A ${gap} ${gap} 0 0 1 ${bx + bw - gap} ${by + bl * 0.42 + gap}` };
    if (door === 'west') return { x1: bx, y1: by + bl * 0.42, x2: bx, y2: by + bl * 0.42 + gap, arc: `M ${bx} ${by + bl * 0.42} A ${gap} ${gap} 0 0 0 ${bx + gap} ${by + bl * 0.42 + gap}` };
    if (door === 'south') return { x1: bx + bw * 0.5 - gap / 2, y1: by + bl, x2: bx + bw * 0.5 + gap / 2, y2: by + bl, arc: `M ${bx + bw * 0.5 - gap / 2} ${by + bl} A ${gap} ${gap} 0 0 1 ${bx + bw * 0.5 + gap / 2} ${by + bl - gap}` };
    return { x1: bx + bw * 0.5 - gap / 2, y1: by, x2: bx + bw * 0.5 + gap / 2, y2: by, arc: `M ${bx + bw * 0.5 - gap / 2} ${by} A ${gap} ${gap} 0 0 0 ${bx + bw * 0.5 + gap / 2} ${by + gap}` };
  })();

  // True North compass needle follows compassAngle ONLY (North stays North!)
  const northAngle = parseFloat(state.compassAngle) || 0;

  // Live utility dots grouped by corner so multiple items in the same corner don't stack
  const utilitiesRaw = [
    { key: 'sump', label: 'SU', color: '#0284C7', dir: state.sumpLocation, title: isTe ? 'సంప్' : 'Sump' },
    { key: 'bore', label: 'B', color: '#0EA5E9', dir: state.boreLocation, title: isTe ? 'బోర్' : 'Bore' },
    { key: 'septic', label: 'ST', color: '#B45309', dir: state.septicLocation, title: isTe ? 'సెప్టిక్' : 'Septic' },
    { key: 'stairs', label: 'S', color: '#475569', dir: state.stairsLocation, title: isTe ? 'మెట్లు' : 'Stairs' },
    { key: 'bt', label: 'BT', color: '#7C3AED', dir: state.outsideBtLocation, title: isTe ? 'బయటి BT' : 'Outside BT' },
  ];
  const cornerCounts = {};
  const utilities = utilitiesRaw.map((u) => {
    const k = (u.dir || '').toLowerCase().trim();
    const idx = cornerCounts[k] || 0;
    cornerCounts[k] = idx + 1;
    const pos = getCornerCoord(u.dir, bx, by, bw, bl, px, py, pw, pl, idx);
    return { ...u, ...pos };
  });

  const ink = isDark ? '#DCE8F5' : '#7A182B';
  const muted = c.textSecondary;
  const accent = c.accent;
  const sheetBg = isDark ? '#3E0F1A' : '#FAF8F3';

  const fmtFt = (n) => (Math.round(n * 10) % 10 === 0 ? `${Math.round(n)}′` : `${n.toFixed(1)}′`);

  return (
    <div
      style={{
        background: c.surface,
        border: `1px solid ${c.border}`,
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: isDark
          ? '0 18px 42px rgba(0,0,0,0.4)'
          : '0 16px 38px rgba(62, 15, 26,0.085)',
        animation: 'apPreviewEnter 520ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '14px 18px',
          borderBottom: `1px solid ${c.divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: 1.3, color: accent, fontFamily: fontFamilies.mono, textTransform: 'uppercase' }}>
            {isTe ? 'లైవ్ సైట్ ప్రివ్యూ' : 'Live Site Plan'}
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: c.text, fontFamily: fontFamilies.heading, marginTop: 1 }}>
            {fmtFt(siteW)} × {fmtFt(siteL)} · {state.siteFacing}
          </div>
        </div>

        <div
          style={{
            display: 'inline-flex',
            background: c.background,
            border: `1px solid ${c.border}`,
            borderRadius: 999,
            padding: 2,
            flexShrink: 0,
          }}
        >
          {[
            ['2d', '2D'],
            ['3d', '3D'],
          ].map(([id, label]) => {
            const active = (id === '3d') === view3D;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView3D(id === '3d')}
                style={{
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px 11px',
                  borderRadius: 999,
                  fontSize: 10.5,
                  fontWeight: 700,
                  fontFamily: fontFamilies.mono,
                  background: active ? (isDark ? accent : c.primary) : 'transparent',
                  color: active ? (isDark ? '#3E0F1A' : '#FFFFFF') : muted,
                  transition: 'all 180ms ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Drafting Stage: REAL 3D Walled Model (3D mode) or Crisp SVG Blueprint (2D mode) */}
      <div
        style={{
          position: 'relative',
          background: sheetBg,
          borderBottom: `1px solid ${c.divider}`,
          padding: view3D ? '4px 0 42px' : '10px 8px 10px',
          overflow: 'hidden',
          userSelect: 'none',
        }}
      >
        {/* Subtle crisp blueprint grid */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(to right, ${isDark ? 'rgba(235, 220, 195,0.075)' : 'rgba(122, 24, 43,0.045)'} 1px, transparent 1px), linear-gradient(to bottom, ${isDark ? 'rgba(235, 220, 195,0.075)' : 'rgba(122, 24, 43,0.045)'} 1px, transparent 1px)`,
            backgroundSize: '20px 20px',
            pointerEvents: 'none',
          }}
        />

        {/* True North Compass Dial (top-right) */}
        <div
          title={`Compass: ${northAngle}°`}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: c.surface,
            border: `1px solid ${c.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 5,
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          }}
        >
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
            <circle cx="19" cy="19" r="16" stroke={ink} strokeOpacity="0.14" strokeWidth="0.9" />
            <text x="19" y="8.5" textAnchor="middle" fill="#C24130" fontSize="6.5" fontWeight="700" fontFamily={fontFamilies.mono}>N</text>
            <g style={{ transformOrigin: '19px 19px', transform: `rotate(${northAngle}deg)`, transition: 'transform 360ms cubic-bezier(0.22,1,0.36,1)' }}>
              <path d="M19 10.5 L21.6 19 H16.4 Z" fill="#C24130" />
              <path d="M19 27.5 L21.6 19 H16.4 Z" fill={ink} opacity="0.72" />
              <circle cx="19" cy="19" r="2.1" fill={c.surface} stroke={accent} strokeWidth="1" />
            </g>
          </svg>
        </div>

        {/* Facing Badge (top-left) */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '3px 8px',
            borderRadius: 6,
            background: c.surface,
            border: `1px solid ${c.border}`,
            fontSize: 9.5,
            fontWeight: 600,
            color: muted,
            fontFamily: fontFamilies.mono,
            zIndex: 5,
          }}
        >
          {state.roadDirection}
        </div>

        <style>{`
          .ap-site-svg rect,
          .ap-site-svg polygon,
          .ap-site-svg line,
          .ap-site-svg circle,
          .ap-site-svg path,
          .ap-site-svg text,
          .ap-site-svg g {
            transition: all 340ms cubic-bezier(0.22, 1, 0.36, 1);
          }
          @keyframes apPreviewEnter {
            0% { opacity: 0; transform: translate3d(0, 14px, 0); }
            100% { opacity: 1; transform: translate3d(0, 0, 0); }
          }
          @media (prefers-reduced-motion: reduce) {
            .ap-site-svg * { transition-duration: 0.01ms !important; }
          }
        `}</style>
        {/* Real Three.js 3D Walled Architectural Model in 3D mode, crisp SVG in 2D mode */}
        {view3D ? (
          <SitePreview3D
            siteW={siteW}
            siteL={siteL}
            east={east}
            west={west}
            north={north}
            south={south}
            roadDirection={state.roadDirection}
            siteFacing={state.siteFacing}
            mainDoorDirection={state.mainDoorDirection}
            utilities={utilities}
            isDark={isDark}
            accent={accent}
            primary={c.primary}
            rotZ={rotZ}
            rotX={rotX}
            autoOrbit={autoOrbit}
            onRotChange={(upd) => {
              if (typeof upd.auto === 'boolean') setAutoOrbit(upd.auto);
              if (typeof upd.rotZ === 'number') setRotZ(upd.rotZ);
              if (typeof upd.rotX === 'number') setRotX(upd.rotX);
            }}
          />
        ) : (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
          }}
        >
          <svg className="ap-site-svg" width="100%" viewBox={`0 0 ${VW} ${VH}`} fill="none" style={{ display: 'block', maxHeight: 248 }}>
            {/* Road strips with exact labels */}
            {hasRoadN && (
              <g>
                <rect x={px - 18} y={py - 28} width={pw + 36} height={16} rx="2" fill={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(122, 24, 43,0.12)'} stroke={muted} strokeWidth="0.7" />
                <line x1={px - 14} y1={py - 20} x2={px + pw + 14} y2={py - 20} stroke={c.surface} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="5 4" />
                <text x={px + pw / 2} y={py - 17.5} textAnchor="middle" fill={muted} fontSize="6.5" fontWeight="700" fontFamily={fontFamilies.mono} letterSpacing="1.2">ROAD</text>
              </g>
            )}
            {hasRoadS && (
              <g>
                <rect x={px - 18} y={py + pl + 12} width={pw + 36} height={16} rx="2" fill={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(122, 24, 43,0.12)'} stroke={muted} strokeWidth="0.7" />
                <line x1={px - 14} y1={py + pl + 20} x2={px + pw + 14} y2={py + pl + 20} stroke={c.surface} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="5 4" />
                <text x={px + pw / 2} y={py + pl + 22.5} textAnchor="middle" fill={muted} fontSize="6.5" fontWeight="700" fontFamily={fontFamilies.mono} letterSpacing="1.2">ROAD</text>
              </g>
            )}
            {hasRoadE && (
              <g>
                <rect x={px + pw + 12} y={py - 14} width={16} height={pl + 28} rx="2" fill={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(122, 24, 43,0.12)'} stroke={muted} strokeWidth="0.7" />
                <line x1={px + pw + 20} y1={py - 10} x2={px + pw + 20} y2={py + pl + 10} stroke={c.surface} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="5 4" />
                <text x={px + pw + 22} y={py + pl / 2} textAnchor="middle" fill={muted} fontSize="6" fontWeight="700" fontFamily={fontFamilies.mono} letterSpacing="1" transform={`rotate(90 ${px + pw + 22} ${py + pl / 2})`}>ROAD</text>
              </g>
            )}
            {hasRoadW && (
              <g>
                <rect x={px - 28} y={py - 14} width={16} height={pl + 28} rx="2" fill={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(122, 24, 43,0.12)'} stroke={muted} strokeWidth="0.7" />
                <line x1={px - 20} y1={py - 10} x2={px - 20} y2={py + pl + 10} stroke={c.surface} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="5 4" />
                <text x={px - 18} y={py + pl / 2} textAnchor="middle" fill={muted} fontSize="6" fontWeight="700" fontFamily={fontFamilies.mono} letterSpacing="1" transform={`rotate(-90 ${px - 18} ${py + pl / 2})`}>ROAD</text>
              </g>
            )}

            {/* Outer architectural dimension lines (when no road on that side) */}
            {!hasRoadS && (
              <g stroke={muted} strokeOpacity="0.65" strokeWidth="0.8">
                <line x1={px} y1={py + pl + 14} x2={px + pw} y2={py + pl + 14} />
                <line x1={px} y1={py + pl + 9} x2={px} y2={py + pl + 18} />
                <line x1={px + pw} y1={py + pl + 9} x2={px + pw} y2={py + pl + 18} />
                <text x={px + pw / 2} y={py + pl + 24} textAnchor="middle" fill={ink} fontSize="8" fontWeight="700" fontFamily={fontFamilies.mono} stroke="none">{fmtFt(siteW)}</text>
              </g>
            )}
            {!hasRoadW && (
              <g stroke={muted} strokeOpacity="0.65" strokeWidth="0.8">
                <line x1={px - 14} y1={py} x2={px - 14} y2={py + pl} />
                <line x1={px - 18} y1={py} x2={px - 9} y2={py} />
                <line x1={px - 18} y1={py + pl} x2={px - 9} y2={py + pl} />
                <text x={px - 22} y={py + pl / 2} textAnchor="middle" fill={ink} fontSize="8" fontWeight="700" fontFamily={fontFamilies.mono} stroke="none" transform={`rotate(-90 ${px - 22} ${py + pl / 2})`}>{fmtFt(siteL)}</text>
              </g>
            )}

            {/* Cardinal letters framed cleanly outside */}
            <text x={px + pw / 2} y={hasRoadN ? py - 34 : py - 10} textAnchor="middle" fill="#C24130" fontSize="9.5" fontWeight="700" fontFamily={fontFamilies.mono}>N</text>
            <text x={px + pw / 2} y={hasRoadS ? py + pl + 38 : py + pl + 36} textAnchor="middle" fill={muted} fontSize="8.5" fontWeight="700" fontFamily={fontFamilies.mono}>S</text>
            <text x={hasRoadE ? px + pw + 36 : px + pw + 14} y={py + pl / 2 + 3} textAnchor="middle" fill={muted} fontSize="8.5" fontWeight="700" fontFamily={fontFamilies.mono}>E</text>
            <text x={hasRoadW ? px - 36 : px - 36} y={py + pl / 2 + 3} textAnchor="middle" fill={muted} fontSize="8.5" fontWeight="700" fontFamily={fontFamilies.mono}>W</text>

            {/* 3D Extruded Plot Plinth Side Depth */}
            {view3D && (
              <polygon
                points={`${px},${py + pl} ${px + pw},${py + pl} ${px + pw + 6},${py + pl + 8} ${px + 6},${py + pl + 8}`}
                fill={isDark ? '#0A0C10' : '#CBC2B1'}
              />
            )}
            {view3D && (
              <polygon
                points={`${px + pw},${py} ${px + pw + 6},${py + 8} ${px + pw + 6},${py + pl + 8} ${px + pw},${py + pl}`}
                fill={isDark ? '#0A1520' : '#B8AE9B'}
              />
            )}

            {/* Outer plot boundary (setback corridor background) */}
            <rect
              x={px}
              y={py}
              width={pw}
              height={pl}
              fill={isDark ? 'rgba(235, 220, 195,0.06)' : 'rgba(139, 30, 50,0.07)'}
              stroke={accent}
              strokeWidth="1.4"
              strokeDasharray="4 2.5"
            />

            {/* Highlighted Facing edge accent bar */}
            {facing === 'north' && <line x1={px} y1={py} x2={px + pw} y2={py} stroke="#C24130" strokeWidth="2.6" />}
            {facing === 'south' && <line x1={px} y1={py + pl} x2={px + pw} y2={py + pl} stroke="#C24130" strokeWidth="2.6" />}
            {facing === 'east' && <line x1={px + pw} y1={py} x2={px + pw} y2={py + pl} stroke="#C24130" strokeWidth="2.6" />}
            {facing === 'west' && <line x1={px} y1={py} x2={px} y2={py + pl} stroke="#C24130" strokeWidth="2.6" />}

            {/* 3D Extruded Building Mass sides (gives true isometric depth!) */}
            {view3D && (
              <>
                <polygon
                  points={`${bx},${by + bl} ${bx + bw},${by + bl} ${bx + bw + 5},${by + bl + 7} ${bx + 5},${by + bl + 7}`}
                  fill={isDark ? '#1A344E' : '#243B53'}
                />
                <polygon
                  points={`${bx + bw},${by} ${bx + bw + 5},${by + 7} ${bx + bw + 5},${by + bl + 7} ${bx + bw},${by + bl}`}
                  fill={isDark ? '#4F1522' : '#7A182B'}
                />
              </>
            )}

            {/* Buildable Footprint Top Plane */}
            <rect
              x={bx}
              y={by}
              width={bw}
              height={bl}
              fill={isDark ? '#802033' : '#FFFFFF'}
              stroke={ink}
              strokeWidth="2.2"
            />

            {/* Subtle NE Ishanya corner highlight inside footprint */}
            <rect
              x={bx + (bw * 2) / 3}
              y={by + 1}
              width={Math.max(0, bw / 3 - 1)}
              height={Math.max(0, bl / 3 - 1)}
              fill={accent}
              fillOpacity={isDark ? 0.16 : 0.11}
            />

            {/* 3x3 Vastu Purusha Mandala grid */}
            <g stroke={ink} strokeOpacity="0.22" strokeWidth="0.7" strokeDasharray="2.5 2">
              <line x1={bx + bw / 3} y1={by} x2={bx + bw / 3} y2={by + bl} />
              <line x1={bx + (bw * 2) / 3} y1={by} x2={bx + (bw * 2) / 3} y2={by + bl} />
              <line x1={bx} y1={by + bl / 3} x2={bx + bw} y2={by + bl / 3} />
              <line x1={bx} y1={by + (bl * 2) / 3} x2={bx + bw} y2={by + (bl * 2) / 3} />
            </g>

            {/* Open Brahmasthan center circle */}
            <circle cx={bx + bw / 2} cy={by + bl / 2} r="5.5" fill={c.surface} stroke={accent} strokeWidth="1.2" />
            <circle cx={bx + bw / 2} cy={by + bl / 2} r="1.6" fill={accent} />

            {/* Buildable dimension readout inside footprint */}
            {bw > 44 && bl > 30 && (
              <text
                x={bx + bw / 2}
                y={by + bl / 2 + 17}
                textAnchor="middle"
                fill={ink}
                fontSize="8.5"
                fontWeight="700"
                fontFamily={fontFamilies.mono}
              >
                {fmtFt(buildW)}×{fmtFt(buildL)}
              </text>
            )}

            {/* Main Entrance Door opening + swing arc */}
            <line x1={doorSpec.x1} y1={doorSpec.y1} x2={doorSpec.x2} y2={doorSpec.y2} stroke="#C24130" strokeWidth="3.4" strokeLinecap="round" />
            <path d={doorSpec.arc} stroke="#C24130" strokeWidth="1" fill="none" strokeDasharray="2 1.5" />

            {/* Setback numeric badges */}
            {north >= 1 && by - py > 9 && (
              <text x={px + pw / 2} y={py + (by - py) / 2 + 2.5} textAnchor="middle" fill={accent} fontSize="7" fontWeight="700" fontFamily={fontFamilies.mono}>{fmtFt(north)}</text>
            )}
            {south >= 1 && py + pl - (by + bl) > 9 && (
              <text x={px + pw / 2} y={by + bl + (py + pl - (by + bl)) / 2 + 2.5} textAnchor="middle" fill={accent} fontSize="7" fontWeight="700" fontFamily={fontFamilies.mono}>{fmtFt(south)}</text>
            )}
            {west >= 1 && bx - px > 10 && (
              <text x={px + (bx - px) / 2} y={py + pl / 2 + 2.5} textAnchor="middle" fill={accent} fontSize="7" fontWeight="700" fontFamily={fontFamilies.mono}>{fmtFt(west)}</text>
            )}
            {east >= 1 && px + pw - (bx + bw) > 10 && (
              <text x={bx + bw + (px + pw - (bx + bw)) / 2} y={py + pl / 2 + 2.5} textAnchor="middle" fill={accent} fontSize="7" fontWeight="700" fontFamily={fontFamilies.mono}>{fmtFt(east)}</text>
            )}

            {/* Live utility placement markers inside plot */}
            {utilities.map((u) => (
              <g key={u.key}>
                <title>{`${u.title}: ${u.dir}`}</title>
                <circle cx={u.x} cy={u.y} r="5.5" fill={c.surface} stroke={u.color} strokeWidth="1.2" />
                <text x={u.x} y={u.y + 2} textAnchor="middle" fill={u.color} fontSize="4.6" fontWeight="700" fontFamily={fontFamilies.mono}>
                  {u.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
        )}

        {clamped && (
          <div style={{ fontSize: 10, color: c.warning, textAlign: 'center', fontFamily: fontFamilies.body, paddingBottom: 4, position: 'relative', zIndex: 3 }}>
            {isTe ? 'కనిష్ట భవన పరిమాణం కోసం ఖాళీ స్థలాలు సర్దుబాటు చేయబడ్డాయి' : 'Setbacks proportionally capped to preserve min 10′ building.'}
          </div>
        )}

        {/* Compact 3D Motion Toggle Strip (Orbit / Manual Angle / Reset) */}
        {view3D && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              left: 10,
              right: 10,
              bottom: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 10px',
              borderRadius: 999,
              background: isDark ? 'rgba(79, 21, 34, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              border: `1px solid ${c.border}`,
              backdropFilter: 'blur(8px)',
              zIndex: 6,
              cursor: 'default',
            }}
          >
            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              style={{
                border: 'none',
                cursor: 'pointer',
                padding: '3px 9px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                fontFamily: fontFamilies.mono,
                background: autoOrbit ? (isDark ? accent : c.primary) : c.background,
                color: autoOrbit ? (isDark ? '#3E0F1A' : '#FFFFFF') : c.text,
                transition: 'all 160ms ease',
                whiteSpace: 'nowrap',
              }}
            >
              {autoOrbit ? (isTe ? '⏸ ఆపు' : '⏸ Pause') : (isTe ? '▶ తిప్పు' : '▶ Orbit')}
            </button>

            <input
              type="range"
              min={-180}
              max={180}
              value={rotZ}
              onChange={(e) => {
                setAutoOrbit(false);
                setRotZ(Number(e.target.value));
              }}
              aria-label="Rotate 3D plot angle"
              style={{
                flex: 1,
                minWidth: 60,
                accentColor: isDark ? accent : c.primary,
                cursor: 'pointer',
                height: 4,
              }}
            />

            <button
              type="button"
              onClick={resetView}
              title="Reset 3D angle"
              style={{
                border: `1px solid ${c.border}`,
                background: 'transparent',
                color: muted,
                cursor: 'pointer',
                padding: '2px 7px',
                borderRadius: 999,
                fontSize: 9.5,
                fontWeight: 600,
                fontFamily: fontFamilies.mono,
                whiteSpace: 'nowrap',
              }}
            >
              {isTe ? 'రీసెట్' : 'Reset'}
            </button>
          </div>
        )}
      </div>

      {/* Numeric Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
          background: c.divider,
        }}
      >
        {[
          [isTe ? 'మొత్తం ప్లాట్' : 'Plot Area', `${plotArea.toLocaleString()} sq.ft`],
          [isTe ? 'నిర్మాణ విస్తీర్ణం' : 'Buildable', `${buildArea.toLocaleString()} sq.ft`],
          [isTe ? 'కవరేజ్' : 'Coverage', `${coverage}%`],
          [isTe ? 'మొత్తం గదులు' : 'Rooms', `${state.customRooms.length}`],
        ].map(([label, val], idx) => (
          <div key={idx} style={{ background: c.surface, padding: '11px 16px', transition: 'background 180ms ease' }}>
            <div style={{ fontSize: 9.5, fontWeight: 600, color: muted, fontFamily: fontFamilies.mono, letterSpacing: 0.7, textTransform: 'uppercase' }}>
              {label}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: c.text, fontFamily: fontFamilies.mono, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
              {val}
            </div>
          </div>
        ))}
      </div>

      {/* Compact Utility + Legend Strip & Primary Action */}
      <div style={{ padding: '13px 16px 15px', display: 'flex', flexDirection: 'column', gap: 11, borderTop: `1px solid ${c.divider}` }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px', fontSize: 10.5, color: muted, fontFamily: fontFamilies.body }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 9, height: 3, borderRadius: 2, background: '#C24130' }} />
            {isTe ? 'ద్వారం' : 'Door'}: {state.mainDoorDirection}
          </span>
          {utilities.map((u) => (
            <span key={u.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: 3, background: u.color }} />
              {u.title}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={onCalculate}
          style={{
            width: '100%',
            padding: '13px 16px',
            borderRadius: 10,
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : accent}`,
            background: isDark ? accent : c.primary,
            color: isDark ? '#3E0F1A' : '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 700,
            letterSpacing: 0.8,
            fontFamily: fontFamilies.body,
            cursor: 'pointer',
            boxShadow: isDark ? '0 8px 20px rgba(235, 220, 195,0.22)' : '0 8px 20px rgba(62, 15, 26,0.16)',
            transition: 'transform 160ms ease, opacity 160ms ease',
          }}
          onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
          onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          {isTe ? 'లెక్కించి 2D ప్లాన్ చూపించు →' : 'CALCULATE & GENERATE 2D PLAN →'}
        </button>
      </div>
    </div>
  );
}
