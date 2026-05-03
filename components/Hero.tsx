"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import ParticleLogo from "./ParticleLogo";
import ParticleText from "./ParticleText";

export default function Hero() {
    const [shouldExplode, setShouldExplode] = useState(false);
    const [showRealLogo, setShowRealLogo] = useState(false);
    const [logoReady, setLogoReady] = useState(false);
    const [logoLaunched, setLogoLaunched] = useState(false);

    const logoContainerRef = useRef<HTMLDivElement | null>(null);
    const launchFiredRef = useRef(false);

    

    // PHASE 1
    useEffect(() => {
        let fired = false;

        const trigger = () => {
            if (fired) return;

            fired = true;

            setShouldExplode(true);

            setTimeout(() => {
                setShowRealLogo(true);
            }, 320);

            setTimeout(() => {
                setLogoReady(true);
            }, 1920);
        };

        const timer = setTimeout(trigger, 2600);

        window.addEventListener("scroll", trigger, {
            passive: true,
            once: true,
        });

        return () => {
            clearTimeout(timer);
            window.removeEventListener("scroll", trigger);
        };
    }, []);

    // PHASE 2
    useEffect(() => {
        if (!logoReady) return;

        const tryLaunch = () => {
            // RESET quand utilisateur remonte en haut
            if (window.scrollY < 10) {
                setLogoLaunched(false);
                launchFiredRef.current = false;
                return;
            }

            if (launchFiredRef.current) return;

            const container = logoContainerRef.current;

            if (!container) return;

            const rect = container.getBoundingClientRect();

            if (rect.top < -rect.height) return;

            launchFiredRef.current = true;

            setLogoLaunched(true);

            
        };

        window.addEventListener("scroll", tryLaunch, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", tryLaunch);
        };
    }, [logoReady]);

    return (
        <>
            {/* HERO */}
            <section className="relative h-screen overflow-hidden">

                {/* PARTICLE LOGO */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                        duration: 1.5,
                        ease: "easeOut",
                    }}
                    className="absolute inset-0"
                >
                    <ParticleLogo
                        src="/logo-scalset.svg"
                        alt="Scalset Logo"
                        className="w-full h-full"
                        explode={shouldExplode}
                    />
                </motion.div>

                {/* CENTER */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">

                    <motion.div
                        initial={{
                            opacity: 0,
                            scale: 0.9,
                            filter: "blur(14px)",
                        }}
                        animate={
                            showRealLogo
                                ? {
                                      opacity: 1,
                                      scale: 1,
                                      filter:
                                          "blur(0px) drop-shadow(0 0 32px rgba(110,155,200,0.28))",
                                  }
                                : {
                                      opacity: 0,
                                      scale: 0.9,
                                      filter: "blur(14px)",
                                  }
                        }
                        transition={{
                            duration: 1.4,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="select-none"
                    >

                        {/* WRAPPER */}
                        <div className="relative flex flex-col items-center gap-8 overflow-visible">

                            {/* LOGO */}
                            <motion.div
                                ref={logoContainerRef}
                                className="relative w-24 md:w-32 lg:w-40 flex-shrink-0"

                                initial={{
                                    opacity: 0,
                                    scale: 0.7,
                                    rotate: -8,
                                    y: 40,
                                }}

                                animate={
    logoLaunched
        ? {
              opacity: [1, 1, 1, 1, 1, 0],

              scale: [1, 1.08, 0.96, 1.04, 0.9, 0.35],

              rotate: [0, -8, 12, -10, 6, 0],

              x: [
                  0,      // centre
                  -260,   // haut gauche
                  260,    // haut droite
                  220,    // bas droite
                  -240,   // bas gauche
                  0,      // retour centre
                  0,
              ],

              y: [
                  0,
                  -220,
                  -160,
                  220,
                  180,
                  40,
                  -720, // vers navbar
              ],

              filter: [
                  "drop-shadow(0 0 0px rgba(255,255,255,0))",
                  "drop-shadow(0 0 25px rgba(180,220,255,0.6))",
                  "drop-shadow(0 0 60px rgba(180,220,255,0.95))",
                  "drop-shadow(0 0 40px rgba(180,220,255,0.7))",
                  "drop-shadow(0 0 80px rgba(180,220,255,1))",
                  "drop-shadow(0 0 25px rgba(180,220,255,0.5))",
              ],

              transition: {
                  duration: 7,
                  ease: [0.22, 1, 0.36, 1],
                  times: [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1],
              },
          }
        : showRealLogo
        ? {
              opacity: 1,

              y: [0, -12, 0],

              rotate: [0, 1.5, -1.5, 0],

              scale: [1, 1.03, 1],

              filter: [
                  "drop-shadow(0 0 8px rgba(220,240,255,0.15))",
                  "drop-shadow(0 0 24px rgba(220,240,255,0.4))",
                  "drop-shadow(0 0 8px rgba(220,240,255,0.15))",
              ],

             transition: {
    duration: 9.5,

    ease: [0.16, 1, 0.3, 1],

    times: [
        0,
        0.12,
        0.32,
        0.55,
        0.78,
        0.92,
        1,
    ],
}
          }
        : {}
}
                                style={{
                                    transformPerspective: 1200,
                                }}
                            >

                                {/* ROCKET TRAIL */}
                                {logoLaunched && (
                                    <>
                                        <motion.div
                                            initial={{
                                                opacity: 0,
                                                scaleY: 0,
                                            }}
                                            animate={{
                                                opacity: [0, 1, 0.7, 0],
                                                scaleY: [0, 1, 1.2, 0.6],
                                            }}
                                            transition={{
                                                duration: 2.8,
                                                ease: "easeOut",
                                            }}
                                            className="absolute left-1/2 top-[60%] -translate-x-1/2 origin-top"
                                            style={{
                                                width: "16px",
                                                height: "420px",
                                                background:
                                                    "linear-gradient(to bottom, rgba(255,255,255,1), rgba(180,220,255,0.6), transparent)",
                                                filter: "blur(22px)",
                                            }}
                                        />

                                        <motion.div
                                            initial={{
                                                opacity: 0,
                                                scale: 0.5,
                                            }}
                                            animate={{
                                                opacity: [0, 0.9, 0],
                                                scale: [0.5, 1.3, 1.8],
                                            }}
                                            transition={{
                                                duration: 2.5,
                                                ease: "easeOut",
                                            }}
                                            className="absolute left-1/2 top-[70%] -translate-x-1/2"
                                            style={{
                                                width: "120px",
                                                height: "260px",
                                                background:
                                                    "radial-gradient(ellipse at top, rgba(180,220,255,0.5), transparent 72%)",
                                                filter: "blur(45px)",
                                            }}
                                        />
                                    </>
                                )}

                                {/* SILVER LOGO */}
                                <div
                                    aria-hidden="true"
                                    className="w-full animate-pulseSilver"
                                    style={{
                                        aspectRatio: "84 / 81",

                                        maskImage:
                                            "url('/logo-scalset.svg')",

                                        maskSize: "contain",

                                        maskRepeat: "no-repeat",

                                        maskPosition: "center",

                                        WebkitMaskImage:
                                            "url('/logo-scalset.svg')",

                                        WebkitMaskSize: "contain",

                                        WebkitMaskRepeat: "no-repeat",

                                        WebkitMaskPosition: "center",

                                        background:
                                            "linear-gradient(150deg, #FAFBFC 0%, #CED8E2 9%, #94A3B8 22%, #5E7284 36%, #728292 46%, #96AABA 56%, #C0D0DC 66%, #E4EEF4 76%, #F6F8FA 82%, #D0DCE6 90%, #A4B6C4 96%, #BCC8D2 100%)",
                                    }}
                                />

                                {/* STAR SHINE */}
                                <motion.div
                                    className="absolute pointer-events-none"
                                    style={{
                                        top: "22%",
                                        left: "36%",
                                        width: "26px",
                                        height: "26px",
                                        transform: "translate(-50%, -50%)",
                                        mixBlendMode: "screen",
                                    }}
                                    initial={{ opacity: 0 }}
                                    animate={
                                        showRealLogo && !logoLaunched
                                            ? {
                                                  opacity: [
                                                      0,
                                                      0,
                                                      0.92,
                                                      0.5,
                                                      0.78,
                                                      0.42,
                                                      0.68,
                                                      0.42,
                                                  ],
                                              }
                                            : { opacity: 0 }
                                    }
                                    transition={{
                                        duration: 5.5,
                                        repeat: Infinity,
                                        delay: 2.2,
                                        ease: "easeInOut",
                                    }}
                                >
                                    <div
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            borderRadius: "50%",
                                            background:
                                                "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(225,248,255,0.55) 20%, rgba(195,238,255,0.22) 48%, rgba(175,228,255,0.06) 68%, transparent 85%)",
                                        }}
                                    />

                                    <div
                                        style={{
                                            position: "absolute",
                                            top: "50%",
                                            left: "-10px",
                                            width: "40px",
                                            height: "1.5px",
                                            transform:
                                                "translateY(-50%)",
                                            background:
                                                "linear-gradient(to right, transparent, rgba(235,248,255,0.7) 50%, transparent)",
                                        }}
                                    />

                                    <div
                                        style={{
                                            position: "absolute",
                                            left: "50%",
                                            top: "-10px",
                                            width: "1.5px",
                                            height: "40px",
                                            transform:
                                                "translateX(-50%)",
                                            background:
                                                "linear-gradient(to bottom, transparent, rgba(235,248,255,0.7) 50%, transparent)",
                                        }}
                                    />
                                </motion.div>

                            </motion.div>

                            {/* TEXT */}
                            <motion.span
                                initial={{
                                    opacity: 0,
                                    y: 30,
                                    scale: 0.95,
                                    letterSpacing: "0.35em",
                                }}

                                animate={
                                    logoLaunched
                                        ? {
                                              // le texte est poussé
                                              opacity: [1, 1, 0.7, 0],

                                              x: [0, 60, -40, 0],

                                              y: [0, 120, 260, 420],

                                              scale: [1, 1.05, 0.9, 0.6],

                                              rotate: [0, 2, -2, 0],

                                              filter: [
                                                  "blur(0px)",
                                                  "blur(0px)",
                                                  "blur(2px)",
                                                  "blur(12px)",
                                              ],

                                              letterSpacing: [
                                                  "0.22em",
                                                  "0.24em",
                                                  "0.3em",
                                                  "0.5em",
                                              ],
                                          }

                                        : showRealLogo
                                        ? {
                                              opacity: 1,
                                              y: 0,
                                              scale: 1,
                                              rotate: 0,
                                              filter: "blur(0px)",
                                              letterSpacing: "0.22em",
                                          }

                                        : {
                                              opacity: 0,
                                              y: 30,
                                              scale: 0.95,
                                              letterSpacing: "0.35em",
                                          }
                                }

                                transition={
                                    logoLaunched
                                        ? {
                                              duration: 3.6,
                                              ease: [0.18, 1, 0.22, 1],
                                          }

                                        : {
                                              duration: 1.2,
                                              ease: [0.22, 1, 0.36, 1],
                                              delay: 0.15,
                                          }
                                }

                                className="text-[clamp(2rem,4vw,3.75rem)] font-bold tracking-[0.22em] uppercase"
                                style={{
                                    background:
                                        "linear-gradient(150deg, #FAFBFC 0%, #CED8E2 9%, #94A3B8 22%, #5E7284 36%, #728292 46%, #96AABA 56%, #C0D0DC 66%, #E4EEF4 76%, #F6F8FA 82%, #D0DCE6 90%, #A4B6C4 96%, #BCC8D2 100%)",

                                    WebkitBackgroundClip: "text",

                                    WebkitTextFillColor: "transparent",

                                    backgroundClip: "text",

                                    textShadow:
                                        "0 1px 3px rgba(0,0,0,0.7), 0 0 12px rgba(130,170,210,0.15)",
                                }}
                            >
                                SCALSET
                            </motion.span>

                        </div>

                    </motion.div>

                </div>

                {/* SCROLL */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{
                        opacity: shouldExplode ? 0 : 1,
                    }}
                    transition={{
                        delay: 2,
                        duration: 1,
                    }}
                    className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
                >
                    <span className="text-[10px] uppercase tracking-[0.3em] text-slate-500 font-medium">
                        Scroll
                    </span>

                    <div className="relative w-[2px] h-12 bg-white/10 overflow-hidden rounded-full">

                        <motion.div
                            animate={{
                                y: ["-100%", "100%"],
                                opacity: [0, 1, 0],
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "easeInOut",
                            }}
                            className="absolute inset-0 w-full h-1/2 bg-gradient-to-b from-transparent via-white/80 to-transparent"
                        />

                    </div>
                </motion.div>

            </section>

            {/* SECTION 2 */}
            <section className="relative min-h-screen overflow-hidden">

                <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{
                        once: true,
                        amount: 0.15,
                    }}
                    transition={{
                        duration: 1,
                        ease: "easeOut",
                    }}
                    className="absolute inset-0"
                >
                    <ParticleText
                        lines={[
                            "On s'occupe de votre équipe.",
                            "Vous développez votre business.",
                        ]}
                        ariaLabel="On s'occupe de votre équipe."
                        className="mx-auto max-w-[94vw] text-[clamp(3.25rem,5vw,6.5rem)] font-bold tracking-tighter leading-[0.98] py-4"
                    />
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{
                        once: true,
                        amount: 0.2,
                    }}
                    transition={{
                        duration: 1,
                        ease: "easeOut",
                        delay: 0.35,
                    }}
                    className="absolute bottom-14 md:bottom-16 inset-x-0 flex flex-col items-center gap-6 px-6 text-center"
                >
                    <p className="max-w-4xl text-lg md:text-xl lg:text-2xl leading-[1.2] text-transparent bg-clip-text bg-gradient-to-r from-[#E2E8F0] to-[#94A3B8] max-[480px]:text-[0.95rem]">
                        Nous recrutons, formons et supervisons votre équipe
                        dans nos locaux, tout en restant pilotée par vous.
                    </p>

                    <Link
                        href="#contact"
                        className="inline-flex btn-shiny transition-all text-lg min-h-[44px] px-6 items-center justify-center"
                    >
                        Nous Contacter
                    </Link>
                </motion.div>

            </section>
        </>
    );
}