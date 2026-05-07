"use client";

import { useCallback, useEffect, useRef } from "react";

// ══════════════════════════════════════════════════════════════════════════════
// ── PHYSIQUE — ajuste ces variables pour changer le comportement ──────────────
// ══════════════════════════════════════════════════════════════════════════════

const REPULSION_RADIUS = 115;   // px  — rayon de répulsion du curseur
const CARRY_RADIUS     = 260;   // px  — rayon de balayage directionnel
const REPULSION_FORCE  = 52;    // —   force d'éjection initiale (+ = plus violent)
const CARRY_FORCE      = 18;    // —   force de balayage dans la direction du curseur
const VELOCITY_SCALE   = 1.2;   // —   multiplicateur global de vitesse
const FRICTION         = 0.90;  // —   amortissement par frame (0.80=très rapide, 0.97=lent)
const RETURN_SPEED     = 0.14;  // —   spring de retour (0.05=doux, 0.22=sec et net)
const FADE_MS          = 60;    // ms  — délai fondu curseur actif → repos

// ══════════════════════════════════════════════════════════════════════════════

// ── Palette argentée ──────────────────────────────────────────────────────────
const COLORS = ["#E8EEF8", "#C4CCDC", "#8E9EB4"] as const;

// ── Trail ─────────────────────────────────────────────────────────────────────
const TRAIL_MAX_AGE = 350;
const TRAIL_MAX_LEN = 28;

// ── Float32Array layout (STRIDE valeurs par particule) ───────────────────────
//  0:x  1:y  2:vx  3:vy  4:baseX  5:baseY  6:size  7:alpha  8:returnK  9:driftAmp  10:driftPhase
const S_X  = 0, S_Y  = 1, S_VX = 2, S_VY = 3;
const S_BX = 4, S_BY = 5;
const S_SZ = 6, S_AL = 7, S_RK = 8, S_DA = 9, S_DP = 10;
const STRIDE = 11;

// ─────────────────────────────────────────────────────────────────────────────

type TrailPoint = {
    x: number; y: number;
    dirX: number; dirY: number;
    speed: number; time: number;
};

type ParticleTextProps = {
    lines: string[];
    ariaLabel: string;
    className: string;
};

