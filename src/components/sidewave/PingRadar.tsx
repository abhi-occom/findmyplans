import { useEffect, useRef } from "react";

/** Gaming flourish — radar sweep with pulsing ping nodes. */
export default function PingRadar({ size = 220 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 6;

    const nodes = Array.from({ length: 6 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: r * (0.35 + Math.random() * 0.55),
      pulse: Math.random() * Math.PI * 2,
    }));

    let t = 0;
    let raf = 0;
    const draw = () => {
      t += 0.012;
      ctx.clearRect(0, 0, size, size);

      // rings
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (r * i) / 4, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(165, 70%, 60%, ${0.07 + i * 0.02})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // crosshair
      ctx.strokeStyle = "hsla(165,70%,60%,0.08)";
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();

      // sweep
      const sweepAngle = t * 1.6;
      const grad = ctx.createConicGradient
        ? ctx.createConicGradient(sweepAngle - Math.PI / 2, cx, cy)
        : null;
      if (grad) {
        grad.addColorStop(0, "hsla(165,90%,60%,0.55)");
        grad.addColorStop(0.15, "hsla(165,90%,60%,0)");
        grad.addColorStop(1, "hsla(165,90%,60%,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "hsla(165,90%,60%,0.6)";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(sweepAngle) * r, cy + Math.sin(sweepAngle) * r);
        ctx.stroke();
      }

      // nodes
      nodes.forEach((n) => {
        n.pulse += 0.06;
        const x = cx + Math.cos(n.angle) * n.dist;
        const y = cy + Math.sin(n.angle) * n.dist;
        const pr = 3 + (Math.sin(n.pulse) * 0.5 + 0.5) * 4;
        ctx.fillStyle = "hsla(165,90%,65%,0.9)";
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `hsla(165,90%,65%,${0.5 - (pr - 3) / 12})`;
        ctx.beginPath();
        ctx.arc(x, y, pr, 0, Math.PI * 2);
        ctx.stroke();
      });

      // center dot
      ctx.fillStyle = "hsl(165,95%,70%)";
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return <canvas ref={ref} style={{ width: size, height: size }} />;
}
