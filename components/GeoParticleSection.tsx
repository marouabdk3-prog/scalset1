"use client";

import { useCallback, useEffect, useRef } from "react";

// ══════════════════════════════════════════════════════════════════════════════
// ── VARIABLES DE RÉGLAGE ──────────────────────────────────────────────────────
const explosionForce    = 20;    // px/frame — violence de l'explosion (élevée)
const returnSpringForce = 0.26;  // spring de retour  (élevé = retour sec et net)
const friction          = 0.87;  // amortissement     (bas = particules fluides)
// ══════════════════════════════════════════════════════════════════════════════

// ── Palette argentée ──────────────────────────────────────────────────────────
const SILVER = ["#F2F6FF", "#D8E0F0", "#A0B0C8"] as const;

// ── Types ─────────────────────────────────────────────────────────────────────
type Particle = {
    x: number; y: number;
    baseX: number; baseY: number;
    vx: number; vy: number;
    size: number; alpha: number; color: string;
};

type ShapeType = "diamond" | "cube";

// ── Projection 3D → 2D ────────────────────────────────────────────────────────
function project(
    px: number, py: number, pz: number,
    rotX: number, rotY: number,
    cx: number, cy: number, scale: number,
): [number, number] {
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const x1   = px * cosY + pz * sinY;
    const z1   = -px * sinY + pz * cosY;
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const y1   = py * cosX - z1 * sinX;
    const z2   = py * sinX + z1 * cosX;
    const d    = 5;
    const s    = d / (d + z2 * 0.4);
    return [cx + x1 * scale * s, cy + y1 * scale * s];
}

// ── Ajoute des particules le long d'un segment ────────────────────────────────
function seg(
    out: Particle[],
    x1: number, y1: number,
    x2: number, y2: number,
    density = 0.45,
): void {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n   = Math.max(2, Math.floor(len * density));
    for (let i = 0; i <= n; i++) {
        const t   = i / n;
        const x   = x1 + t * (x2 - x1) + (Math.random() - 0.5) * 1.2;
        const y   = y1 + t * (y2 - y1) + (Math.random() - 0.5) * 1.2;
        const cr  = Math.random();
        out.push({
            baseX: x, baseY: y, x, y, vx: 0, vy: 0,
            size:  0.7 + Math.random() * 1.5,
            alpha: 0.45 + Math.random() * 0.55,
            color: SILVER[cr < 0.30 ? 0 : cr < 0.78 ? 1 : 2],
        });
    }
}

// ── Construction des formes ───────────────────────────────────────────────────
function buildParticles(W: number, H: number, shape: ShapeType): Particle[] {
    const particles: Particle[] = [];
    const cx = W / 2, cy = H / 2;
    const r  = Math.min(W, H) * 0.37;

    if (shape === "diamond") {
        // Octaèdre avec anneau équatorial et nervures internes
        const rX = 0.32, rY = 0.44;

        const v = (x: number, y: number, z: number) =>
            project(x, y, z, rX, rY, cx, cy, r);

        const verts = [
            v(0, -1, 0),   // 0 top
            v(0,  1, 0),   // 1 bottom
            v(-1, 0, 0),   // 2 left
            v( 1, 0, 0),   // 3 right
            v(0, 0, -0.8), // 4 back
            v(0, 0,  0.8), // 5 front
        ];

        const edges = [
            [0,2],[0,3],[0,4],[0,5],
            [1,2],[1,3],[1,4],[1,5],
            [2,4],[4,3],[3,5],[5,2],
        ];
        for (const [a,b] of edges)
            seg(particles, verts[a][0], verts[a][1], verts[b][0], verts[b][1], 0.52);

        // Anneau équatorial
        const RING = 72;
        for (let i = 0; i < RING; i++) {
            const a0 = (i / RING)     * Math.PI * 2;
            const a1 = ((i+1) / RING) * Math.PI * 2;
            const [px0, py0] = project(Math.cos(a0), 0, Math.sin(a0)*0.8, rX, rY, cx, cy, r);
            const [px1, py1] = project(Math.cos(a1), 0, Math.sin(a1)*0.8, rX, rY, cx, cy, r);
            seg(particles, px0, py0, px1, py1, 1.0);
        }

        // Nervures internes (demi-hauteur)
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const [mx, my] = project(Math.cos(a)*0.7, 0, Math.sin(a)*0.56, rX, rY, cx, cy, r);
            seg(particles, verts[0][0], verts[0][1], mx, my, 0.4);
            seg(particles, verts[1][0], verts[1][1], mx, my, 0.4);
        }
    } else {
        // Cube avec diagonales de face
        const rX = 0.30, rY = 0.52;
        const s  = 1;
        const v  = (x: number, y: number, z: number) =>
            project(x, y, z, rX, rY, cx, cy, r * 0.85);

        const verts = [
            v(-s,-s,-s), v(-s,-s, s), v(-s, s,-s), v(-s, s, s),
            v( s,-s,-s), v( s,-s, s), v( s, s,-s), v( s, s, s),
        ];

        const edges: [number,number][] = [
            // 12 arêtes
            [0,1],[2,3],[4,5],[6,7],
            [0,2],[1,3],[4,6],[5,7],
            [0,4],[1,5],[2,6],[3,7],
            // 12 diagonales de face
            [0,3],[1,2],[4,7],[5,6],
            [0,6],[2,4],[1,7],[3,5],
            [0,5],[1,4],[2,7],[3,6],
        ];
        for (const [a,b] of edges)
            seg(particles, verts[a][0], verts[a][1], verts[b][0], verts[b][1], 0.48);
    }

    return particles;
}

