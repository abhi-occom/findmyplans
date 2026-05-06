import { useEffect, useRef } from "react";

/**
 * Ambient sidewave-inspired animated background.
 * Flowing horizontal wave-lines + subtle particle drift.
 * Cheap (single canvas, requestAnimationFrame, ~60 lines).
 */
export default function WaveBackdrop() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;
    let t = 0;

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const lines = 22;

    const draw = () => {
      t += 0.0035;
      ctx.clearRect(0, 0, w, h);

      // soft vignette base
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.5, Math.max(w, h));
      grad.addColorStop(0, "rgba(20,42,72,0.55)");
      grad.addColorStop(1, "rgba(6,10,18,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < lines; i++) {
        const p = i / lines;
        const yBase = h * (0.18 + p * 0.7);
        const amp = 28 + Math.sin(t * 1.2 + i) * 14;
        const speed = t * (0.5 + p * 1.4);

        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y =
            yBase +
            Math.sin(x * 0.0035 + speed + i * 0.3) * amp +
            Math.sin(x * 0.0011 - speed * 0.7) * (amp * 0.4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const alpha = 0.04 + (1 - Math.abs(p - 0.5)) * 0.18;
        const hue = 165 + p * 40; // teal -> mint -> blue
        ctx.strokeStyle = `hsla(${hue}, 80%, 60%, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="sw-backdrop" aria-hidden="true" />;
}
