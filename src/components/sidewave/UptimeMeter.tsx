import { useEffect, useRef } from "react";

/** WFH flourish — scrolling latency line + uptime bar histogram. */
export default function UptimeMeter({ width = 320, height = 180 }: { width?: number; height?: number }) {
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

    const samples: number[] = Array.from({ length: 60 }, () => 0.5);
    const bars: number[] = Array.from({ length: 24 }, () => 0.7 + Math.random() * 0.3);

    let t = 0;
    let raf = 0;
    const draw = () => {
      t += 0.05;
      ctx.clearRect(0, 0, width, height);

      // histogram (uptime bars) — top half
      const barAreaH = height * 0.45;
      const barW = width / bars.length;
      bars.forEach((v, i) => {
        const bh = v * barAreaH;
        const x = i * barW + 2;
        const y = barAreaH - bh + 6;
        const grad = ctx.createLinearGradient(0, y, 0, y + bh);
        grad.addColorStop(0, "hsla(165,80%,60%,0.9)");
        grad.addColorStop(1, "hsla(195,80%,55%,0.25)");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, barW - 4, bh);
      });

      // divider
      ctx.strokeStyle = "hsla(200,30%,60%,0.15)";
      ctx.beginPath();
      ctx.moveTo(0, barAreaH + 14);
      ctx.lineTo(width, barAreaH + 14);
      ctx.stroke();

      // latency line — bottom half
      samples.shift();
      const target = 0.45 + Math.sin(t * 0.7) * 0.15 + (Math.random() - 0.5) * 0.12;
      samples.push(Math.max(0.1, Math.min(0.95, target)));

      const lineTop = barAreaH + 24;
      const lineH = height - lineTop - 6;
      ctx.beginPath();
      samples.forEach((v, i) => {
        const x = (i / (samples.length - 1)) * width;
        const y = lineTop + (1 - v) * lineH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "hsla(165,90%,65%,0.95)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // fill under line
      ctx.lineTo(width, lineTop + lineH);
      ctx.lineTo(0, lineTop + lineH);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, lineTop, 0, lineTop + lineH);
      fill.addColorStop(0, "hsla(165,90%,60%,0.25)");
      fill.addColorStop(1, "hsla(165,90%,60%,0)");
      ctx.fillStyle = fill;
      ctx.fill();

      // animate bars subtly
      if (Math.random() < 0.08) {
        const idx = Math.floor(Math.random() * bars.length);
        bars[idx] = 0.6 + Math.random() * 0.4;
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  return <canvas ref={ref} style={{ width, height }} />;
}
