"use client";

import { useCallback, useEffect, useRef } from "react";

// ══════════════════════════════════════════════════════════════════════════════
// ── PHYSIQUE ──────────────────────────────────────────────────────────────────
const REPULSION_RADIUS = 115;
const CARRY_RADIUS     = 260;
const REPULSION_FORCE  = 52;
const CARRY_FORCE      = 18;
const VELOCITY_SCALE   = 1.2;
const FRICTION         = 0.90;
const RETURN_SPEED     = 0.14;
const FADE_MS          = 60;

// Durée pendant laquelle le spring est désactivé après un blast (ms)
const BLAST_FREE_MS    = 380;
// ══════════════════════════════════════════════════════════════════════════════

const COLORS = ["#E8EEF8", "#C4CCDC", "#8E9EB4"] as const;
const TRAIL_MAX_AGE    = 350;
const TRAIL_MAX_LEN    = 28;
const EXPLOSION_DURATION = 2200;

const S_X=0, S_Y=1, S_VX=2, S_VY=3, S_BX=4, S_BY=5, S_SZ=6, S_AL=7;
const STRIDE = 8;

type TrailPoint = {
    x: number; y: number;
    dirX: number; dirY: number;
    speed: number; time: number;
};

type ParticleLogoProps = {
    src: string;
    alt: string;
    className?: string;
    explode?: boolean;
    swarmMode?: boolean;
    onExplodeComplete?: () => void;
    particleDensity?: number;
};

