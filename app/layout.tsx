import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SCALSET - Partenaire d'exécution opérationnelle",
  description: "Tu décides. ScalSet exécute. La croissance devient maîtrisée.",
};

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import OrbField from "@/components/OrbField";
import { LogoAnimationProvider } from "@/components/LogoAnimationContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark max-[480px]:overflow-x-hidden">
      <body className={`${beVietnamPro.variable} antialiased text-[#F8FAFC] relative min-h-screen overflow-x-hidden`}>
        {/* Global Page Background Animated Orbs */}
        <OrbField />

        {/* Global Page Background Glows */}
        <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden">
          <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-slate-100/5 blur-[120px] rounded-full" />
          <div className="absolute top-[20%] -right-[10%] w-[35%] h-[35%] bg-slate-300/5 blur-[100px] rounded-full" />
          <div className="absolute bottom-[10%] left-[15%] w-[30%] h-[30%] bg-slate-200/5 blur-[110px] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vw] bg-[radial-gradient(circle,rgba(226,232,240,0.03)_0%,transparent_70%)] rounded-full blur-3xl opacity-50" />
        </div>

        <LogoAnimationProvider>
          <div className="relative z-10 max-[480px]:overflow-x-hidden max-[480px]:w-full">
            <Header />
            {children}
            <Footer />
          </div>
        </LogoAnimationProvider>
      </body>
    </html>
  );
}
