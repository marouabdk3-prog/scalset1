"use client";

import { useEffect, useRef } from "react";

type Sparkle = {
    x:       number;  // relatif 0–1
    y:       number;
    size:    number;
    life:    number;  // secondes vécues (négatif = en attente)
    maxLife: number;
    color:   string;
    rot:     number;  // rotation 0 ou 45°
};

const COLORS = ["#FFFFFF", "#EEF4FF", "#FFE9B0", "#C8DCFF"];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeSparkle(delay = 0): Sparkle {
    return {
        x:       rand(0.08, 0.92),
        y:       rand(0.08, 0.92),
        size:    rand(9, 20),
        life:    -delay,
        maxLife: rand(0.55, 1.0),
        color:   COLORS[Math.floor(Math.random() * COLORS.length)],
        rot:     Math.random() > 0.5 ? 0 : Math.PI / 4,
    };
}

function drawSparkle(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    size: number,
    color: string,
    alpha: number,
    rot: number,
) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Branches (4 bras)
    for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const ex    = Math.cos(angle) * size;
        const ey    = Math.sin(angle) * size;

        const g = ctx.createLinearGradient(0, 0, ex, ey);
        g.addColorStop(0,   color);
        g.addColorStop(0.5, color);
        g.addColorStop(1,   "rgba(255,255,255,0)");

        ctx.strokeStyle = g;
        ctx.lineWidth   = Math.max(size * 0.10, 1.2);
        ctx.lineCap     = "round";
        ctx.shadowColor = color;
        ctx.shadowBlur  = size * 0.9;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(ex, ey);
        ctx.stroke();
    }

    // Point central brillant
    const dotR = size * 0.22;
    const cg   = ctx.createRadialGradient(0, 0, 0, 0, 0, dotR);
    cg.addColorStop(0,   "#FFFFFF");
    cg.addColorStop(0.4, color);
    cg.addColorStop(1,   "rgba(255,255,255,0)");
    ctx.fillStyle  = cg;
    ctx.shadowBlur = size * 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, dotR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

export default function LogoSparkle({ active }: { active: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!active) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const W   = canvas.offsetWidth;
        const H   = canvas.offsetHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width  = W * dpr;
        canvas.height = H * dpr;

        // Étoile sur l'aile gauche du logo, juste sous le pic supérieur (SVG 44,17)
        const sparkles: Sparkle[] = [{
            x:       0.44,
            y:       0.17,
            size:    rand(13, 18),
            life:    0,
            maxLife: rand(0.7, 1.0),
            color:   "#FFFFFF",
            rot:     0,
        }];

        let prevTime = performance.now();
        let raf = 0;

        const tick = () => {
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            const now = performance.now();
            const dt  = Math.min((now - prevTime) / 1000, 0.05);
            prevTime  = now;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);

            for (const s of sparkles) {
                s.life += dt;

                if (s.life < 0) continue;

                // Respawn à la même position fixe
                if (s.life >= s.maxLife) {
                    s.size    = rand(13, 18);
                    s.maxLife = rand(0.7, 1.0);
                    s.life    = 0;
                    continue;
                }

                const t = s.life / s.maxLife;

                // Courbe d'opacité : monte vite, tient, redescend
                const alpha = t < 0.3
                    ? t / 0.3
                    : t < 0.65
                    ? 1
                    : (1 - t) / 0.35;

                // Scale : grandit en entrant
                const scale = t < 0.25
                    ? t / 0.25
                    : 1;

                drawSparkle(
                    ctx,
                    s.x * W,
                    s.y * H,
                    s.size * scale,
                    s.color,
                    alpha,
                    s.rot,
                );
            }

            raf = requestAnimationFrame(tick);
        };

        tick();
        return () => cancelAnimationFrame(raf);
    }, [active]);

    if (!active) return null;

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 11 }}
        />
    );
}
