import React, { useEffect, useRef, useState } from 'react';

/**
 * Minimal Axonometric 3D Floating Villa Diorama (Left Hero Backdrop).
 * Clean monochrome/slate architectural plates with crisp hairline edges and
 * zero neon glows or flashy gradients. Pure GPU CSS 3D transforms.
 * Automatically pauses animations when scrolled out of view for zero offscreen GPU cost.
 */
export default function HeroBackdrop3D({ accent = '#D6D3CD', isDark = true }) {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.IntersectionObserver) return;
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const playState = inView ? 'running' : 'paused';
  const plateBg = isDark
    ? 'rgba(235, 220, 195, 0.08)'
    : 'rgba(251, 247, 240, 0.82)';

  const slabEdge = isDark ? 'rgba(235, 220, 195, 0.36)' : 'rgba(122, 24, 43, 0.52)';
  const accentEdge = isDark ? 'rgba(235, 220, 195, 0.58)' : 'rgba(122, 24, 43, 0.72)';
  const wallTint = isDark
    ? 'linear-gradient(to bottom, rgba(235, 220, 195, 0.16), rgba(235, 220, 195, 0.02))'
    : 'linear-gradient(to bottom, rgba(122, 24, 43, 0.22), rgba(122, 24, 43, 0.03))';
  const innerWall = isDark ? 'rgba(235, 220, 195, 0.22)' : 'rgba(122, 24, 43, 0.30)';
  const tagText = isDark ? 'rgba(235, 220, 195, 0.80)' : 'rgba(122, 24, 43, 0.85)';

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex: 0,
        ['--hv-play']: playState,
      }}
    >
      <style>{`
        @keyframes hvOrbitVilla {
          0%   { transform: rotateX(58deg) rotateZ(-36deg) translate3d(0px, 6px, 0px); }
          50%  { transform: rotateX(54deg) rotateZ(-25deg) translate3d(10px, -12px, 0px); }
          100% { transform: rotateX(58deg) rotateZ(-36deg) translate3d(0px, 6px, 0px); }
        }
        @keyframes hvFloat0 {
          0%, 100% { transform: translateZ(0px); }
          50%      { transform: translateZ(8px); }
        }
        @keyframes hvFloat1 {
          0%, 100% { transform: translateZ(38px); }
          50%      { transform: translateZ(54px); }
        }
        @keyframes hvFloat2 {
          0%, 100% { transform: translateZ(84px); }
          50%      { transform: translateZ(108px); }
        }
        @keyframes hvFloat3 {
          0%, 100% { transform: translateZ(130px); }
          50%      { transform: translateZ(160px); }
        }
        @keyframes hvCompassSpin {
          0%   { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .hv-anim {
          animation-play-state: var(--hv-play, running);
          backface-visibility: hidden;
        }
        @media (prefers-reduced-motion: reduce) {
          .hv-anim { animation: none !important; }
        }
      `}</style>

      {/* LEFT-SIDE MINIMAL 3D ARCHITECTURAL VILLA DIORAMA (Full 500px, unclipped) */}
      <div
        style={{
          position: 'absolute',
          top: '56%',
          left: '1%',
          width: '500px',
          height: '500px',
          marginTop: '-240px',
          perspective: '1350px',
          opacity: isDark ? 0.50 : 0.72,
          overflow: 'visible',
        }}
      >
        <div
          className="hv-anim"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            transformStyle: 'preserve-3d',
            animation: 'hvOrbitVilla 28s ease-in-out infinite',
            willChange: 'transform',
          }}
        >
          {/* LEVEL 0: Site Plinth, Driveway & Minimal Azimuth Ring (+0.0m) */}
          <div
            className="hv-anim"
            style={{
              position: 'absolute',
              inset: '46px',
              borderRadius: '14px',
              background: plateBg,
              border: `1px solid ${slabEdge}`,
              boxShadow: isDark
                ? '0 24px 48px rgba(0, 0, 0, 0.28)'
                : '0 22px 46px rgba(24, 24, 27, 0.08)',
              transformStyle: 'preserve-3d',
              animation: 'hvFloat0 11s ease-in-out infinite',
            }}
          >
            {/* Thin dashed compass azimuth ring */}
            <div
              className="hv-anim"
              style={{
                position: 'absolute',
                inset: '-36px',
                borderRadius: '50%',
                border: `1px dashed ${isDark ? 'rgba(235,220,195,0.34)' : 'rgba(122,24,43,0.38)'}`,
                animation: 'hvCompassSpin 90s linear infinite',
              }}
            >
              {[0, 90, 180, 270].map((deg) => (
                <div
                  key={deg}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    width: '8px',
                    height: '1.5px',
                    backgroundColor: accent,
                    opacity: 0.75,
                    transform: `rotate(${deg}deg) translate(220px, -50%)`,
                  }}
                />
              ))}
            </div>

            {/* Entry walkway stepping stones */}
            <div
              style={{
                position: 'absolute',
                bottom: '22px',
                left: '44px',
                width: '120px',
                height: '26px',
                display: 'flex',
                gap: '8px',
              }}
            >
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    borderRadius: '2px',
                    border: `1px solid ${innerWall}`,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(24,24,27,0.03)',
                  }}
                />
              ))}
            </div>

            <span
              style={{
                position: 'absolute',
                bottom: '8px',
                right: '12px',
                fontSize: '9px',
                fontWeight: '600',
                fontFamily: "'IBM Plex Mono', monospace",
                color: tagText,
                letterSpacing: '0.8px',
              }}
            >
              LVL +0.0m
            </span>

            {/* Crisp hairline corner registration dots */}
            {[
              { top: 10, left: 10 },
              { top: 10, right: 10 },
              { bottom: 10, left: 10 },
              { bottom: 10, right: 10 },
            ].map((pos, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  backgroundColor: isDark ? 'rgba(244,244,245,0.5)' : 'rgba(24,24,27,0.5)',
                  ...pos,
                }}
              />
            ))}
          </div>

          {/* LEVEL 1: Ground Floor Plan + Minimal Curtain Wall Risers (+3.2m) */}
          <div
            className="hv-anim"
            style={{
              position: 'absolute',
              top: '76px',
              left: '74px',
              right: '74px',
              bottom: '86px',
              borderRadius: '8px',
              background: plateBg,
              border: `1px solid ${slabEdge}`,
              transformStyle: 'preserve-3d',
              animation: 'hvFloat1 11s ease-in-out infinite',
            }}
          >
            {/* Front & Right translucent wall risers */}
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '44px',
                background: wallTint,
                borderBottom: `1px solid ${slabEdge}`,
                transformOrigin: 'bottom center',
                transform: 'rotateX(-90deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                width: '44px',
                background: wallTint,
                borderRight: `1px solid ${slabEdge}`,
                transformOrigin: 'right center',
                transform: 'rotateY(90deg)',
              }}
            />

            {/* Interior room partitions */}
            <div style={{ position: 'absolute', top: '34%', left: 0, right: '32%', height: 1, backgroundColor: innerWall }} />
            <div style={{ position: 'absolute', top: '66%', left: '28%', right: 0, height: 1, backgroundColor: innerWall }} />
            <div style={{ position: 'absolute', left: '34%', top: 0, bottom: '34%', width: 1, backgroundColor: innerWall }} />
            <div style={{ position: 'absolute', left: '68%', top: 0, bottom: 0, width: 1, backgroundColor: innerWall }} />

            {/* Interior Stairwell Treads */}
            <div
              style={{
                position: 'absolute',
                top: '40%',
                left: '40%',
                width: '22%',
                height: '20%',
                border: `1px solid ${accentEdge}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-evenly',
                padding: '2px 0',
              }}
            >
              {[0, 1, 2, 3, 4].map((t) => (
                <div key={t} style={{ height: '1px', width: '100%', backgroundColor: innerWall }} />
              ))}
            </div>

            {/* Minimal Courtyard Water Basin */}
            <div
              style={{
                position: 'absolute',
                top: '10%',
                right: '6%',
                width: '22%',
                height: '46%',
                borderRadius: '3px',
                border: `1px solid ${accentEdge}`,
                backgroundColor: isDark ? 'rgba(235,220,195,0.12)' : 'rgba(122,24,43,0.14)',
              }}
            />

            <span
              style={{
                position: 'absolute',
                bottom: '8px',
                left: '10px',
                fontSize: '9px',
                fontWeight: '600',
                fontFamily: "'IBM Plex Mono', monospace",
                color: tagText,
                letterSpacing: '0.8px',
              }}
            >
              GF +3.2m
            </span>
          </div>

          {/* LEVEL 2: Cantilevered Upper Villa Suite + Pergola Louvers (+6.4m) */}
          <div
            className="hv-anim"
            style={{
              position: 'absolute',
              top: '94px',
              left: '88px',
              right: '112px',
              bottom: '116px',
              borderRadius: '8px',
              background: plateBg,
              border: `1.2px solid ${accentEdge}`,
              boxShadow: isDark ? '0 14px 32px rgba(0,0,0,0.22)' : '0 12px 26px rgba(24,24,27,0.07)',
              transformStyle: 'preserve-3d',
              animation: 'hvFloat2 11s ease-in-out infinite',
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '38px',
                background: wallTint,
                borderBottom: `1px solid ${accentEdge}`,
                transformOrigin: 'bottom center',
                transform: 'rotateX(-90deg)',
              }}
            />

            <div style={{ position: 'absolute', left: '52%', top: 0, bottom: 0, width: 1, backgroundColor: innerWall }} />
            <div style={{ position: 'absolute', top: '54%', left: 0, right: '48%', height: 1, backgroundColor: innerWall }} />

            {/* Pergola louver slats */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                right: '12px',
                width: '38%',
                height: '38%',
                border: `1px solid ${innerWall}`,
                borderRadius: '3px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '4px 0',
              }}
            >
              {[0, 1, 2, 3, 4, 5].map((l) => (
                <div key={l} style={{ height: '1px', width: '100%', backgroundColor: innerWall }} />
              ))}
            </div>

            <span
              style={{
                position: 'absolute',
                top: '8px',
                left: '10px',
                fontSize: '9px',
                fontWeight: '600',
                fontFamily: "'IBM Plex Mono', monospace",
                color: tagText,
                letterSpacing: '0.8px',
              }}
            >
              FF +6.4m
            </span>
          </div>

          {/* LEVEL 3: Minimal Skylight Roof Grid Canopy (+9.6m) */}
          <div
            className="hv-anim"
            style={{
              position: 'absolute',
              top: '126px',
              left: '122px',
              right: '146px',
              bottom: '150px',
              borderRadius: '6px',
              border: `1.2px solid ${accentEdge}`,
              backgroundImage: `linear-gradient(to right, ${innerWall} 1px, transparent 1px), linear-gradient(to bottom, ${innerWall} 1px, transparent 1px)`,
              backgroundSize: '28px 28px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.45)',
              animation: 'hvFloat3 11s ease-in-out infinite',
            }}
          >
            {/* Central skylight oculus */}
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: '44px',
                height: '44px',
                marginTop: '-22px',
                marginLeft: '-22px',
                borderRadius: '50%',
                border: `1px solid ${accentEdge}`,
              }}
            />
            <span
              style={{
                position: 'absolute',
                bottom: '6px',
                right: '8px',
                fontSize: '8.5px',
                fontWeight: '600',
                fontFamily: "'IBM Plex Mono', monospace",
                color: tagText,
                letterSpacing: '0.8px',
              }}
            >
              ROOF +9.6m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
