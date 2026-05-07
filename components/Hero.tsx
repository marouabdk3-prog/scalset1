"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import ParticleText from "./ParticleText";
import ParticleLogo from "./ParticleLogo";
import LogoSparkle from "./LogoSparkle";

export default function Hero() {
    const [shouldExplode, setShouldExplode] = useState(false);
    const [showRealLogo, setShowRealLogo] = useState(false);
    const [logoReady, setLogoReady] = useState(false);
    const [logoLaunched, setLogoLaunched] = useState(false);
    const [mounted, setMounted] = useState(false);
    
    const [hoverSmall1, setHoverSmall1] = useState(false);
    const [hoverSmall2, setHoverSmall2] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const logoContainerRef = useRef<HTMLDivElement | null>(null);
    const launchFiredRef = useRef(false);

    // PHASE 1 : TRIGGER SUR HOVER (PAS AUTO)
    const handleLogoHover = () => {
        if (shouldExplode) return;

        setShouldExplode(true);

        setTimeout(() => {
            setShowRealLogo(true);
        }, 320);

        setTimeout(() => {
            setLogoReady(true);
        }, 1920);
    };

    // PHASE 2 : L'ENVOL DE LA FUSÉE
    useEffect(() => {
        if (!logoReady) return;

        const tryLaunch = () => {
            // Si on revient tout en haut, on remet à zéro
            if (window.scrollY < 10) {
                setLogoLaunched(false);
                launchFiredRef.current = false;
                return;
            }

            if (launchFiredRef.current) return;

            // Dès qu'on scrolle un peu vers le bas, on lance la fusée
            if (window.scrollY > 30) {
                launchFiredRef.current = true;
                setLogoLaunched(true);
            }
        };

        window.addEventListener("scroll", tryLaunch, { passive: true });
        return () => window.removeEventListener("scroll", tryLaunch);
    }, [logoReady]);

    return (
        <>
            {/* HERO */}
            <section className="relative h-screen overflow-hidden">

                {/* LES 3 PETITS LOGOS DE SABLE EN ARRIÈRE-PLAN */}
                <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden">
                        
                        {/* Petit Logo 1 (En haut à gauche) */}
                        <motion.div
                            className="absolute pointer-events-auto cursor-pointer
                                       w-[160px] h-[160px] sm:w-[280px] sm:h-[280px] md:w-[400px] md:h-[400px] lg:w-[500px] lg:h-[500px]
                                       -left-[2%] top-[8%] sm:-left-[5%] sm:top-[12%] lg:-left-[10%] lg:top-[20%]"
                            initial={{ scale: 0, opacity: 0, rotate: -45 }}
                            animate={{ scale: hoverSmall1 ? 1.12 : 1, opacity: hoverSmall1 ? 0.85 : 0.55, rotate: hoverSmall1 ? -8 : -15 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            onMouseEnter={() => setHoverSmall1(true)}
                            onMouseLeave={() => setHoverSmall1(false)}
                            onTouchStart={() => setHoverSmall1(true)}
                            onTouchEnd={() => setHoverSmall1(false)}
                        >
                            <ParticleLogo src="/logo-scalset.svg" alt="" className="w-full h-full" explode={false} swarmMode={hoverSmall1} particleDensity={0.7} />
                        </motion.div>

                        {/* Petit Logo 2 (En bas à droite) */}
                        <motion.div
                            className="absolute pointer-events-auto cursor-pointer
                                       w-[200px] h-[200px] sm:w-[340px] sm:h-[340px] md:w-[500px] md:h-[500px] lg:w-[650px] lg:h-[650px]
                                       -right-[2%] -bottom-[8%] sm:-right-[8%] sm:-bottom-[12%] lg:-right-[15%] lg:-bottom-[20%]"
                            initial={{ scale: 0, opacity: 0, rotate: 60 }}
                            animate={{ scale: hoverSmall2 ? 1.12 : 1, opacity: hoverSmall2 ? 0.8 : 0.45, rotate: hoverSmall2 ? 12 : 20 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            onMouseEnter={() => setHoverSmall2(true)}
                            onMouseLeave={() => setHoverSmall2(false)}
                            onTouchStart={() => setHoverSmall2(true)}
                            onTouchEnd={() => setHoverSmall2(false)}
                        >
                            <ParticleLogo src="/logo-scalset.svg" alt="" className="w-full h-full" explode={false} swarmMode={hoverSmall2} particleDensity={0.7} />
                        </motion.div>

                    </div>


                {/* PARTICLE LOGO */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: shouldExplode ? 0 : 1 }}
                    transition={{ duration: 1.5 }}
                    className="absolute inset-0"
                >
                    <ParticleLogo
                        src="/logo-scalset.svg"
                        alt="Scalset Logo"
                        className="w-full h-full"
                        explode={shouldExplode}
                    />
                </motion.div>

                {/* ZONE DE HOVER POUR EXPLOSION */}
                {!shouldExplode && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                        <div 
                            className="w-48 h-48 cursor-pointer pointer-events-auto"
                            onMouseEnter={handleLogoHover}
                            onTouchStart={handleLogoHover}
                        />
                    </div>
                )}

                {/* CENTER CONTENT */}
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={showRealLogo ? { opacity: 1, scale: 1 } : {}}
                        transition={{ duration: 1.4 }}
                    >
                        <div className="flex flex-col items-center gap-6">

                            {/* LOGO CONTAINER */}
                            <motion.div
                                ref={logoContainerRef}
                                className="relative w-48 md:w-56 lg:w-64 flex justify-center items-center"
                                animate={
                                    logoLaunched
                                        ? { y: -800, opacity: 0, scale: 0.3 }
                                        : showRealLogo
                                        ? { y: [0, -10, 10, 0] }
                                        : {}
                                }
                                transition={{ duration: logoLaunched ? 1.5 : 0.8, ease: logoLaunched ? "easeInOut" : "easeOut" }}
                            >
                                <img src="/logo-scalset.svg?v=4" alt="" className="relative z-10 drop-shadow-[0_15px_20px_rgba(0,0,0,0.8)]" />

                                {/* ÉTOILES BRILLANTES SUR LE LOGO MÉTALLIQUE */}
                                <LogoSparkle active={showRealLogo && !logoLaunched} />

                                {/* EFFET DE POUSSIÈRE ET FLAMME DE FUSÉE */}
                                {logoLaunched && (
                                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex justify-center items-start w-full z-0 pointer-events-none">
                                        
                                        {/* Flamme principale (Thruster) */}
                                        <motion.div
                                            className="absolute w-8 bg-gradient-to-b from-white via-[#88d9e6] to-transparent blur-[6px] rounded-full"
                                            initial={{ height: 0, opacity: 1, y: 0 }}
                                            animate={{ height: 300, opacity: 0, y: 150 }}
                                            transition={{ duration: 1.2, ease: "easeOut" }}
                                        />

                                        {/* Particules de Poussière / Fumée (Smoke/Dust) */}
                                        {[...Array(15)].map((_, i) => {
                                            const isSmoke = i % 2 === 0;
                                            return (
                                                <motion.div
                                                    key={i}
                                                    className="absolute rounded-full"
                                                    style={{
                                                        width: 20 + Math.random() * 40,
                                                        height: 20 + Math.random() * 40,
                                                        background: isSmoke 
                                                            ? "radial-gradient(circle, rgba(209,213,219,0.8) 0%, transparent 70%)" // Gray dust
                                                            : "radial-gradient(circle, rgba(255,255,255,0.9) 0%, transparent 70%)", // White smoke
                                                        filter: "blur(4px)"
                                                    }}
                                                    initial={{ opacity: 1, scale: 0.2, x: 0, y: 0 }}
                                                    animate={{
                                                        opacity: 0,
                                                        scale: 3 + Math.random() * 4,
                                                        x: (Math.random() - 0.5) * 300,
                                                        y: 100 + Math.random() * 400
                                                    }}
                                                    transition={{ 
                                                        duration: 0.8 + Math.random() * 0.7, 
                                                        ease: "easeOut" 
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                            </motion.div>

                            {/* TEXT */}
                            <motion.span
                                initial={{ opacity: 0, y: 30 }}
                                animate={
                                    logoLaunched
                                        ? { y: 500, opacity: 0, scale: 0.5 }
                                        : showRealLogo ? { opacity: 1, y: 0, scale: 1 } : {}
                                }
                                transition={{ duration: logoLaunched ? 1.2 : 0.8, ease: logoLaunched ? "easeIn" : "easeOut" }}
                                className="text-4xl md:text-5xl lg:text-6xl font-serif tracking-[0.15em] uppercase bg-clip-text text-transparent mt-4 pb-1 leading-none"
                                style={{
                                    // Dégradé métallique lisse pour correspondre exactement au logo
                                    backgroundImage: 'linear-gradient(to bottom, #f3f4f6 0%, #9ca3af 60%, #1f2937 95%)',
                                    WebkitTextStroke: '1px #cfd7df',
                                    filter: 'drop-shadow(0px 20px 25px rgba(0,0,0,0.95)) drop-shadow(0px 4px 6px rgba(0,0,0,0.9))'
                                }}
                            >
                                SCALSET
                            </motion.span>

                        </div>
                    </motion.div>

                </div>


            </section>


   <section className="relative min-h-screen overflow-hidden">

    <ParticleText
      lines={[
        "On s'occupe de votre équipe.",
        "Vous développez votre business.",
      ]}
      ariaLabel="On s'occupe de votre équipe."
      className="
        mx-auto
        max-w-[92vw]
        text-[clamp(1.45rem,5vw,6.5rem)]
        font-bold
        tracking-tight
        leading-[1.1]
      "
    />

    {/* 2. PHRASE + BOUTON — positioned at the bottom of the section */}
    <div className="absolute bottom-12 sm:bottom-16 md:bottom-20 left-0 right-0 z-10 flex flex-col items-center gap-5 sm:gap-8 px-5 sm:px-6">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.5, duration: 1 }}
        className="max-w-3xl text-center text-sm sm:text-base md:text-xl text-white/70 drop-shadow-2xl"
      >
        Nous recrutons, formons et supervisons votre équipe
        dans nos locaux, tout en restant pilotée par vous.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.9, duration: 0.8 }}
      >
        <Link
          href="#contact"
          className="btn-shiny text-sm sm:text-base md:text-lg px-6 sm:px-8 py-3 sm:py-4"
        >
          Nous Contacter
        </Link>
      </motion.div>
    </div>

  </section>

        </>
    );
}