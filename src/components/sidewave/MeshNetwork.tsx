import { useEffect, useRef } from "react";

/** SFH flourish — multi-device mesh with packets travelling between nodes. */
export default function MeshNetwork({ width = 320, height = 200 }: { width?: number; height?: number }) {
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

    type Node = { x: number; y: number; r: number; label: string };
    const cx = width / 2;
    const cy = height / 2;
    const router: Node = { x: cx, y: cy, r: 14, label: "" };

    const ring: Node[] = ["📱", "💻", "📺", "🎮", "📚", "🎧"].map((label, i, arr) => {
      const a = (i / arr.length) * Math.PI * 2 - Math.PI / 2;
      return {
        x: cx + Math.cos(a) * (Math.min(width, height) * 0.36),
        y: cy + Math.sin(a) * (Math.min(width, height) * 0.36),
        r: 12,
        label,
      };
    });

    type Packet = { from: number; t: number; speed: number };
    const packets: Packet[] = [];

    let t = 0;
    let raf = 0;
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, width, height);

      // links
      ring.forEach((n) => {
        ctx.strokeStyle = "hsla(195,60%,60%,0.18)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(router.x, router.y);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();
      });

      // spawn packets
      if (Math.random() < 0.08) {
        packets.push({ from: Math.floor(Math.random() * ring.length), t: 0, speed: 0.012 + Math.random() * 0.02 });
      }

      // draw packets
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += p.speed;
        if (p.t >= 1) {
          packets.splice(i, 1);
          continue;
        }
        const n = ring[p.from];
        // travel from device toward router
        const x = n.x + (router.x - n.x) * p.t;
        const y = n.y + (router.y - n.y) * p.t;
        ctx.fillStyle = `hsla(165,95%,65%,${1 - p.t * 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // device nodes
      ring.forEach((n) => {
        const pulse = 1 + Math.sin(t * 2 + n.x) * 0.08;
        ctx.fillStyle = "hsla(210,40%,12%,0.9)";
        ctx.strokeStyle = "hsla(165,80%,60%,0.6)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "white";
        ctx.fillText(n.label, n.x, n.y + 1);
      });

      // router
      const pulse = 1 + Math.sin(t * 3) * 0.12;
      ctx.fillStyle = "hsla(165,95%,55%,0.95)";
      ctx.shadowColor = "hsla(165,95%,55%,0.8)";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(router.x, router.y, router.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "hsl(210,50%,8%)";
      ctx.font = "700 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("WiFi", router.x, router.y + 1);

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  return <canvas ref={ref} style={{ width, height }} />;
}
