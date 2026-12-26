import React, { useRef, useState } from 'react';

/*
 * Sharp, Retina-crisp interactive architectural dispatch preview for the Newsletter card.
 * Layered vellum blueprint sheets tilt smoothly in 3D perspective with the cursor,
 * while a hairline compass dial rotates gently toward the pointer.
 * Zero WebGL muddiness — renders razor-sharp on every screen size and theme.
 */
export default function NewsletterVisual({ isDark = false, accent = '#8B1E32', primary = '#7A182B', isCompact = false }) {
  const wrapRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 4, ry: -8, angle: -24, gx: 50, gy: 35 });

  const onMove = (e) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const cx = px - 0.5;
    const cy = py - 0.5;
    const angle = Math.atan2(cy, cx) * (180 / Math.PI) + 90;
    setTilt({
      rx: -cy * 16,
      ry: cx * 18,
      angle,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const onLeave = () => {
    setTilt({ rx: 4, ry: -8, angle: -24, gx: 50, gy: 35 });
  };

  const sizeW = isCompact ? 220 : 268;
  const sizeH = isCompact ? 200 : 244;

  const backSheetBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)';
  const backSheetBorder = isDark ? 'rgba(235, 220, 195,0.28)' : 'rgba(244,241,234,0.32)';
  const frontSheetBg = isDark ? '#0F2134' : '#FAF8F4';
  const frontInk = isDark ? '#E2ECF5' : '#7A182B';
  const frontMuted = isDark ? '#627D98' : '#829AB1';
  const frontBorder = isDark ? 'rgba(235, 220, 195,0.35)' : 'rgba(122, 24, 43,0.14)';

  return (
    <div
      ref={wrapRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{
        position: 'relative',
        width: sizeW,
        height: sizeH,
        perspective: 900,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'default',
      }}
    >
      {/* Back offset translucent architectural sheet */}
      <div
        style={{
          position: 'absolute',
          width: sizeW - 36,
          height: sizeH - 34,
          borderRadius: 14,
          background: backSheetBg,
          border: `1px solid ${backSheetBorder}`,
          transform: `rotateX(${(tilt.rx * 0.65).toFixed(2)}deg) rotateY(${(tilt.ry * 0.65).toFixed(2)}deg) rotate(-6deg) translate(-12px, -8px)`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          backdropFilter: 'blur(6px)',
          overflow: 'hidden',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 200 180" fill="none" style={{ opacity: 0.45 }}>
          <defs>
            <pattern id="nlBackGrid" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke={isDark ? '#94A3B8' : '#FFFFFF'} strokeWidth="0.6" strokeOpacity="0.45" />
            </pattern>
          </defs>
          <rect width="200" height="180" fill="url(#nlBackGrid)" />
          <circle cx="155" cy="38" r="24" stroke={accent} strokeWidth="0.9" strokeDasharray="3 3" />
          <circle cx="155" cy="38" r="14" stroke={isDark ? '#E2ECF5' : '#FFFFFF'} strokeWidth="0.7" />
        </svg>
      </div>

      {/* Front crisp vellum blueprint sheet */}
      <div
        style={{
          position: 'relative',
          width: sizeW - 30,
          height: sizeH - 30,
          borderRadius: 14,
          background: frontSheetBg,
          border: `1px solid ${frontBorder}`,
          boxShadow: '0 22px 44px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.65)',
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(18px)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          padding: 16,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
        {/* Subtle cursor-following specular sheen */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 58%)`,
            pointerEvents: 'none',
          }}
        />

        {/* Top hairline drafting rule */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(122, 24, 43,0.1)'}`, paddingBottom: 8, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: 3, background: accent }} />
            <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: 1.2, color: frontMuted, fontFamily: "'IBM Plex Mono', monospace" }}>
              VASTU · 3×3
            </span>
          </div>
          <span style={{ fontSize: 9, fontWeight: 600, color: accent, fontFamily: "'IBM Plex Mono', monospace" }}>
            0° N
          </span>
        </div>

        {/* Crisp mini SVG architectural Vastu floor plan + corner compass */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 6, paddingBottom: 6, position: 'relative' }}>
          <svg width="100%" height="100%" viewBox="0 0 180 120" fill="none" style={{ maxHeight: 126 }}>
            {/* Subtle drafting grid */}
            <g stroke={frontInk} strokeOpacity="0.08" strokeWidth="0.6">
              {[20, 40, 60, 80, 100, 120, 140, 160].map((x) => (
                <line key={x} x1={x} y1="6" x2={x} y2="114" />
              ))}
              {[20, 40, 60, 80, 100].map((y) => (
                <line key={y} x1="6" y1={y} x2="174" y2={y} />
              ))}
            </g>

            {/* Outer architectural wall frame */}
            <rect x="24" y="14" width="132" height="92" stroke={frontInk} strokeWidth="2.6" fill={isDark ? 'rgba(122, 24, 43,0.4)' : '#FFFFFF'} />

            {/* NE Ishanya subtle accent fill */}
            <rect x="112" y="15.3" width="42.7" height="29.4" fill={accent} fillOpacity="0.18" />

            {/* Inner 3x3 Vastu partitions */}
            <line x1="68" y1="14" x2="68" y2="106" stroke={frontInk} strokeWidth="1.2" strokeOpacity="0.65" />
            <line x1="112" y1="14" x2="112" y2="106" stroke={frontInk} strokeWidth="1.2" strokeOpacity="0.65" />
            <line x1="24" y1="44.6" x2="156" y2="44.6" stroke={frontInk} strokeWidth="1.2" strokeOpacity="0.65" />
            <line x1="24" y1="75.3" x2="156" y2="75.3" stroke={frontInk} strokeWidth="1.2" strokeOpacity="0.65" />

            {/* Open Brahmasthan sacred centre ring */}
            <circle cx="90" cy="60" r="10" fill={frontSheetBg} stroke={accent} strokeWidth="1.4" />
            <circle cx="90" cy="60" r="2.2" fill={accent} />

            {/* Tiny door-swing arcs */}
            <path d="M 156 54 A 11 11 0 0 0 145 65" stroke={accent} strokeWidth="1" fill="none" />
            <path d="M 68 55 A 9 9 0 0 1 77 64" stroke={accent} strokeWidth="0.9" strokeOpacity="0.8" fill="none" />

            {/* Mini zone labels inside corners (high-contrast, crisp) */}
            <text x="134" y="32" textAnchor="middle" fill={accent} fontSize="8.5" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">NE</text>
            <text x="46" y="32" textAnchor="middle" fill={frontInk} fillOpacity="0.72" fontSize="8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">NW</text>
            <text x="46" y="93" textAnchor="middle" fill={frontInk} fillOpacity="0.72" fontSize="8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">SW</text>
            <text x="134" y="93" textAnchor="middle" fill={frontInk} fillOpacity="0.72" fontSize="8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">SE</text>

            {/* Clear outer cardinal directions framing the blueprint */}
            <text x="90" y="9.5" textAnchor="middle" fill="#C24130" fontSize="8.2" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">N</text>
            <text x="166" y="62.5" textAnchor="middle" fill={frontInk} fillOpacity="0.85" fontSize="7.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">E</text>
            <text x="14" y="62.5" textAnchor="middle" fill={frontInk} fillOpacity="0.85" fontSize="7.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">W</text>
            <text x="90" y="114.5" textAnchor="middle" fill={frontInk} fillOpacity="0.85" fontSize="7.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">S</text>

            {/* Outer dimension tick lines (placed softly below S label) */}
            <line x1="24" y1="108.5" x2="24" y2="112" stroke={frontMuted} strokeWidth="0.7" />
            <line x1="156" y1="108.5" x2="156" y2="112" stroke={frontMuted} strokeWidth="0.7" />
          </svg>
        </div>

        {/* Bottom hairline progress / status rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, position: 'relative' }}>
          <div style={{ height: 4, width: '78%', borderRadius: 2, background: isDark ? 'rgba(226,236,245,0.16)' : 'rgba(122, 24, 43,0.12)' }} />
          <div style={{ height: 4, width: '52%', borderRadius: 2, background: accent, opacity: 0.6 }} />
        </div>
      </div>

      {/* Floating crisp circular compass dial with bold N · E · S · W */}
      <div
        style={{
          position: 'absolute',
          top: isCompact ? -4 : -8,
          right: isCompact ? -4 : -8,
          width: isCompact ? 64 : 74,
          height: isCompact ? 64 : 74,
          borderRadius: '50%',
          background: isDark ? '#3E0F1A' : '#FFFFFF',
          border: `1.5px solid ${accent}`,
          boxShadow: '0 12px 26px rgba(0,0,0,0.24)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translateZ(34px) rotateX(${(tilt.rx * 0.5).toFixed(2)}deg) rotateY(${(tilt.ry * 0.5).toFixed(2)}deg)`,
          transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 68 68" fill="none" style={{ padding: 2 }}>
          <circle cx="34" cy="34" r="30" stroke={frontInk} strokeOpacity="0.16" strokeWidth="1" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const major = deg % 90 === 0;
            return (
              <line
                key={deg}
                x1="34"
                y1={major ? '4' : '6'}
                x2="34"
                y2={major ? '9' : '9.5'}
                stroke={deg === 0 ? '#C24130' : (major ? frontInk : frontMuted)}
                strokeWidth={deg === 0 ? 2 : major ? 1.4 : 1}
                strokeOpacity={deg === 0 ? 1 : major ? 0.7 : 0.45}
                strokeLinecap="round"
                transform={`rotate(${deg} 34 34)`}
              />
            );
          })}
          {/* Crisp high-contrast N · E · S · W letters */}
          <text x="34" y="18" textAnchor="middle" fill="#C24130" fontSize="9.5" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">N</text>
          <text x="53.5" y="37" textAnchor="middle" fill={frontInk} fontSize="8.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">E</text>
          <text x="34" y="56.5" textAnchor="middle" fill={frontInk} fontSize="8.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">S</text>
          <text x="14.5" y="37" textAnchor="middle" fill={frontInk} fontSize="8.8" fontWeight="700" fontFamily="'IBM Plex Mono', monospace">W</text>
          {/* Slimmer live cursor-following needle so letters stay unobstructed */}
          <g
            style={{
              transformOrigin: '34px 34px',
              transform: `rotate(${tilt.angle.toFixed(1)}deg)`,
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path d="M34 21 L37.2 34 H30.8 Z" fill="#C24130" />
            <path d="M34 47 L37.2 34 H30.8 Z" fill={frontInk} opacity="0.88" />
            <circle cx="34" cy="34" r="3" fill={isDark ? '#3E0F1A' : '#FFFFFF'} stroke={accent} strokeWidth="1.3" />
          </g>
        </svg>
      </div>
    </div>
  );
}
