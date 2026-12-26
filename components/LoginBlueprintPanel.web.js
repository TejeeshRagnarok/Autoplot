import React, { useRef, useState } from 'react';
import { fontFamilies } from '../constants/theme';

/*
 * Cinematic 60fps 2D-to-3D Isometric Architectural Drafting Film for LoginScreen.
 *
 * Cycle (10s seamless loop):
 *   1. Blueprint drafting: crosshair & brass nib trace walls, partitions, furniture
 *      symbols, door-swing arcs, stairs, and dimensions.
 *   2. 3D lift: the plan smoothly tilts into an isometric view while a translucent
 *      roof frame, Brahmasthan light column, and floating compass ring elevate above it.
 *   3. Calm settle back to flat blueprint.
 * Adds gentle pointer parallax tilt for tactile depth. Zero WebGL overhead.
 */
export default function LoginBlueprintPanel({ accent = '#EBDCC3' }) {
  const wrapRef = useRef(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const onMove = (e) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setParallax({
      x: ((e.clientX - r.left) / r.width - 0.5) * 10,
      y: ((e.clientY - r.top) / r.height - 0.5) * -8,
    });
  };
  const onLeave = () => setParallax({ x: 0, y: 0 });

  return (
    <div
      ref={wrapRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#380D17',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '26px 30px 30px',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @keyframes lbIsoStage {
          0%, 30%   { transform: rotateX(0deg) rotateZ(0deg) translateY(0px) scale(1); }
          44%, 68%  { transform: rotateX(50deg) rotateZ(-28deg) translateY(-4px) scale(0.92); }
          82%, 100% { transform: rotateX(0deg) rotateZ(0deg) translateY(0px) scale(1); }
        }
        @keyframes lbLayerMid {
          0%, 32%   { transform: translateZ(0px); opacity: 0; }
          46%, 66%  { transform: translateZ(26px); opacity: 1; }
          80%, 100% { transform: translateZ(0px); opacity: 0; }
        }
        @keyframes lbLayerTop {
          0%, 34%   { transform: translateZ(0px); opacity: 0; }
          48%, 64%  { transform: translateZ(54px); opacity: 0.92; }
          78%, 100% { transform: translateZ(0px); opacity: 0; }
        }
        @keyframes lbLayerFloorGlow {
          0%, 34%   { opacity: 0.15; transform: translateZ(-12px) scale(0.95); }
          48%, 66%  { opacity: 0.55; transform: translateZ(-20px) scale(1.04); }
          82%, 100% { opacity: 0.15; transform: translateZ(-12px) scale(0.95); }
        }
        @keyframes lbTrace {
          0%   { stroke-dashoffset: var(--len, 400); opacity: 0; }
          6%   { opacity: 1; }
          30%, 88% { stroke-dashoffset: 0; opacity: 1; }
          96%, 100% { stroke-dashoffset: 0; opacity: 0; }
        }
        @keyframes lbSoftShow {
          0%, 18%   { opacity: 0; transform: scale(0.95); }
          30%, 86%  { opacity: 1; transform: scale(1); }
          96%, 100% { opacity: 0; transform: scale(0.96); }
        }
        @keyframes lbNibTravel {
          0%   { transform: translate(34px, 32px); opacity: 0; }
          5%   { opacity: 1; }
          10%  { transform: translate(238px, 32px); }
          15%  { transform: translate(238px, 166px); }
          20%  { transform: translate(34px, 166px); }
          25%  { transform: translate(34px, 32px); }
          30%  { transform: translate(198px, 56px); opacity: 1; }
          36%, 100% { transform: translate(198px, 56px); opacity: 0; }
        }
        @keyframes lbEnergyDrift {
          0%   { transform: translate(0px, 0px); opacity: 0; }
          20%  { opacity: 0.85; }
          80%  { opacity: 0.55; }
          100% { transform: translate(-110px, 78px); opacity: 0; }
        }
        @keyframes lbCompassSettle {
          0%   { transform: rotate(-55deg); }
          22%  { transform: rotate(12deg); }
          36%  { transform: rotate(-4deg); }
          52%, 100% { transform: rotate(0deg); }
        }
        @keyframes lbHaloPulse {
          0%, 100% { opacity: 0.4; transform: translateZ(26px) scale(0.96); }
          50%      { opacity: 0.85; transform: translateZ(34px) scale(1.06); }
        }
        @media (prefers-reduced-motion: reduce) {
          .lba { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
        }
      `}</style>

      {/* Subtle architectural cyanotype drafting grid */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(235, 220, 195,0.068) 1px, transparent 1px), linear-gradient(to bottom, rgba(235, 220, 195,0.068) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          pointerEvents: 'none',
        }}
      />

      {/* Corner architectural crop ticks */}
      {[
        { top: 14, left: 14, borderTop: `1.5px solid ${accent}`, borderLeft: `1.5px solid ${accent}` },
        { top: 14, right: 14, borderTop: `1.5px solid ${accent}`, borderRight: `1.5px solid ${accent}` },
        { bottom: 14, left: 14, borderBottom: `1.5px solid ${accent}`, borderLeft: `1.5px solid ${accent}` },
        { bottom: 14, right: 14, borderBottom: `1.5px solid ${accent}`, borderRight: `1.5px solid ${accent}` },
      ].map((s, i) => (
        <div key={i} aria-hidden="true" style={{ position: 'absolute', width: 12, height: 12, opacity: 0.5, ...s }} />
      ))}

      {/* Top micro metadata strip + North compass */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: accent, boxShadow: `0 0 8px ${accent}` }} />
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 1.5, color: 'rgba(226,236,245,0.72)', fontFamily: fontFamilies.mono }}>
            VASTU · CAD 1:1
          </span>
        </div>

        <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="17" stroke="rgba(226,236,245,0.22)" strokeWidth="1" />
          <circle cx="20" cy="20" r="13" stroke={accent} strokeOpacity="0.3" strokeWidth="0.8" strokeDasharray="2 2" />
          <text x="20" y="9" textAnchor="middle" fill={accent} fontSize="6.5" fontWeight="700" fontFamily={fontFamilies.mono}>N</text>
          <g className="lba" style={{ transformOrigin: '20px 20px', animation: 'lbCompassSettle 10s cubic-bezier(0.22,1,0.36,1) infinite' }}>
            <path d="M20 11 L22.6 20 H17.4 Z" fill={accent} />
            <path d="M20 29 L22.6 20 H17.4 Z" fill="#94A3B8" opacity="0.65" />
            <circle cx="20" cy="20" r="2.2" fill="#3E0F1A" stroke={accent} strokeWidth="1.1" />
          </g>
        </svg>
      </div>

      {/* Interactive 3D Perspective Stage */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: '900px',
        }}
      >
        <div
          style={{
            transform: `rotateX(${parallax.y.toFixed(2)}deg) rotateY(${parallax.x.toFixed(2)}deg)`,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Main Animated 2D -> 3D Isometric Architectural Stack */}
          <div
            className="lba"
            style={{
              position: 'relative',
              width: 274,
              height: 198,
              transformStyle: 'preserve-3d',
              animation: 'lbIsoStage 10s cubic-bezier(0.22, 1, 0.36, 1) infinite',
            }}
          >
            {/* Layer 0: Soft Ground Shadow Slab */}
            <div
              className="lba"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '16px 20px 18px 20px',
                borderRadius: 6,
                background: 'rgba(0,0,0,0.45)',
                filter: 'blur(14px)',
                animation: 'lbLayerFloorGlow 10s cubic-bezier(0.22,1,0.36,1) infinite',
              }}
            />

            {/* Layer 1: Primary Ground Floor CAD Blueprint */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(13, 30, 48, 0.72)',
                borderRadius: 6,
                border: '1px solid rgba(235, 220, 195,0.16)',
                boxShadow: 'inset 0 0 28px rgba(235, 220, 195,0.05)',
                overflow: 'hidden',
              }}
            >
              {/* Luminous drafting nib crosshair travelling along exterior perimeter */}
              <div
                className="lba"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: 10,
                  height: 10,
                  marginLeft: -5,
                  marginTop: -5,
                  borderRadius: '50%',
                  background: accent,
                  boxShadow: `0 0 12px 3px ${accent}, 0 0 24px rgba(235, 220, 195,0.55)`,
                  animation: 'lbNibTravel 10s cubic-bezier(0.45, 0, 0.2, 1) infinite',
                  pointerEvents: 'none',
                  zIndex: 5,
                }}
              />

              {/* Subtle golden energy particles flowing inward from NE (Ishanya) */}
              {[
                { right: 28, top: 24, delay: '1.2s' },
                { right: 44, top: 18, delay: '3.0s' },
                { right: 22, top: 44, delay: '4.8s' },
                { right: 56, top: 32, delay: '6.6s' },
              ].map((pt, i) => (
                <div
                  key={i}
                  className="lba"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: pt.right,
                    top: pt.top,
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: accent,
                    boxShadow: `0 0 8px ${accent}`,
                    animation: `lbEnergyDrift 4.4s linear ${pt.delay} infinite`,
                    pointerEvents: 'none',
                  }}
                />
              ))}

              <svg width="274" height="198" viewBox="0 0 274 198" fill="none" style={{ display: 'block' }}>
                {/* Plot setback dashed outer perimeter */}
                <rect
                  className="lba"
                  x="18"
                  y="16"
                  width="238"
                  height="164"
                  stroke={accent}
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  strokeDasharray="804"
                  style={{ '--len': 804, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0s infinite' }}
                />

                {/* Exterior structural wall frame */}
                <rect
                  className="lba"
                  x="34"
                  y="32"
                  width="204"
                  height="134"
                  stroke="#F1F5F9"
                  strokeWidth="2.8"
                  strokeDasharray="676"
                  style={{ '--len': 676, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0.15s infinite' }}
                />

                {/* NE Ishanya sanctuary highlight */}
                <rect
                  className="lba"
                  x="170"
                  y="33.5"
                  width="66.5"
                  height="43"
                  fill={accent}
                  fillOpacity="0.16"
                  style={{ transformOrigin: '203px 55px', animation: 'lbSoftShow 10s ease infinite' }}
                />

                {/* 3x3 Vastu internal room partitions */}
                <g stroke="#BBD6EE" strokeWidth="1.4" strokeOpacity="0.9">
                  <line className="lba" x1="102" y1="32" x2="102" y2="166" strokeDasharray="134" style={{ '--len': 134, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0.55s infinite' }} />
                  <line className="lba" x1="170" y1="32" x2="170" y2="166" strokeDasharray="134" style={{ '--len': 134, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0.65s infinite' }} />
                  <line className="lba" x1="34" y1="77" x2="238" y2="77" strokeDasharray="204" style={{ '--len': 204, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0.75s infinite' }} />
                  <line className="lba" x1="34" y1="121" x2="238" y2="121" strokeDasharray="204" style={{ '--len': 204, animation: 'lbTrace 10s cubic-bezier(0.22,1,0.36,1) 0.85s infinite' }} />
                </g>

                {/* Detailed architectural furniture & Vastu symbols */}
                <g className="lba" style={{ animation: 'lbSoftShow 10s ease infinite' }} stroke="#94B8D8" strokeWidth="0.95" fill="none" strokeOpacity="0.72">
                  {/* Master Bed (SW) */}
                  <rect x="44" y="131" width="32" height="26" rx="1.5" />
                  <rect x="47" y="134" width="11" height="6" rx="1" />
                  <rect x="62" y="134" width="11" height="6" rx="1" />

                  {/* Kitchen Stove & Counter (SE) */}
                  <rect x="178" y="151" width="52" height="10" />
                  <circle cx="210" cy="156" r="2.6" stroke={accent} />
                  <circle cx="220" cy="156" r="2.6" stroke={accent} />

                  {/* Living Sofa (North Center) */}
                  <rect x="116" y="42" width="40" height="10" rx="1.5" />
                  <rect x="116" y="54" width="10" height="16" rx="1.5" />

                  {/* Stairs hatching (West Center) */}
                  {[86, 92, 98, 104, 110].map((y) => (
                    <line key={y} x1="42" y1={y} x2="64" y2={y} strokeOpacity="0.55" />
                  ))}
                  <rect x="42" y="84" width="22" height="30" strokeOpacity="0.7" />

                  {/* NE Sacred Pooja Star */}
                  <polygon points="203,45 205.5,51.5 212,54 205.5,56.5 203,63 200.5,56.5 194,54 200.5,51.5" stroke={accent} fill={accent} fillOpacity="0.25" />
                </g>

                {/* Door-swing quarter arcs */}
                <g stroke={accent} strokeWidth="1.2" fill="none">
                  <path className="lba" d="M 238 92 A 16 16 0 0 0 222 108" strokeDasharray="28" style={{ '--len': 28, animation: 'lbTrace 10s ease 1.1s infinite' }} />
                  <path className="lba" d="M 102 89 A 12 12 0 0 1 114 101" strokeDasharray="22" style={{ '--len': 22, animation: 'lbTrace 10s ease 1.2s infinite' }} />
                  <path className="lba" d="M 170 133 A 12 12 0 0 0 158 145" strokeDasharray="22" style={{ '--len': 22, animation: 'lbTrace 10s ease 1.3s infinite' }} />
                </g>

                {/* Open Brahmasthan sacred centre ring */}
                <g className="lba" style={{ transformOrigin: '136px 99px', animation: 'lbSoftShow 10s ease infinite' }}>
                  <circle cx="136" cy="99" r="13" fill="#3E0F1A" stroke={accent} strokeWidth="1.4" />
                  <circle cx="136" cy="99" r="3" fill={accent} />
                </g>

                {/* Zone micro-labels + architectural dimension bars */}
                <g className="lba" style={{ animation: 'lbSoftShow 10s ease infinite' }}>
                  <text x="203" y="72" textAnchor="middle" fill={accent} fontSize="6.5" fontWeight="700" fontFamily={fontFamilies.mono}>ISHANYA</text>
                  <text x="68" y="162" textAnchor="middle" fill="#94B8D8" fontSize="6" fontWeight="600" fontFamily={fontFamilies.mono}>NAIRUTYA</text>
                  <text x="203" y="140" textAnchor="middle" fill="#FDE68A" fontSize="6" fontWeight="600" fontFamily={fontFamilies.mono}>AGNEYA</text>

                  {/* Bottom dimension line */}
                  <line x1="34" y1="186" x2="238" y2="186" stroke="rgba(226,236,245,0.45)" strokeWidth="0.9" />
                  <line x1="34" y1="182" x2="34" y2="190" stroke={accent} strokeWidth="1" />
                  <line x1="238" y1="182" x2="238" y2="190" stroke={accent} strokeWidth="1" />
                  <text x="136" y="195" textAnchor="middle" fill="rgba(226,236,245,0.82)" fontSize="7.5" fontWeight="600" fontFamily={fontFamilies.mono}>40′-0″</text>

                  {/* Left dimension line */}
                  <line x1="10" y1="32" x2="10" y2="166" stroke="rgba(226,236,245,0.45)" strokeWidth="0.9" />
                  <line x1="6" y1="32" x2="14" y2="32" stroke={accent} strokeWidth="1" />
                  <line x1="6" y1="166" x2="14" y2="166" stroke={accent} strokeWidth="1" />
                  <text x="7" y="99" textAnchor="middle" fill="rgba(226,236,245,0.82)" fontSize="7" fontWeight="600" fontFamily={fontFamilies.mono} transform="rotate(-90 7 99)">30′-0″</text>
                </g>
              </svg>
            </div>

            {/* Layer 2 (floats in 3D during isometric tilt): Extruded brass wall wireframe */}
            <div
              className="lba"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                animation: 'lbLayerMid 10s cubic-bezier(0.22, 1, 0.36, 1) infinite',
              }}
            >
              <svg width="274" height="198" viewBox="0 0 274 198" fill="none">
                <rect x="34" y="32" width="204" height="134" stroke={accent} strokeWidth="1.6" strokeOpacity="0.82" fill="rgba(235, 220, 195,0.035)" />
                <line x1="102" y1="32" x2="102" y2="166" stroke={accent} strokeWidth="0.9" strokeOpacity="0.55" />
                <line x1="170" y1="32" x2="170" y2="166" stroke={accent} strokeWidth="0.9" strokeOpacity="0.55" />
                <line x1="34" y1="77" x2="238" y2="77" stroke={accent} strokeWidth="0.9" strokeOpacity="0.55" />
                <line x1="34" y1="121" x2="238" y2="121" stroke={accent} strokeWidth="0.9" strokeOpacity="0.55" />
                <circle cx="136" cy="99" r="18" stroke={accent} strokeWidth="1" strokeDasharray="3 3" />
              </svg>
            </div>

            {/* Layer 3 (highest floating layer in 3D): Translucent Glass Roof & Compass Halo */}
            <div
              className="lba"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                animation: 'lbLayerTop 10s cubic-bezier(0.22, 1, 0.36, 1) infinite',
              }}
            >
              <svg width="274" height="198" viewBox="0 0 274 198" fill="none">
                <rect x="30" y="28" width="212" height="142" stroke="#EDF2F7" strokeWidth="1" strokeOpacity="0.55" fill="rgba(147,197,253,0.06)" />
                <line x1="30" y1="28" x2="242" y2="170" stroke="rgba(226,236,245,0.16)" strokeWidth="0.7" />
                <line x1="242" y1="28" x2="30" y2="170" stroke="rgba(226,236,245,0.16)" strokeWidth="0.7" />
                <circle cx="136" cy="99" r="26" stroke={accent} strokeWidth="1.2" strokeOpacity="0.8" />
                <circle cx="136" cy="99" r="6" fill={accent} fillOpacity="0.7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Original branding copy preserved verbatim */}
      <div style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ width: 42, height: 2, background: accent, borderRadius: 2, marginBottom: 12 }} />
        <div
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: '#FFFFFF',
            fontFamily: fontFamilies.heading,
            letterSpacing: '-0.3px',
            lineHeight: '32px',
          }}
        >
          Smart Plot Vastu
        </div>
        <div
          style={{
            fontSize: 13.5,
            color: 'rgba(226, 236, 245, 0.78)',
            fontFamily: fontFamilies.body,
            lineHeight: '20px',
            marginTop: 6,
            maxWidth: 320,
          }}
        >
          Beautiful architectural layouts created instantly under Vedic Vastu standards.
        </div>
      </div>
    </div>
  );
}