// Échantillonne n indices uniques dans [0, max)
function sampleIndices(max: number, n: number): number[] {
    if (n >= max) return Array.from({ length: max }, (_, i) => i);
    const out = new Set<number>();
    while (out.size < n) out.add(Math.floor(Math.random() * max));
    return [...out];
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ParticleText({ lines, ariaLabel, className }: ParticleTextProps) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const textRef    = useRef<HTMLHeadingElement>(null);
    const canvasRef  = useRef<HTMLCanvasElement>(null);

    // ── Données physiques en mémoire typée (cache-friendly, 0 GC) ────────────
    const pDataRef    = useRef<Float32Array>(new Float32Array(0));
    const colorIdxRef = useRef<Uint8Array>(new Uint8Array(0));   // 0/1/2 → COLORS
    const isGhostRef  = useRef<Uint8Array>(new Uint8Array(0));   // 0=main 1=ghost
    const nRef        = useRef(0);

    const prevSizeRef = useRef({ w: 0, h: 0 });

    const pointerRef = useRef({
        inside: false, lastMoveTime: -99999,
        trail: [] as TrailPoint[],
        prevX: 0, prevY: 0, prevTime: 0,
    });

    // ── Rasterisation + allocation Float32Array ───────────────────────────────
    const buildParticles = useCallback(() => {
        const wrapper = wrapperRef.current;
        const text    = textRef.current;
        const canvas  = canvasRef.current;
        if (!wrapper || !text || !canvas) return;

        const rect   = wrapper.getBoundingClientRect();
        const width  = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        if (width === prevSizeRef.current.w && height === prevSizeRef.current.h) return;
        prevSizeRef.current = { w: width, h: height };

        const textRect = text.getBoundingClientRect();
        const offsetX  = textRect.left - rect.left;
        const offsetY  = textRect.top  - rect.top;

        const dpr           = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width        = Math.floor(width  * dpr);
        canvas.height       = Math.floor(height * dpr);
        canvas.style.width  = `${width}px`;
        canvas.style.height = `${height}px`;

        const computed = window.getComputedStyle(text);
        const fontSize = parseFloat(computed.fontSize) || 48;
        const rawLH    = parseFloat(computed.lineHeight);
        const lineH    = isFinite(rawLH) ? rawLH : fontSize * 1.2;

        const off    = document.createElement("canvas");
        off.width    = width;
        off.height   = height;
        const offCtx = off.getContext("2d", { willReadFrequently: true });
        if (!offCtx) return;

        offCtx.font         = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
        offCtx.textAlign    = "center";
        offCtx.textBaseline = "middle";
        offCtx.fillStyle    = "#fff";

        const firstY = offsetY + textRect.height / 2 - ((lines.length - 1) * lineH) / 2;
        lines.forEach((line, idx) => {
            offCtx.fillText(line, offsetX + textRect.width / 2, firstY + idx * lineH);
        });

        const imgData = offCtx.getImageData(0, 0, width, height).data;

        // Réduit la densité sur mobile pour maintenir 60fps
        const isMobile = window.innerWidth < 768;
        const step     = isMobile ? 2 : 1;

        const active: [number, number][] = [];
        for (let y = 0; y < height; y += step) {
            for (let x = 0; x < width; x += step) {
                if (imgData[(y * width + x) * 4 + 3] > 60) active.push([x, y]);
            }
        }

        const nMain   = active.length;
        const nGhost1 = Math.floor(nMain * (isMobile ? 0.18 : 0.50));
        const nGhost2 = Math.floor(nMain * (isMobile ? 0.07 : 0.30));
        const N       = nMain + nGhost1 + nGhost2;

        const pData    = new Float32Array(N * STRIDE);
        const colorIdx = new Uint8Array(N);
        const isGhost  = new Uint8Array(N);

        let p = 0;

        // ── Couche principale ─────────────────────────────────────────────
        for (const [x, y] of active) {
            const bx = x + (Math.random() - 0.5) * 0.8;
            const by = y + (Math.random() - 0.5) * 0.8;
            const i  = p * STRIDE;
            pData[i+S_X]=bx; pData[i+S_Y]=by;
            pData[i+S_VX]=0; pData[i+S_VY]=0;
            pData[i+S_BX]=bx; pData[i+S_BY]=by;
            pData[i+S_SZ]=0.5+Math.random()*0.9;
            pData[i+S_AL]=0.70+Math.random()*0.28;
            pData[i+S_RK]=RETURN_SPEED;
            pData[i+S_DA]=0; pData[i+S_DP]=0;
            const cr=Math.random();
            colorIdx[p]=cr<0.25?0:cr<0.80?1:2;
            isGhost[p]=0; p++;
        }

        // ── Fantôme 1 (50 %) ──────────────────────────────────────────────
        for (const idx of sampleIndices(nMain, nGhost1)) {
            const [x, y] = active[idx];
            const bx=x, by=y-9, sc=13;
            const i=p*STRIDE;
            pData[i+S_X]=bx+(Math.random()-0.5)*2*sc;
            pData[i+S_Y]=by+(Math.random()-0.5)*2*sc;
            pData[i+S_VX]=(Math.random()-0.5)*0.4;
            pData[i+S_VY]=-Math.random()*0.3;
            pData[i+S_BX]=bx; pData[i+S_BY]=by;
            pData[i+S_SZ]=0.4+Math.random()*0.7;
            pData[i+S_AL]=0.16+Math.random()*0.18;
            pData[i+S_RK]=RETURN_SPEED*0.35;
            pData[i+S_DA]=0.05+Math.random()*0.07;
            pData[i+S_DP]=Math.random()*Math.PI*2;
            const gr=Math.random();
            colorIdx[p]=gr<0.30?0:gr<0.90?1:2;
            isGhost[p]=1; p++;
        }

        // ── Fantôme 2 (30 %) ──────────────────────────────────────────────
        for (const idx of sampleIndices(nMain, nGhost2)) {
            const [x, y] = active[idx];
            const bx=x-3, by=y-21, sc=24;
            const i=p*STRIDE;
            pData[i+S_X]=bx+(Math.random()-0.5)*2*sc;
            pData[i+S_Y]=by+(Math.random()-0.5)*2*sc;
            pData[i+S_VX]=(Math.random()-0.5)*0.6;
            pData[i+S_VY]=-Math.random()*0.5;
            pData[i+S_BX]=bx; pData[i+S_BY]=by;
            pData[i+S_SZ]=0.3+Math.random()*0.5;
            pData[i+S_AL]=0.05+Math.random()*0.09;
            pData[i+S_RK]=RETURN_SPEED*0.20;
            pData[i+S_DA]=0.10+Math.random()*0.12;
            pData[i+S_DP]=Math.random()*Math.PI*2;
            colorIdx[p]=1; isGhost[p]=1; p++;
        }

        // Tri par couleur → minimum de changements fillStyle par frame
        const order = Array.from({ length: N }, (_, i) => i)
            .sort((a, b) => colorIdx[a] - colorIdx[b]);

        const pData2    = new Float32Array(N * STRIDE);
        const colorIdx2 = new Uint8Array(N);
        const isGhost2  = new Uint8Array(N);
        for (let i = 0; i < N; i++) {
            const src = order[i];
            pData2.set(pData.subarray(src*STRIDE, src*STRIDE+STRIDE), i*STRIDE);
            colorIdx2[i] = colorIdx[src];
            isGhost2[i]  = isGhost[src];
        }

        pDataRef.current    = pData2;
        colorIdxRef.current = colorIdx2;
        isGhostRef.current  = isGhost2;
        nRef.current        = N;
    }, [lines]);

    useEffect(() => {
        buildParticles();
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const ro = new ResizeObserver(buildParticles);
        ro.observe(wrapper);
        void document.fonts?.ready.then(buildParticles);
        return () => ro.disconnect();
    }, [buildParticles]);

    // ── Boucle d'animation — données typées, zéro allocation par frame ────────
    useEffect(() => {
        let raf = 0;

        const tick = () => {
            const canvas   = canvasRef.current;
            const pData    = pDataRef.current;
            const colorIdx = colorIdxRef.current;
            const isGhost  = isGhostRef.current;
            const N        = nRef.current;
            const ptr      = pointerRef.current;
            const now      = performance.now();

            const timeSinceMove = now - ptr.lastMoveTime;
            const activity = ptr.inside
                ? Math.max(0, 1 - timeSinceMove / FADE_MS)
                : 0;

            if (canvas && N > 0) {
                const ctx   = canvas.getContext("2d");
                const ratio = canvas.width / Math.max(1, canvas.getBoundingClientRect().width);

                if (ctx) {
                    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
                    ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);

                    const trail = ptr.trail;
                    let   curCI = -1;

                    for (let p = 0; p < N; p++) {
                        const base = p * STRIDE;

                        let px  = pData[base+S_X];
                        let py  = pData[base+S_Y];
                        let pvx = pData[base+S_VX];
                        let pvy = pData[base+S_VY];
                        const bx    = pData[base+S_BX];
                        const by    = pData[base+S_BY];
                        const rk    = pData[base+S_RK];
                        const da    = pData[base+S_DA];
                        const dp    = pData[base+S_DP];
                        const ghost = isGhost[p];

                        // ── 1. Forces curseur ─────────────────────────────
                        if (activity > 0 && trail.length > 0) {
                            let bestD2 = CARRY_RADIUS * CARRY_RADIUS;
                            let bestT  = -1;

                            for (let t = trail.length - 1; t >= 0; t--) {
                                const pt = trail[t];
                                if (now - pt.time > TRAIL_MAX_AGE) break;
                                const dx = px - pt.x;
                                const dy = py - pt.y;
                                const d2 = dx*dx + dy*dy;
                                if (d2 < bestD2) { bestD2 = d2; bestT = t; }
                            }

                            if (bestT >= 0) {
                                const pt   = trail[bestT];
                                const dist = Math.sqrt(bestD2);
                                if (dist > 0) {
                                    const spd = Math.min(pt.speed * 0.3, 1);
                                    const vs  = VELOCITY_SCALE * activity;

                                    if (dist < REPULSION_RADIUS) {
                                        const dx = px - pt.x;
                                        const dy = py - pt.y;
                                        const t2 = 1 - dist / REPULSION_RADIUS;
                                        const f  = t2*t2 * REPULSION_FORCE * (1 + spd*2) * vs;
                                        pvx += (dx/dist) * f;
                                        pvy += (dy/dist) * f;
                                    }

                                    const t2 = 1 - dist / CARRY_RADIUS;
                                    const f  = t2*t2 * CARRY_FORCE * spd * vs;
                                    pvx += pt.dirX * f;
                                    pvy += pt.dirY * f;
                                }
                            }
                        }

                        // ── 2. Dérive idle fantômes ───────────────────────
                        if (ghost && da > 0) {
                            const t2   = now * 0.0008;
                            const fade = 1 - activity;
                            pvx += Math.cos(t2 + dp)        * da * fade;
                            pvy += Math.sin(t2*0.65 + dp)   * da * fade;
                        }

                        // ── 3. Spring de retour ───────────────────────────
                        const sk = (1 - activity) * rk;
                        pvx += (bx - px) * sk;
                        pvy += (by - py) * sk;

                        // ── 4. Friction ───────────────────────────────────
                        pvx *= FRICTION;
                        pvy *= FRICTION;

                        // ── 5. Intégration ────────────────────────────────
                        px += pvx;
                        py += pvy;

                        // ── 6. Snap (couche principale seulement) ─────────
                        if (!ghost && activity === 0) {
                            const dhx = bx-px, dhy = by-py;
                            if (dhx*dhx+dhy*dhy < 0.49 && pvx*pvx+pvy*pvy < 0.0064) {
                                px=bx; py=by; pvx=0; pvy=0;
                            }
                        }

                        // Write-back dans le Float32Array
                        pData[base+S_X]=px; pData[base+S_Y]=py;
                        pData[base+S_VX]=pvx; pData[base+S_VY]=pvy;

                        // ── 7. Dessin (batching couleur) ──────────────────
                        const ci = colorIdx[p];
                        if (ci !== curCI) { ctx.fillStyle = COLORS[ci]; curCI = ci; }
                        ctx.globalAlpha = pData[base+S_AL];
                        ctx.fillRect(px, py, pData[base+S_SZ], pData[base+S_SZ]);
                    }

                    ctx.globalAlpha = 1;
                }
            }

            raf = requestAnimationFrame(tick);
        };

        tick();
        return () => cancelAnimationFrame(raf);
    }, []);

    // ── Handlers pointeur ─────────────────────────────────────────────────────
    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const now  = performance.now();
        const ptr  = pointerRef.current;
        const x    = e.clientX - rect.left;
        const y    = e.clientY - rect.top;

        ptr.inside       = true;
        ptr.lastMoveTime = now;

        if (ptr.prevTime === 0) {
            ptr.prevX=x; ptr.prevY=y; ptr.prevTime=now; return;
        }

        const elapsed = Math.max(8, now - ptr.prevTime);
        const dx      = x - ptr.prevX;
        const dy      = y - ptr.prevY;
        const dist    = Math.hypot(dx, dy);

        if (dist > 0.5) {
            ptr.trail.push({
                x, y,
                dirX:  dx/dist, dirY: dy/dist,
                speed: Math.min(dist/elapsed, 30),
                time:  now,
            });
            const cutoff = now - TRAIL_MAX_AGE;
            let start = 0;
            while (start < ptr.trail.length && ptr.trail[start].time < cutoff) start++;
            if (start > 0) ptr.trail = ptr.trail.slice(start);
            if (ptr.trail.length > TRAIL_MAX_LEN) ptr.trail = ptr.trail.slice(-TRAIL_MAX_LEN);
        }

        ptr.prevX=x; ptr.prevY=y; ptr.prevTime=now;
    };

    const handlePointerLeave = () => {
        const ptr    = pointerRef.current;
        ptr.inside   = false;
        ptr.trail    = [];
        ptr.prevTime = 0;
    };

    // ── Rendu ─────────────────────────────────────────────────────────────────
    return (
        <div
            ref={wrapperRef}
            role="heading"
            aria-level={2}
            aria-label={ariaLabel}
            className="
                absolute inset-0 left-1/2 min-h-screen
                w-screen max-w-none -translate-x-1/2
                cursor-default select-none
            "
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            <h2
                ref={textRef}
                aria-hidden="true"
                className={`
                    ${className}
                    absolute left-1/2 top-1/2 w-full
                    -translate-x-1/2 -translate-y-1/2 opacity-0
                `}
            >
                {lines.map((line, index) => (
                    <span key={line}>
                        {line}
                        {index < lines.length - 1 ? <br /> : null}
                    </span>
                ))}
            </h2>

            <canvas
                aria-hidden="true"
                ref={canvasRef}
                className="absolute inset-0 h-full w-full"
            />
        </div>
    );
}
