import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import CustomCursor from "@/components/custom-cursor";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Inference Rules",
  description:
    "How an AI agent reasons: a forward-chaining engine applying Modus Ponens and Modus Tollens, one step at a time.",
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
              '(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":true;if(d)document.documentElement.classList.add("dark")}catch(e){}})();',
          }}
        />
        <header className="px-5">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex items-end justify-between gap-6 py-6 md:py-7 mt-2 border-b border-ink">
              <Link href="/" className="flex items-baseline gap-3 no-underline">
                <span className="text-[22px] md:text-[26px] font-semibold tracking-tight">
                  Inference Rules
                </span>
                <span className="hidden md:inline spec text-muted">
                  a reasoning agent
                </span>
              </Link>
              <div className="flex items-center gap-4">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>
        <main className="relative min-h-[70vh]">{children}</main>
        <footer className="border-t border-hairline mt-20">
          <div className="max-w-[1200px] mx-auto px-5 py-10 flex items-end justify-between gap-6 flex-wrap">
            <div>
              <p className="text-[15px] font-semibold tracking-tight">
                Inference Rules
              </p>
              <p className="spec text-muted mt-1.5">
                Forward chaining · Modus Ponens · Modus Tollens
              </p>
            </div>
            <p className="spec text-muted-2">© 2026</p>
          </div>
        </footer>
        <CustomCursor />
      </body>
    </html>
  );
}
