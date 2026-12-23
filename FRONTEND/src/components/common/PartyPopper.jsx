import React, { useEffect, useRef } from 'react';

const COLORS = [
  '#34d399', // emerald
  '#10b981',
  '#818cf8', // indigo
  '#a855f7', // purple
  '#f472b6', // pink
  '#facc15', // gold
  '#38bdf8', // cyan
];

export default function PartyPopper({ triggerKey }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!triggerKey) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = [];
    const spawnBurst = (originX, originY, angleMin, angleMax, count) => {
      for (let i = 0; i < count; i += 1) {
        const angle = angleMin + Math.random() * (angleMax - angleMin);
        const speed = 7 + Math.random() * 11;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          gravity: 0.22 + Math.random() * 0.08,
          drag: 0.985,
          opacity: 1,
          shape: Math.random() > 0.35 ? 'rect' : 'circle',
        });
      }
    };

    const w = canvas.width;
    const h = canvas.height;
    // Left and right party popper cannons + soft center burst
    spawnBurst(w * 0.12, h * 0.72, -Math.PI * 0.44, -Math.PI * 0.14, 55);
    spawnBurst(w * 0.88, h * 0.72, -Math.PI * 0.86, -Math.PI * 0.56, 55);
    spawnBurst(w * 0.5, h * 0.35, -Math.PI, 0, 35);

    const startTime = performance.now();
    const duration = 3200;
    let rafId;

    const frame = (now) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        if (elapsed > duration * 0.55) {
          p.opacity = Math.max(0, 1 - (elapsed - duration * 0.55) / (duration * 0.45));
        }

        if (p.opacity > 0.01 && p.y < canvas.height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      if (alive && elapsed < duration + 400) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [triggerKey]);

  if (!triggerKey) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[180] pointer-events-none"
    />
  );
}