// ── Canvas géométrique ────────────────────────────────────────────────────────
function GeoCanvas({ shape }: { shape: ShapeType }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stateRef  = useRef({
        particles: [] as Particle[],
        exploded:  false,
        running:   false,
        raf:       0,
        W: 0, H: 0, dpr: 1,
    });

    // Rendu statique (appel unique, 0 RAF)
    const renderStatic = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const { W, H, dpr, particles } = stateRef.current;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = SILVER[1];

        let curColor = "";
        for (const p of particles) {
            if (p.color !== curColor) { ctx.fillStyle = p.color; curColor = p.color; }
            ctx.globalAlpha = p.alpha;
            ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }, []);

    // Lance (ou relance) la boucle RAF
    const startLoop = useCallback(() => {
        const state = stateRef.current;
        if (state.running) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        state.running = true;

        const tick = () => {
            const { particles, exploded, W, H, dpr } = state;
            let anyMoving = false;

            for (const p of particles) {
                if (!exploded) {
                    p.vx += (p.baseX - p.x) * returnSpringForce;
                    p.vy += (p.baseY - p.y) * returnSpringForce;
                }
                p.vx *= friction;
                p.vy *= friction;
                p.x  += p.vx;
                p.y  += p.vy;

                const dhx = p.baseX - p.x, dhy = p.baseY - p.y;
                if (dhx*dhx + dhy*dhy < 0.25 && p.vx*p.vx + p.vy*p.vy < 0.0025) {
                    p.x=p.baseX; p.y=p.baseY; p.vx=0; p.vy=0;
                } else {
                    anyMoving = true;
                }
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            let curColor = "";
            for (const p of particles) {
                if (p.color !== curColor) { ctx.fillStyle = p.color; curColor = p.color; }
                ctx.globalAlpha = p.alpha;
                ctx.fillRect(p.x, p.y, p.size, p.size);
            }
            ctx.globalAlpha = 1;

            if (anyMoving || exploded) {
                state.raf = requestAnimationFrame(tick);
            } else {
                state.running = false; // ← arrêt propre, 0 CPU au repos
            }
        };

        state.raf = requestAnimationFrame(tick);
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W   = canvas.offsetWidth;
        const H   = canvas.offsetHeight;
        canvas.width  = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);

        const state = stateRef.current;
        state.W = W; state.H = H; state.dpr = dpr;
        state.particles = buildParticles(W, H, shape);

        renderStatic();
        return () => cancelAnimationFrame(state.raf);
    }, [shape, renderStatic]);

    // Explosion au hover
    const handleMouseEnter = useCallback(() => {
        const state = stateRef.current;
        state.exploded = true;

        const cx = state.W / 2, cy = state.H / 2;

        for (const p of state.particles) {
            const angle = Math.atan2(p.baseY - cy, p.baseX - cx)
                        + (Math.random() - 0.5) * 1.4;
            const speed = explosionForce * (0.35 + Math.random() * 0.65);
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
        }
        startLoop();
    }, [startLoop]);

    // Retour spring au mouseleave
    const handleMouseLeave = useCallback(() => {
        stateRef.current.exploded = false;
        startLoop();
    }, [startLoop]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full cursor-pointer"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        />
    );
}

// ── Section principale ────────────────────────────────────────────────────────
export default function GeoParticleSection() {
    return (
        <section
            className="relative w-full flex items-center justify-between gap-6 px-10 py-16"
            style={{ background: "#050505", minHeight: "60vh" }}
        >
            {/* Canvas gauche — Diamant (octaèdre) */}
            <div className="flex-1 flex justify-center" style={{ maxWidth: 320, height: 400 }}>
                <div className="w-full h-full">
                    <GeoCanvas shape="diamond" />
                </div>
            </div>

            {/* Élément central — STATIQUE, non affecté par les canvas */}
            <div
                className="flex-shrink-0 flex flex-col items-center gap-5 pointer-events-none select-none"
                style={{ zIndex: 10 }}
            >
                <img
                    src="/logo-scalset.svg"
                    alt="Scalset"
                    width={110}
                    height={110}
                    style={{ filter: "drop-shadow(0 0 28px rgba(180,200,255,0.25))" }}
                />
                <span
                    style={{
                        fontSize: "clamp(1.4rem,2.5vw,2.2rem)",
                        letterSpacing: "0.22em",
                        fontFamily: "Georgia, serif",
                        backgroundImage: "linear-gradient(to bottom, #f3f4f6 0%, #9ca3af 60%, #4b5563 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        textTransform: "uppercase",
                    }}
                >
                    SCALSET
                </span>
            </div>

            {/* Canvas droit — Cube */}
            <div className="flex-1 flex justify-center" style={{ maxWidth: 320, height: 400 }}>
                <div className="w-full h-full">
                    <GeoCanvas shape="cube" />
                </div>
            </div>
        </section>
    );
}
