import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import CustomCursor from "@/components/custom-cursor";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Inference Rules",
  description: "A forward-chaining reasoning engine that applies Modus Ponens and Modus Tollens.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`h-full ${inter.variable}`}>
      <body className="h-full">
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}})();',
          }}
        />
        <div aria-hidden className="h-[3px] bg-accent" />
        <header className="px-5">
          <div className="max-w-[1200px] mx-auto">
            {/* masthead */}
            <div className="flex flex-wrap items-end justify-between gap-6 py-5 mt-2 border-b-[3px] border-double border-ink">
              <Link href="/" className="flex items-baseline gap-3 no-underline">
                <span className="display text-[clamp(28px,4vw,44px)] leading-none tracking-tight">
                  Inference Rules
                </span>
                <span className="hidden md:inline spec text-muted">est. 2026</span>
              </Link>
              <div className="flex items-center gap-1 flex-wrap justify-end text-[13px]">
                <Link href="/" className="link-underline px-2 py-1 hover:text-accent-strong transition-colors">
                  Home
                </Link>
                <span className="text-muted-2">/</span>
                <Link href="/guide" className="link-underline px-2 py-1 hover:text-accent-strong transition-colors">
                  Guide
                </Link>
                <span className="text-muted-2">/</span>
                <ThemeToggle />
                <Link href="/workbench" className="ml-2 btn-primary !py-1.5 !px-3.5 no-underline">
                  Open workbench
                </Link>
              </div>
            </div>
          </div>
        </header>
        <main className="relative min-h-[70vh]">{children}</main>
        <footer className="band">
          <div className="max-w-[1200px] mx-auto px-5 py-12 flex items-end justify-between gap-6 flex-wrap">
            <div>
              <p className="display text-[clamp(30px,5vw,56px)] leading-none tracking-tight">
                Inference Rules
              </p>
              <p className="spec mt-3 text-[#8f8b7f]">Set in Georgia &amp; Inter · © 2026</p>
            </div>
            <div className="flex items-center gap-5 text-[13px] pb-1">
              <Link href="/" className="inline-block py-1 text-[#b9b5a8] hover:text-[#f1eee4] no-underline">
                Home
              </Link>
              <Link href="/guide" className="inline-block py-1 text-[#b9b5a8] hover:text-[#f1eee4] no-underline">
                Guide
              </Link>
              <Link href="/workbench" className="inline-block py-1 text-[#b9b5a8] hover:text-[#f1eee4] no-underline">
                Workbench
              </Link>
            </div>
          </div>
        </footer>
        <CustomCursor />
      </body>
    </html>
  );
}
