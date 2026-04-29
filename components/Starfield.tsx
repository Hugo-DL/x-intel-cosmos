"use client";

import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
};

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starsRef = useRef<Star[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rebuildStars = () => {
      const { innerWidth, innerHeight } = window;
      canvas.width = Math.floor(innerWidth * window.devicePixelRatio);
      canvas.height = Math.floor(innerHeight * window.devicePixelRatio);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

      const starCount = Math.floor((innerWidth * innerHeight) / 12000);
      starsRef.current = Array.from({ length: starCount }, () => ({
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        radius: randomBetween(0.5, 1.6),
        baseAlpha: randomBetween(0.15, 0.85),
        twinkleSpeed: randomBetween(0.2, 1.2),
      }));
    };

    const render = (timeMs: number) => {
      const { innerWidth, innerHeight } = window;
      ctx.clearRect(0, 0, innerWidth, innerHeight);

      // subtle vignette
      const grad = ctx.createRadialGradient(
        innerWidth / 2,
        innerHeight / 2,
        Math.min(innerWidth, innerHeight) / 4,
        innerWidth / 2,
        innerHeight / 2,
        Math.max(innerWidth, innerHeight) / 1.05,
      );
      grad.addColorStop(0, "rgba(10,10,15,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, innerWidth, innerHeight);

      for (const star of starsRef.current) {
        const twinkle = Math.sin((timeMs / 1000) * star.twinkleSpeed + star.x * 0.01) * 0.25;
        const alpha = Math.max(0, Math.min(1, star.baseAlpha + twinkle));
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameRef.current = window.requestAnimationFrame(render);
    };

    rebuildStars();
    animationFrameRef.current = window.requestAnimationFrame(render);

    const onResize = () => rebuildStars();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0" />;
}

