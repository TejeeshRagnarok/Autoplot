import React, { useRef } from 'react';

/*
 * 3D hover tilt with a moving glare. Caches bounding rect on pointerenter and
 * writes transforms straight to the DOM so pointer movement never triggers layout
 * thrashing or React re-renders.
 */
export default function TiltCard({ children, max = 12, glareColor = 'rgba(255,255,255,0.35)', radius = 16, style }) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onEnter = (e) => {
    if (reduce || e.pointerType === 'touch' || !cardRef.current) return;
    rectRef.current = cardRef.current.getBoundingClientRect();
  };

  const onMove = (e) => {
    if (reduce || e.pointerType === 'touch') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = rectRef.current || el.getBoundingClientRect();
    rectRef.current = rect;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / (rect.width || 1)));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / (rect.height || 1)));
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      el.style.transition = 'transform 0.08s ease-out';
      el.style.transform = `rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) translateZ(10px) scale(1.015)`;
      if (glareRef.current) {
        glareRef.current.style.opacity = '1';
        glareRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, ${glareColor}, transparent 55%)`;
      }
    });
  };

  const onLeave = () => {
    rectRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0) scale(1)';
    if (glareRef.current) glareRef.current.style.opacity = '0';
  };

  return (
    <div style={{ perspective: 900, width: '100%', ...style }}>
      <div
        ref={cardRef}
        onPointerEnter={onEnter}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ position: 'relative', transformStyle: 'preserve-3d', willChange: 'transform', borderRadius: radius }}
      >
        {children}
        <div
          ref={glareRef}
          style={{ position: 'absolute', inset: 0, borderRadius: radius, pointerEvents: 'none', opacity: 0, transition: 'opacity 0.28s ease', mixBlendMode: 'soft-light' }}
        />
      </div>
    </div>
  );
}
