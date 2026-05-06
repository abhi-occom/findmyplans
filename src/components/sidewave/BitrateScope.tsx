import { useEffect, useRef } from "react";

/** Streaming flourish — equaliser-style bitrate bars + buffer ring. */
export default function BitrateScope({ width = 320, height = 180 }: { width?: number; height?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const N = 36;
    const phases = Array.from({ length: N }, () => Math.random() * Math.PI * 2);
    let t = 0;
    let raf = 0;

    const draw = () => {
      t += 0.05;
      ctx.clearRect(0, 0, width, height);

      // buffer ring (left)
      const cx = 50;
      const cy = height / 2;
      const rr = 30;
      ctx.strokeStyle = "hsla(195,40%,60%,0.18)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
      const buf = 0.65 + Math.sin(t * 0.6) * 0.2;
      ctx.strokeStyle = "hsla(165,90%,60%,0.95)";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + buf * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "hsla(165,90%,75%,0.95)";
      ctx.font = "600 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(buf * 100)}%`, cx, cy);

      // equaliser bars (right)
      const startX = 110;
      const w = width - startX - 8;
      const barW = w / N;
      for (let i = 0; i < N; i++) {
        phases[i] += 0.08 + (i / N) * 0.04;
        const v = Math.abs(Math.sin(phases[i]) * 0.6 + Math.sin(phases[i] * 0.5) * 0.4);
        const bh = 6 + v * (height - 30);
        const x = startX + i * barW;
        const y = cy - bh / 2;
        const grad = ctx.createLinearGradient(0, y, 0, y + bh);
        grad.addColorStop(0, "hsla(195,90%,65%,0.95)");
        grad.addColorStop(1, "hsla(165,90%,55%,0.5)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, y, barW - 2, bh);
      }

      // baseline
      ctx.strokeStyle = "hsla(195,40%,60%,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, cy);
      ctx.lineTo(width - 6, cy);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  return <canvas ref={ref} style={{ width, height }} />;
}
