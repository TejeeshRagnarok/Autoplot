import React, { useRef } from 'react';

/*
 * 3D hover tilt with a moving glare. Writes transforms straight to the DOM so
 * pointer movement never re-renders React.
 */
export default function TiltCard({ children, max = 12, glareColor = 'rgba(255,255,255,0.35)', radius = 16, style }) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onMove = (e) => {
    if (reduce || e.pointerType === 'touch') return;
    const el = cardRef.current;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.transition = 'transform 0.08s ease-out';
    el.style.transform = `rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(12px) scale(1.02)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, ${glareColor}, transparent 55%)`;
    }
  };

  const onLeave = () => {
    const el = cardRef.current;
    el.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0) scale(1)';
    if (glareRef.current) glareRef.current.style.opacity = '0';
  };

  return (
    <div style={{ perspective: 900, width: '100%', ...style }}>
      <div
        ref={cardRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ position: 'relative', transformStyle: 'preserve-3d', willChange: 'transform', borderRadius: radius }}
      >
        {children}
        <div
          ref={glareRef}
          style={{ position: 'absolute', inset: 0, borderRadius: radius, pointerEvents: 'none', opacity: 0, transition: 'opacity 0.3s ease', mixBlendMode: 'soft-light' }}
        />
      </div>
    </div>
  );
}
