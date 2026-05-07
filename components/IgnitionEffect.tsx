"use client";

import { useEffect, useRef } from "react";

type Smoke = {
    x: number; y: number;
    vx: number; vy: number;
    r0: number;
    delay: number;
    maxLife: number;
};

type Ember = {
    x: number; y: number;
    vx: number; vy: number;
    size: number;
    life: number;
    maxLife: number;
};

export default function IgnitionEffect({ active }: { active: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!active) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const W = window.innerWidth;
        const H = window.innerHeight;
        canvas.width  = W;
        canvas.height = H;

        const cx = W / 2;
        const cy = H * 0.50;

        const start = performance.now();
        let prevTime = start;

        // ── Fumée réaliste — gris chaud, volume modéré ────────────────────────
        const smokes: Smoke[] = Array.from({ length: 38 }, () => {
            const side  = Math.random() > 0.5 ? 1 : -1;
            const angle = Math.random() * 0.3;
            const spd   = 80 + Math.random() * 220;
            return {
                x:       cx + (Math.random() - 0.5) * 80,
                y:       cy + (Math.random() - 0.5) * 30,
                vx:      side * Math.cos(angle) * spd,
                vy:     -Math.abs(Math.sin(angle) * spd) - Math.random() * 30,
                r0:      18 + Math.random() * 30,
                delay:   Math.random() * 0.15,
                maxLife: 1.8 + Math.random() * 1.2,
            };
        });

        // ── Braises — orange naturel, peu nombreuses ──────────────────────────
        const embers: Ember[] = Array.from({ length: 45 }, () => {
            const angle = Math.random() * Math.PI * 2;
            const spd   = 40 + Math.random() * 360;
            return {
                x:       cx + (Math.random() - 0.5) * 20,
                y:       cy,
                vx:      Math.cos(angle) * spd,
                vy:      Math.sin(angle) * spd - 80,
                size:    0.8 + Math.random() * 2,
                life:    0,
                maxLife: 0.4 + Math.random() * 0.9,
            };
        });

        let raf = 0;

        const draw = () => {
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            const now     = performance.now();
            const elapsed = (now - start) / 1000;
            const dt      = Math.min((now - prevTime) / 1000, 0.05);
            prevTime = now;

            ctx.clearRect(0, 0, W, H);

            // ── 1. Flash bref et discret (0 – 0.35s) ─────────────────────────
            if (elapsed < 0.4) {
                const fa = Math.max(0, 1 - elapsed / 0.4);
                const g  = ctx.createRadialGradient(cx, cy, 0, cx, cy, 130);
                g.addColorStop(0,    `rgba(255,240,200,${fa * 0.55})`);
                g.addColorStop(0.35, `rgba(220,180,120,${fa * 0.25})`);
                g.addColorStop(1,    `rgba(0,0,0,0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(cx, cy, 130, 0, Math.PI * 2);
                ctx.fill();
            }

            // ── 2. Lueur horizontale subtile (0 – 0.9s) ──────────────────────
            if (elapsed < 1.0) {
                const expand = Math.min(elapsed / 0.5, 1);
                const alpha  = elapsed < 0.5
                    ? 0.35
                    : Math.max(0, 0.35 * (1 - (elapsed - 0.5) / 0.5));

                const leftW  = expand * cx;
                const rightW = expand * (W - cx);
                const beamH  = 28;

                const drawSide = (width: number, dir: -1 | 1) => {
                    if (width <= 0) return;
                    const x0 = dir === -1 ? cx - width : cx;
                    const x1 = dir === -1 ? cx        : cx + width;
                    const g  = ctx.createLinearGradient(cx, 0, x0 + (x1 - x0) * (dir === -1 ? 0 : 1), 0);
                    if (dir === -1) {
                        g.addColorStop(0, `rgba(255,210,140,${alpha})`);
                        g.addColorStop(1, `rgba(0,0,0,0)`);
                    } else {
                        g.addColorStop(0, `rgba(255,210,140,${alpha})`);
                        g.addColorStop(1, `rgba(0,0,0,0)`);
                    }
                    ctx.fillStyle = g;
                    ctx.fillRect(x0, cy - beamH / 2, width, beamH);
                };

                drawSide(leftW,  -1);
                drawSide(rightW,  1);
            }

            // ── 3. Un seul shockwave discret (0 – 0.9s) ──────────────────────
            {
                const t = elapsed / 0.9;
                if (t > 0 && t < 1) {
                    const r     = t * Math.min(W, H) * 0.45;
                    const alpha = (1 - t) * 0.28;
                    ctx.strokeStyle = `rgba(200,180,140,${alpha})`;
                    ctx.lineWidth   = 2 * (1 - t);
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }

            // ── 4. Fumée volumétrique ─────────────────────────────────────────
            for (const s of smokes) {
                const age = elapsed - s.delay;
                if (age <= 0 || age > s.maxLife) continue;

                const t     = age / s.maxLife;
                const alpha = t < 0.2 ? (t / 0.2) * 0.38 : (1 - t) * 0.38;
                const r     = s.r0 + age * 45;

                const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
                g.addColorStop(0,   `rgba(110,100,90,${alpha})`);
                g.addColorStop(0.6, `rgba(75,70,65,${alpha * 0.5})`);
                g.addColorStop(1,   `rgba(0,0,0,0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
                ctx.fill();

                s.x  += s.vx * dt;
                s.y  += s.vy * dt;
                s.vx *= Math.pow(0.982, dt * 60);
                s.vy *= Math.pow(0.978, dt * 60);
            }

            // ── 5. Braises orangées ───────────────────────────────────────────
            for (const e of embers) {
                if (e.life > e.maxLife) continue;

                const t    = e.life / e.maxLife;
                const sz   = e.size * (1 - t * 0.6);
                const hue  = 28 - t * 10; // orange → rouge
                const lum  = 62 - t * 20;

                ctx.globalAlpha = (1 - t) * 0.85;
                ctx.fillStyle   = `hsl(${hue}, 90%, ${lum}%)`;
                ctx.shadowColor = `hsl(${hue}, 90%, 70%)`;
                ctx.shadowBlur  = 4;
                ctx.beginPath();
                ctx.arc(e.x, e.y, Math.max(sz, 0.3), 0, Math.PI * 2);
                ctx.fill();

                e.x    += e.vx * dt;
                e.y    += e.vy * dt;
                e.vx   *= Math.pow(0.96, dt * 60);
                e.vy   += 180 * dt;
                e.life += dt;
            }

            ctx.globalAlpha = 1;
            ctx.shadowBlur  = 0;

            if (elapsed < 3.2) raf = requestAnimationFrame(draw);
        };

        draw();
        return () => cancelAnimationFrame(raf);
    }, [active]);

    if (!active) return null;

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
        />
    );
}