export default function ParticleLogo({
    src, alt, className,
    explode = false, swarmMode = false,
    onExplodeComplete, particleDensity = 1,
}: ParticleLogoProps) {
    const wrapperRef  = useRef<HTMLDivElement>(null);
    const canvasRef   = useRef<HTMLCanvasElement>(null);
    const imgRef      = useRef<HTMLImageElement | null>(null);
    const prevSizeRef = useRef({ w: 0, h: 0 });

    const pDataRef    = useRef<Float32Array>(new Float32Array(0));
    const colorIdxRef = useRef<Uint8Array>(new Uint8Array(0));
    const phaseRef    = useRef<Float32Array>(new Float32Array(0));
    const nRef        = useRef(0);

    const swarmModeRef  = useRef(swarmMode);
    // Timestamp du dernier blast — 0 = jamais blastté
    const blastStartRef = useRef(0);

    const pointerRef = useRef({
        inside: false, lastMoveTime: -99999,
        trail: [] as TrailPoint[],
        prevX: 0, prevY: 0, prevTime: 0,
    });

    const explodeStateRef = useRef({ active: false, startTime: 0, notified: false });
    const onExplodeCompleteRef = useRef(onExplodeComplete);
    useEffect(() => { onExplodeCompleteRef.current = onExplodeComplete; }, [onExplodeComplete]);

    // ── Rasterisation ──────────────────────────────────────────────────────────
    const buildParticles = useCallback(() => {
        const wrapper = wrapperRef.current;
        const canvas  = canvasRef.current;
        if (!wrapper || !canvas) return;

        const width  = Math.max(1, wrapper.offsetWidth);
        const height = Math.max(1, wrapper.offsetHeight);
        if (width === prevSizeRef.current.w && height === prevSizeRef.current.h) return;
        prevSizeRef.current = { w: width, h: height };

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width        = Math.floor(width  * dpr);
        canvas.height       = Math.floor(height * dpr);
        canvas.style.width  = `${width}px`;
        canvas.style.height = `${height}px`;

        if (imgRef.current) { imgRef.current.onload = null; imgRef.current = null; }

        const img = new Image();
        imgRef.current = img;
        img.crossOrigin = "anonymous";
        img.src = src;

        img.onload = () => {
            if (imgRef.current !== img) return;

            const off = document.createElement("canvas");
            off.width = width; off.height = height;
            const ctx = off.getContext("2d", { willReadFrequently: true });
            if (!ctx) return;

            const fitScale = Math.min(width / img.naturalWidth, height / img.naturalHeight) * 0.82;
            const drawW    = img.naturalWidth  * fitScale;
            const drawH    = img.naturalHeight * fitScale;
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);

            const imgData     = ctx.getImageData(0, 0, width, height).data;
            const isMobile    = window.innerWidth < 768;
            const defaultStep = width < 400 ? 3 : 4;
            // Réduit la densité sur mobile pour maintenir 60fps
            const mobileDensity = isMobile ? particleDensity * 0.55 : particleDensity;
            const step          = Math.max(1, Math.round(defaultStep / mobileDensity));
            const active: [number, number][] = [];

            for (let y = 0; y < height; y += step) {
                for (let x = 0; x < width; x += step) {
                    if (imgData[(y * width + x) * 4 + 3] > 50) active.push([x, y]);
                }
            }

            const N        = active.length;
            const pData    = new Float32Array(N * STRIDE);
            const colorIdx = new Uint8Array(N);
            const phase    = new Float32Array(N);

            for (let p = 0; p < N; p++) {
                const [x, y] = active[p];
                const bx = x + (Math.random() - 0.5) * 1.5;
                const by = y + (Math.random() - 0.5) * 1.5;
                const i  = p * STRIDE;
                pData[i+S_X]=bx; pData[i+S_Y]=by;
                pData[i+S_VX]=0;  pData[i+S_VY]=0;
                pData[i+S_BX]=bx; pData[i+S_BY]=by;
                pData[i+S_SZ]=(1.4 + Math.random() * 1.8) * Math.max(1, step / defaultStep);
                pData[i+S_AL]=0.65 + Math.random() * 0.30;
                const cr = Math.random();
                colorIdx[p] = cr < 0.25 ? 0 : cr < 0.80 ? 1 : 2;
                phase[p] = Math.random() * Math.PI * 2;
            }

            pDataRef.current    = pData;
            colorIdxRef.current = colorIdx;
            phaseRef.current    = phase;
            nRef.current        = N;
        };
    }, [src, particleDensity]);

    useEffect(() => {
        buildParticles();
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const ro = new ResizeObserver(buildParticles);
        ro.observe(wrapper);
        return () => ro.disconnect();
    }, [buildParticles]);

    // ── Explosion permanente (logo central) ───────────────────────────────────
    const prevExplodeRef = useRef(explode);
    useEffect(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const now   = performance.now();
        const pData = pDataRef.current;
        const N     = nRef.current;

        if (explode && !prevExplodeRef.current) {
            explodeStateRef.current = { active: true, startTime: now, notified: false };
            const cx = wrapper.offsetWidth  / 2;
            const cy = wrapper.offsetHeight / 2;
            const maxDist = Math.sqrt(cx*cx + cy*cy);

            for (let p = 0; p < N; p++) {
                const i  = p * STRIDE;
                const dx = pData[i+S_X] - cx, dy = pData[i+S_Y] - cy;
                const dist  = Math.sqrt(dx*dx + dy*dy) || 1;
                const speed = 1.8 + Math.min(dist / maxDist, 1) * 5.5 + Math.random() * 3.2;
                const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.65;
                pData[i+S_VX] = Math.cos(angle) * speed * (0.8 + Math.random() * 0.4);
                pData[i+S_VY] = Math.sin(angle) * speed * (0.8 + Math.random() * 0.4);
            }
        } else if (!explode && prevExplodeRef.current) {
            explodeStateRef.current.active = false;
        }
        prevExplodeRef.current = explode;
    }, [explode]);

    // ── Blast + reconstruction (logos décoratifs) ─────────────────────────────
    const prevSwarmRef = useRef(swarmMode);
    useEffect(() => {
        swarmModeRef.current = swarmMode;

        if (swarmMode && !prevSwarmRef.current) {
            const wrapper = wrapperRef.current;
            if (!wrapper) return;
            const pData = pDataRef.current;
            const N     = nRef.current;
            const cx    = wrapper.offsetWidth  / 2;
            const cy    = wrapper.offsetHeight / 2;
            const maxDist = Math.sqrt(cx*cx + cy*cy);

            blastStartRef.current = performance.now();

            for (let p = 0; p < N; p++) {
                const i  = p * STRIDE;
                // Position actuelle (pas forcément à la base si mid-animation)
                const dx = pData[i+S_X] - cx;
                const dy = pData[i+S_Y] - cy;
                const dist  = Math.sqrt(dx*dx + dy*dy) || 1;
                const speed = 12 + Math.min(dist / maxDist, 1) * 18 + Math.random() * 8;
                const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.1;
                pData[i+S_VX] = Math.cos(angle) * speed;
                pData[i+S_VY] = Math.sin(angle) * speed;
            }
        }

        prevSwarmRef.current = swarmMode;
    }, [swarmMode]);

    // ── Boucle RAF ────────────────────────────────────────────────────────────
    useEffect(() => {
        let raf = 0, running = false;

        const tick = () => {
            if (!running) return;

            const canvas   = canvasRef.current;
            const pData    = pDataRef.current;
            const colorIdx = colorIdxRef.current;
            const phase    = phaseRef.current;
            const N        = nRef.current;
            const ptr      = pointerRef.current;
            const exState  = explodeStateRef.current;
            const now      = performance.now();

            const activity = ptr.inside
                ? Math.max(0, 1 - (now - ptr.lastMoveTime) / FADE_MS)
                : 0;

            // Phase libre post-blast : spring désactivé
            const inBlastFree = (now - blastStartRef.current) < BLAST_FREE_MS;

            if (canvas && N > 0) {
                const ctx   = canvas.getContext("2d");
                const ratio = canvas.width / Math.max(1, canvas.getBoundingClientRect().width);

                if (ctx) {
                    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
                    ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
                    let curCI = -1;

                    if (exState.active) {
                        // ── Mode explosion permanente (logo central) ───────
                        const elapsed = now - exState.startTime;
                        const t = Math.min(elapsed / EXPLOSION_DURATION, 1);

                        for (let p = 0; p < N; p++) {
                            const i = p * STRIDE;
                            pData[i+S_VX] *= 0.974;
                            pData[i+S_VY] *= 0.974;
                            pData[i+S_VY] += 0.045;
                            pData[i+S_X]  += pData[i+S_VX];
                            pData[i+S_Y]  += pData[i+S_VY];

                            const delay  = (phase[p] / (Math.PI * 2)) * 0.3;
                            const fadeT  = t <= delay ? 0 : Math.min(1, (t - delay) / (1 - delay));
                            const alphaM = Math.max(0, 1 - Math.pow(fadeT, 1.5));

                            if (alphaM > 0.01) {
                                const ci = colorIdx[p];
                                if (ci !== curCI) { ctx.fillStyle = COLORS[ci]; curCI = ci; }
                                ctx.globalAlpha = pData[i+S_AL] * alphaM;
                                ctx.fillRect(pData[i+S_X], pData[i+S_Y], pData[i+S_SZ], pData[i+S_SZ]);
                            }
                        }

                        if (elapsed >= EXPLOSION_DURATION + 150 && !exState.notified) {
                            exState.notified = true;
                            onExplodeCompleteRef.current?.();
                        }
                    } else {
                        // ── Physique sable + blast/reconstruction ──────────
                        const trail = ptr.trail;

                        for (let p = 0; p < N; p++) {
                            const i  = p * STRIDE;
                            let px   = pData[i+S_X];
                            let py   = pData[i+S_Y];
                            let pvx  = pData[i+S_VX];
                            let pvy  = pData[i+S_VY];
                            const bx = pData[i+S_BX];
                            const by = pData[i+S_BY];

                            // Forces curseur (sand effect)
                            if (activity > 0 && trail.length > 0) {
                                let bestD2 = CARRY_RADIUS * CARRY_RADIUS;
                                let bestT  = -1;

                                for (let t = trail.length - 1; t >= 0; t--) {
                                    const pt = trail[t];
                                    if (now - pt.time > TRAIL_MAX_AGE) break;
                                    const dx = px - pt.x, dy = py - pt.y;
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
                                            const dx = px - pt.x, dy = py - pt.y;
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

                            // Spring de retour (désactivé pendant la phase libre du blast)
                            if (!inBlastFree) {
                                const sk = (1 - activity) * RETURN_SPEED;
                                pvx += (bx - px) * sk;
                                pvy += (by - py) * sk;
                            }

                            pvx *= FRICTION;
                            pvy *= FRICTION;
                            px += pvx;
                            py += pvy;

                            // Snap uniquement hors phase blast
                            if (!inBlastFree && activity === 0) {
                                const dhx = bx-px, dhy = by-py;
                                if (dhx*dhx+dhy*dhy < 0.49 && pvx*pvx+pvy*pvy < 0.0064) {
                                    px=bx; py=by; pvx=0; pvy=0;
                                }
                            }

                            pData[i+S_X]=px; pData[i+S_Y]=py;
                            pData[i+S_VX]=pvx; pData[i+S_VY]=pvy;

                            const ci = colorIdx[p];
                            if (ci !== curCI) { ctx.fillStyle = COLORS[ci]; curCI = ci; }
                            ctx.globalAlpha = pData[i+S_AL];
                            ctx.fillRect(px, py, pData[i+S_SZ], pData[i+S_SZ]);
                        }
                    }

                    ctx.globalAlpha = 1;
                }
            }

            raf = requestAnimationFrame(tick);
        };

        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !running) {
                running = true;
                raf = requestAnimationFrame(tick);
            } else if (!entries[0].isIntersecting && running) {
                running = false;
                cancelAnimationFrame(raf);
            }
        }, { threshold: 0 });

        const wrapper = wrapperRef.current;
        if (wrapper) observer.observe(wrapper);

        return () => { observer.disconnect(); cancelAnimationFrame(raf); };
    }, []);

    return (
        <div
            ref={wrapperRef}
            role="img"
            aria-label={alt}
            className={`relative cursor-default select-none ${className ?? ""}`}
            style={{
                maskImage: 'radial-gradient(circle at center, black 65%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(circle at center, black 65%, transparent 100%)',
            }}
            onPointerMove={(e) => {
                if (explodeStateRef.current.active) return;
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

                const dx   = x - ptr.prevX;
                const dy   = y - ptr.prevY;
                const dist = Math.hypot(dx, dy);
                const elapsed = Math.max(8, now - ptr.prevTime);

                if (dist > 0.5) {
                    ptr.trail.push({
                        x, y,
                        dirX: dx/dist, dirY: dy/dist,
                        speed: Math.min(dist / elapsed, 30),
                        time: now,
                    });
                    const cutoff = now - TRAIL_MAX_AGE;
                    let start = 0;
                    while (start < ptr.trail.length && ptr.trail[start].time < cutoff) start++;
                    if (start > 0) ptr.trail = ptr.trail.slice(start);
                    if (ptr.trail.length > TRAIL_MAX_LEN) ptr.trail = ptr.trail.slice(-TRAIL_MAX_LEN);
                }

                ptr.prevX=x; ptr.prevY=y; ptr.prevTime=now;
            }}
            onPointerLeave={() => {
                const ptr = pointerRef.current;
                ptr.inside   = false;
                ptr.trail    = [];
                ptr.prevTime = 0;
            }}
        >
            <canvas ref={canvasRef} aria-hidden="true" className="block w-full h-full" />
        </div>
    );
}
