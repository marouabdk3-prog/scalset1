import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LogoAnimationProvider } from "@/components/LogoAnimationContext";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SCALSET - Partenaire d'exécution opérationnelle",
  description:
    "Tu décides. ScalSet exécute. La croissance devient maîtrisée.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="dark overflow-x-hidden">
      <body
        className={`
          ${beVietnamPro.variable}
          antialiased
          text-[#F8FAFC]
          bg-[#000000]
          overflow-x-hidden
        `}
      >
        {/* ================================================= */}
        {/* 🌌 BACKGROUND GLOBAL (hero-bg.gif) */}
        {/* ================================================= */}

        <div className="fixed inset-0 -z-50 overflow-hidden">

          {/* GIF ÉTOILES */}
          <img
            src="/hero-bg.gif"
            alt=""
            className="
              absolute
              inset-0
              w-full
              h-full
              object-cover
              opacity-40
              scale-110
            "
            style={{
              filter: "contrast(1.2) brightness(0.75)",

              maskImage:
                "radial-gradient(circle at center, white 65%, transparent 100%)",

              WebkitMaskImage:
                "radial-gradient(circle at center, white 65%, transparent 100%)",
            }}
          />

          {/* DARK OVERLAY */}
          <div className="absolute inset-0 bg-[#000000]/80" />

          {/* CINEMATIC GLOW */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, rgba(120,180,255,0.07), transparent 10%)",
            }}
          />

        </div>

        {/* ================================================= */}
        {/* APP */}
        {/* ================================================= */}

        <LogoAnimationProvider>
          <div className="relative z-10">
            <Header />
            {children}
            <Footer />
          </div>
        </LogoAnimationProvider>
      </body>
    </html>
  );
}